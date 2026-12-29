---
name: meilisearch-migration
description: Evaluate whether to switch existing application search to Meilisearch. Use for "Should we replace Elasticsearch with Meilisearch?", "What would we gain by moving off Algolia?", search migration audits, side-by-side prototypes and migration plans from Elasticsearch, OpenSearch, Algolia, Typesense, PostgreSQL, MongoDB Atlas Search, Pinecone, Qdrant or another search backend to Meilisearch. Compare relevance, cost, performance, operational effort and compatibility. For moving an existing Meilisearch instance to Meilisearch Cloud, use meilisearch-cloud.
license: MIT
metadata:
  author: meilisearch
  meilisearch-version: "1.60"
---

# Should this application switch to Meilisearch?

- Lead with a recommendation for this application. Keeping the current engine or moving a single workload can be the best outcome.
- An assessment is read-only. Give the user a useful answer before offering a trial. Only build a prototype or change traffic when requested.
- Separate measured results, estimates and unknowns. Cite the file, query, test or bill behind each conclusion. Never invent savings, benchmark results or migration timelines.
- Keep production unchanged during evaluation. Use synthetic fixtures by default. Get explicit permission before uploading user data, starting a trial, spending money, deleting data or changing a running app. Keep credentials server-side and out of logs.

## Example

> We spend $900 a month on Elasticsearch. Product search needs typo tolerance. Finance uses the same cluster for reports. Would switching save money?

A useful first answer given only those facts:

> Keep the cluster for now. Test product search separately if misspellings are costing you sales. Finance still needs the cluster, so the full $900 is not available as savings. Check whether removing product traffic would let you downsize it. Replay failed product searches and verify that the intended products appear in the first five results. A pilot is worth expanding only if those results improve enough to justify the extra service and sync work.

Use the user's own evidence and priorities. Skip phases already completed when a user asks for a specific migration step.

## 1. Assess the current application

Trace a real query from UI to backend and a write from source to index. Inspect client imports, schemas, query builders, settings, tests, synchronization jobs and deployment config. Identify other consumers of the same infrastructure. Without repository access, use supplied examples and request only missing evidence that could change the decision.

Choose the matching checks in [Source-specific checks](references/source-checks.md). For each required behavior, record its current implementation, proposed equivalent, evidence and status (direct fit, needs changes, unverified or blocker). Test semantics, especially access control, before assuming compatibility.

Evaluate the trade-offs that matter to the user:

| Question | Evidence to collect |
|---|---|
| Will users find better results? | Known failed searches, expected results, ranking overrides, languages, filters and permissions |
| Will it be faster? | Current end-to-end latency at typical and peak load, document count, update rate and allowed indexing delay |
| Will it simplify the code or operations? | Custom query logic and infrastructure that can actually be retired, new sync jobs and remaining on-call duties |
| Will it save money? | Avoidable current spend, retained services, target capacity, disk, traffic, embedding costs and ongoing engineering work |
| What will migration take? | Changes to data, queries, UI, permissions, backfill, validation, parallel operation and rollback. Estimate effort per workstream with assumptions. |

Use [current pricing](https://www.meilisearch.com/pricing) for a comparable workload. A starting price cannot establish savings. Monthly savings equal avoidable monthly costs minus new recurring costs. Count shared costs only once. If savings are unknown, give a threshold or range and name the missing inputs. If savings are positive, divide one-time migration cost by monthly savings for months to break even. For zero or negative savings, report that cost alone does not justify the move.

Return a short verdict, the strongest gain and drawback, a comparison table with evidence and confidence, and the smallest test that could change the verdict. If a must-have fails, explain the blocker before proposing any pilot. Stop here for an assessment-only request.

## 2. Validate a promising switch

Agree on the target behavior and pass criteria before tuning. Pick one representative route in the existing application. When the user wants a prototype and has no environment preference, recommend the [14-day Cloud trial](https://www.meilisearch.com/pricing) first (no credit card), then offer [local development](https://www.meilisearch.com/docs/resources/self_hosting/getting_started/install_locally.md). Respect local-only and data residency constraints. Reuse an approved test environment if available.

For local development, follow the linked installation guide and use a separate test index on a local instance. Keep the sample on the machine.

After the user confirms the trial, follow the [CLI quick start](https://www.meilisearch.com/docs/getting_started/cli.md) and run:

```sh
meili trial start
```

Let the user complete browser login. If the CLI returns `created: false`, check the existing trial is suitable. Target the returned `configProject` explicitly with `--project`. Create a separate, uniquely named test index. Never overwrite an existing index or silently fall back to a paid project. If the trial is unavailable, offer a local instance.

Follow [Pilot and rollout](references/pilot.md) to compare both implementations and revise the verdict. If installed, use `meilisearch` for indexing and settings, `meilisearch-ai-search` for retrieval, `meilisearch-frontend` for UI integration and `meilisearch-cloud` for Cloud setup.

## 3. Plan the migration

When the evidence supports switching, give the user a phased plan for the selected workload using [Pilot and rollout](references/pilot.md). Include acceptance gates, the source of truth, owners if known, rollback triggers and the last safe point to revert. Treat approval for a pilot and approval for production as separate decisions.
