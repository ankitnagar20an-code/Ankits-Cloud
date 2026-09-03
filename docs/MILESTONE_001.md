# Milestone 001 — Smallest End-to-End Workforce

Status: **approved for foundation work**. Scope is fixed; the acceptance bar below is the Definition of Done and is not to be expanded during implementation.

## Goal

Prove the orchestration runtime, not the product. One founder, one mandate, three employees, zero external side effects. Every step must be inspectable in the database while it happens. The full state machine — planning, delegation, waking, research, review, one bounded revision, escalation-on-second-rejection, summary, completion — must first be proven against `DeterministicMockProvider` (zero inference cost, fully deterministic), then re-run against `BedrockProvider` once credentials are available.

## Org for M001

```
Founder (user)
  ↓
Aria — Chief of Staff        (employees.title = "Chief of Staff")
  ↓
Sana — Growth Owner          (department: Growth, owner_employee_id = Sana)
  ↓
Researcher                   (reports to Sana)
```

Reporting lines: Aria reports to nobody (root, `manager_employee_id` null via `reporting_lines`); Sana reports to Aria; Researcher reports to Sana. Departments: one department, "Growth", owned by Sana. Escalation (below) walks this same table: Sana's manager is Aria, so a second rejection on Researcher's task escalates to Aria automatically, without hardcoding "Aria" anywhere in the escalation logic.

## Test mandate

> "Find 10 companies that fit Luma Growth Lab's ICP. Research why each is a fit and prepare the findings for me. Do not contact anyone."

`mandates.constraints = {"no_external_actions": true}` is set unconditionally for M001 — not derived from parsing "do not contact anyone" out of the brief. The constraint is structural (no sending tool is ever registered), and this flag exists for the inspector UI and audit trail, not as the actual enforcement mechanism (see SECURITY_AND_EXECUTION.md).

## Step-by-step flow → system behavior

| # | Spec step | System behavior |
|---|---|---|
| 1 | receive the mandate | Founder submits via chat/API → `POST /api/mandates` |
| 2 | persist it | Insert `mandates` row, `status = received`; emit `mandate.received` event |
| 3 | invoke Aria | Worker claims the event, starts a `run` for Aria against a synthetic "plan the mandate" task (or a dedicated planning step before tasks exist — implementation detail decided in Phase 5 of ARCHITECTURE.md's sequence) |
| 4 | Aria produces a structured plan | Aria's run returns a list of tasks with assignee, description, and dependency edges (structured output, not free text parsing) |
| 5 | persist tasks/dependencies | Insert `tasks` rows (Researcher: research task; Sana: review task depending on Researcher's) and `task_dependencies` edges |
| 6 | assign work through hierarchy | `tasks.assigned_employee_id` set per Aria's plan; validated against `reporting_lines` (Aria may only assign within her reporting tree for M001) |
| 7 | emit assignment events | `task.created` + `task.assigned` events per task |
| 8 | wake the correct employee | Worker's `RunQueue` claim loop picks up the Researcher task (no unresolved dependencies) and starts a `run`, with `trigger_event_id` set to the `task.assigned` event that made it runnable |
| 9 | execute research | Researcher's run calls read-only tools (web search / company lookup) — no sending/publishing tools exist in the registry for this run |
| 10 | create an artifact | Researcher writes an `artifacts` row (`type = research_findings`) referencing the 10 companies + fit rationale |
| 11 | mark task state | Researcher's task → `completed`; `task.status_changed` + `task.completed` events emitted |
| 12 | wake Sana for review | Researcher's task completing satisfies Sana's task's dependency → `task.unblocked` → worker starts Sana's `run` |
| 13 | Sana approves/rejects/requests one revision | Sana's run produces a decision, persisted as an `approvals` row (`task_id` = Researcher's task) and reflected on `tasks.status`. See "Revision and escalation" below for the exact state machine. |
| 14 | wake Aria | Sana's review task completing (`approved`, or the escalation path resolving) satisfies Aria's summary task's dependency → worker starts Aria's `run` |
| 15 | Aria produces final executive summary | Aria's run writes an `artifacts` row (`type = executive_summary`) and a `messages` row addressed to the founder |
| 16 | complete the mandate | `mandates.status = completed`, `completed_at` set; `mandate.completed` event emitted |
| 17 | show the founder the result | Chat surface renders the final `messages` row; inspector shows the full mandate/task/event/run tree |

## Revision and escalation (approved state machine)

```
Researcher completes task
  → Sana (manager) reviews
      → approved                       → task.approved, mandate proceeds to Aria's summary
      → rejected / revision_requested (1st time)
          → tasks.revision_count = 1 (== max_revisions, no more allowed after this)
          → Researcher task re-run (bounded by the normal retry limit, SECURITY_AND_EXECUTION.md §1)
          → Sana reviews again
              → approved                → task.approved, mandate proceeds
              → rejected again          → tasks.status = escalated,
                                           escalated_to_employee_id = Sana's manager (Aria, via reporting_lines),
                                           task.escalated event emitted,
                                           Aria's run receives the escalation as input to her summary
                                           (no third revision attempt — ever)
```

This directly implements technical principle 7 (no uncontrolled agent-to-agent loops) for the review cycle: the cap is exactly one revision, and the failure path is deterministic escalation, not an indefinite loop and not a silent drop.

## What must be inspectable (verifies principles 9 and 10)

For this exact mandate, a human must be able to query and see, without reading logs:

- The mandate and its final status and cost.
- Every task, its assignee, its status, and its dependency edges.
- The full event timeline in order.
- Every run: which employee, which model/provider, `trigger_event_id`, `parent_run_id` (if any), `effective_limits`, how many steps, success/failure.
- Every model call: tokens in/out, estimated cost, latency.
- Every tool call: which tool, input, output, whether it was side-effecting (none should be), status.
- Every artifact produced, with which task/run produced it.
- Any errors and retries, and which attempt eventually succeeded.
- The escalation path, if exercised: which task escalated, from whom to whom, and why (the second rejection's notes).
- The final result the founder actually saw.

## Explicitly out of scope for M001

- No sending, publishing, purchasing, or any other external side effect. The tool registry contains no such tool — this is not a prompt instruction, it's an absence of capability.
- No polished UI. The inspector can be raw tables/JSON views; the chat surface can be minimal.
- No billing, avatars, voice, browser automation, marketplace, or broad integrations.
- No more than these three AI employees.
- No full memory/retrieval system — `employee_memory` is scaffolded but not built out (see ARCHITECTURE.md §4.6).
- No multi-tenant provisioning UX — `company_id` exists on every table, but only one company is exercised.
- No provider beyond `DeterministicMockProvider` (testing) and `BedrockProvider` (first live provider) — OpenAI/Anthropic/Gemini adapters are future work, not M001 scope, even though the interface already supports them.

## Definition of Done — Milestone 001 checklist

Implementation is not complete until every item below is true, verified against a live run of the exact test mandate above — first against `DeterministicMockProvider`, then against `BedrockProvider`.

**Mandate intake**
- [ ] Submitting the test mandate creates exactly one `mandates` row with `status = received` and `constraints.no_external_actions = true`.
- [ ] `mandate.received` event is emitted and visible in the inspector.

**Planning**
- [ ] Aria's first run produces a structured plan with at least: one Researcher task, one Sana review task depending on it, and an implicit final Aria summary step.
- [ ] `tasks` and `task_dependencies` rows exist matching that plan before any task starts executing.
- [ ] Every task's `assigned_employee_id` is consistent with `reporting_lines` (Researcher under Sana, Sana under Aria).

**Delegation & waking (the invocation invariant)**
- [ ] No code path exists that lets one employee's run directly or synchronously invoke another employee's model/runtime — verified by inspection of the worker/tool code, not just by test passing (ARCHITECTURE.md §2a).
- [ ] The Researcher task starts running only after being woken by the orchestrator off an event/queue claim (`RunQueue`), not a direct call from Aria's run.
- [ ] The Sana review task remains `blocked` until the Researcher task reaches `completed`, then transitions and is picked up.
- [ ] Every `runs` row for the mandate has a non-null `trigger_event_id`, and `mandate_id` matches the mandate without needing a join through `tasks`.

**Execution & artifacts**
- [ ] Researcher's run uses only read-only tools; `tool_calls.is_side_effecting = false` for every row in this mandate.
- [ ] Researcher produces exactly one `research_findings` artifact covering 10 companies with a fit rationale for each.
- [ ] The research task reaches `completed` and this is reflected in an event.

**Review, revision, escalation**
- [ ] Sana's review produces an `approvals` row with a decision of `approved`, `rejected`, or `revision_requested`.
- [ ] A `revision_requested` decision re-runs the Researcher task exactly once (`revision_count <= max_revisions = 1`).
- [ ] A second rejection after that one revision sets `tasks.status = escalated` and `escalated_to_employee_id` to Sana's manager (Aria), emits `task.escalated`, and does **not** trigger a third Researcher attempt.
- [ ] Both the "approved on first review," "approved after one revision," and "escalated after second rejection" paths have each been exercised at least once against `DeterministicMockProvider` in a test.

**Summary & completion**
- [ ] Aria's final run produces one `executive_summary` artifact and one `messages` row addressed to the founder, and reflects an escalation if one occurred.
- [ ] `mandates.status = completed` with a non-null `completed_at`.
- [ ] The founder-facing chat surface displays the executive summary content, not a raw dump of intermediate task output.

**Observability (must hold for the whole run, not spot-checked)**
- [ ] Every run in the mandate has at least one `model_usage` row with real token counts and a computed `cost_usd` (zero for mock-provider runs).
- [ ] Every tool call in the mandate has a `tool_calls` row with status progressing from `running`/`pending_approval` to a terminal state.
- [ ] The mandate's total estimated cost can be computed (query, not manual addition) from `model_usage` + `tool_calls` for that mandate.
- [ ] Injecting a deliberate failure (e.g., a forced tool error) results in a visible retry with backoff, respecting the run's max-retry limit (2), and does not silently disappear from the inspector.
- [ ] Every `runs` row's `effective_limits` matches the limits config (or `mandates.limits_override`) that was actually in effect when that run started.

**Safety limits actually enforced (not just documented)**
- [ ] A run that exceeds 8 model calls or 15 tool calls is stopped by the worker, not by the model choosing to stop, and produces `run.limit_exceeded`.
- [ ] A run that exceeds the 5-minute timeout is marked `timed_out` by the worker.
- [ ] A mandate that would exceed the $0.50 total ceiling (test by setting `limits_override` artificially low) halts new runs and surfaces as `blocked`/`failed` to the founder via `mandate.budget_exceeded`, rather than continuing silently.
- [ ] A run that would exceed the $0.20 per-run ceiling is stopped before the call that would breach it, via `run.limit_exceeded`.
- [ ] A mandate that exceeds the 20-minute total timeout halts deterministically with an event, rather than running indefinitely.
- [ ] No more than 3 employee runs are `running` concurrently for a single mandate at any point — verified under a test that would otherwise trigger more.
- [ ] Attempting to register a side-effecting tool for this mandate without an approval path is rejected by the policy layer in a test, proving the gate is real and not just absent by omission.

**Provider independence**
- [ ] The entire checklist above passes against `DeterministicMockProvider` with zero real inference cost.
- [ ] The entire checklist above (except cost, which will be nonzero) also passes against `BedrockProvider` once credentials are available, with no changes to orchestration, domain, or policy code — only `employees.model_provider`/`model_name` differ between the two runs.

Milestone 001 is complete when every box above is checked against actual executions of the test mandate, with the evidence (rows, event timeline) reviewable by a human — not just "the founder got a reasonable-looking summary."
