# Connecting AI agents through MCP

Meilisearch 1.54 and later has a built-in MCP (Model Context Protocol) server. An AI agent can use it to list indexes, inspect them and search them.

## What it offers

- Endpoint: `POST /mcp` on the instance, for example `https://<your-host>/mcp`. On Meilisearch Cloud, use the project URL.
- Transport: HTTP. Authentication: `Authorization: Bearer <api key>`. There is no OAuth.
- It is experimental: enable the `mcpRoute` experimental feature first.
- It exposes four **read-only** tools:

| Tool | Needs action |
|---|---|
| `listIndexes` | `indexes.get` |
| `describeIndex` | `documents.get` |
| `searchInIndexes` | `search` |
| `facetSearch` | `search` |

It cannot create or delete indexes, add documents, change settings, manage keys or read tasks. For those, use the REST API, an SDK, or the `meili` CLI.

## Setup

1. Enable the feature with an admin key:

   ```bash
   curl -X PATCH "$MEILISEARCH_URL/experimental-features" \
     -H "Authorization: Bearer $MEILISEARCH_ADMIN_KEY" \
     -H "Content-Type: application/json" \
     --data '{"mcpRoute": true}'
   ```

   On Meilisearch Cloud, experimental features are turned on per project in the project settings.

2. Create a dedicated key for the agent, limited to the indexes it may see:

   ```json
   POST /keys
   { "name": "AI agent (MCP)", "actions": ["indexes.get", "documents.get", "search"], "indexes": ["*"], "expiresAt": null }
   ```

   Do not give the agent the master key or an admin key.

3. Register the server in the agent. Claude Code:

   ```bash
   claude mcp add --transport http meilisearch https://<your-host>/mcp \
     --header "Authorization: Bearer <agent key>"
   ```

   Claude Code users can also install the `meilisearch-engine-mcp` plugin from this repository, which reads `MEILISEARCH_URL` and `MEILISEARCH_API_KEY` from the environment.

   Other clients: any MCP client that supports HTTP servers and custom headers works with the same URL and header.

## Troubleshooting

- `404` on `/mcp`: the instance is older than 1.54, or `mcpRoute` is not enabled.
- `401` or `403`: the key is wrong or lacks one of the actions in the table above.
- The client must support MCP protocol version `2026-07-28`.

## The older `meilisearch-mcp` Python package

The `meilisearch-mcp` package on PyPI is deprecated and no longer maintained. Use the built-in server above for new setups.

## Docs

- MCP integration: https://www.meilisearch.com/docs/getting_started/integrations/mcp.md
- Experimental features: https://www.meilisearch.com/docs/capabilities/platform/management/experimental_features.md
