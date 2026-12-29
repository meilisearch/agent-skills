# Management API v2 reference

Base URL: `https://api.meilisearch.com/api/v2`. Every request sends `Authorization: Bearer <token>`. Field names are camelCase.

## Contents

- Tokens
- Endpoints
- Project object
- Status values
- Pagination
- Errors

## Tokens

- **Personal access token (PAT):** created in the dashboard under Account settings, Developer. It starts with `mspat_` and carries every right of its owner. It has no scopes.
- **OAuth2:** authorization code flow with PKCE, for apps acting for other users. Authorize at `https://cloud.meilisearch.com/oauth/authorize`, exchange and refresh at `https://api.meilisearch.com/oauth/token`, revoke at `https://api.meilisearch.com/oauth/revoke`. The `read` scope allows `GET` requests and the `write` scope allows the rest. Client credentials are obtained from Meilisearch support.

## Endpoints

| Method | Path | Purpose |
|---|---|---|
| `GET` | `/me` | Current user: `id`, `name`, `email` |
| `GET` | `/organizations` | List organizations |
| `GET`, `PATCH`, `DELETE` | `/organizations/{id}` | Get, rename, delete (only without active projects) |
| `GET`, `POST` | `/teams` | List teams (filter with `organizationId`), create a team (`name`, `organizationId`) |
| `GET`, `PATCH`, `DELETE` | `/teams/{id}` | Get, update (`name`, `ownerId`), delete |
| `GET`, `POST` | `/teams/{teamId}/members` | List members and pending invites, invite by `email` |
| `DELETE` | `/teams/{teamId}/members/{memberId}` | Remove a member |
| `GET` | `/regions` | Regions where projects can run |
| `GET` | `/resources` | Machine sizes and plans. Filters: `regionId`, `plan` |
| `GET` | `/meilisearch-versions` | Versions available for creation or upgrade |
| `GET` | `/projects` | List projects. Filters: `teamId`, `includeTerminated` |
| `POST` | `/projects` | Create: `name`, `teamId`, `resourceId` (required), `msVersion` (optional) |
| `GET` | `/projects/{id}` | Get a project, including terminated ones |
| `PATCH` | `/projects/{id}` | Rename (`name`) |
| `DELETE` | `/projects/{id}` | Terminate the project |
| `GET` | `/projects/{id}/master-key` | Read the master key (team or organization owner) |
| `PATCH` | `/projects/{id}/master-key` | Rotate the master key (restarts the instance) |
| `PATCH` | `/projects/{id}/plan` | Change resource: `resourceId` |
| `PATCH` | `/projects/{id}/version` | Upgrade: `version`, for example `v1.60.2` |
| `GET` | `/projects/{id}/usage` | Daily usage: `from`, `to` (`YYYY-MM-DD`, at most 93 days) |
| `GET` | `/projects/{id}/cost` | Estimated cost: `from`, `to` |
| `GET` | `/projects/{id}/addons` | List add-ons |
| `GET`, `PATCH`, `DELETE` | `/projects/{id}/addons/{key}` | Read, enable or configure, disable an add-on |

The OpenAPI file is the most precise source for request bodies and responses: https://www.meilisearch.com/docs/assets/cloud-assets/meilisearch-cloud-openapi.yaml

## Project object

| Field | Meaning |
|---|---|
| `id` | Project id used in Management API paths |
| `name` | Display name, 3 to 40 characters |
| `projectUid` | Identifier used in the project URL |
| `url` | Meilisearch endpoint of the project. `null` until DNS is ready |
| `masterKey` | Only in the create response and the master-key endpoints |
| `teamId`, `resourceId` | Owning team and machine size |
| `resource` | The resource object, with `plan` and `regionId` |
| `msVersion` | Meilisearch version |
| `status` | See below |
| `paused`, `readOnly` | Project flags |
| `createdAt`, `terminatedAt`, `freeTrialEndsAt` | Dates |

## Status values

| `status` | Meaning |
|---|---|
| `creating`, `waiting_for_end_of_dns_ttl`, `health_checking` | Being created. Keep polling. |
| `running` | Ready |
| `changing_plan` | Plan or size change in progress |
| `updating` | Version upgrade in progress |
| `restoring` | Restore in progress |
| `paused` | Paused |
| `failed`, `update_failed` | Stop polling and report the problem |

After a master key rotation, the status stays `running` while the instance restarts. Retry requests with the new key until they succeed.

## Pagination

Query parameters: `offset` (default 0) and `limit` (default 20, at most 100). Responses:

```json
{ "results": [], "offset": 0, "limit": 20, "total": 57 }
```

## Errors

```json
{ "message": "Project not found.", "code": "project_not_found", "type": "invalid_request", "link": "https://www.meilisearch.com/docs/reference/management-api-errors#project_not_found", "details": [] }
```

- `type` is `auth` (401), `invalid_request` (other 4xx) or `internal` (5xx).
- `details` lists field errors as `{field, code, message}`.

Codes worth handling:

| Code | HTTP | Meaning |
|---|---|---|
| `project_not_found` | 404 | Wrong id, or no access |
| `forbidden` | 403 | The user is not allowed to do this, for example not the team or organization owner |
| `validation_failed` | 422 | Invalid values. `details` names the field, for example a project name outside 3 to 40 characters |
| `project_create_name_exists` | 409 | A project with this name already exists |
| `project_limit_reached` | 403 | The account cannot create more projects |
| `project_not_running`, `project_cannot_be_updated` | 423 | Wait for `running` before this operation |
| `project_update_same_version` | 422 | The project already runs this version |
| `project_update_downgrade_not_allowed` | 422 | Versions cannot go down |
| `project_manual_update_disabled` | 423 | Upgrades are disabled for this project. The user must contact support |
| `project_master_key_rotation_unavailable` | 423 | The master key can be rotated only while the project is `running` or `failed` |
| `change_plan_resource_invalid` | 422 | The project cannot move to this resource, or already uses it |
| `change_plan_downgrade_not_allowed` | 422 | A resource-based project cannot move to a smaller resource |
| `change_plan_region_invalid` | 422 | Plan changes must stay in the same region |
| `project_billing_information_missing`, `project_payment_method_missing`, `project_billing_address_missing`, `user_not_verified` | 422 | The account needs billing details or a verified email in the dashboard |
| `user_not_entitled_to_free_trial` | 422 | The account cannot start a free trial now |
| `rate_limited` | 429 | Wait for `Retry-After` seconds |

Full list: https://www.meilisearch.com/docs/reference/management-api-errors.md
