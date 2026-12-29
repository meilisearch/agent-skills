# API keys, tenant tokens and multi-tenancy

## Contents

- Master key
- Default keys
- Creating keys
- Where each key belongs
- Tenant tokens
- Multi-tenancy patterns

## Master key

- Set it with `--master-key` or `MEILI_MASTER_KEY` on self-hosted instances. It must be at least 16 bytes.
- In the `production` environment a master key is mandatory. In `development` it is optional, and without one every route is open.
- The master key protects every route except `GET /health`. Use it only to manage API keys. Applications should use API keys instead.
- On Meilisearch Cloud the master key is managed by Cloud (see the `meilisearch-cloud` skill).

## Default keys

When a master key is set, Meilisearch creates these keys. List them with `GET /keys` and the master key:

| Name | Actions | Use |
|---|---|---|
| Default Search API Key | `search` | Front ends and public search |
| Default Admin API Key | `*` | Back ends that index and configure |
| Default Read-Only Admin API Key | read-only (`*.get`, `keys.get`) | Monitoring and dashboards |
| Default Chat API Key | `search`, `chatCompletions` | Conversational search |

Each key has a `uid` (its identifier) and a `key` (the secret sent in `Authorization: Bearer`).

## Creating keys

```json
POST /keys
{
  "name": "Storefront search",
  "description": "Search only, products index",
  "actions": ["search"],
  "indexes": ["products"],
  "expiresAt": null
}
```

- `actions`, `indexes` and `expiresAt` are required. `expiresAt` is an RFC 3339 date or `null`.
- `indexes` accepts `*` and prefixes such as `products_*`.
- Common actions: `search`, `documents.add`, `documents.get`, `documents.delete`, `indexes.create`, `indexes.get`, `indexes.update`, `indexes.delete`, `settings.get`, `settings.update`, `tasks.get`, `stats.get`, `keys.get`. Wildcards work only at the end, for example `documents.*` or `*`.
- Set your own `uid` (a UUID v4) to make the request safe to retry.
- Grant the smallest set of actions and indexes the consumer needs.

## Where each key belongs

| Consumer | Key |
|---|---|
| Browser, mobile app, public widget | A key with only `search`, limited to the needed indexes, or a tenant token |
| Back end that indexes data | An admin key or a custom key with `documents.*`, `settings.*` and `tasks.get` |
| CI, scripts, migrations | A custom key scoped to the indexes involved |
| AI agent through the engine MCP server | A key with `indexes.get`, `documents.get` and `search` (see [engine-mcp.md](engine-mcp.md)) |

Keep keys in environment variables or a secret manager. Never commit them, log them or print them in full.

## Tenant tokens

A tenant token is a short-lived JWT that a back end signs with a search key. It adds filters the user cannot remove, so one index can serve many users or customers.

Payload:

- `apiKeyUid`: the `uid` of the parent key. The parent key must have the `search` action. The token inherits its indexes.
- `searchRules`: an object whose keys are index names, `*` or prefixes such as `orders_*`. Each value is `{}` (full access) or `{"filter": "..."}`.
- `exp`: a UNIX timestamp, or `null`. It cannot outlive the parent key.

The token stops working if its parent key expires or is deleted. It is signed with the parent key's value using HS256 (HS384 and HS512 also work).

JavaScript, on the server (it refuses to run in a browser):

```js
import { generateTenantToken } from "meilisearch/token";

const token = await generateTenantToken({
  apiKey: process.env.MEILISEARCH_SEARCH_KEY,        // the parent key's secret
  apiKeyUid: process.env.MEILISEARCH_SEARCH_KEY_UID, // the parent key's uid
  searchRules: { orders: { filter: `customer_id = ${JSON.stringify(customerId)}` } },
  expiresAt: new Date(Date.now() + 60 * 60 * 1000), // 1 hour
});
```

Python:

```python
import json
from datetime import datetime, timedelta, timezone

token = client.generate_tenant_token(
    api_key_uid=search_key_uid,
    search_rules={"orders": {"filter": f"customer_id = {json.dumps(customer_id)}"}},
    expires_at=datetime.now(timezone.utc) + timedelta(hours=1),
    api_key=search_key,
)
```

The front end sends the token as its API key. Return it from an authenticated endpoint and fetch a new one before `exp`.

The attribute used in the filter (`customer_id` above) must be in `filterableAttributes`, or every search with the token fails.

## Multi-tenancy patterns

| Pattern | When |
|---|---|
| One shared index, tenant field plus tenant tokens | Many tenants with the same schema. The simplest to run. |
| One index per tenant (`orders_acme`, `orders_globex`) plus keys or tokens scoped to that index | Few large tenants, different settings per tenant, or a requirement for physical separation |

## Docs

- Basic security: https://www.meilisearch.com/docs/resources/self_hosting/security/basic_security.md
- Create an API key: https://www.meilisearch.com/docs/reference/api/keys/create-api-key.md
- Tenant token payload: https://www.meilisearch.com/docs/capabilities/security/advanced/tenant_token_payload.md
