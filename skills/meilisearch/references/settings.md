# Index settings

## Contents

- Updating settings
- All settings and defaults
- Searchable and displayed attributes
- Filterable attributes, detailed form
- Ranking rules
- Typo tolerance, synonyms and stop words
- Settings for indexing speed

## Updating settings

- `GET /indexes/{index_uid}/settings` returns every setting.
- `PATCH /indexes/{index_uid}/settings` changes only the settings in the body. Send everything in one call so the index is rebuilt once.
- `DELETE /indexes/{index_uid}/settings` resets all settings to their defaults.
- Each setting also has its own route, for example `PUT /indexes/{index_uid}/settings/filterable-attributes`.

Settings updates are tasks: wait for them before relying on the new behavior.

These settings re-index every document when they change: `searchableAttributes`, `filterableAttributes`, `sortableAttributes`, `embedders`, `synonyms`, `stopWords`, `typoTolerance`, `dictionary`, `separatorTokens`, `nonSeparatorTokens`, `proximityPrecision` and `wordPosition`. `displayedAttributes` and `rankingRules` do not. Plan these changes before a large import, or use the swap pattern in [indexing.md](indexing.md).

## All settings and defaults

| Setting | Default |
|---|---|
| `displayedAttributes` | `["*"]` |
| `searchableAttributes` | `["*"]` |
| `filterableAttributes` | `[]` |
| `sortableAttributes` | `[]` |
| `rankingRules` | `["words", "typo", "proximity", "attributeRank", "sort", "wordPosition", "exactness"]` |
| `distinctAttribute` | `null` |
| `synonyms` | `{}` |
| `stopWords` | `[]` |
| `typoTolerance` | `{"enabled": true, "minWordSizeForTypos": {"oneTypo": 5, "twoTypos": 9}, "disableOnWords": [], "disableOnAttributes": [], "disableOnNumbers": false}` |
| `faceting` | `{"maxValuesPerFacet": 100, "sortFacetValuesBy": {"*": "alpha"}}` |
| `pagination` | `{"maxTotalHits": 1000}` |
| `proximityPrecision` | `"byWord"` (`"byAttribute"` indexes faster and is less precise) |
| `separatorTokens`, `nonSeparatorTokens`, `dictionary` | `[]` |
| `localizedAttributes` | `[]` |
| `searchCutoffMs` | `null` (1500 ms is used) |
| `facetSearch` | `true` |
| `prefixSearch` | `"indexingTime"` (or `"disabled"`) |
| `embedders` | `{}` (see the `meilisearch-ai-search` skill) |
| `chat` | conversational search settings (see the `meilisearch-ai-search` skill) |

Newer versions also have `wordPosition` and `foreignKeys`. When in doubt, read `GET /indexes/{index_uid}/settings` on the user's instance and keep its format.

## Searchable and displayed attributes

- `searchableAttributes` sets which fields the query matches **and their order of importance**. Put the most important fields first: `["title", "brand", "description"]`. Leaving `["*"]` searches every field with equal priority, which often ranks noisy fields (ids, URLs, long descriptions) too high.
- `displayedAttributes` sets which fields can be returned. Hide internal fields here.

## Filterable attributes, detailed form

The simple form is a list of names: `["genres", "price", "_geo"]`.

The detailed form controls features per attribute pattern, which can speed up indexing:

```json
{
  "filterableAttributes": [
    { "attributePatterns": ["genres", "brand"], "features": { "facetSearch": true, "filter": { "equality": true, "comparison": false } } },
    { "attributePatterns": ["price", "release_*"], "features": { "facetSearch": false, "filter": { "equality": true, "comparison": true } } }
  ]
}
```

- `equality` covers operators such as `=`, `!=` and `IN`. `comparison` covers `<`, `<=`, `>`, `>=` and `TO`.
- Patterns accept `*`.
- If a range filter is rejected on an attribute, `comparison` is probably off for it.

## Ranking rules

Meilisearch sorts results with each rule in order. A later rule only breaks ties left by earlier ones.

| Rule | Ranks higher |
|---|---|
| `words` | Documents matching more query words |
| `typo` | Fewer typos |
| `proximity` | Query words closer together |
| `attributeRank` | Matches in more important searchable attributes |
| `sort` | Order given by the `sort` search parameter |
| `wordPosition` | Matches nearer the start of the attribute |
| `exactness` | Exact matches over prefix or typo matches |

Older Meilisearch versions use a single `attribute` rule instead of `attributeRank` and `wordPosition`.

Custom rules sort on a numeric or string field: add `"popularity:desc"` or `"release_date:asc"` to the list. Placing one after `words` and before `typo` makes popularity weigh heavily. Placing it at the end only breaks ties.

Use `showRankingScoreDetails: true` on a search to see the effect of each rule before changing the order.

## Typo tolerance, synonyms and stop words

- Turn off typos on fields that need exact values (SKUs, codes): `"typoTolerance": {"disableOnAttributes": ["sku"], "disableOnNumbers": true}`.
- Synonyms are one-way unless listed both ways: `{"phone": ["smartphone", "mobile"], "smartphone": ["phone"], "mobile": ["phone"]}`.
- Stop words are ignored in queries, for example `["the", "a", "of"]`. They can speed up search on long text.

## Settings for indexing speed

When imports are slow and some features are not used:

- Keep `searchableAttributes`, `filterableAttributes` and `sortableAttributes` to the fields actually used.
- Use the detailed `filterableAttributes` form to turn off `facetSearch` and `comparison` where not needed.
- Set `"facetSearch": false` at the index level if the UI never searches facet values.
- Set `"prefixSearch": "disabled"` if search-as-you-type is not needed.
- `"proximityPrecision": "byAttribute"` trades some precision for faster indexing.

## Docs

- All settings: https://www.meilisearch.com/docs/reference/api/settings/list-all-settings.md
- Settings that re-index every document: https://www.meilisearch.com/docs/capabilities/indexing/advanced/indexing_best_practices.md
