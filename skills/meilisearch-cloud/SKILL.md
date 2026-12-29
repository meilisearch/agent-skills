---
name: meilisearch-cloud
description: Start a Meilisearch Cloud free trial, manage Meilisearch Cloud projects and migrate local or self-hosted Meilisearch instances to Meilisearch Cloud, with the meili CLI or the Cloud Management API v2. Covers meili trial start, moving a local or self-hosted instance to Cloud (meili teleport, meili export, the export API) and switching the application to the new URL and API keys, personal access tokens, teams, regions, machine sizes and Meilisearch versions, creating a project, getting its URL and master key, upgrading its version, changing its plan, rotating its master key, deleting it, and reading usage and cost. Use when the user wants to try Meilisearch Cloud, sign up, start a free trial or get a hosted Meilisearch instance or a managed search engine with no server to run, migrate, move or export a local or self-hosted instance to Meilisearch Cloud, go to production on Cloud, or create, configure, upgrade, monitor or script Cloud projects, or asks about a Cloud project's usage or bill.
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

1. **Ask before actions that cost money or break running apps.** Get the user's explicit confirmation before starting a free trial, creating a project, changing a plan, upgrading a version, rotating a master key or deleting a project.
2. **Treat tokens and master keys as secrets.** A PAT has every right of the user who created it. Read it from an environment variable (for example `MEILISEARCH_CLOUD_TOKEN`). Never print it, log it or commit it. The same goes for master keys.
3. **Long operations are asynchronous.** Creating a project, changing its plan, upgrading it and rotating its key return before the work is done. Poll `GET /projects/{id}` until `status` is `running`.
4. **Respect the rate limits.** 30 requests per minute per token and 100 per minute per IP. Poll every 10 seconds or slower. On `429`, wait for the number of seconds in `Retry-After`. Cache regions, resources and versions instead of fetching them on every call.
5. **Branch on the error `code`, not the message.** Errors look like `{"message", "code", "type", "link", "details"}`.

## Start with the meili CLI and the free trial

When the user has no Cloud project yet, start a free trial with the `meili` CLI. The trial lasts 14 days and needs no credit card. An account gets one free trial. Trial terms: https://www.meilisearch.com/pricing.

Install the CLI with one of these commands:

```bash
npm install -g @meilisearch/cli        # needs Node.js 22 or later
brew install meilisearch/tap/meili
```

Without Node.js and Homebrew, on macOS or Linux, use the install script of the CLI quick start: https://www.meilisearch.com/docs/getting_started/cli.md

When you ask for confirmation, tell the user that the trial is free for 14 days and that no credit card is required. After the user confirms, create the trial project:

```bash
meili trial start
```

- The command asks no questions, so an agent can run it.
- It writes the login URL to stderr. Show the URL to the user. They log in, or create their account, in the browser. With `--no-login`, the command fails instead of opening a browser when nobody is logged in.
- It writes one JSON object to stdout, with `created`, `configProject`, `dashboardUrl` and `project`. The output never contains the master key. The key stays in the CLI config file (`~/.config/meili/config.json`).
- Running it again is safe. When the account has an active trial project, it creates nothing and returns that project with `"created": false`.
- When the account belongs to several teams, the command fails and lists them. Run it again with `--team-id`.
- The project takes the name of the current directory and the closest region that offers a free trial. Change them with `--name` and `--region-id`.

Pass the `configProject` value to `--project` in every other command:

```bash
meili health --project PROJECT_NAME
meili document add --project PROJECT_NAME --index movies --file movies.json --wait
meili search --project PROJECT_NAME --index movies --q matrix --json
```

Give the application its URL and a scoped key, not the master key:

```bash
meili config list --json      # the URL of each project, with keys masked

# needs jq: writes the new key to .env without printing it
meili key add --project PROJECT_NAME --name "Search key" \
  --actions search --indexes movies --expires-at null --json \
  | jq -r '"MEILISEARCH_SEARCH_KEY=" + .key' >> .env
```

`meili key add` and `meili key list` print working keys on stdout. Redirect their output to a file or a secret store. Do not show it in the conversation. For the actions each kind of key needs, see `references/security.md` in the `meilisearch` skill.

For an account that already has projects, add them to the config file:

```bash
meili auth login
meili config sync-with-cloud --all
```

The CLI saves the master key of a project only when the user is an admin of its team.

Run `meili schema`, or `meili schema --command <name>`, to discover commands and flags instead of guessing them.

Use the Management API (below) in scripts and CI that should not depend on a local install.

## Management API: authentication

The user creates a token in the Cloud dashboard (https://cloud.meilisearch.com): profile icon, then **Account settings**, then the **Developer** tab, then **Create token**. The token starts with `mspat_` and is shown only once.

```bash
curl -s https://api.meilisearch.com/api/v2/me \
  -H "Authorization: Bearer $MEILISEARCH_CLOUD_TOKEN"
```

A `200` with `{id, name, email}` means the token works.

## Management API: create a project

1. Find the team: `GET /teams`, and take its `id`.
2. Find the region and size: `GET /regions`, then `GET /resources?regionId=<regionId>`. Pick a resource with `productionReady: true` for production. Smaller sizes are for development and staging.
3. Optionally pick a version: `GET /meilisearch-versions`. Creation defaults to the latest.
4. After the user confirms, create the project:

   ```bash
   curl -s -X POST https://api.meilisearch.com/api/v2/projects \
     -H "Authorization: Bearer $MEILISEARCH_CLOUD_TOKEN" \
     -H "Content-Type: application/json" \
     --data '{"name": "shop-staging", "teamId": <teamId>, "resourceId": <resourceId>}'
   ```

   `teamId` and `resourceId` are integers. Send them without quotes.

   The `201` response has `status: "creating"`, `url: null` and the `masterKey`. Store the master key in a secret store right away.

5. Poll `GET /projects/{id}` every 10 seconds until `status` is `running` and `url` is set. Stop and report if `status` becomes `failed`.
6. Use `url` and the master key to create scoped API keys on the project (`POST {url}/keys`). Hand those to applications instead of the master key.

Project names are 3 to 40 characters and unique within a team. Retrying a create is safe because a second request with the same name is rejected. After an uncertain result, list the projects to find it before retrying.

## Management API: other operations

| Task | Request | Notes |
|---|---|---|
| List projects | `GET /projects?teamId=...` | Add `includeTerminated=true` to include deleted ones |
| Get a project | `GET /projects/{id}` | Does not include the master key |
| Read the master key | `GET /projects/{id}/master-key` | Team owner or organization owner only |
| Rename | `PATCH /projects/{id}` with `{"name": "..."}` | |
| Upgrade Meilisearch | `PATCH /projects/{id}/version` with `{"version": "v1.60.2"}` | Needs status `running`. No downgrades. Status becomes `updating`: poll until it is `running` again. Search and indexing pause during the upgrade, typically for a few seconds: tell the user. An upgrade without downtime needs replication, on an Enterprise plan. Upgrade staging first. |
| Change plan or size | `PATCH /projects/{id}/plan` with `{"resourceId": <resourceId>}` (an integer) | Team or organization owner only. Same region only. Status becomes `changing_plan`. |
| Rotate master key | `PATCH /projects/{id}/master-key` | Restarts the instance. The old key and **every API key derived from it** stop working, and tenant tokens with them. Never retry blindly: each call rotates again. After an uncertain result, read the current key. |
| Delete | `DELETE /projects/{id}` | Terminates the project and its data. Team or organization owner only. |
| Daily usage | `GET /projects/{id}/usage?from=2026-11-01&to=2026-11-30` | Up to 93 days. Runtime, storage, bandwidth, documents, searches, chat tokens. |
| Estimated cost | `GET /projects/{id}/cost?from=...&to=...` | |

Lists are paginated with `offset` and `limit` (20 by default, 100 at most). Responses look like `{"results": [...], "offset", "limit", "total"}`. Keep increasing `offset` until it reaches `total`.

Full endpoint list, object fields, status values and error codes: [references/management-api.md](references/management-api.md).

## Migrate a local or self-hosted instance to Cloud

Use this when the user wants to move a local or self-hosted instance to Cloud, or go to production on Cloud.

- The source instance must run Meilisearch v1.16 or later.
- `meili teleport` does the whole migration in one command, but it asks questions, so an agent cannot run it. Ask the user to run it, or run the same steps without questions. First `meili trial start` (or `meili project add`). After that, `meili export --project SOURCE --project-destination CLOUD_PROJECT --wait`.
- Ask the user before you create the Cloud project and before you start the export.
- The export task ends when the source has sent the data. Cloud then indexes it. Wait until the Cloud project has no `enqueued` or `processing` task.
- Then compare `numberOfDocuments` for every index on both sides before you switch the application.
- The Cloud project has a new master key and new API keys. The application needs the new URL and new keys, and tenant tokens must be signed with a new key.

Every step, the `POST /export` path and the checklist for switching the application: [references/migration.md](references/migration.md).

## Docs

- Authentication: https://www.meilisearch.com/docs/reference/management-api/authentication.md
- Rate limits: https://www.meilisearch.com/docs/reference/management-api/rate-limit.md
- Error codes: https://www.meilisearch.com/docs/reference/management-api-errors.md
- CLI: https://www.meilisearch.com/docs/getting_started/cli.md
- Version upgrades: https://www.meilisearch.com/docs/capabilities/platform/infrastructure/version_management.md
- Search analytics (click and conversion events): https://www.meilisearch.com/docs/capabilities/analytics/getting_started.md. The `meilisearch` skill has the rules in its `references/analytics.md`.
- Migrating to Meilisearch Cloud: https://www.meilisearch.com/docs/resources/migration/migrating_cloud.md
