---
name: meilisearch-frontend
description: Build search user interfaces backed by Meilisearch, such as search-as-you-type boxes, result lists, facet filters, sorting, pagination and highlighted matches, with InstantSearch (React, Vue or vanilla JavaScript) through @meilisearch/instant-meilisearch, or with direct calls from the browser. Covers which API key is safe in client code, tenant tokens for per-user results, and safe rendering of highlights. Use when the user wants a search bar, site search, docs search, a product search page, filter sidebar, autocomplete or any client-side search experience, in a project that uses Meilisearch or has no search engine yet.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# Search interfaces with Meilisearch

Browsers can query Meilisearch directly. Search is fast enough to run on every keystroke, so no back-end proxy is needed for public data. The back end still owns indexing, settings and keys.

## Rules that always apply

1. **Only a search key goes to the browser.** Use the Default Search API Key or a custom key whose only action is `search`, limited to the indexes the page needs. Never put the master key or an admin key in front-end code, `.env` files bundled into the client, or `NEXT_PUBLIC_*` / `VITE_*` variables.
2. **Use a tenant token when results differ per user.** If users must see only their own documents (orders, tickets, tenant data), the back end generates a tenant token for the logged-in user and the front end uses it in place of the key. See the `meilisearch` skill, file `references/security.md`.
3. **Configure the index on the server, not in the browser.** Facet filters need `filterableAttributes`, and sort menus need `sortableAttributes`. Set them with an admin key from the back end or a script, and wait for the task.
4. **Render highlights safely.** Use InstantSearch's `<Highlight>` and `<Snippet>` components. If you render `_formatted` yourself, do not insert it as raw HTML (`innerHTML`, `dangerouslySetInnerHTML`, `v-html`) unless you sanitize it first: documents can contain user-supplied text.

## React with InstantSearch

```bash
npm install react-instantsearch @meilisearch/instant-meilisearch instantsearch.css
```

```jsx
import { InstantSearch, SearchBox, InfiniteHits, RefinementList, Highlight } from "react-instantsearch";
import { instantMeiliSearch } from "@meilisearch/instant-meilisearch";
import "instantsearch.css/themes/satellite.css";

const { searchClient } = instantMeiliSearch(
  import.meta.env.VITE_MEILISEARCH_URL,
  import.meta.env.VITE_MEILISEARCH_SEARCH_KEY, // search-only key or tenant token
);

function Hit({ hit }) {
  return (
    <article>
      <h3><Highlight attribute="title" hit={hit} /></h3>
      <p>{hit.year}</p>
    </article>
  );
}

export default function MovieSearch() {
  return (
    <InstantSearch indexName="movies" searchClient={searchClient}>
      <SearchBox placeholder="Search movies" />
      <RefinementList attribute="genres" />
      <InfiniteHits hitComponent={Hit} />
    </InstantSearch>
  );
}
```

Here `genres` must be in `filterableAttributes`. In Next.js, use `NEXT_PUBLIC_` environment variables for the URL and search key, and render the component on the client.

The same `searchClient` works with instantsearch.js (vanilla JavaScript) and Vue InstantSearch.

## instantMeiliSearch options

`instantMeiliSearch(host, apiKey, options)` returns `{ searchClient, setMeiliSearchParams }`.

| Option | Default | Purpose |
|---|---|---|
| `placeholderSearch` | `true` | Show results before the user types |
| `finitePagination` | `false` | Use numbered pages with exact counts instead of "load more" |
| `primaryKey` | | Field used as the hit id when it is not `id` |
| `keepZeroFacets` | `false` | Keep facet values that have no results |
| `meiliSearchParams` | | Meilisearch search parameters to add to every query |
| `requestInit`, `httpClient` | | Custom headers or fetch implementation |

Call `setMeiliSearchParams({...})` to change search parameters later, for example to turn on hybrid search.

## Without InstantSearch

For a small widget, call the JavaScript client directly:

```js
import { Meilisearch } from "meilisearch";

const client = new Meilisearch({ host: MEILISEARCH_URL, apiKey: MEILISEARCH_SEARCH_KEY });

async function onInput(query) {
  const { hits } = await client.index("movies").search(query, {
    limit: 8,
    attributesToHighlight: ["title"],
  });
  render(hits); // use hit._formatted.title for highlights, escaped or sanitized
}
```

Cancel or ignore responses to outdated queries, so a slow response for "ba" does not overwrite results for "batman".

## UI checklist

- Search box with results updating as the user types
- Highlighted matches in titles or snippets
- Facets for the main filterable attributes, with counts
- An empty state that suggests removing filters
- Pagination or "load more" that respects `pagination.maxTotalHits` (1000 by default)
- Keyboard access and a visible focus state

## Docs

- React quick start: https://www.meilisearch.com/docs/getting_started/instant_meilisearch/react.md
- instant-meilisearch: https://github.com/meilisearch/meilisearch-js-plugins/tree/main/packages/instant-meilisearch
