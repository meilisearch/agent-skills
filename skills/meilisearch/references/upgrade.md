# Upgrade Meilisearch

## Contents

- Rules
- Meilisearch Cloud
- Self-hosted instance: upgrade with `--upgrade-db`
- Roll back
- When `--upgrade-db` cannot upgrade the database
- Docs

## Rules

1. **A database works only with the Meilisearch version that created it.** A new binary needs an upgrade step to start on an old database. Do not change the binary or the Docker image tag alone.
2. **Ask the user before you upgrade an instance that applications use.** A self-hosted instance stops while you replace the binary. A Meilisearch Cloud project is down for a few seconds.
3. **Make a backup first on a self-hosted instance.** The database upgrade is not atomic. In rare cases it fails and corrupts the database.
4. **Read the release notes when the upgrade skips versions.** The code of the application can need changes. See "Docs".
5. **Check the result.** Call `GET /version`, then run a search.

## Meilisearch Cloud

Meilisearch Cloud does the upgrade. The user starts it in the project settings, or the agent starts it with `PATCH /projects/{id}/version` (see the `meilisearch-cloud` skill).

- Expect a short downtime, typically a few seconds. Search and indexing both pause.
- The project status is `updating` until the upgrade ends. Meilisearch Cloud then sends an email.
- Meilisearch Cloud offers the two most recent versions. A downgrade is not possible.
- An upgrade without downtime needs replication, on an Enterprise plan.

## Self-hosted instance: upgrade with `--upgrade-db`

The `--upgrade-db` option exists since Meilisearch v1.51. When the new version is older than v1.51, use `--experimental-dumpless-upgrade` in its place.

**1. Create a snapshot** and wait until its task has succeeded:

```bash
curl -s -X POST "$MEILISEARCH_URL/snapshots" \
  -H "Authorization: Bearer $MEILISEARCH_ADMIN_KEY"
```

**2. Stop the instance.**

**3. Install the new version.** Download the new binary, or change the Docker image tag.

**4. Start Meilisearch with `--upgrade-db`**, and with the same options as before:

```bash
./meilisearch --upgrade-db
```

With Docker, add the binary name and the option at the end of the `docker run` command:

```bash
docker run -d --rm --name meilisearch -p 7700:7700 \
  -e MEILI_MASTER_KEY="$MEILI_MASTER_KEY" \
  -v $(pwd)/meili_data:/meili_data \
  getmeili/meilisearch:v1.60 \
  meilisearch --upgrade-db
```

**5. Follow the upgrade task.** Meilisearch creates an `upgradeDatabase` task when it starts:

```bash
curl -s "$MEILISEARCH_URL/tasks?types=upgradeDatabase" \
  -H "Authorization: Bearer $MEILISEARCH_ADMIN_KEY"
```

Searches work while the task runs. New tasks wait until it ends.

## Roll back

When the upgrade task fails or takes too long, cancel it with `POST /tasks/cancel?uids=<taskUid>`. The cancellation rolls the database back to its state before the upgrade.

1. Cancel the `upgradeDatabase` task.
2. When the task had already failed, first start Meilisearch again with the binary of the new version.
3. Wait until Meilisearch has processed the cancellation.
4. Put the binary of the previous version back, and start it.

When the new version is v1.14 or older, the cancellation does not roll back. Start the instance again from the snapshot of step 1.

## When `--upgrade-db` cannot upgrade the database

Meilisearch cannot upgrade a database created with a version older than v1.12 this way. It does not start, and the error says that the database version is too old. Use a dump:

1. Install again the version that created the database, and start it.
2. Create a dump with `POST /dumps` and wait until its task has succeeded.
3. Stop the instance. Move the database folder (`data.ms`) to a backup location.
4. Start the new version with `--import-dump <path to the dump>`.

A dump import indexes every document again, so it is much slower than `--upgrade-db`. The docs have the commands for each step.

## Docs

- Update Meilisearch: https://www.meilisearch.com/docs/resources/migration/updating.md
- Snapshots: https://www.meilisearch.com/docs/resources/self_hosting/data_backup/snapshots.md
- Dumps: https://www.meilisearch.com/docs/resources/self_hosting/data_backup/dumps.md
- Version management on Meilisearch Cloud: https://www.meilisearch.com/docs/capabilities/platform/infrastructure/version_management.md
- Release notes: https://github.com/meilisearch/meilisearch/releases
