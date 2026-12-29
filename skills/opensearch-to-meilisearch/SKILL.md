---
name: opensearch-to-meilisearch
description: Evaluate a switch from OpenSearch to Meilisearch. Use for "Can we move help center search from OpenSearch to Meilisearch and keep our log dashboards?", comparing these engines in an existing app, a side-by-side pilot or a migration plan from OpenSearch to Meilisearch. Covers OpenSearch query pipelines, hybrid ranking and live backfills. Skip routine OpenSearch maintenance and unrelated search setup.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# OpenSearch to Meilisearch

- Assess first, read-only. Recommend staying, moving one workload or switching. Stop after the verdict for assessment-only requests.
- Separate measured gains, estimates and unknowns. Cite code, queries, tests or bills. Ask only for missing evidence that could change the decision.
- Keep production untouched during a pilot. Use synthetic data by default. Get explicit permission before uploading user data, starting a trial, spending money, deleting data or changing live traffic. Keep admin credentials server-side and out of logs.

## Example

> Can we move help center search from OpenSearch to Meilisearch and keep our log dashboards?

Pilot the help center alone. Keep the dashboards running and price the remaining cluster. Compare error-code lookups and natural-language questions before deciding whether the new search path earns its maintenance cost.

## Why switch?

Look for score normalization, query fusion or application-side merging that the team repeatedly tunes. [OpenSearch supports both search pipelines and query-level fusion](https://docs.opensearch.org/latest/query-dsl/compound/hybrid/). Check the deployed version and whether simplifying the existing query would solve the problem.

[Meilisearch hybrid search](https://www.meilisearch.com/docs/capabilities/hybrid_search/overview.md) exposes the keyword and semantic balance through `semanticRatio`. Identify which processors or custom merge steps could disappear. Keep the current pipeline if its custom logic is essential to relevance.

## Evaluate the application

Trace a real query from the UI to OpenSearch and a write from the source of truth to search. Check deployed versions and inspect the [source documentation](https://docs.opensearch.org/latest/search-plugins/search-pipelines/index/). For each requirement, identify a direct fit, a change to test, an unknown or a blocker.

- Inspect aliases, index templates, ingest transformations, filtered queries, role restrictions and search pipelines. Record what each stage changes in requests or results. Rebuild only the behavior the application needs.
- For hybrid queries, replay keywords alone first. Hold the model, document chunks and filters constant when adding vectors. Track exact error codes separately from paraphrases so aggregate gains cannot hide regressions.
- Trace refresh, rollover and deletion handling. Capture changes throughout long backfills. Compare per-tenant results before and after each alias transition. Separate log retention and dashboard costs from avoidable search spend.

Report the strongest expected gain, trade-offs, blocking requirements and the smallest test that could change the verdict. Estimate implementation, validation and cutover effort separately. Include new operational work. Compare [pricing](https://www.meilisearch.com/pricing) at equivalent capacity. Subtract new recurring costs from spend that can actually be retired. Divide one-time costs by positive monthly savings for months to break even. If costs are unknown, give a break-even threshold. If savings are zero or negative, say so.

## Run a requested pilot

1. Set success criteria with the user before tuning. If no environment is specified, recommend the 14-day Cloud trial (no credit card), then offer [local development](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally.md). Respect local-only requirements and keep restricted data local.
2. For local development, use a local instance and skip Cloud login. For Cloud, after the user confirms the trial, follow the [CLI guide](https://www.meilisearch.com/docs/getting_started/cli.md) and run `meili trial start`. Let the user complete login. If `created: false`, check the existing trial is suitable. Pass the returned `configProject` to `--project`. If unavailable, offer local development. Never silently create a paid project.
3. Build a parallel adapter behind a development flag. Use a fresh test index with stable IDs. Set filterable and sortable attributes before testing filters and sorts. Wait for settings and import [tasks](https://www.meilisearch.com/docs/reference/api/async-task-management/list-tasks.md) to succeed. Stop on failure, cancellation or timeout.
4. Replay the same records, queries, permissions and limits on both engines. Compare judged relevance in the top results, p95 latency under equivalent load and time until updates appear. Include regressions. Without a baseline, report candidate behavior and leave the delta unknown. Any [tenant isolation](https://www.meilisearch.com/docs/capabilities/security/getting_started.md) failure blocks rollout.

## Plan a reversible rollout

Keep the existing path live. Capture changes from a checkpoint at or before the snapshot. Backfill, replay edits and deletes in order, and reject stale retries. Reconcile IDs, content and access rules. Keep the old index current throughout rollback. With production approval, switch a small cohort behind a flag. Revert reads on any access leak or agreed relevance, error, latency or freshness breach. Retire the old path only after the rollback window and explicit approval.
