# Changelog

## 0.1.5

- README: new section that lists the services the skills contact.

## 0.1.4

- Plugin listing: `plugin.json` gives the documentation, support and privacy policy links, and the README has example prompts.

## 0.1.3

- `meilisearch`: the admin key is read without `jq` with Node.js alone, instead of `curl` piped to `node`. `meilisearch-cloud`: the migration summary gives its two steps in two sentences. The Claude plugin directory reported both passages as commands that download and run code.

## 0.1.2

- `meilisearch` and `meilisearch-cloud`: the two install scripts piped to a shell are replaced with a link to their documentation page. The Claude plugin directory flags a command that downloads and runs code, and can refuse the version.

## 0.1.1

- README: the "Repository layout" section is removed, because the `plugin` branch does not hold these folders (see the layout in `AGENTS.md`). The Meilisearch Cloud MCP announcement no longer tells the reader to add a server.

## 0.1.0

- First skills: `meilisearch`, `meilisearch-ai-search`, `meilisearch-frontend` and `meilisearch-cloud`, checked against Meilisearch 1.60.
- Claude Code marketplace with the `meilisearch` plugin (skills). The README announces the Meilisearch Cloud MCP server as coming soon.
- Plugin icon, and a `plugin` branch for the Claude plugin directory: a workflow rebuilds it on each `v*` tag with the plugin files only.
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
- Evals: six evals passed as often without the skills as with them. A master key rotation on Cloud replaces one of them. The five others are removed: the harder cases tried in their place also passed without the skills. The second React eval now covers sorting and numbered pages. One new eval checks that the skills keep a search engine that is already in place.
- `meilisearch`: Meilisearch Cloud now comes first. When the user names no option, the agent presents the Meilisearch Cloud free trial first and recommends it, then the local install as the way to develop and test. A user who asks for a local instance still gets one.
- Fixes: the `_geoBoundingBox` example gave the corners in the wrong order (the top right corner comes first). A `huggingFace` embedder does not accept `dimensions`. A Meilisearch Cloud project has one chat workspace, named `cloud`. In the Management API, `teamId` and `resourceId` are integers, the billing and email verification errors return `422` only, and the table has two more error codes. `meilisearch` lists every setting that re-indexes all documents, and five docs links point to the current pages.
- `npm run evals` runs each session in a folder whose path does not contain the skill name, so the path cannot tell the agent which product or skill to use.
- `meilisearch`: new reference files for search analytics on Meilisearch Cloud (click and conversion events) and for version upgrades (Meilisearch Cloud, self-hosted with `--upgrade-db`, rollback). The skill now points to the Laravel, Rails, Symfony, Strapi and Drupal integrations, explains how to store dates for filters and sorting, and gives the limit of 10 query words.
- `meilisearch-cloud`: a version upgrade pauses search and indexing for a few seconds. The skill now says so.
- `meilisearch`: a user who says that Docker is installed has not asked for a local instance. The agent still presents the Meilisearch Cloud free trial first. `meilisearch-cloud`: the upgrade row says to poll until the project is `running` again. The free trial eval now asks for the commands, because an eval session has no shell and no `products.json`.
