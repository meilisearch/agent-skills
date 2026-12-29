# Migrate a local or self-hosted instance to Meilisearch Cloud

## Contents

- Requirements
- Rules
- Choose a path
- Path 1: `meili teleport`
- Path 2: scripted CLI
- Path 3: `POST /export`
- Verify before you switch
- Switch the application
- Docs

## Requirements

- The source is an instance that you run yourself: local on your machine, or self-hosted on a server. It runs Meilisearch v1.16 or later. Check with `GET /version` or `meili info`.
- If the source has a master key, you need that master key or an API key with the `export` action. The Default Admin API Key works.
- The source sends the data itself, so it must be able to reach the Cloud project URL.
- No Cloud account is needed. `meili teleport` and `meili trial start` create one.

## Rules

1. **Ask the user before you create the Cloud project and before you start the export.** A project on a paid plan costs money. An export writes documents and settings to the destination.
2. **Never retry an export without reading its task.** Every request enqueues a new export and sends the documents and settings again.
3. **Keep the source running and the application on it** until the checks in "Verify before you switch" pass.
4. **The export sends documents and settings only.** The Cloud project has a new master key and new API keys. The application must change its URL and its keys.
5. **The export copies the data once.** It does not keep the two instances in sync. Pause writes during the migration, or run the indexing job again on Cloud after the switch.
6. Never print a master key or an API key in full. The CLI keeps keys in its config file.

## Choose a path

| Situation | Path |
|---|---|
| A person at a terminal | `meili teleport`. One interactive command. |
| An AI agent, a script or CI | Scripted CLI. The same steps, without questions. |
| The CLI cannot be installed | `POST /export` on the source instance. |

## Path 1: `meili teleport`

`meili teleport` asks questions and refuses to run without a terminal. An agent cannot run it. Ask the user to run it, or use path 2.

```bash
meili teleport
```

The command asks for the source instance, checks that the key can export, logs in to Cloud in the browser, creates the Cloud project, adds it to the CLI config file, sends the data and waits until Cloud has indexed it. It creates a free trial project when the account has not used its free trial. Otherwise the user chooses a plan, and paid plans need a payment method.

Then go to "Verify before you switch".

## Path 2: scripted CLI

Install the CLI first: `npm install -g @meilisearch/cli` (Node.js 22 or later) or `brew install meilisearch/tap/meili`.

**1. Add the source to the CLI config file.** `-` reads the key from stdin, so it stays out of the shell history.

```bash
printf '%s' "$MEILISEARCH_ADMIN_KEY" | meili config set --project self-hosted \
  --project-url "$MEILISEARCH_URL" --project-api-key -
meili health --project self-hosted
```

**2. Create the Cloud project.** On an account that has not used its free trial:

```bash
meili trial start
```

The command prints one JSON object. Its `configProject` field is the name of the new project in the config file. Use it as `CLOUD_PROJECT` below. The user approves the login in the browser. An account gets one free trial.

When the trial is already used, create a project on a paid plan. Show the plan and its price to the user and wait for a yes. `meili team list` and `meili resource list` return the IDs.

```bash
meili auth login
meili project add --name cloud --team-id TEAM_ID --resource-id RESOURCE_ID --sync-config --wait
```

**3. Send the data.**

```bash
meili export --project self-hosted --project-destination CLOUD_PROJECT --wait
```

`--wait` follows the export task for 10 minutes by default. For a large instance, raise it with `--timeout 60m`, or read the task later with `meili task view --project self-hosted --id TASK_UID`. A timeout does not stop the export. Do not start a second one.

**4. Wait until Cloud has indexed everything.** Run this command again until it lists no task:

```bash
meili task list --project CLOUD_PROJECT --statuses enqueued,processing
```

Then check that no task failed:

```bash
meili task list --project CLOUD_PROJECT --statuses failed
```

## Path 3: `POST /export`

Create the Cloud project first, in the [Cloud dashboard](https://cloud.meilisearch.com) or with the Management API (see `SKILL.md`). Note its URL and an API key from the project overview. Use the Default Admin API Key, not a search key.

Send the request to the **source** instance. `url` and `apiKey` describe the **destination**.

```bash
curl -X POST "$MEILISEARCH_URL/export" \
  -H "Authorization: Bearer $MEILISEARCH_ADMIN_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<EOF
{
  "url": "$MEILISEARCH_CLOUD_URL",
  "apiKey": "$MEILISEARCH_CLOUD_API_KEY",
  "indexes": { "*": { "overrideSettings": true } }
}
EOF
```

| Field | Required | Meaning |
|---|---|---|
| `url` | Yes | URL of the destination instance |
| `apiKey` | No | API key of the destination instance |
| `indexes` | No | Index patterns to export. Each value takes `filter` (export only matching documents) and `overrideSettings` (replace the settings of the destination index, default `false`). |
| `payloadSize` | No | Maximum size of one request sent to the destination, for example `24MiB` |

The response is `202` with a task. Poll `GET /tasks/{taskUid}` on the source until `status` is `succeeded` or `failed`. Then poll `GET /tasks?statuses=enqueued,processing` on the Cloud project until `results` is empty.

## Verify before you switch

1. Compare `numberOfDocuments` for every index on both sides. Use `GET /stats`, or:

   ```bash
   meili stats --project self-hosted --json
   meili stats --project CLOUD_PROJECT --json
   ```

2. Compare the settings of the main indexes: `meili settings view --project CLOUD_PROJECT --index INDEX`.
3. Run a few real searches from the application on the Cloud project.

If a number differs, read the failed tasks on both sides before you export again.

## Switch the application

The keys of the self-hosted instance do not work on Cloud. An application that keeps them gets `403` with the code `invalid_api_key`.

1. **Get the new URL.** `meili config list` prints the URL of each project, with keys masked.
2. **Create the application keys on Cloud.** List the custom keys of the source (`GET /keys`) and create each one again on Cloud with the same `actions` and `indexes`. Do not give the master key to the application.

   ```bash
   meili key add --project CLOUD_PROJECT --name "Storefront search" \
     --actions search --indexes products --expires-at null
   ```

   The command prints the new key. Write it to the secret store or the `.env` file of the application. Do not show it in the conversation.
3. **Update the configuration everywhere**: `MEILISEARCH_URL` and every key variable, in the back end, the front-end build, CI and scheduled jobs.
4. **Update tenant tokens.** A tenant token is signed with its parent key. Give the back end the new key and its new `uid`. Tokens signed with an old key are rejected, so the front end must fetch a new token.
5. **Deploy, then search from the application.** Send new writes to Cloud only.
6. **Ask the user before you stop or delete the old instance.** Keep it until the application has run on Cloud without errors.

## Docs

- Migrating to Meilisearch Cloud: https://www.meilisearch.com/docs/resources/migration/migrating_cloud.md
- Export API: https://www.meilisearch.com/docs/reference/api/export/export-to-a-remote-meilisearch.md
- CLI quick start: https://www.meilisearch.com/docs/getting_started/cli.md
