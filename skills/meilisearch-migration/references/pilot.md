# Pilot and rollout

## Build a reversible pilot

1. Keep the existing backend as the default. Implement a second adapter behind a development flag or a separate preview route. Reuse the current UI and response contract.
2. Use a fixed, authorized sample with stable [primary keys](https://www.meilisearch.com/docs/resources/internals/primary_key.md). Allowlist fields. Reproduce relevant edge cases with synthetic records. Enforce [tenant isolation](https://www.meilisearch.com/docs/capabilities/security/getting_started.md) on the trusted side. Keep admin keys out of browser code.
3. Set searchable fields in priority order. Configure `filterableAttributes` for filters and facets and `sortableAttributes` for sorts. See [settings and query mappings](https://www.meilisearch.com/docs/resources/migration/elasticsearch_migration.md). Wait for settings and import [tasks](https://www.meilisearch.com/docs/reference/api/async-task-management/list-tasks.md) to reach `succeeded`. Stop on failure, cancellation or timeout. Reconcile IDs and sample record contents.
4. Save representative queries and expected outcomes before tuning. Include exact IDs, partial terms, typos, no-match cases, filters and permission boundaries. Hold back some queries for the final comparison.
5. Replay both engines on the same snapshot with equivalent filters, user identities and result limits. Compare baseline and tuned results separately. Without a runnable baseline, report candidate behavior and leave the delta unknown.

## Report what changed

| Measure | How to compare |
|---|---|
| Relevance | Count queries with a judged relevant hit in the first five. Report numerator, denominator and percentage-point change. Show at least one regression if any. |
| Correctness | Compare allowed IDs, counts, ordering and pagination. Test inserts, edits, deletes and visibility changes. Treat unauthorized results as a blocker. |
| Performance | Record region, hardware, sample size, concurrency, cache state and test duration. Compare p50 and p95 from the same client. Separate network time when possible. A small local test cannot predict production capacity. |
| Freshness | Measure time from source write to searchable change, including the slowest observed delete or permission revocation. |
| Effort | List code and services retired, remaining gaps, new operations and costs. Include how to reproduce the measurements. |

Use the agreed thresholds to recommend staying, iterating, moving one workload or switching. Keep a failed pilot isolated. Ask before deleting its resources.

## If moving forward

- Backfill from a consistent snapshot. Capture changes from a checkpoint at or before that snapshot. Replay inserts, updates and deletes in order with stable IDs and idempotent writes. Protect newer versions from stale retries. Reconcile drift before routing traffic.
- Keep both indexes current through the rollback window. Check tenant boundaries and update lag again. If approved, shadow a sample of reads without serving the new results. Avoid duplicating analytics and sensitive logs.
- With explicit production approval, switch a small cohort behind a flag. Increase traffic only while relevance, error rate, latency and freshness meet the agreed limits.
- On a breach, route reads back to the verified current backend. Stop expansion, investigate and reconcile before retrying. Keep the previous index and credentials until rollback is no longer needed. Obtain separate approval for retirement.
