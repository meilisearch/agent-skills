# Connecting AI agents through the engine MCP server

Meilisearch 1.54 and later has an MCP (Model Context Protocol) server built into the engine. It runs inside one instance and sees only that instance. An AI agent can use it to list indexes, inspect them and search them.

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

3. Register the server in the agent as an HTTP MCP server, with the URL `https://<your-host>/mcp` and the header `Authorization: Bearer <agent key>`. Any MCP client that supports HTTP servers and custom headers works. Follow the documentation of the client for the exact command or configuration file.

## Troubleshooting

- `404` on `/mcp`: the instance is older than 1.54, or `mcpRoute` is not enabled.
- `401` or `403`: the key is wrong or lacks one of the actions in the table above.
- The client must support MCP protocol version `2026-07-28`.

## The older `meilisearch-mcp` Python package

The `meilisearch-mcp` package on PyPI is deprecated and no longer maintained. Use the engine MCP server above for new setups.

## Docs

- MCP integration: https://www.meilisearch.com/docs/getting_started/integrations/mcp.md
- Experimental features: https://www.meilisearch.com/docs/capabilities/platform/management/experimental_features.md
