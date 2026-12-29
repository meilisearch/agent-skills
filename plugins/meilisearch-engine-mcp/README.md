# meilisearch-engine-mcp plugin for Claude Code

This plugin connects Claude Code to the MCP server built into Meilisearch 1.54 and later. Claude can then list your indexes, inspect them and search them. The server is read-only: it cannot change documents, settings or keys.

This server works with one instance. A hosted MCP server for Meilisearch Cloud, which signs you in with your Cloud account and manages all the projects of the account, is coming soon.

## Before installing

1. Enable the `mcpRoute` experimental feature on your instance:

   ```bash
   curl -X PATCH "$MEILISEARCH_URL/experimental-features" \
     -H "Authorization: Bearer $MEILISEARCH_ADMIN_KEY" \
     -H "Content-Type: application/json" \
     --data '{"mcpRoute": true}'
   ```

   On Meilisearch Cloud, turn it on in the project settings.

2. Create a key for the agent with only the actions it needs:

   ```bash
   curl -X POST "$MEILISEARCH_URL/keys" \
     -H "Authorization: Bearer $MEILISEARCH_ADMIN_KEY" \
     -H "Content-Type: application/json" \
     --data '{"name": "Claude Code (MCP)", "actions": ["indexes.get", "documents.get", "search"], "indexes": ["*"], "expiresAt": null}'
   ```

3. Export these variables in the shell that starts Claude Code:

   | Variable | Value |
   |---|---|
   | `MEILISEARCH_URL` | Your instance URL, without a trailing slash. Defaults to `http://localhost:7700`. |
   | `MEILISEARCH_API_KEY` | The `key` value returned in step 2 |

## Install

```text
/plugin marketplace add meilisearch/agent-skills
/plugin install meilisearch-engine-mcp@meilisearch
```

Run `/mcp` to check that the `meilisearch` server is connected.

## Without the plugin

```bash
claude mcp add --transport http meilisearch "$MEILISEARCH_URL/mcp" \
  --header "Authorization: Bearer $MEILISEARCH_API_KEY"
```

More details: https://www.meilisearch.com/docs/getting_started/integrations/mcp
