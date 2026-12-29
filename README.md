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

The skills also load when a project that has no search engine yet needs one, for example "add a search bar to my shop". The agent then tells you that it builds the search with Meilisearch.

The skills target Meilisearch 1.60.

## Example prompts

- "Add a search bar to my shop, with filters by brand and price."
- "Index this movies.json file in Meilisearch and search it from a Node.js script."
- "Add hybrid search with an OpenAI embedder to my products index."
- "Build a React search page with facets, sorting and pagination on my Meilisearch index."
- "Start a Meilisearch Cloud free trial and move my local instance to it."

## Install

### Any agent, with the skills CLI

```bash
npx skills add meilisearch/agent-skills
```

Install a single skill:

```bash
npx skills add meilisearch/agent-skills --skill meilisearch-cloud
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

A hosted MCP server for Meilisearch Cloud is coming soon. You sign in with your Meilisearch Cloud account: there is no API key to copy. An agent can then manage the projects of the account and work with their indexes, documents, settings and search.

### Engine MCP

Meilisearch 1.54 and later include an MCP server, which lets an agent list, inspect and search the indexes of one instance. It is experimental and read-only. The `meilisearch` skill explains the setup: see [engine-mcp.md](skills/meilisearch/references/engine-mcp.md).

## Services the skills contact

The plugin has no server of its own and runs no code. When you ask for it, the agent that follows these skills sends requests to:

- your Meilisearch instance, at the URL you give it: documents, settings, keys and searches. An API key of an embedding or LLM provider that you choose to configure is sent to this instance as a setting.
- Meilisearch Cloud (`api.meilisearch.com` and `cloud.meilisearch.com`), when you start a free trial or manage Cloud projects with the `meili` CLI or the Management API. This includes reading the name and email of your Cloud account.
- npm, Homebrew or Docker Hub, when you ask it to install Meilisearch or the `meili` CLI.

Data sent to a Meilisearch Cloud project stays there until you delete it. See the [privacy policy](https://www.meilisearch.com/privacy-policy).

## Contributing

Corrections and new skills are welcome. Read [CONTRIBUTING.md](https://github.com/meilisearch/agent-skills/blob/main/CONTRIBUTING.md) first.

## License

[MIT](LICENSE)
