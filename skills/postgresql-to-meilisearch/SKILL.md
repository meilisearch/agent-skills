---
name: postgresql-to-meilisearch
description: Evaluate a switch from PostgreSQL to Meilisearch. Use for "Should we move Postgres full-text search to Meilisearch?", comparing these engines in an existing app, a side-by-side pilot or a migration plan from PostgreSQL to Meilisearch. Covers PostgreSQL full-text search, joins, row permissions and synchronization lag. Skip routine PostgreSQL maintenance and unrelated search setup.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# PostgreSQL to Meilisearch

- Assess first, read-only. Recommend staying, moving one workload or switching. Stop after the verdict for assessment-only requests.
- Separate measured gains, estimates and unknowns. Cite code, queries, tests or bills. Ask only for missing evidence that could change the decision.
- Keep production untouched during a pilot. Use synthetic data by default. Get explicit permission before uploading user data, starting a trial, spending money, deleting data or changing live traffic. Keep admin credentials server-side and out of logs.

## Example

> Should we move Postgres full-text search to Meilisearch?

Keep PostgreSQL authoritative. If indexed queries already meet latency and relevance goals, the extra synchronization service may be unjustified. For a missed-search problem, replay the failed queries and check whether improved retrieval outweighs stale reads.

## Why switch?

Look for multiple SQL paths combining full-text ranking, [trigram similarity](https://www.postgresql.org/docs/current/pgtrgm.html) and separate counts for each facet. Check their query plans and whether peak search traffic slows transactional work.

[Meilisearch can return facet counts with hits](https://www.meilisearch.com/docs/capabilities/filtering_sorting_faceting/how_to/filter_with_facets.md). Compare database CPU, write latency and requests per search against the indexed SQL baseline. Weigh any relief against synchronization lag and operating a second service. Preserve SQL for reads that require immediate consistency.

## Evaluate the application

Trace a real query from the UI to PostgreSQL and a write from the source of truth to search. Check deployed versions and inspect the [migration guide](https://www.meilisearch.com/docs/resources/migration/postgresql_migration.md). For each requirement, identify a direct fit, a change to test, an unknown or a blocker.

- Inspect `tsvector` construction, `tsquery` parsing, language configuration, ranking, trigram fallback, joins and row-level policies. Compare against a tuned SQL baseline. Separate search time from fetching and rendering records.
- Build a projection of permitted fields with stable IDs. Enumerate which documents must refresh when a joined row changes. Test an author rename, transaction rollback, record deletion and immediately reading after a write.
- Treat authorization as a separate requirement. Test two users with identical ticket titles. Revoke one user's membership and verify hits, counts and suggestions before synchronization catches up. Keep sensitive reads on the authoritative path if necessary.

Report the strongest expected gain, trade-offs, blocking requirements and the smallest test that could change the verdict. Estimate implementation, validation and cutover effort separately. Include new operational work. Compare [pricing](https://www.meilisearch.com/pricing) at equivalent capacity. Subtract new recurring costs from spend that can actually be retired. Divide one-time costs by positive monthly savings for months to break even. If costs are unknown, give a break-even threshold. If savings are zero or negative, say so.

## Run a requested pilot

1. Set success criteria with the user before tuning. If no environment is specified, recommend the 14-day Cloud trial (no credit card), then offer [local development](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally.md). Respect local-only requirements and keep restricted data local.
2. For local development, use a local instance and skip Cloud login. For Cloud, after the user confirms the trial, follow the [CLI guide](https://www.meilisearch.com/docs/getting_started/cli.md) and run `meili trial start`. Let the user complete login. If `created: false`, check the existing trial is suitable. Pass the returned `configProject` to `--project`. If unavailable, offer local development. Never silently create a paid project.
3. Build a parallel adapter behind a development flag. Use a fresh test index with stable IDs. Set filterable and sortable attributes before testing filters and sorts. Wait for settings and import [tasks](https://www.meilisearch.com/docs/reference/api/async-task-management/list-tasks.md) to succeed. Stop on failure, cancellation or timeout.
4. Replay the same records, queries, permissions and limits on both engines. Compare judged relevance in the top results, p95 latency under equivalent load and time until updates appear. Include regressions. Without a baseline, report candidate behavior and leave the delta unknown. Any [tenant isolation](https://www.meilisearch.com/docs/capabilities/security/getting_started.md) failure blocks rollout.

## Plan a reversible rollout

Keep the existing path live. Capture changes from a checkpoint at or before the snapshot. Backfill, replay edits and deletes in order, and reject stale retries. Reconcile IDs, content and access rules. Keep the old index current throughout rollback. With production approval, switch a small cohort behind a flag. Revert reads on any access leak or agreed relevance, error, latency or freshness breach. Retire the old path only after the rollback window and explicit approval.
