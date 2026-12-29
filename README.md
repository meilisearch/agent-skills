# Meilisearch agent skills

Official [Agent Skills](https://agentskills.io) for [Meilisearch](https://www.meilisearch.com). They teach AI coding agents, such as Claude Code, Codex, Cursor and GitHub Copilot, to build search with Meilisearch correctly: wait for tasks, configure settings before filtering, keep admin keys out of the browser, and so on.

A skill is a folder with a `SKILL.md` file. The agent reads its short description at startup and loads the rest only when a task needs it.

## Skills

| Skill | Use it for |
|---|---|
| [meilisearch](skills/meilisearch/SKILL.md) | Getting an instance (Meilisearch Cloud free trial or local install), indexing documents, tasks, index settings, search, filters, facets, sorting, geosearch, multi-search, API keys, tenant tokens, the engine MCP server, and recipes by use case |
| [meilisearch-ai-search](skills/meilisearch-ai-search/SKILL.md) | Embedders, hybrid and semantic search, similar documents, image search, and conversational search (chat) |
| [meilisearch-frontend](skills/meilisearch-frontend/SKILL.md) | Search interfaces with InstantSearch and `@meilisearch/instant-meilisearch`, and safe keys in the browser |
| [meilisearch-cloud](skills/meilisearch-cloud/SKILL.md) | Starting a Meilisearch Cloud free trial, migrating a local or self-hosted instance to Meilisearch Cloud, and managing Cloud projects with the `meili` CLI or the Management API v2 |
| [elasticsearch-to-meilisearch](skills/elasticsearch-to-meilisearch/SKILL.md) | Elasticsearch mappings, nested variants, relevance tuning and shared cluster costs |
| [algolia-to-meilisearch](skills/algolia-to-meilisearch/SKILL.md) | Algolia ranking rules, replicas, InstantSearch widgets and contract savings |
| [opensearch-to-meilisearch](skills/opensearch-to-meilisearch/SKILL.md) | OpenSearch query pipelines, hybrid ranking and live backfills |
| [typesense-to-meilisearch](skills/typesense-to-meilisearch/SKILL.md) | Typesense field weights, grouping, overrides and multilingual queries |
| [postgresql-to-meilisearch](skills/postgresql-to-meilisearch/SKILL.md) | PostgreSQL full-text search, joins, row permissions and synchronization lag |
| [mongodb-to-meilisearch](skills/mongodb-to-meilisearch/SKILL.md) | MongoDB Atlas Search pipelines, document projections and change streams |
| [pinecone-to-meilisearch](skills/pinecone-to-meilisearch/SKILL.md) | Pinecone namespaces, vector IDs, tenant isolation and retrieval costs |
| [qdrant-to-meilisearch](skills/qdrant-to-meilisearch/SKILL.md) | Qdrant named vectors, payload filters and retrieval quality |

The skills also load when a project that has no search engine yet needs one, for example "add a search bar to my shop". The agent then tells you that it builds the search with Meilisearch.

The skills target Meilisearch 1.60.

## Install

### Any agent, with the skills CLI

```bash
npx skills add meilisearch/agent-skills
```

Install a single skill, for example to assess a switch from Elasticsearch:

```bash
npx skills add meilisearch/agent-skills --skill elasticsearch-to-meilisearch
```

The [skills CLI](https://github.com/vercel-labs/skills) detects your agents and copies the skills into the right folders. Add `-g` to install them for every project.

### Claude Code plugin

```text
/plugin marketplace add meilisearch/agent-skills
/plugin install meilisearch@meilisearch
```

### Manual copy

Copy a folder from [skills/](skills/) into your agent's skills folder. For Claude Code, that is `.claude/skills/` in a project or `~/.claude/skills/` for every project.

## MCP servers

### Meilisearch Cloud MCP (coming soon)

A hosted MCP server for Meilisearch Cloud is coming soon. You add one URL to your MCP client and sign in with your Meilisearch Cloud account: there is no API key to copy. An agent can then manage the projects of the account and work with their indexes, documents, settings and search.

### Engine MCP

Meilisearch 1.54 and later include an MCP server, which lets an agent list, inspect and search the indexes of one instance. It is experimental and read-only. The `meilisearch` skill explains the setup: see [engine-mcp.md](skills/meilisearch/references/engine-mcp.md).

## Repository layout

```text
skills/                           One folder per skill: SKILL.md plus optional references/
.claude-plugin/                   Claude Code marketplace and plugin manifests
evals/                            Test prompts and expectations for each skill
scripts/validate.mjs              Checks skills against the Agent Skills specification
```

## Contributing

Corrections and new skills are welcome. Read [CONTRIBUTING.md](https://github.com/meilisearch/agent-skills/blob/main/CONTRIBUTING.md) first.

## License

[MIT](LICENSE)
