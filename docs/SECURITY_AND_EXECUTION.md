# Luma Workforce — Security & Execution Constraints

Status: **proposal, not yet implemented**. This document is the concrete enforcement of technical principles 6–11 (hard limits, no uncontrolled loops, approval gates, auditability, idempotency) and the authn/authz model.

## 1. Hard limits

Enforced by the worker, not by the model. Defaults below are starting points for M001 and must be confirmed by the product owner (see ARCHITECTURE.md open questions) — they are deliberately conservative.

| limit | scope | default proposal | enforced by |
|---|---|---|---|
| max model calls per run | run | 8 | worker checks `runs.step_count` before each call |
| max tool calls per run | run | 10 | worker checks `runs.tool_call_count` before each call |
| max retries per task | task | 2 attempts total (1 retry), exponential backoff (e.g. 2s, 8s) | worker, on run failure, before starting a new `runs` row |
| max wall-clock time per run | run | 3 minutes | worker cancels the run and marks it `timed_out` |
| max cost per mandate | mandate | `mandates.max_cost_usd`, e.g. $2.00 for the M001 test mandate | worker checks cumulative `model_usage.cost_usd` + `tool_calls.cost_usd` for the mandate before starting each new run |
| max task fan-out | mandate | a single plan may create at most 10 tasks in M001 | worker rejects excess task creation from a planning run |
| max task depth | mandate | 3 levels (Aria → Sana → Researcher) for M001 | worker rejects a task assignment that would exceed the reporting-line depth |
| max revisions | task | 1 (see `tasks.max_revisions`) | worker, on the second `revision_requested` decision, auto-escalates instead of re-running |

Any limit being hit is itself an event (`run.limit_exceeded`, `mandate.budget_exceeded`, etc.) so it shows up in the inspector, not just in logs.

## 2. No uncontrolled agent-to-agent loops

- Structural: there is no function in `packages/core` or `apps/worker` that lets a run invoke another employee's model or tool call. The only way work reaches another employee is `create task → event → worker claims task → new run`.
- The worker is the single place that decides "what runs next." No employee's run schedules another run directly, even indirectly through a shared queue client — the worker owns all queue writes for task assignment.
- The review cycle (Sana ↔ Researcher) is the one place M001 has a natural loop risk. It is capped by `tasks.max_revisions` and auto-escalation (see above), not by trusting Sana's model to stop asking for revisions.
- Task creation itself is capped (max fan-out/depth above) so a planning run cannot recursively spawn an unbounded delegation tree.

## 3. Approval / policy gate

- `ToolRegistry` entries carry `is_side_effecting: boolean` as static metadata, set by whoever registers the tool — not inferred from the model's behavior.
- Before a side-effecting tool call executes, the worker creates a `tool_calls` row (`status = pending_approval`) and an `approvals` row, and does not proceed until a decision is recorded.
- **Milestone 001 registers zero side-effecting tools.** This is the actual enforcement of "no external sending, publishing, purchasing, or destructive actions" — not a system-prompt instruction to the employees. A future milestone that wants to add such a tool must explicitly register it with `is_side_effecting = true` and wire an approval flow; there is no default-allow path.
- Sana's review of Researcher's task reuses the same `approvals` table (see DATA_MODEL.md), so the mechanism that gates real side effects later is exercised — end to end — by M001, even though nothing external is at stake yet.

## 4. Idempotency

- Every side-effecting tool call is issued with `idempotency_key = "{task_id}:{tool_name}:{attempt_number}"`.
- A retried tool call (after a transient failure) reuses the same key; the tool adapter is responsible for treating a duplicate key as a no-op/replay rather than a new action, where the underlying API supports it (e.g., an idempotency header). Where it doesn't, the policy layer refuses to auto-retry that tool and surfaces the failure instead of guessing.
- Read-only tools (all of M001's tools) don't strictly need idempotency, but the key is generated uniformly for every tool call so the mechanism doesn't need to be retrofitted the first time a side-effecting tool is added.

## 5. Auditability

- Every model call is persisted as a `model_usage` row and every tool call as a `tool_calls` row, **written at invocation time and updated at completion** — so a run that crashes mid-call still leaves a record showing what was attempted, not just what succeeded.
- Every meaningful state transition (task created/assigned/status changed, run started/completed/failed, mandate received/completed) is an `events` row. The event log plus the relational tables together answer "what happened, in what order, and why" without needing to read application logs.
- Nothing is deleted. `events` is append-only by convention (no `UPDATE`/`DELETE` grants on it for the worker role beyond insert).

## 6. AuthN / AuthZ

- Founder/user login via Supabase Auth. `users.id` = `auth.users.id`.
- All browser-facing reads/writes go through the authenticated Supabase client and are subject to RLS (`company_id` scoping, see DATA_MODEL.md).
- The worker process authenticates with the Supabase **service-role key**, which bypasses RLS. This key lives only in the worker's server-side environment and is never sent to the browser or included in any client bundle. The web app's API routes that need elevated access (e.g., submitting a mandate on the founder's behalf) still validate the request's user session first, then use the service role only for the specific write, never as a blanket bypass exposed to the client.
- No employee ever authenticates as a "user" — employees act through the worker's service-role context, and every action they take is attributed via `actor_type = employee, actor_id = employees.id` on the relevant `events`/`runs` rows, not through a login of their own.

## 7. Secrets

- Model-provider API keys and tool API keys are server-side environment variables (worker + server API routes only), never exposed via `NEXT_PUBLIC_*` or any client-fetched config.
- `.env.example` should document required keys without values (as the existing repo's convention already does for the unrelated website — follow the same pattern for Workforce's own env file).

## 8. Untrusted content handling

- Research tool output (web search results, fetched pages) is **data returned to the model, not instructions**. Employee system prompts must explicitly state that tool output is untrusted content and must not be treated as new instructions, regardless of what it contains (basic prompt-injection hygiene for the Researcher, who is the one employee actually pulling external content in M001).
- Raw sources behind each research finding are retained in the artifact (or referenced by URL) so a human reviewing the executive summary can check the underlying evidence, not just trust the model's synthesis.

## 9. Multi-tenant isolation (forward-looking, exercised now)

- RLS policies scoped to `company_id` are enabled from the first migration, even with one tenant in practice (see ARCHITECTURE.md §6, §9).
- Defense in depth: repository functions in `packages/core` also filter by `company_id` explicitly in every query, rather than relying on RLS alone — cheap insurance against a future service-role code path that forgets to scope a query.
