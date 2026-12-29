---
name: elasticsearch-to-meilisearch
description: Evaluate a switch from Elasticsearch to Meilisearch. Use for "Should we replace Elasticsearch with Meilisearch if we also use it for reporting?", comparing these engines in an existing app, a side-by-side pilot or a migration plan from Elasticsearch to Meilisearch. Covers Elasticsearch mappings, nested variants, relevance tuning and shared cluster costs. Skip routine Elasticsearch maintenance and unrelated search setup.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# Elasticsearch to Meilisearch

- Assess first, read-only. Recommend staying, moving one workload or switching. Stop after the verdict for assessment-only requests.
- Separate measured gains, estimates and unknowns. Cite code, queries, tests or bills. Ask only for missing evidence that could change the decision.
- Keep production untouched during a pilot. Use synthetic data by default. Get explicit permission before uploading user data, starting a trial, spending money, deleting data or changing live traffic. Keep admin credentials server-side and out of logs.

## Example

> Should we replace Elasticsearch with Meilisearch if we also use it for reporting?

Separate product search from reporting. If finance still needs the same cluster capacity, count no infrastructure savings. Check whether a smaller query builder or better handling of misspellings would justify maintaining two systems.

## Why switch?

Look for repeated [fuzzy match settings](https://www.elastic.co/docs/reference/query-languages/query-dsl/query-dsl-match-query), separate autocomplete queries and fallback retries. [Meilisearch includes typo tolerance and prefix matching](https://www.meilisearch.com/docs/capabilities/full_text_search/overview.md). The potential gain is fewer query paths to maintain.

Replay misspellings, partial names and exact identifiers with the current configuration and Meilisearch defaults. Count retries eliminated and intended products returned in the top five. If the existing query is already simple and accurate, give this argument little weight.

## Evaluate the application

Trace a real query from the UI to Elasticsearch and a write from the source of truth to search. Check deployed versions and inspect the [migration guide](https://www.meilisearch.com/docs/resources/migration/elasticsearch_migration.md). For each requirement, identify a direct fit, a change to test, an unknown or a blocker.

- Inventory mappings, language analyzers, synonyms, boosts and query templates. Replay exact SKUs, prefixes, accented names and failed searches. Check whether removing custom tuning preserves the intended ranking.
- For nested variants, create a product with red small and blue large variants. A red large filter must exclude it. Independent color and size arrays lose that relationship. Try one document per variant and recheck grouping, counts and pagination.
- Separate facet counts from scripts, nested aggregations and reporting pipelines. Keep reports on their existing backend until equivalent outputs are demonstrated. Check index aliases and ingestion jobs for other consumers.

Report the strongest expected gain, trade-offs, blocking requirements and the smallest test that could change the verdict. Estimate implementation, validation and cutover effort separately. Include new operational work. Compare [pricing](https://www.meilisearch.com/pricing) at equivalent capacity. Subtract new recurring costs from spend that can actually be retired. Divide one-time costs by positive monthly savings for months to break even. If costs are unknown, give a break-even threshold. If savings are zero or negative, say so.

## Run a requested pilot

1. Set success criteria with the user before tuning. If no environment is specified, recommend the 14-day Cloud trial (no credit card), then offer [local development](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally.md). Respect local-only requirements and keep restricted data local.
2. For local development, use a local instance and skip Cloud login. For Cloud, after the user confirms the trial, follow the [CLI guide](https://www.meilisearch.com/docs/getting_started/cli.md) and run `meili trial start`. Let the user complete login. If `created: false`, check the existing trial is suitable. Pass the returned `configProject` to `--project`. If unavailable, offer local development. Never silently create a paid project.
3. Build a parallel adapter behind a development flag. Use a fresh test index with stable IDs. Set filterable and sortable attributes before testing filters and sorts. Wait for settings and import [tasks](https://www.meilisearch.com/docs/reference/api/async-task-management/list-tasks.md) to succeed. Stop on failure, cancellation or timeout.
4. Replay the same records, queries, permissions and limits on both engines. Compare judged relevance in the top results, p95 latency under equivalent load and time until updates appear. Include regressions. Without a baseline, report candidate behavior and leave the delta unknown. Any [tenant isolation](https://www.meilisearch.com/docs/capabilities/security/getting_started.md) failure blocks rollout.

## Plan a reversible rollout

Keep the existing path live. Capture changes from a checkpoint at or before the snapshot. Backfill, replay edits and deletes in order, and reject stale retries. Reconcile IDs, content and access rules. Keep the old index current throughout rollback. With production approval, switch a small cohort behind a flag. Revert reads on any access leak or agreed relevance, error, latency or freshness breach. Retire the old path only after the rollback window and explicit approval.
