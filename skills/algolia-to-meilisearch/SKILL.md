---
name: algolia-to-meilisearch
description: Evaluate a switch from Algolia to Meilisearch. Use for "What would we gain by moving our Algolia storefront to Meilisearch?", comparing these engines in an existing app, a side-by-side pilot or a migration plan from Algolia to Meilisearch. Covers Algolia ranking rules, replicas, InstantSearch widgets and contract savings. Skip routine Algolia maintenance and unrelated search setup.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# Algolia to Meilisearch

- Assess first, read-only. Recommend staying, moving one workload or switching. Stop after the verdict for assessment-only requests.
- Separate measured gains, estimates and unknowns. Cite code, queries, tests or bills. Ask only for missing evidence that could change the decision.
- Keep production untouched during a pilot. Use synthetic data by default. Get explicit permission before uploading user data, starting a trial, spending money, deleting data or changing live traffic. Keep admin credentials server-side and out of logs.

## Example

> What would we gain by moving our Algolia storefront to Meilisearch?

Start with a popular category and a promotion. Replay the same search with merchandising rules enabled. A lower invoice is valuable only if the new results preserve promotions and the team can actually reduce its Algolia commitment.

## Why switch?

Look for a bill that grows with search traffic. [Algolia Grow](https://www.algolia.com/pricing) charges for search requests and records. Verify the actual plan, included usage and negotiated rates. Use billed requests rather than counting keystrokes.

[Meilisearch Cloud](https://www.meilisearch.com/pricing) charges by instance hours, disk and outbound bandwidth, with no per-search fee. Model a normal month and a seasonal peak. Include any extra capacity needed at peak. Recommend switching on price only if the savings survive those costs and the remaining contract.

## Evaluate the application

Trace a real query from the UI to Algolia and a write from the source of truth to search. Check deployed versions and inspect the [migration guide](https://www.meilisearch.com/docs/resources/migration/algolia_migration.md). For each requirement, identify a direct fit, a change to test, an unknown or a blocker.

- Inventory primary indexes, replicas, custom ranking, rules, synonyms and secured filters. Distinguish replicas used only for sorting from replicas with different relevance strategies. Test explicit sorting on a sortable field for the former.
- Reuse the storefront on a preview route. Check InstantSearch widget compatibility, URL state, refinement counts, pinned products, empty queries and pagination. Compare a promoted query with a control query outside the promotion.
- Reproduce user restrictions on the trusted side. Verify that changing a browser filter cannot reveal another user's hits or facets. Include retained minimum commitments and migration overlap in the cost estimate.

Report the strongest expected gain, trade-offs, blocking requirements and the smallest test that could change the verdict. Estimate implementation, validation and cutover effort separately. Include new operational work. Compare [pricing](https://www.meilisearch.com/pricing) at equivalent capacity. Subtract new recurring costs from spend that can actually be retired. Divide one-time costs by positive monthly savings for months to break even. If costs are unknown, give a break-even threshold. If savings are zero or negative, say so.

## Run a requested pilot

1. Set success criteria with the user before tuning. If no environment is specified, recommend the 14-day Cloud trial (no credit card), then offer [local development](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally.md). Respect local-only requirements and keep restricted data local.
2. For local development, use a local instance and skip Cloud login. For Cloud, after the user confirms the trial, follow the [CLI guide](https://www.meilisearch.com/docs/getting_started/cli.md) and run `meili trial start`. Let the user complete login. If `created: false`, check the existing trial is suitable. Pass the returned `configProject` to `--project`. If unavailable, offer local development. Never silently create a paid project.
3. Build a parallel adapter behind a development flag. Use a fresh test index with stable IDs. Set filterable and sortable attributes before testing filters and sorts. Wait for settings and import [tasks](https://www.meilisearch.com/docs/reference/api/async-task-management/list-tasks.md) to succeed. Stop on failure, cancellation or timeout.
4. Replay the same records, queries, permissions and limits on both engines. Compare judged relevance in the top results, p95 latency under equivalent load and time until updates appear. Include regressions. Without a baseline, report candidate behavior and leave the delta unknown. Any [tenant isolation](https://www.meilisearch.com/docs/capabilities/security/getting_started.md) failure blocks rollout.

## Plan a reversible rollout

Keep the existing path live. Capture changes from a checkpoint at or before the snapshot. Backfill, replay edits and deletes in order, and reject stale retries. Reconcile IDs, content and access rules. Keep the old index current throughout rollback. With production approval, switch a small cohort behind a flag. Revert reads on any access leak or agreed relevance, error, latency or freshness breach. Retire the old path only after the rollback window and explicit approval.
