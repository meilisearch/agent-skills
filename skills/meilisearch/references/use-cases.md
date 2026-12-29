# Use cases: what are you building?

## Contents

- How to use this file
- Site and app search
- E-commerce product search
- Media archive search
- Company knowledge search
- AI retrieval (RAG)
- Multi-tenant SaaS search
- Docs

## How to use this file

Pick the recipe closest to the user's project. Each recipe lists what to configure first, the pitfalls, and what to read next. The rules in `SKILL.md` apply to every recipe. When a project mixes use cases, for example a product catalog with one store per customer, apply both recipes.

Some recipes use experimental features. An experimental feature works, but its API can change between Meilisearch versions without a deprecation period. Tell the user before you build on one. Enable it with `PATCH /experimental-features`, or in the project settings on Meilisearch Cloud.

## Site and app search

A search bar for a website, an application, a blog or a documentation site.

Configure first:

- `searchableAttributes`, most important field first, for example `["title", "headings", "content"]`. See [settings.md](settings.md).
- `attributesToHighlight` and `attributesToCrop` on each search, to show the matching words in a short extract. See [search.md](search.md).
- For several content types (pages, articles, users), one index per type and one multi-search request. Use plain multi-search to show one section per type. Use federated search to show one merged list. See [search.md](search.md).

Pitfalls:

- **Do not index a long page as one document.** Split articles and documentation pages at headings or sections. Make each chunk understandable alone. Give each chunk the page title, the section title and the URL, so a hit links to the right place.
- **One index per language** when the content exists in several languages. Mixed languages in one index lower the relevancy for all of them.
- **Documentation sites:** `docs-scraper` is in reduced-maintenance mode. On Meilisearch Cloud, use the built-in crawler. On a self-hosted instance, use [Scrapix](https://github.com/meilisearch/scrapix). Run the crawl again at each documentation deployment. For the search bar, [meilisearch-docsearch](https://github.com/tauri-apps/meilisearch-docsearch) is a community-maintained component.
- The browser gets a key that has only the `search` action. See [security.md](security.md).

Read next: the `meilisearch-frontend` skill for the search UI.

## E-commerce product search

A product catalog with filters, facets, sorting and merchandising.

Configure first:

| Need | Setting or parameter |
|---|---|
| Filters and facets (brand, category, color, price, stock) | `filterableAttributes` |
| Sort by price or date | `sortableAttributes` |
| Facet counts and price range slider | `facets` on the search. The response has `facetDistribution` and `facetStats` (min and max of numeric facets). |
| One result per product when each variant (size, color) is a document | `distinctAttribute` set to the product identifier, or `distinct` on one search |
| "Sneakers" also finds "trainers" | `synonyms` |
| Exact match on SKUs and codes | `typoTolerance.disableOnAttributes` |
| Popular or in-stock products first | A custom ranking rule such as `popularity:desc` |

See [settings.md](settings.md) and [search.md](search.md) for the syntax.

Pitfalls:

- **Store prices as JSON numbers.** `facetStats` ignores strings, even `"42"`.
- **`distinctAttribute` takes one attribute per index.** Changing it re-indexes every document. The `distinct` search parameter needs the attribute in `filterableAttributes`.
- **Facet lists return up to 100 values by default.** Lower `faceting.maxValuesPerFacet` to the number of values the UI shows.
- **Multi-select facets need several queries.** Meilisearch has no disjunctive facet mode. Send one multi-search request: one query with all the filters, plus one query per facet group without the filters of that group.
- **Update price and stock with `PUT /indexes/{index_uid}/documents`.** It merges the fields you send into the stored document. See [indexing.md](indexing.md).
- **Search Rules** pin, boost, deboost or hide documents, for example to pin a campaign page or hide products that are out of stock. They are an experimental feature and need Meilisearch v1.41 or later. Each Meilisearch Cloud project includes 3 rules for free. More rules need a paid add-on: ask the user before you subscribe.

Go further:

- "Similar products" uses the `/similar` route and needs an embedder. Read the `meilisearch-ai-search` skill.
- Personalized search re-ranks the results with a text profile of the user, sent in `personalize.userContext`. The application writes the profile. Meilisearch does not generate it. Follow the personalization guide in "Docs" to activate it.
- A Shopify catalog can be synchronized with the Kestra flow linked in "Docs".

Read next: the `meilisearch-frontend` skill for facets, sliders and sorting in the UI.

## Media archive search

Search photos, video or audio with a text description or with an example image.

Choose an approach:

| Need | Approach | Status |
|---|---|---|
| Search titles, captions, tags and transcripts | A normal index. Each document holds the metadata and the URL of the file. | Stable |
| Search the content of images, with vectors that the application computes | A `userProvided` embedder. Store the vectors in `_vectors`. | Stable |
| Let Meilisearch call a multimodal model at indexing and at search time | A `rest` embedder with `indexingFragments` and `searchFragments`. Search with the `media` parameter. | **Experimental** |

Pitfalls:

- **Multimodal embedders are experimental.** Enable the `multimodal` experimental feature first, and tell the user. Start with text metadata when it answers the need.
- **With a `userProvided` embedder, the application also embeds the query.** Use a model that embeds text and images into the same vector space, and send the query vector in `vector`.
- **`media` and `vector` do not work together.** Send one or the other. Each `media` query must match exactly one search fragment.
- **Video and audio have size limits.** With TwelveLabs Marengo, one synchronous request accepts a clip of up to 30 seconds and 32 MB, and returns one embedding for the clip. For longer videos, compute one embedding per segment outside Meilisearch and index the segments with a `userProvided` embedder.
- Fragment syntax differs for each provider. Copy it from the provider guide in "Docs", not from memory.

Read next: the `meilisearch-ai-search` skill and its `references/embedders.md`.

## Company knowledge search

Internal search across wikis, tickets, files and databases, where each employee sees only what they are allowed to see.

Configure first:

- One index per source when the sources have different fields (`wiki`, `tickets`, `files`). Search them together with federated search. See [search.md](search.md). Do not create one index per team or per user: each index uses resources.
- Chunk long documents as in "Site and app search". Keep the source, the URL and the last update date in each chunk.
- Add the fields that decide access (`team`, `owner`, `visibility`) to each document, and to `filterableAttributes`.
- People ask questions in natural language. Add hybrid search with the `meilisearch-ai-search` skill.

Pitfalls:

- **Access control belongs in a tenant token, not in the front end.** The back end creates one token per user, with a filter such as `team IN ["product", "engineering"]`. A filter added by the browser can be removed by the user. See [security.md](security.md).
- **Permissions that change often** make denormalized access fields expensive to update. Foreign filters solve this: an `access` index holds who can read what, and the token filter uses `_foreign(access, ...)`. Foreign keys are experimental. A foreign filter fails when it matches more than 1000 documents in the related index.
- An assistant that answers from these documents needs the same per-user token. See "AI retrieval (RAG)".

## AI retrieval (RAG)

An agent, chatbot or assistant that answers from data stored in Meilisearch. Meilisearch is the retrieval layer: it finds the documents, and an LLM writes the answer.

Choose an approach:

| Approach | Use it when |
|---|---|
| `@meilisearch/ai-sdk` with the Vercel AI SDK | You write the agent in JavaScript or TypeScript. The docs recommend it for production: typed tools and full control of the search parameters. |
| Engine MCP server | You cannot change the code of the agent, or you want the fastest setup. Four read-only tools. Experimental. See [engine-mcp.md](engine-mcp.md). |
| Search calls from your own code | Any other language or framework. Call the search route and pass the hits to the LLM. LangChain can use Meilisearch as a vector store. |
| Chats API (`/chats`) | Only when Meilisearch must call the LLM itself. Experimental. Read the `meilisearch-ai-search` skill. |

Example with the AI SDK (`npm install ai @ai-sdk/openai @meilisearch/ai-sdk`). It reads `MEILISEARCH_URL`, `MEILISEARCH_SEARCH_KEY` and `OPENAI_API_KEY` from the environment. Any LLM provider that the AI SDK supports works.

```ts
import { generateText, stepCountIs } from "ai";
import { openai } from "@ai-sdk/openai";
import { meilisearchSearch } from "@meilisearch/ai-sdk";

const { text } = await generateText({
  model: openai("gpt-5.4-mini"),
  prompt: "Find two movies about time travel, then summarize the difference.",
  tools: {
    search: meilisearchSearch({
      host: process.env.MEILISEARCH_URL,
      apiKey: process.env.MEILISEARCH_SEARCH_KEY, // search action only
      indexUid: "movies",
      description: "Search the movies database", // tells the model what the index contains
    }),
  },
  stopWhen: stepCountIs(5),
});

console.log(text);
```

Rules:

1. **Give the agent a key that has only the `search` action, limited to the indexes it needs.** Never an admin key or the master key. See [security.md](security.md).
2. **When users must not see the same data, search with a tenant token for the current user.** The LLM must never receive documents that the user cannot read.
3. **Chunk long documents** as in "Site and app search", and keep the title and the URL in each chunk so the answer can cite its sources.
4. **Add hybrid search for natural-language questions.** Semantic search is often a better start than keyword search for agents. Configure an embedder with the `meilisearch-ai-search` skill.
5. **Send only what the LLM needs.** Use `attributesToRetrieve` and a small `limit` to keep the prompt short.

## Multi-tenant SaaS search

One application that serves many customers. Each customer sees only their own data.

| Pattern | When |
|---|---|
| One shared index, a tenant field, and tenant tokens | The default. Many customers with the same fields. |
| One index per customer, and keys or tokens limited to that index | Few large customers, different settings per customer, or a requirement for physical separation |

Rules:

1. Put the tenant identifier in every document (`customer_id`) and in `filterableAttributes`. When the attribute is not filterable, every search with the token fails.
2. Create the tenant token on the server, with a `searchRules` filter for the logged-in customer and an expiration date. Return it from an authenticated endpoint.
3. Never filter by tenant in the front end only. The user can remove that filter.
4. Never put the master key or an admin key in the browser.

[security.md](security.md) has the token payload and the code.

## Docs

- Indexing good practices and chunking: https://www.meilisearch.com/docs/getting_started/good_practices.md
- Documentation site search: https://www.meilisearch.com/docs/getting_started/instant_meilisearch/docsearch.md
- Unified search bar: https://www.meilisearch.com/docs/capabilities/multi_search/how_to/build_unified_search_bar.md
- Faceted navigation: https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/how_to/build_faceted_navigation.md
- Disjunctive facets: https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/advanced/disjunctive_facets.md
- Distinct attribute: https://www.meilisearch.com/docs/capabilities/full_text_search/how_to/configure_distinct_attribute.md
- Search Rules: https://www.meilisearch.com/docs/capabilities/search_rules/overview.md
- Search Rules pricing: https://www.meilisearch.com/docs/capabilities/search_rules/pricing.md
- Personalization and recommendations: https://www.meilisearch.com/docs/capabilities/personalization/overview.md
- Personalize e-commerce search: https://www.meilisearch.com/docs/capabilities/personalization/how_to/personalize_ecommerce_search.md
- Shopify sync with Kestra: https://www.meilisearch.com/docs/getting_started/integrations/kestra/shopify.md
- Image search with multimodal embedders: https://www.meilisearch.com/docs/capabilities/hybrid_search/how_to/image_search_with_multimodal.md
- Image search with user-provided embeddings: https://www.meilisearch.com/docs/capabilities/hybrid_search/how_to/image_search_with_user_embeddings.md
- Video and audio with TwelveLabs Marengo: https://www.meilisearch.com/docs/capabilities/hybrid_search/providers/twelvelabs.md
- Experimental features on Meilisearch Cloud: https://www.meilisearch.com/docs/capabilities/platform/management/experimental_features.md
- Role-based access control with joins: https://www.meilisearch.com/docs/capabilities/security/advanced/rbac_with_joins.md
- Foreign filters: https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/advanced/filtering_by_joined_data.md
- Agentic search overview: https://www.meilisearch.com/docs/capabilities/agentic_search/overview.md
- AI SDK integration: https://www.meilisearch.com/docs/getting_started/integrations/ai_sdk.md
- LangChain integration: https://www.meilisearch.com/docs/getting_started/integrations/langchain.md
