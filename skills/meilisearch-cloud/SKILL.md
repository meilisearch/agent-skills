---
name: meilisearch-cloud
description: Manage Meilisearch Cloud projects and migrate local or self-hosted Meilisearch instances to Meilisearch Cloud, with the Cloud Management API v2 (api.meilisearch.com/api/v2) or the meili CLI. Covers moving a local or self-hosted instance to Cloud (meili teleport, meili export, the export API) and switching the application to the new URL and API keys, personal access tokens, listing teams, regions, machine sizes and Meilisearch versions, creating a project and waiting until it is running, getting its URL and master key, upgrading its Meilisearch version, changing its plan, rotating its master key, deleting it, and reading usage and cost. Use when the user wants to migrate, move or export a local or self-hosted Meilisearch instance to Meilisearch Cloud, go to production on Cloud, or create, configure, upgrade, monitor, automate or script Meilisearch Cloud projects, or asks about a Cloud project's usage or bill.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# Managing Meilisearch Cloud

Meilisearch Cloud has two APIs:

| API | Base URL | Authentication | Used for |
|---|---|---|---|
| Management API v2 | `https://api.meilisearch.com/api/v2` | A personal access token (PAT) | Organizations, teams, projects, plans, versions, usage |
| The project's own Meilisearch API | The project's `url` | The project master key or an API key | Indexes, documents, settings, search (see the `meilisearch` skill) |

The Management API is experimental and may change in breaking ways. Read the current reference when something does not match.

## Rules that always apply

1. **Ask before actions that cost money or break running apps.** Get the user's explicit confirmation before creating a project, changing a plan, upgrading a version, rotating a master key or deleting a project.
2. **Treat tokens and master keys as secrets.** A PAT has every right of the user who created it. Read it from an environment variable (for example `MEILISEARCH_CLOUD_TOKEN`). Never print it, log it or commit it. The same goes for master keys.
3. **Long operations are asynchronous.** Creating a project, changing its plan, upgrading it and rotating its key return before the work is done. Poll `GET /projects/{id}` until `status` is `running`.
4. **Respect the rate limits.** 30 requests per minute per token and 100 per minute per IP. Poll every 10 seconds or slower. On `429`, wait for the number of seconds in `Retry-After`. Cache regions, resources and versions instead of fetching them on every call.
5. **Branch on the error `code`, not the message.** Errors look like `{"message", "code", "type", "link", "details"}`.

## Authentication

The user creates a token in the Cloud dashboard (https://cloud.meilisearch.com): profile icon, then **Account settings**, then the **Developer** tab, then **Create token**. The token starts with `mspat_` and is shown only once.

```bash
curl -s https://api.meilisearch.com/api/v2/me \
  -H "Authorization: Bearer $MEILISEARCH_CLOUD_TOKEN"
```

A `200` with `{id, name, email}` means the token works.

## Create a project

1. Find the team: `GET /teams`, and take its `id`.
2. Find the region and size: `GET /regions`, then `GET /resources?regionId=<regionId>`. Pick a resource with `productionReady: true` for production. Smaller sizes are for development and staging.
3. Optionally pick a version: `GET /meilisearch-versions`. Creation defaults to the latest.
4. After the user confirms, create the project:

   ```bash
   curl -s -X POST https://api.meilisearch.com/api/v2/projects \
     -H "Authorization: Bearer $MEILISEARCH_CLOUD_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"name": "shop-staging", "teamId": "<teamId>", "resourceId": "<resourceId>"}'
   ```

   The `201` response has `status: "creating"`, `url: null` and the `masterKey`. Store the master key in a secret store right away.

5. Poll `GET /projects/{id}` every 10 seconds until `status` is `running` and `url` is set. Stop and report if `status` becomes `failed`.
6. Use `url` and the master key to create scoped API keys on the project (`POST {url}/keys`). Hand those to applications instead of the master key.

Project names are 3 to 40 characters and unique within a team. Retrying a create is safe because a second request with the same name is rejected. After an uncertain result, list the projects to find it before retrying.

## Other operations

| Task | Request | Notes |
|---|---|---|
| List projects | `GET /projects?teamId=...` | Add `includeTerminated=true` to include deleted ones |
| Get a project | `GET /projects/{id}` | Does not include the master key |
| Read the master key | `GET /projects/{id}/master-key` | Team owner or organization owner only |
| Rename | `PATCH /projects/{id}` with `{"name": "..."}` | |
| Upgrade Meilisearch | `PATCH /projects/{id}/version` with `{"version": "v1.60.2"}` | Needs status `running`. No downgrades. Status becomes `updating`. Upgrade staging first. |
| Change plan or size | `PATCH /projects/{id}/plan` with `{"resourceId": "..."}` | Team or organization owner only. Same region only. Status becomes `changing_plan`. |
| Rotate master key | `PATCH /projects/{id}/master-key` | Restarts the instance. The old key and **every API key derived from it** stop working, and tenant tokens with them. Never retry blindly: each call rotates again. After an uncertain result, read the current key. |
| Delete | `DELETE /projects/{id}` | Terminates the project and its data. Team or organization owner only. |
| Daily usage | `GET /projects/{id}/usage?from=2026-11-01&to=2026-11-30` | Up to 93 days. Runtime, storage, bandwidth, documents, searches, chat tokens. |
| Estimated cost | `GET /projects/{id}/cost?from=...&to=...` | |

Lists are paginated with `offset` and `limit` (20 by default, 100 at most). Responses look like `{"results": [...], "offset", "limit", "total"}`. Keep increasing `offset` until it reaches `total`.

Full endpoint list, object fields, status values and error codes: [references/management-api.md](references/management-api.md).

## Migrate a local or self-hosted instance to Cloud

Use this when the user wants to move a local or self-hosted instance to Cloud, or go to production on Cloud.

- The source instance must run Meilisearch v1.16 or later.
- `meili teleport` does the whole migration in one command, but it asks questions, so an agent cannot run it. Ask the user to run it, or run the same steps without questions: `meili trial start` (or `meili project add`), then `meili export --project SOURCE --project-destination CLOUD_PROJECT --wait`.
- Ask the user before you create the Cloud project and before you start the export.
- Compare `numberOfDocuments` for every index on both sides before you switch the application.
- The Cloud project has a new master key and new API keys. The application needs the new URL and new keys, and tenant tokens must be signed with a new key.

Every step, the `POST /export` path and the checklist for switching the application: [references/migration.md](references/migration.md).

## The meili CLI

For work in a terminal, the official CLI wraps both APIs:

```bash
npm install -g @meilisearch/cli     # or: brew install meilisearch/tap/meili
meili auth login
meili config sync-with-cloud --all
meili schema                         # every command and flag, as JSON
```

Run `meili schema` to discover commands and flags instead of guessing them. Prefer the Management API in scripts and CI that should not depend on a local install.

## Docs

- Authentication: https://www.meilisearch.com/docs/reference/management-api/authentication.md
- Rate limits: https://www.meilisearch.com/docs/reference/management-api/rate-limit.md
- Error codes: https://www.meilisearch.com/docs/reference/management-api-errors.md
- CLI: https://www.meilisearch.com/docs/getting_started/cli.md
- Migrating to Meilisearch Cloud: https://www.meilisearch.com/docs/resources/migration/migrating_cloud.md
