# Luma Workforce — Cost Model

Status: **approved for foundation work**. This document covers how model/tool cost is measured, stored, rolled up, and enforced (technical principles 6 and 10), including the M001 spend ceilings approved in the architecture review. Those ceilings are development safety limits, not final product pricing assumptions.

## 1. What gets measured

Every model invocation produces a `model_usage` row with `input_tokens`, `output_tokens`, and a computed `cost_usd`. Every tool invocation produces a `tool_calls` row with an optional `cost_usd` (null when the tool is free or cost isn't known — e.g., most read-only research calls in M001). Nothing about cost is inferred after the fact; it's computed and stored at the moment the call completes, using the pricing known at that time.

## 2. Where pricing data lives

**Decision for M001: a versioned pricing config in code (`packages/providers/pricing.ts`), not a database table**, keyed by `provider:model`. This is one entry in the same `LimitsConfig`-adjacent configuration surface described in SECURITY_AND_EXECUTION.md §1a — cost and limits are both "configuration," resolved the same way, not two separate mechanisms.

Rationale: M001 uses one live provider (Bedrock) plus the mock provider (free, `cost_usd = 0` always). A DB-backed `model_pricing` table (with `effective_from` history) is the "correct" long-term answer once multiple providers/models are in play and prices change often enough that historical accuracy matters — but building that table now, for one live model, is exactly the kind of premature infrastructure principle 14 warns against. A code-level config is:
- Trivial to version (git history *is* the price history — good enough at this scale).
- Trivial to read at cost-computation time (no extra query on the hot path).
- Trivial to migrate to a DB table later: `model_usage.cost_usd` is already a stored, computed value per row, so a later switch to DB-backed pricing doesn't require touching historical data — only how *future* rows get their price.

Revisit this the moment either becomes true: (a) more than ~3 provider/model combinations are in active use, or (b) cost needs to reflect price-at-time-of-call for compliance/billing reasons beyond internal cost tracking.

```ts
// packages/providers/pricing.ts (shape, not final values — confirm actual Bedrock
// per-model pricing against AWS's published rates before relying on this for real budgets)
export const MODEL_PRICING: Record<string, { inputPer1kUsd: number; outputPer1kUsd: number }> = {
  "mock:*":              { inputPer1kUsd: 0,      outputPer1kUsd: 0 },
  "bedrock:<model-id>":  { inputPer1kUsd: 0.003,   outputPer1kUsd: 0.015 }, // placeholder, set per actual model chosen
};
```

## 3. Computing cost per call

At the point a `ModelProvider.complete()` call returns:
```
cost_usd = (usage.inputTokens / 1000) * pricing.inputPer1kUsd
         + (usage.outputTokens / 1000) * pricing.outputPer1kUsd
```
Written into `model_usage` alongside the token counts, in the same transaction as the run's state update — cost is never a separate, best-effort background computation that can silently fail to happen. `DeterministicMockProvider` always reports `cost_usd = 0` with fixed, scripted token counts, so mock-driven test runs never touch the real pricing table and never accumulate real spend.

## 4. Rollups

No materialized `mandates.actual_cost_usd` column for M001 (premature — one more thing to keep in sync). Cost rollups are computed on read:

```sql
select
  m.id as mandate_id,
  coalesce(sum(mu.cost_usd), 0) + coalesce(sum(tc.cost_usd), 0) as total_cost_usd
from mandates m
left join runs r on r.mandate_id = m.id   -- runs.mandate_id is denormalized (DATA_MODEL.md), no join through tasks needed
left join model_usage mu on mu.run_id = r.id
left join tool_calls tc on tc.run_id = r.id
where m.id = :mandate_id
group by m.id;
```

Exposed as a single read-model function used by both the inspector UI and the budget-enforcement check described below, so there's exactly one definition of "mandate cost." If this query becomes a performance problem at higher volume, promote it to a view or materialized rollup then — not before.

## 5. Budget enforcement (approved M001 ceilings)

Two ceilings, both from SECURITY_AND_EXECUTION.md §1, both defaults in the shared limits/pricing config and both overridable per mandate via `mandates.limits_override`:

- **Per-run ceiling: $0.20.** Before each model call within a run, the worker checks that run's cumulative `model_usage.cost_usd` against `effective_limits.max_spend_usd_per_run`. A call that would be started after the ceiling is already reached does not start; the run is marked `failed` with a `run.limit_exceeded` event.
- **Per-mandate ceiling: $0.50.** Before starting each new `run`, the worker computes the mandate's current total cost (§4 query) and refuses to start the run if it's already at or over `effective_limits.max_spend_usd_per_mandate`. The mandate transitions to `blocked`/`failed` with a `mandate.budget_exceeded` event, and the founder sees why in the inspector — not a silent stop.

Both are pre-flight checks (before spending more), not post-hoc alarms — they can't prevent the single call that pushes cost slightly over a ceiling, but they guarantee no *new* run or call starts once a ceiling is already breached. The `effective_limits` snapshot on each `runs` row (DATA_MODEL.md) records exactly which ceiling applied to that run, which matters once these defaults can be overridden per mandate.

## 6. Tool cost

- Most M001 tools (web search / company lookup) are either free within the vendor's plan or metered separately from the model cost. `tool_calls.cost_usd` stays null unless the specific tool integration reports a per-call cost, in which case it's populated the same way as model cost — at completion, stored on the row.
- No cost is fabricated or estimated for a tool that doesn't report one; null means "unknown/not applicable," not zero, so cost rollups aren't silently wrong about tools that do have a real cost not yet wired up.
- Tool cost counts toward the same per-run and per-mandate ceilings in §5 (the rollup query already sums `tool_calls.cost_usd` alongside `model_usage.cost_usd`).

## 7. What the founder/inspector can see

- Per-mandate total cost (rollup above), and how close it is to `max_cost_usd`/the per-mandate ceiling.
- Cost broken down by task → employee → run, so it's visible which employee/step was expensive.
- Cost broken down by model call vs. tool call.
- For M001 specifically: confirmation that the total mandate cost stayed within the $0.50 ceiling, and if not, exactly which run would have exceeded it and was blocked — traceable via that run's `effective_limits` and the `mandate.budget_exceeded` event.

## 8. Non-goals for M001

- No customer-facing billing, invoicing, or plan/quota system — that's explicitly out of scope per the product brief. This cost model is for internal operational visibility only.
- No cross-mandate or cross-company aggregate cost dashboards — single mandate/company inspection is sufficient to prove the mechanism.
- The $0.20 / $0.50 figures are development safety limits sized to make the M001 test mandate cheap and to prove the enforcement mechanism fires — they are not a projection of real per-mandate cost at production scale and must not be treated as pricing guidance.
