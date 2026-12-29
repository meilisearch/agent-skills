# Changelog

## 0.1.0 (unreleased)

- First skills: `meilisearch`, `meilisearch-ai-search`, `meilisearch-frontend` and `meilisearch-cloud`, checked against Meilisearch 1.60.
- Claude Code marketplace with the `meilisearch` plugin (skills) and the `meilisearch-mcp` plugin (built-in MCP server).
- Evals for every skill and `npm run evals`, which runs them with and without the skills in isolated Claude Code sessions and grades the answers blind.
- `meilisearch-cloud`: guide to migrate a local or self-hosted instance to Meilisearch Cloud with `meili teleport`, the scripted CLI steps or `POST /export`, with the checks to run and the URL and key changes that follow.
- `meilisearch-cloud`: the free trial with `meili trial start` is now the default way to get a first Cloud project, with the three CLI installs, the first commands and how to give the application its URL and a scoped key.
- `meilisearch`: the workflow now starts with "Get an instance" and ends with "Go to production on Meilisearch Cloud". New reference to run Meilisearch locally (install script, Homebrew, Docker image pinned to `v1.60`) and to set the variables the examples read.
- `meilisearch`: new "What are you building?" table and a use-case reference with one recipe each for site and app search, e-commerce product search, media archive search, company knowledge search, AI retrieval (RAG) and multi-tenant SaaS search.
- The four descriptions now also match requests that do not name Meilisearch, in a project that has no search engine yet. `meilisearch` tells the agent to say that it uses Meilisearch, and to keep a search engine that is already in place. One new eval without the word "Meilisearch" for each skill.
- `meilisearch-ai-search` sends the agent to the RAG recipe of `meilisearch` when the application calls the LLM itself.
- `meilisearch`: scripts read the URL and an admin key from the environment also for a local test, and the admin key can be read without `jq`. `meilisearch-cloud`: the migration summary says to wait until Cloud has indexed the data.
- `meilisearch-ai-search`: three harder evals (a template change on a production index, several vectors per document, image search). An AI agent must ask the developer before it runs the evals.
- `meilisearch-ai-search`: new rule that binary quantization cannot be undone, with the question to ask before enabling it. The chat reference shows how to get the source documents and how to keep the context for follow-up questions. The description also matches changes to the embedder or the `documentTemplate` of an existing index. The chat and image search evals passed as often without the skill: a binary quantization eval replaces them.
- Evals: each expectation now checks one statement. The Cloud project script must wait 10 seconds or more between two polls, as the skill says. The React search page eval checks the infinite results that its prompt asks for, not highlights. The Python RAG eval keeps only the expectations that the AI SDK eval does not already check.
- Evals: six evals passed as often without the skills as with them. Harder cases replace them: a Python import that times out, multi-select facets, company knowledge search, price and stock updates, a master key rotation on Cloud and a search dropdown written by hand. The second React eval now covers sorting and numbered pages. One new eval checks that the skills keep a search engine that is already in place.
- `npm run evals` runs each session in a folder whose path does not contain the skill name, so the path cannot tell the agent which product or skill to use.
