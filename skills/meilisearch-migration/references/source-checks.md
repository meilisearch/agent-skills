# Source-specific checks

Choose the rows that match the actual code. Consult the linked guides for implementation details. Verify behavior against the versions in use before promising equivalence.

| Source | What to inspect and test |
|---|---|
| [Elasticsearch](https://www.meilisearch.com/docs/resources/migration/elasticsearch_migration.md) or OpenSearch | Separate application search from logs and analytics. Inventory analyzers, boosts, nested queries, aggregations and scripts. Compare actual results. Facet counts cannot replace an arbitrary aggregation pipeline. For OpenSearch, check its own query and export behavior independently. |
| [Algolia](https://www.meilisearch.com/docs/resources/migration/algolia_migration.md) | Capture settings, ranking, rules, replicas, secured filters and UI widgets. For a replica used only for sorting, test a sortable attribute and explicit sort. Verify promoted results, facet counts and URL state in the existing UI. |
| Typesense | Collect schemas, query field weights, overrides, synonyms and scoped filters. Replay exact identifiers, typos and multilingual prefixes. Check tie breaking, grouped results and facet ordering before removing any custom ranking logic. |
| [PostgreSQL](https://www.meilisearch.com/docs/resources/migration/postgresql_migration.md) or [MongoDB Atlas Search](https://www.meilisearch.com/docs/resources/migration/mongodb_migration.md) | Keep the database authoritative. Trace joins, permissions and computed fields into a search document. Test related-record changes, revoked access, deletes and reads immediately after a write. Account for synchronization lag and the additional service. |
| [Qdrant](https://www.meilisearch.com/docs/resources/migration/qdrant_migration.md) or Pinecone | Record model, dimensions, preprocessing, distance metric, metadata filters and tenant boundaries. Compare retrieval on the same vectors where compatible. Judge relevant documents in the top results rather than raw scores. Test hybrid retrieval separately. Verify Pinecone export and namespace handling independently. |

## Two small tests that catch false positives

- **Variants.** A product has a red small variant and a blue large variant. A request for red and large should exclude it. Flattening colors and sizes into independent arrays can produce a false match. Try one document per variant, then recheck grouping, counts and pagination.
- **Permissions.** Create two tenants with identical titles and different private records. Try a missing or altered tenant filter, then revoke access and repeat. Check hits, totals, facets and suggestions. A leak blocks rollout even when relevance improves.
