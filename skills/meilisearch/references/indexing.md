# Indexing documents and tasks

## Contents

- Indexes
- Adding and updating documents
- Primary keys
- Large imports
- Deleting documents
- Tasks
- Zero-downtime reindexing

## Indexes

| Operation | Request |
|---|---|
| Create | `POST /indexes` with `{"uid": "movies", "primaryKey": "id"}` |
| List | `GET /indexes` |
| Get | `GET /indexes/{index_uid}` |
| Delete | `DELETE /indexes/{index_uid}` |
| Stats | `GET /indexes/{index_uid}/stats` |
| Swap | `POST /swap-indexes` |

Adding documents to an index that does not exist creates it. Creating it explicitly lets you set the primary key and settings first.

## Adding and updating documents

| Method | Path | Behavior |
|---|---|---|
| `POST` | `/indexes/{index_uid}/documents` | Add or **replace**. A document with the same primary key is overwritten completely. |
| `PUT` | `/indexes/{index_uid}/documents` | Add or **update**. Top-level fields in the payload are merged into the stored document. Nested objects are replaced whole. |

Both accept `application/json` (an array of objects), `application/x-ndjson` and `text/csv`. Set the matching `Content-Type` header.

Useful query parameters:

- `primaryKey`: the primary key field. It is ignored once the index already has one.
- `csvDelimiter`: a single ASCII character, `,` by default. CSV only.
- `skipCreation`: with `true`, only update documents that already exist.
- `customMetadata`: a string stored on the task, useful to find the task again later.

Use `PUT` for partial updates, such as changing a price or stock count without resending the whole document.

A batch is atomic. One invalid document (bad id, missing primary key, invalid `_geo`) fails the whole task and stores nothing.

Reading documents:

- `GET /indexes/{index_uid}/documents/{document_id}` fetches one document.
- `POST /indexes/{index_uid}/documents/fetch` lists documents, with optional `filter`, `fields`, `offset` and `limit`. Prefer it to the older `GET /indexes/{index_uid}/documents`.

Nested fields are addressed with dot notation in settings and queries, for example `author.name`.

## Primary keys

- Set it with `primaryKey` when creating the index or on the first import.
- Without it, Meilisearch picks the first field of the first document whose name ends in `id` (case-insensitive). Zero candidates fail with `index_primary_key_no_candidate_found`. Several candidates fail with `index_primary_key_multiple_candidates_found`.
- Valid values are integers, or strings made only of `a-z A-Z 0-9`, `-` and `_`. Other values fail with `invalid_document_id`. A document without the field fails with `missing_document_id`.
- To change the primary key, delete all documents first, then update the index with `PATCH /indexes/{index_uid}`.

If source ids contain other characters, such as `/`, `.` or spaces, derive a safe id (for example a hash or a slug) and keep the original in another field.

## Large imports

- The default payload limit is 100 MB per request (`--http-payload-size-limit` or `MEILI_HTTP_PAYLOAD_SIZE_LIMIT` on self-hosted instances). Split large files into batches well below it.
- Send all batches first and keep their `taskUid`s, then wait for them. Tasks on the same index run in the order they were enqueued, and Meilisearch groups compatible tasks into batches automatically. Waiting after each batch only slows the import down.
- Configure settings before the import. Changing filterable, sortable or searchable attributes afterwards re-indexes everything.
- Only send fields you search, filter, sort or display. Extra fields cost indexing time and disk.
- A retried request enqueues a second task. Before retrying after a timeout, look for the first one with `GET /tasks`, for example by `customMetadata`.

## Deleting documents

| Operation | Request |
|---|---|
| One document | `DELETE /indexes/{index_uid}/documents/{document_id}` |
| By filter | `POST /indexes/{index_uid}/documents/delete` with `{"filter": "year < 1990"}` |
| All documents | `DELETE /indexes/{index_uid}/documents` |

Deleting by filter needs the attributes in `filterableAttributes`.

Editing documents with a function (`POST /indexes/{index_uid}/documents/edit`, using a Rhai script) is experimental. It needs the `editDocumentsByFunction` experimental feature.

## Tasks

Every write returns a summary like this:

```json
{ "taskUid": 42, "indexUid": "movies", "status": "enqueued", "type": "documentAdditionOrUpdate", "enqueuedAt": "..." }
```

- Statuses: `enqueued`, `processing`, `succeeded`, `failed`, `canceled`.
- `GET /tasks/{task_uid}` returns one task, with `error`, `details` and `duration`.
- `GET /tasks` lists tasks, newest first, 20 per page. Filter with `uids`, `statuses`, `types`, `indexUids`, `batchUids` and date ranges.
- Tasks that ran together share a `batchUid`. `GET /batches/{batch_uid}` shows the batch.

Waiting for a task:

- REST: poll `GET /tasks/{task_uid}` until `status` is `succeeded`, `failed` or `canceled`. Start with a short interval and back off.
- JavaScript: `await index.addDocuments(docs).waitTask()`, or `await client.tasks.waitForTask(taskUid)`.
- Python: `client.wait_for_task(task.task_uid, timeout_in_ms=...)`. The default timeout is 5 seconds.

Common failure codes: `index_primary_key_no_candidate_found`, `index_primary_key_multiple_candidates_found`, `invalid_document_id`, `missing_document_id`, `invalid_document_geo_field`.

## Zero-downtime reindexing

To rebuild an index with new settings or a new data model without serving partial results:

1. Create `movies_new` with the final settings.
2. Import all documents into `movies_new` and wait for the tasks.
3. Swap: `POST /swap-indexes` with `[{"indexes": ["movies", "movies_new"]}]`. Clients keep querying `movies`, which now holds the new data.
4. Delete `movies_new`, which now holds the old data.

## Docs

- Add or replace documents: https://www.meilisearch.com/docs/reference/api/documents/add-or-replace-documents.md
- Add or update documents: https://www.meilisearch.com/docs/reference/api/documents/add-or-update-documents.md
- Delete documents by filter: https://www.meilisearch.com/docs/reference/api/documents/delete-documents-by-filter.md
- Primary key: https://www.meilisearch.com/docs/learn/getting_started/primary_key.md
- Get a task: https://www.meilisearch.com/docs/reference/api/async-task-management/get-task.md
