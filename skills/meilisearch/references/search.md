# Searching

## Contents

- Search parameters
- Pagination
- Filter syntax
- Facets and facet search
- Sorting
- Geosearch
- Multi-search and federated search

## Search parameters

`POST /indexes/{index_uid}/search` (prefer `POST` to `GET`). All parameters are optional.

| Parameter | Default | Purpose |
|---|---|---|
| `q` | `""` | Query text. An empty query returns all documents (placeholder search). Meilisearch uses the first 10 words and ignores the others. |
| `filter` | | Filter expression, string or array. See "Filter syntax". |
| `sort` | | For example `["price:asc", "rating:desc"]`. |
| `facets` | | Attributes to return value counts for, or `["*"]`. |
| `offset`, `limit` | `0`, `20` | Offset pagination. |
| `page`, `hitsPerPage` | | Page pagination. Overrides `offset` and `limit`. |
| `attributesToRetrieve` | `["*"]` | Fields to return, within `displayedAttributes`. |
| `attributesToHighlight` | | Adds highlighted copies under `_formatted`. |
| `highlightPreTag`, `highlightPostTag` | `<em>`, `</em>` | Highlight markers. |
| `attributesToCrop`, `cropLength`, `cropMarker` | `10` words, `…` | Crops long fields around matches, under `_formatted`. |
| `showMatchesPosition` | `false` | Returns match positions in `_matchesPosition`. |
| `matchingStrategy` | `last` | `last` drops query words from the end until results are found. `all` requires every word. `frequency` drops the most common words first. |
| `attributesToSearchOn` | | Restricts the query to some searchable attributes. |
| `distinct` | | Returns one hit per value of a filterable attribute. |
| `showRankingScore` | `false` | Adds `_rankingScore` (0 to 1) to each hit. |
| `showRankingScoreDetails` | `false` | Adds a per-rule breakdown, for debugging relevance. |
| `rankingScoreThreshold` | | Drops hits scoring below a value between 0 and 1. |
| `locales` | | Query languages, for example `["jpn"]`. |
| `hybrid`, `vector`, `retrieveVectors` | | AI-powered search. See the `meilisearch-ai-search` skill. |

## Pagination

- **Offset and limit** return `estimatedTotalHits`, which is approximate. Use them for "load more" and infinite scroll.
- **Page and hitsPerPage** return exact `totalHits` and `totalPages`. Use them for numbered pages. They cost more on very large result sets.
- `offset + limit` cannot exceed `pagination.maxTotalHits`, 1000 by default. Raise it in settings only when users really need deep pages.

## Filter syntax

Every attribute in a filter must be in `filterableAttributes`.

| Operator | Example |
|---|---|
| `=`, `!=` | `genres = horror`, `status != "out of stock"` |
| `>`, `>=`, `<`, `<=` | `price < 50` |
| `TO` (inclusive range) | `rating 80 TO 89` |
| `IN` | `genres IN [horror, comedy]` |
| `EXISTS` | `release_date EXISTS` |
| `IS EMPTY` | `tags IS EMPTY` (matches `""`, `[]` and `{}`) |
| `IS NULL` | `discount IS NULL` |
| `STARTS WITH` | `title STARTS WITH "star"` |
| `NOT`, `AND`, `OR`, parentheses | `(genres = horror OR genres = comedy) AND NOT year < 2000` |

- Quote values that contain spaces or special characters: `director = "Christopher Nolan"`. To put a quote inside a value, escape it with a backslash.
- String equality is case-insensitive. On an array field, the filter matches when any element matches.
- Precedence: `NOT` binds tighter than `AND`, which binds tighter than `OR`.
- Array form: `[["genres = horror", "genres = comedy"], "year > 2000"]` means `(horror OR comedy) AND year > 2000`. Nesting goes at most two levels deep.
- Never build filters by concatenating raw user input. Escape quotes and backslashes in values, or check them against an allow list.
- `CONTAINS` is experimental and needs the `containsFilter` experimental feature.
- Dates: store each date as a UNIX timestamp (a number), then filter with `release_timestamp >= 1514761200`. A string also works when its format sorts in alphabetical order, such as `"2025-01-13"`, because comparison operators use lexicographic order on strings. A format that starts with the day, such as `"13/01/2025"`, does not sort by date.

Settings can turn off some filter features per attribute, such as range comparisons. If an operator is rejected on an attribute, check `filterableAttributes` in [settings.md](settings.md).

## Facets and facet search

Request facet counts with `"facets": ["genres", "price"]`. The response then contains:

- `facetDistribution`: `{"genres": {"horror": 12, "comedy": 30}}`
- `facetStats` for numeric facets: `{"price": {"min": 5, "max": 120}}`

Facet counts follow `faceting.maxValuesPerFacet` (100 by default) and are sorted alphabetically unless `faceting.sortFacetValuesBy` says otherwise.

Facet search finds facet values, for example to search inside a long brand list:

```json
POST /indexes/products/facet-search
{ "facetName": "brand", "facetQuery": "nik", "q": "shoes", "filter": "in_stock = true" }
```

It returns `facetHits` with `value` and `count`. The attribute must be filterable and facet search must be enabled (the `facetSearch` setting, on by default).

## Sorting

- Add attributes to `sortableAttributes`, then send `"sort": ["price:asc"]`.
- `sort` is a ranking rule. Its position in `rankingRules` decides how strongly it competes with relevance. By default it comes after `words`, `typo`, `proximity` and `attributeRank`, so relevance still matters. To sort strictly by a field, move `sort` to the top of `rankingRules`.
- Documents without the sort field come last.
- To sort by date, store the date in one of the formats given in "Filter syntax".

## Geosearch

Documents store coordinates in `_geo`:

```json
{ "id": 1, "name": "Café Roma", "_geo": { "lat": 45.4777599, "lng": 9.1967508 } }
```

- Add `_geo` to `filterableAttributes` to filter by location and to `sortableAttributes` to sort by distance. Both re-index the documents.
- Within a radius in meters: `"filter": "_geoRadius(45.472735, 9.184019, 2000)"`
- Within a rectangle: `"filter": "_geoBoundingBox([45.49, 9.20], [45.46, 9.17])"`. The top right corner comes first, then the bottom left corner. Swapped longitudes do not fail: they select a box that goes around the Earth the other way.
- Within a polygon: `_geoPolygon([lat, lng], [lat, lng], [lat, lng], ...)`
- Nearest first: `"sort": ["_geoPoint(48.8561446, 2.2978204):asc"]`. Each hit then has `_geoDistance` in meters.
- An invalid `_geo` value fails the whole import with `invalid_document_geo_field`.

## Multi-search and federated search

`POST /multi-search` runs several queries in one request:

```json
{
  "queries": [
    { "indexUid": "movies", "q": "batman", "limit": 5 },
    { "indexUid": "comics", "q": "batman", "limit": 5 }
  ]
}
```

Without `federation`, the response has one `results` entry per query. Use this for a page that shows separate result groups.

With `federation`, the hits are merged into one ranked list:

```json
{
  "federation": { "limit": 10 },
  "queries": [
    { "indexUid": "movies", "q": "batman" },
    { "indexUid": "comics", "q": "batman", "federationOptions": { "weight": 1.2 } }
  ]
}
```

- Each merged hit carries `_federation.indexUid`, which says where it came from.
- `weight` multiplies a query's ranking scores. It must be positive and defaults to 1.
- `federation.facetsByIndex` requests facets per index. `federation.mergeFacets` merges them into one distribution.
- If one query fails, the whole request fails. No partial results are returned.

## Docs

- Search API: https://www.meilisearch.com/docs/reference/api/search/search-with-post.md
- Filter expressions: https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/advanced/filter_expression_syntax.md
- Filter and sort by date: https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/how_to/filter_and_sort_by_date.md
- Facet search: https://www.meilisearch.com/docs/reference/api/facet-search/search-for-facet-values.md
- Geosearch: https://www.meilisearch.com/docs/capabilities/geo_search/getting_started.md
- Multi-search: https://www.meilisearch.com/docs/reference/api/multi-search/perform-a-multi-search.md
