---
name: mongodb-to-meilisearch
description: Evaluate a switch from MongoDB Atlas Search to Meilisearch. Use for "Should we move MongoDB Atlas Search to Meilisearch while keeping MongoDB?", comparing these engines in an existing app, a side-by-side pilot or a migration plan from MongoDB Atlas Search to Meilisearch. Covers MongoDB Atlas Search pipelines, document projections and change streams. Skip routine MongoDB Atlas Search maintenance and unrelated search setup.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# MongoDB Atlas Search to Meilisearch

- Assess first, read-only. Recommend staying, moving one workload or switching. Stop after the verdict for assessment-only requests.
- Separate measured gains, estimates and unknowns. Cite code, queries, tests or bills. Ask only for missing evidence that could change the decision.
- Keep production untouched during a pilot. Use synthetic data by default. Get explicit permission before uploading user data, starting a trial, spending money, deleting data or changing live traffic. Keep admin credentials server-side and out of logs.

## Example

> Should we move MongoDB Atlas Search to Meilisearch while keeping MongoDB?

Keep MongoDB as the system of record. Trace one aggregation from search to the final result. If the slow part is a downstream lookup, replacing search alone may leave the bottleneck intact.

## Why switch?

Look for multiple [Atlas Search autocomplete mappings](https://www.mongodb.com/docs/search/indexes/field-types/autocomplete-type/) and query branches maintained for different fields. [Meilisearch prefix matching and typo tolerance](https://www.meilisearch.com/docs/capabilities/full_text_search/overview.md) may reduce this configuration.

Replay short prefixes, misspelled names and exact matches. List the mappings and query branches that can actually be retired. Compare that maintenance saving with the new projection and change stream work. Keep Atlas Search if moving adds more complexity than it removes.

## Evaluate the application

Trace a real query from the UI to MongoDB Atlas Search and a write from the source of truth to search. Check deployed versions and inspect the [migration guide](https://www.meilisearch.com/docs/resources/migration/mongodb_migration.md). For each requirement, identify a direct fit, a change to test, an unknown or a blocker.

- Inspect Atlas Search index mappings, analyzers, compound clauses, facets and the stages around `$search` and `$searchMeta`. Separate selection and scoring from later lookups, projections and permission checks. Compare counts after all filters.
- Build an allowlisted search document with a stable string representation of its ID. Test missing fields, nested arrays, type conversions and updates to related collections. Exclude private fields at projection time.
- Identify the change source and durable checkpoint. For change streams, test interruption, resume and a missing resume point. Rebuild from a consistent snapshot if continuity is lost. Test removal of a field and deletion of a document, including stale retries.

Report the strongest expected gain, trade-offs, blocking requirements and the smallest test that could change the verdict. Estimate implementation, validation and cutover effort separately. Include new operational work. Compare [pricing](https://www.meilisearch.com/pricing) at equivalent capacity. Subtract new recurring costs from spend that can actually be retired. Divide one-time costs by positive monthly savings for months to break even. If costs are unknown, give a break-even threshold. If savings are zero or negative, say so.

## Run a requested pilot

1. Set success criteria with the user before tuning. If no environment is specified, recommend the 14-day Cloud trial (no credit card), then offer [local development](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally.md). Respect local-only requirements and keep restricted data local.
2. For local development, use a local instance and skip Cloud login. For Cloud, after the user confirms the trial, follow the [CLI guide](https://www.meilisearch.com/docs/getting_started/cli.md) and run `meili trial start`. Let the user complete login. If `created: false`, check the existing trial is suitable. Pass the returned `configProject` to `--project`. If unavailable, offer local development. Never silently create a paid project.
3. Build a parallel adapter behind a development flag. Use a fresh test index with stable IDs. Set filterable and sortable attributes before testing filters and sorts. Wait for settings and import [tasks](https://www.meilisearch.com/docs/reference/api/async-task-management/list-tasks.md) to succeed. Stop on failure, cancellation or timeout.
4. Replay the same records, queries, permissions and limits on both engines. Compare judged relevance in the top results, p95 latency under equivalent load and time until updates appear. Include regressions. Without a baseline, report candidate behavior and leave the delta unknown. Any [tenant isolation](https://www.meilisearch.com/docs/capabilities/security/getting_started.md) failure blocks rollout.

## Plan a reversible rollout

Keep the existing path live. Capture changes from a checkpoint at or before the snapshot. Backfill, replay edits and deletes in order, and reject stale retries. Reconcile IDs, content and access rules. Keep the old index current throughout rollback. With production approval, switch a small cohort behind a flag. Revert reads on any access leak or agreed relevance, error, latency or freshness breach. Retire the old path only after the rollback window and explicit approval.
