# Luma Workforce — Cost Model

Status: **proposal, not yet implemented**. This document covers how model/tool cost is measured, stored, rolled up, and enforced (technical principles 6 and 10).

## 1. What gets measured

Every model invocation produces a `model_usage` row with `input_tokens`, `output_tokens`, and a computed `cost_usd`. Every tool invocation produces a `tool_calls` row with an optional `cost_usd` (null when the tool is free or cost isn't known — e.g., most read-only research calls in M001). Nothing about cost is inferred after the fact; it's computed and stored at the moment the call completes, using the pricing known at that time.

## 2. Where pricing data lives

**Decision for M001: a versioned pricing config in code (`packages/providers/pricing.ts`), not a database table.**

Rationale: M001 uses one or two models from one provider. A DB-backed `model_pricing` table (with `effective_from` history) is the "correct" long-term answer once multiple providers/models are in play and prices change often enough that historical accuracy matters — but building that table now, for one model, is exactly the kind of premature infrastructure principle 14 warns against. A code-level config is:
- Trivial to version (git history *is* the price history — good enough at this scale).
- Trivial to read at cost-computation time (no extra query on the hot path).
- Trivial to migrate to a DB table later: `model_usage.cost_usd` is already a stored, computed value per row, so a later switch to DB-backed pricing doesn't require touching historical data — only how *future* rows get their price.

Revisit this the moment either becomes true: (a) more than ~3 provider/model combinations are in active use, or (b) cost needs to reflect price-at-time-of-call for compliance/billing reasons beyond internal cost tracking.

```ts
// packages/providers/pricing.ts (shape, not final values)
export const MODEL_PRICING: Record<string, { inputPer1kUsd: number; outputPer1kUsd: number }> = {
  "openai:gpt-4.1": { inputPer1kUsd: 0.002, outputPer1kUsd: 0.008 },
  // ...
};
```

## 3. Computing cost per call

At the point a `ModelProvider.complete()` call returns:
```
cost_usd = (usage.inputTokens / 1000) * pricing.inputPer1kUsd
         + (usage.outputTokens / 1000) * pricing.outputPer1kUsd
```
Written into `model_usage` alongside the token counts, in the same transaction as the run's state update — cost is never a separate, best-effort background computation that can silently fail to happen.

## 4. Rollups

No materialized `mandates.actual_cost_usd` column for M001 (premature — one more thing to keep in sync). Cost rollups are computed on read:

```sql
select
  m.id as mandate_id,
  coalesce(sum(mu.cost_usd), 0) + coalesce(sum(tc.cost_usd), 0) as total_cost_usd
from mandates m
left join runs r on r.task_id in (select id from tasks where mandate_id = m.id)
left join model_usage mu on mu.run_id = r.id
left join tool_calls tc on tc.run_id = r.id
where m.id = :mandate_id
group by m.id;
```

Exposed as a single read-model function used by both the inspector UI and the budget-enforcement check described below, so there's exactly one definition of "mandate cost." If this query becomes a performance problem at higher volume, promote it to a view or materialized rollup then — not before.

## 5. Budget enforcement

- `mandates.max_cost_usd` is an optional ceiling set at mandate creation (M001's test mandate should set a small, explicit value, e.g. $2.00, specifically so the "budget exceeded halts the mandate" checklist item in MILESTONE_001.md can be exercised).
- Before starting each new `run`, the worker computes the mandate's current total cost (query above) and refuses to start the run if it's already at or over `max_cost_usd`. The mandate transitions to a `failed`/blocked state with a reason, and the founder sees why in the inspector — not a silent stop.
- This is a pre-flight check (before spending more), not a post-hoc alarm — it can't prevent the call that pushes cost slightly over the ceiling, but it guarantees no *new* run starts once the ceiling is already breached.

## 6. Tool cost

- Most M001 tools (web search / company lookup) are either free within the vendor's plan or metered separately from the model cost. `tool_calls.cost_usd` stays null unless the specific tool integration reports a per-call cost, in which case it's populated the same way as model cost — at completion, stored on the row.
- No cost is fabricated or estimated for a tool that doesn't report one; null means "unknown/not applicable," not zero, so cost rollups aren't silently wrong about tools that do have a real cost not yet wired up.

## 7. What the founder/inspector can see

- Per-mandate total cost (rollup above).
- Cost broken down by task → employee → run, so it's visible which employee/step was expensive.
- Cost broken down by model call vs. tool call.
- For M001 specifically: confirmation that the total mandate cost stayed within `max_cost_usd`, and if not, exactly which run would have exceeded it and was blocked.

## 8. Non-goals for M001

- No customer-facing billing, invoicing, or plan/quota system — that's explicitly out of scope per the product brief. This cost model is for internal operational visibility only.
- No cross-mandate or cross-company aggregate cost dashboards — single mandate/company inspection is sufficient to prove the mechanism.
