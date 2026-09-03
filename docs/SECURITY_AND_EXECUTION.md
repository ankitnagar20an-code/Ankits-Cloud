# Luma Workforce — Security & Execution Constraints

Status: **approved for foundation work**. This document is the concrete enforcement of technical principles 6–11 (hard limits, no uncontrolled loops, approval gates, auditability, idempotency) and the authn/authz model. Section 1's numbers are the approved Milestone 001 development safety limits — **not** final product pricing or capacity assumptions.

## 1. Hard limits (M001, approved)

| limit | scope | value | enforced by |
|---|---|---|---|
| max model calls per run | run | 8 | worker checks `runs.step_count` before each call |
| max tool calls per run | run | 15 | worker checks `runs.tool_call_count` before each call |
| max retries per failed operation | task/tool-call | 2 | worker, on failure, before starting a new attempt |
| max revision cycles | task (review) | 1 | worker/approval handler; second rejection auto-escalates (§4) instead of a third attempt |
| employee run timeout | run | 5 minutes | worker cancels the run, marks `timed_out` |
| mandate timeout | mandate | 20 minutes | worker halts the mandate, marks `blocked`/`failed` with reason |
| max concurrent employee runs per mandate | mandate | 3 | worker checks in-flight (`running`) `runs` count for the mandate before claiming a new one |
| max model spend per individual run | run | $0.20 | worker checks cumulative `model_usage.cost_usd` for the run before each model call |
| max model spend per mandate | mandate | $0.50 | worker checks cumulative cost across the mandate (COST_MODEL.md §4) before starting each new run |

Any limit being hit is itself an event (`run.limit_exceeded`, `mandate.budget_exceeded`, `mandate.timeout_exceeded`, `task.escalated`, etc.) so it shows up in the inspector, not just in logs, and the affected mandate/task/run transitions to a terminal or blocked state **deterministically** — never a silent stop, never a state that looks "still running" after the limit fired.

### 1a. Limits are configuration, not scattered constants

All values above live in one place, `packages/policy/limits.ts` (or equivalent), as a single typed `LimitsConfig` object with sane defaults matching the table above. Nothing in the worker, run handlers, or tool registry hardcodes a number inline — every check reads from the resolved config for that run.

Resolution order for a given run: `LimitsConfig` defaults → overridden by `mandates.limits_override` (jsonb, DATA_MODEL.md) if set for that mandate → the resulting **effective** limits are snapshotted onto `runs.effective_limits` at run start (ARCHITECTURE.md §7). This gives two things at once: a single source of truth for defaults (easy to tune globally, e.g. via environment variables backing `LimitsConfig`), and a per-mandate override path for cases like a deliberately cheap test mandate or a deliberately generous one — without ever needing a new table or a code change to adjust a single mandate's budget.

## 2. The employee invocation invariant (see ARCHITECTURE.md §2a for the full statement)

> An employee/model runtime may never synchronously or directly invoke another employee's model/runtime. Employees communicate only through persisted messages, tasks, and events. All wake-ups are authorized, persisted, and executed by the orchestration layer, which exclusively owns employee execution.

Security implications specifically:
- **No privilege escalation via delegation.** Because Employee A cannot invoke Employee B directly, A also cannot borrow B's tool permissions, model config, or approval authority by proxy. Every run's tool access is resolved fresh from *that run's own* employee identity and the policy gate — never inherited from whichever run created the task.
- **No bypassing the approval gate through chained delegation.** A side-effecting tool call always goes through the same policy check regardless of how many tasks deep the delegation chain is; task depth affects fan-out limits (below), not policy enforcement.
- **The review/escalation cycle is itself bound by this invariant.** Sana's review of Researcher's task, and the escalation to Aria, are each independent runs started by the orchestrator off persisted state (an `approvals` decision, a `task.escalated` event) — not Sana's run calling Aria's run.

## 3. No uncontrolled agent-to-agent loops

- Structural: enforced entirely by §2 — there is no code path for one run to schedule another employee's run in-process.
- Task creation is capped: a single plan may create at most 10 tasks in M001 (max fan-out), and task assignment may not exceed 3 levels of reporting-line depth (Aria → Sana → Researcher) for M001 (max depth).
- The review cycle (manager ↔ subordinate) is the one place M001 has a natural loop risk. It is capped by `tasks.max_revisions = 1` and automatic escalation:

  **Revision/escalation state machine (approved):**
  ```
  Researcher completes task
    → manager (Sana) reviews
        → approved            → task.approved, mandate proceeds
        → rejected / revision_requested (1st time)
            → tasks.revision_count = 1, task re-run by Researcher (bounded retry, §1)
            → manager reviews again
                → approved         → task.approved, mandate proceeds
                → rejected again   → tasks.status = escalated,
                                     escalated_to_employee_id = manager's manager (Aria),
                                     task.escalated event emitted
                                     (no further automatic revision cycles)
  ```
  This is not a loop in the "employees calling each other" sense — each step is a fresh orchestrator-authorized run off persisted approval/task state — but it is capped as an execution-count concern regardless, because unbounded *review* cycles would still exhaust the run/cost budget even though they'd never violate the invocation invariant.

## 4. Approval / policy gate

- `ToolRegistry` entries carry `is_side_effecting: boolean` as static metadata, set by whoever registers the tool — not inferred from the model's behavior.
- Before a side-effecting tool call executes, the worker creates a `tool_calls` row (`status = pending_approval`) and an `approvals` row, and does not proceed until a decision is recorded.
- **Milestone 001 registers zero side-effecting tools.** This is the actual enforcement of "no external sending, publishing, purchasing, or destructive actions" — not a system-prompt instruction to the employees. A future milestone that wants to add such a tool must explicitly register it with `is_side_effecting = true` and wire an approval flow; there is no default-allow path.
- The review cycle in §3 reuses the same `approvals` table (DATA_MODEL.md), so the mechanism that gates real side effects later is exercised — end to end — by M001, even though nothing external is at stake yet.

## 5. Idempotency

- Every side-effecting tool call is issued with `idempotency_key = "{task_id}:{tool_name}:{attempt}"`.
- A retried tool call (after a transient failure, bounded by the max-retries limit in §1) reuses the same key; the tool adapter is responsible for treating a duplicate key as a no-op/replay rather than a new action, where the underlying API supports it. Where it doesn't, the policy layer refuses to auto-retry that tool and surfaces the failure instead of guessing.
- Read-only tools (all of M001's tools) don't strictly need idempotency, but the key is generated uniformly for every tool call so the mechanism doesn't need to be retrofitted the first time a side-effecting tool is added.

## 6. Auditability

- Every model call is persisted as a `model_usage` row and every tool call as a `tool_calls` row, **written at invocation time and updated at completion** — so a run that crashes mid-call still leaves a record showing what was attempted, not just what succeeded.
- Every meaningful state transition (task created/assigned/status changed/escalated, run started/completed/failed/limit-exceeded, mandate received/completed/budget-exceeded) is an `events` row. The event log plus the relational tables together answer "what happened, in what order, and why" without needing to read application logs.
- Every `run` carries full causality (`trigger_event_id`, `parent_run_id`, `effective_limits`, ARCHITECTURE.md §7) so "why did this run happen, under what budget" is always answerable from the row itself.
- Nothing is deleted. `events` is append-only by convention (no `UPDATE`/`DELETE` grants on it for the worker role beyond insert).

## 7. AuthN / AuthZ

- Founder/user login via Supabase Auth. `users.id` = `auth.users.id`.
- All browser-facing reads/writes go through the authenticated Supabase client and are subject to RLS (`company_id` scoping, see DATA_MODEL.md).
- The worker process authenticates with the Supabase **service-role key**, which bypasses RLS. This key lives only in the worker's server-side environment and is never sent to the browser or included in any client bundle. The web app's API routes that need elevated access (e.g., submitting a mandate on the founder's behalf) still validate the request's user session first, then use the service role only for the specific write, never as a blanket bypass exposed to the client.
- No employee ever authenticates as a "user" — employees act through the worker's service-role context, and every action they take is attributed via `actor_type = employee, actor_id = employees.id` on the relevant `events`/`runs` rows, not through a login of their own.

## 8. Secrets

- Model-provider credentials (AWS credentials for Bedrock; future OpenAI/Anthropic/Gemini API keys) and tool API keys are server-side environment variables (worker + server API routes only), never exposed via `NEXT_PUBLIC_*` or any client-fetched config.
- `.env.example` documents required keys without values, following the same pattern already used by the (unrelated) Luma Growth Lab repo's own `.env.example`.

## 9. Untrusted content handling

- Research tool output (web search results, fetched pages) is **data returned to the model, not instructions**. Employee system prompts must explicitly state that tool output is untrusted content and must not be treated as new instructions, regardless of what it contains (basic prompt-injection hygiene for the Researcher, who is the one employee actually pulling external content in M001).
- Raw sources behind each research finding are retained in the artifact (or referenced by URL) so a human reviewing the executive summary can check the underlying evidence, not just trust the model's synthesis.

## 10. Multi-tenant isolation (forward-looking, exercised now)

- RLS policies scoped to `company_id` are enabled from the first migration, even with one tenant in practice (see ARCHITECTURE.md §6, §10).
- Defense in depth: repository functions in `packages/core` also filter by `company_id` explicitly in every query, rather than relying on RLS alone — cheap insurance against a future service-role code path that forgets to scope a query.
