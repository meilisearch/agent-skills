# Search analytics on Meilisearch Cloud

## Contents

- What it is
- Rules
- Event fields
- Get the query UID
- Send a click event
- Send a conversion event
- Docs

## What it is

Search analytics is a Meilisearch Cloud feature. A self-hosted instance has no `/events` route.

A Meilisearch Cloud project records its searches without any setup: total searches, searches with no results, popular search terms. The user reads the metrics in the Meilisearch Cloud dashboard.

Three metrics need events from the application:

| Metric | The application sends |
|---|---|
| Click-through rate, average click position | A `click` event when the user opens a search result |
| Conversion rate | A `conversion` event when the user completes the action that counts, for example a purchase or a sign-up |

Send the events to `POST /events` on the project URL. The response is `201 Created`.

## Rules

1. **Send events to the project URL.** The docs authenticate the events with the Default Search API Key. Never put an admin key or the master key in the browser.
2. **Every event needs a user ID.** Put it in the `userId` field of the payload. The `X-MS-USER-ID` header also works, but some proxies, CDNs and load balancers remove `X-` headers. Use any value that identifies the user, for example the ID of the logged-in user or a hash of the IP address.
3. **Send the same user ID with the searches**, in the `X-MS-USER-ID` header. It is optional but recommended. Without it, Meilisearch creates an anonymous identifier from the browser information, which is less reliable across sessions and devices.
4. **Link each event to its search with `queryUid`.** See "Get the query UID".
5. **`position` starts at 0.** Send it with `click` events only.
6. **One `conversion` event per query.** Meilisearch cannot link several conversions to the same query.
7. **Exclude the searches that no user typed.** Add `?analytics=false` to the search URL for the results shown when a page loads, and for the searches that fill filter widgets.
8. **Add context with `analyticsCustomFields`.** This search parameter takes any JSON object, for example `{"page": "homepage", "platform": "mobile"}`. It does not change the results.
9. **Do not use `edge.meilisearch.com`.** Before November 2025, analytics needed this proxy. Now all requests go to the project URL. See the migration guide in "Docs".

Meilisearch computes the rates per search intent, not per keystroke. A user who types "run", "runn" and "running" counts as one search.

## Event fields

| Field | Required | Value |
|---|---|---|
| `eventType` | Yes | `"click"` or `"conversion"` |
| `eventName` | Yes | A label for the event, for example `"Search Result Clicked"` |
| `indexUid` | Yes | The index of the document |
| `userId` | Yes, here or in the `X-MS-USER-ID` header | A string that identifies the user |
| `queryUid` | Recommended | The `queryUid` of the search that returned the document |
| `objectId` | Recommended | The primary key value of the document |
| `position` | Recommended for clicks | The position of the document in the results, from 0 |
| `objectName` | No | A readable description of the document |

## Get the query UID

The search response has a `metadata` object with `queryUid`, `requestUid`, `indexUid` and `primaryKey` when the request has the `Meili-Include-Metadata: true` header. Meilisearch Cloud adds this header by default. Send it yourself when `metadata` is missing.

The examples read `MEILISEARCH_URL` (the URL of the Cloud project) and `MEILISEARCH_SEARCH_KEY` (the Default Search API Key of the project) from the environment. They need `jq`.

```bash
QUERY_UID="$(curl -s -X POST "$MEILISEARCH_URL/indexes/products/search" \
  -H "Authorization: Bearer $MEILISEARCH_SEARCH_KEY" \
  -H 'Content-Type: application/json' \
  -H 'Meili-Include-Metadata: true' \
  -H 'X-MS-USER-ID: user-123' \
  --data-binary '{"q": "running shoes"}' \
  | jq -r '.metadata.queryUid')"
```

In a multi-search request, each query has its own `queryUid`. Use the one of the query that returned the document.

## Send a click event

```bash
curl -s -X POST "$MEILISEARCH_URL/events" \
  -H "Authorization: Bearer $MEILISEARCH_SEARCH_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<EOF
{
  "eventType": "click",
  "eventName": "Search Result Clicked",
  "indexUid": "products",
  "userId": "user-123",
  "queryUid": "$QUERY_UID",
  "objectId": "42",
  "position": 0
}
EOF
```

## Send a conversion event

```bash
curl -s -X POST "$MEILISEARCH_URL/events" \
  -H "Authorization: Bearer $MEILISEARCH_SEARCH_KEY" \
  -H 'Content-Type: application/json' \
  --data-binary @- <<EOF
{
  "eventType": "conversion",
  "eventName": "Product Added To Cart",
  "indexUid": "products",
  "userId": "user-123",
  "queryUid": "$QUERY_UID",
  "objectId": "42"
}
EOF
```

## Docs

- Analytics overview and metrics: https://www.meilisearch.com/docs/capabilities/analytics/overview.md
- Configure analytics events: https://www.meilisearch.com/docs/capabilities/analytics/getting_started.md
- Events endpoint: https://www.meilisearch.com/docs/capabilities/analytics/advanced/events_endpoint.md
- Bind events to a user: https://www.meilisearch.com/docs/capabilities/analytics/how_to/bind_events_to_user.md
- Exclude search requests: https://www.meilisearch.com/docs/capabilities/analytics/how_to/ignore_search_requests.md
- Search metadata header: https://www.meilisearch.com/docs/reference/api/headers.md
- Migrate from `edge.meilisearch.com`: https://www.meilisearch.com/docs/capabilities/analytics/advanced/migrate_analytics.md
