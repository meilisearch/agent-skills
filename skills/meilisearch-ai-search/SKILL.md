---
name: meilisearch-ai-search
description: Add semantic, hybrid, image and conversational search to Meilisearch. Covers configuring embedders (OpenAI, Hugging Face, Ollama, any REST embedding API, user-provided vectors), writing documentTemplate prompts, hybrid search with semanticRatio, similar-document recommendations, multimodal image search, and the chat completions API for RAG chatbots. Use when the user wants AI-powered, vector, semantic or natural-language search, embeddings, "related items" or "more like this", in a project that uses Meilisearch or has no search engine yet, or RAG with a chatbot, assistant or agent answering from data stored in Meilisearch. Also use before changing the embedder, the documentTemplate or binary quantization of an index that already has embeddings.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# AI-powered search with Meilisearch

Meilisearch combines keyword search with vector search ("hybrid search"). It can compute embeddings itself by calling a provider, or store vectors you compute. It can also answer questions in a chat, using the index as context.

This skill assumes the basics from the `meilisearch` skill: writes are asynchronous tasks, and filter attributes must be filterable.

For a chatbot, an assistant or an agent that answers from the index (RAG), load the `meilisearch` skill first and read the section "AI retrieval (RAG)" of its `references/use-cases.md`. It chooses how to connect the LLM, for example `@meilisearch/ai-sdk` with the Vercel AI SDK, and gives the rules: a search-only key and chunked documents. Then come back here for hybrid search.

## Rules that always apply

1. **Configure an embedder, then name it in every request.** Search with `"hybrid": {"embedder": "<name>", "semanticRatio": 0.5}`. `semanticRatio` goes from `0.0` (keyword only) to `1.0` (semantic only) and defaults to `0.5`.
2. **Write a short `documentTemplate`.** It is the text that gets embedded for each document. Aim for 15 to 45 words with only the fields that describe the item, truncate long fields, and guard optional ones. The default template uses every searchable field and usually gives worse results.
3. **Embedding changes re-embed everything.** Changing `source`, `model` or `pooling` regenerates every vector. Changing `documentTemplate` regenerates the vector of every document whose rendered text changes, which is usually all of them. That takes time and, with paid providers, money. On an index in production, tell the user and ask before you change it. Try changes on a small copy of the index first.
4. **Wait for the settings task.** Adding an embedder to an index that already has documents embeds all of them. The task can take a long time.
5. **Keep provider keys out of source code.** Read them from the environment when building the settings payload.
6. **With user-provided vectors, also embed the query.** Meilisearch cannot embed queries for a `userProvided` embedder. Send the query vector in `vector`.
7. **Binary quantization cannot be undone.** `binaryQuantized: true` makes the vectors much smaller, but Meilisearch discards the full-precision vectors. To go back, create a new embedder without it and embed every document again. Tell the user and ask before you enable it. The quality loss is small with 1500 dimensions or more, and noticeable under 512.

## Set up hybrid search (OpenAI example)

```json
PATCH /indexes/products/settings
{
  "embedders": {
    "products-openai": {
      "source": "openAi",
      "model": "text-embedding-3-small",
      "apiKey": "<OPENAI_API_KEY>",
      "documentTemplate": "A product named {{doc.name}} from {{doc.brand}}. {{doc.description | truncatewords: 30}}"
    }
  }
}
```

Then search:

```json
POST /indexes/products/search
{
  "q": "warm jacket for winter hiking",
  "hybrid": { "embedder": "products-openai", "semanticRatio": 0.7 },
  "filter": "in_stock = true"
}
```

JavaScript:

```js
const results = await client.index("products").search("warm jacket for winter hiking", {
  hybrid: { embedder: "products-openai", semanticRatio: 0.7 },
});
```

For the other sources (Hugging Face, Ollama, REST, user-provided, composite) and all embedder fields, read [references/embedders.md](references/embedders.md).

## Choosing `semanticRatio`

| Queries look like | Start with |
|---|---|
| Product names, SKUs, codes, exact titles | `0.1` to `0.3` |
| A mix of names and descriptions | `0.5` |
| Natural-language needs ("something to keep my coffee hot") | `0.7` to `0.9` |

Add `"rankingScoreThreshold": 0.5` (tune between 0 and 1) to drop weak semantic matches when results look unrelated. Use `"showRankingScore": true` while tuning.

Start with a small, inexpensive model such as `text-embedding-3-small`. Keyword search already handles exact matches, so the embedding model only needs to capture meaning.

## Similar documents

"More like this" recommendations use an existing embedder:

```json
POST /indexes/products/similar
{ "id": "sku-123", "embedder": "products-openai", "limit": 6, "filter": "in_stock = true" }
```

## Conversational search (chat)

Meilisearch can answer questions with an LLM, using index results as context, through an OpenAI-compatible endpoint. It is experimental. Read [references/chat.md](references/chat.md) before building it.

Use this route only when Meilisearch must call the LLM itself. When the application or an agent framework calls the LLM, follow the RAG recipe named at the top of this file.

## Image and multimodal search

Searching with images, or across text and images, uses a `rest` embedder with fragments and the `media` search parameter. It needs the `multimodal` experimental feature. See the last section of [references/embedders.md](references/embedders.md).

## When results look wrong

- **No semantic results:** check that the embedder task succeeded (`GET /tasks?types=settingsUpdate&statuses=failed`) and that the embedder name in the request matches the settings.
- **Unrelated results:** lower `semanticRatio`, add `rankingScoreThreshold`, and check that the `documentTemplate` includes the fields that describe the item.
- **Indexing very slow or failing:** the provider is rate limiting or returning errors. Meilisearch retries rate-limited calls, but large imports with a low-tier provider account are slow. Check the task `error`.

## Docs

- Hybrid search: https://www.meilisearch.com/docs/capabilities/hybrid_search/overview.md
- Getting started: https://www.meilisearch.com/docs/capabilities/hybrid_search/getting_started.md
- Document template best practices: https://www.meilisearch.com/docs/capabilities/hybrid_search/advanced/document_template_best_practices.md
- Similar documents: https://www.meilisearch.com/docs/reference/api/similar-documents/get-similar-documents-with-post.md
