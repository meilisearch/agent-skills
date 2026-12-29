# Embedders

## Contents

- Shape and sources
- Fields by source
- Writing a documentTemplate
- REST embedders
- User-provided vectors
- Composite embedders
- Multimodal search

## Shape and sources

Embedders live in the `embedders` index setting, keyed by a name you choose:

```json
PATCH /indexes/{index_uid}/settings
{ "embedders": { "<name>": { "source": "openAi", "...": "..." } } }
```

`PATCH /indexes/{index_uid}/settings/embedders` with the inner object also works. An index can have several embedders. Remove one by setting it to `null`.

| `source` | Embeddings computed by |
|---|---|
| `openAi` | The OpenAI embeddings API (or a compatible `url`) |
| `huggingFace` | A Hugging Face model run inside Meilisearch (slow on large datasets, best for small ones) |
| `ollama` | A local or remote Ollama server |
| `rest` | Any HTTP embedding API |
| `userProvided` | You, in each document's `_vectors` field |
| `composite` | One embedder at indexing time and another at search time (experimental) |

## Fields by source

| Field | openAi | huggingFace | ollama | rest | userProvided |
|---|---|---|---|---|---|
| `model` | optional | optional | **required** | no | no |
| `url` | optional | no | optional | **required** | no |
| `apiKey` | optional | no | optional | optional | no |
| `dimensions` | optional | optional | optional | optional | **required** |
| `documentTemplate` | optional | optional | optional | optional | no |
| `documentTemplateMaxBytes` | optional (400) | optional (400) | optional (400) | optional (400) | no |
| `request`, `response` | no | no | no | **required** | no |
| `headers` | no | no | no | optional | no |
| `pooling` | no | optional | no | no | no |
| `revision` | no | optional | no | no | no |

All sources also accept `binaryQuantized` (1-bit vectors: smaller, faster, less precise, and irreversible once enabled) and `distribution` (to calibrate scores).

For `openAi`, if `apiKey` is missing, Meilisearch reads `MEILI_OPENAI_API_KEY` or `OPENAI_API_KEY` from its own environment. `dimensions` can shorten `text-embedding-3-*` vectors.

## Writing a documentTemplate

Templates use Liquid. `doc` is the document:

```liquid
A movie called {{doc.title}}{% if doc.year %} from {{doc.year}}{% endif %} about {{doc.overview | truncatewords: 20}}
```

- Include only fields that describe what the item is: title, category, short description, key attributes.
- Leave out ids, URLs, prices that change often, and long free text.
- Guard optional fields with `{% if doc.field %}...{% endif %}`.
- Keep the rendered text short (15 to 45 words). Text past `documentTemplateMaxBytes` (400 bytes by default) is cut.

## REST embedders

A `rest` embedder describes the provider's request and response. `{{text}}` marks where Meilisearch puts the text, and `{{embedding}}` marks where it reads the vector:

```json
{
  "source": "rest",
  "url": "https://api.example.com/v1/embeddings",
  "apiKey": "<PROVIDER_API_KEY>",
  "dimensions": 1024,
  "documentTemplate": "A product named {{doc.name}}: {{doc.description | truncatewords: 30}}",
  "request": { "model": "example-embedding-model", "input": "{{text}}" },
  "response": { "data": [{ "embedding": "{{embedding}}" }] }
}
```

Copy the shapes from the provider's API reference. Batch request formats are described in the embedder reference linked below.

## User-provided vectors

```json
{ "my-vectors": { "source": "userProvided", "dimensions": 768 } }
```

Each document carries its vector under the embedder name:

```json
{ "id": 1, "title": "...", "_vectors": { "my-vectors": [0.12, -0.03, 0.4] } }
```

The long form also accepts several vectors per document: `"_vectors": {"my-vectors": {"embeddings": [[...], [...]], "regenerate": false}}`. `regenerate` is required in the long form.

Searching requires the query vector:

```json
POST /indexes/{index_uid}/search
{ "q": "comfortable shoes", "vector": [0.08, 0.5, -0.1], "hybrid": { "embedder": "my-vectors", "semanticRatio": 0.6 } }
```

`retrieveVectors: true` returns `_vectors` with each hit, if `_vectors` is in `displayedAttributes`.

## Composite embedders

`composite` uses `indexingEmbedder` for documents and `searchEmbedder` for queries, for example a hosted API for bulk indexing and a local model for fast queries. Both must produce the same vectors for the same text. It needs the `compositeEmbedders` experimental feature.

## Multimodal search

Image search, or search across text and images, needs:

1. The `multimodal` experimental feature (`PATCH /experimental-features` with `{"multimodal": true}`).
2. A `rest` embedder pointing at a multimodal model, with `indexingFragments` (how each document is turned into model input) and `searchFragments` (how a query is turned into model input).
3. The `media` search parameter, for example `"media": {"image": {"mime": "image/jpeg", "data": "<base64>"}}`, together with `hybrid.embedder`. `media` must match exactly one search fragment and cannot be combined with `vector`.

Follow the multimodal guide below for fragment syntax. It differs by provider.

## Docs

- Embedder settings: https://www.meilisearch.com/docs/reference/api/settings/update-embedders.md
- Binary quantization: https://www.meilisearch.com/docs/capabilities/hybrid_search/advanced/binary_quantization.md
- OpenAI embedder: https://www.meilisearch.com/docs/capabilities/hybrid_search/how_to/configure_openai_embedder.md
- User-provided embeddings: https://www.meilisearch.com/docs/capabilities/hybrid_search/how_to/search_with_user_provided_embeddings.md
- Multimodal image search: https://www.meilisearch.com/docs/capabilities/hybrid_search/how_to/image_search_with_multimodal.md
