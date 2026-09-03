# Milestone 001 — Smallest End-to-End Workforce

Status: **proposal, not yet implemented**.

## Goal

Prove the orchestration runtime, not the product. One founder, one mandate, three employees, zero external side effects. Every step must be inspectable in the database while it happens.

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

Reporting lines: Aria reports to nobody (root, `manager_employee_id` null via `reporting_lines`); Sana reports to Aria; Researcher reports to Sana. Departments: one department, "Growth", owned by Sana.

## Test mandate

> "Find 10 companies that fit Luma Growth Lab's ICP. Research why each is a fit and prepare the findings for me. Do not contact anyone."

`mandates.constraints = {"no_external_actions": true}` is set unconditionally for M001 — not derived from parsing "do not contact anyone" out of the brief. The constraint is structural (no sending tool is ever registered), and this flag exists for the inspector UI and audit trail, not as the actual enforcement mechanism (see SECURITY_AND_EXECUTION.md).

## Step-by-step flow → system behavior

| # | Spec step | System behavior |
|---|---|---|
| 1 | receive the mandate | Founder submits via chat/API → `POST /api/mandates` |
| 2 | persist it | Insert `mandates` row, `status = received`; emit `mandate.received` event |
| 3 | invoke Aria | Worker claims the event, starts a `run` for Aria against a synthetic "plan the mandate" task (or a dedicated planning step before tasks exist — implementation detail decided in Phase 5) |
| 4 | Aria produces a structured plan | Aria's run returns a list of tasks with assignee, description, and dependency edges (structured output, not free text parsing) |
| 5 | persist tasks/dependencies | Insert `tasks` rows (Researcher: research task; Sana: review task depending on Researcher's) and `task_dependencies` edges |
| 6 | assign work through hierarchy | `tasks.assigned_employee_id` set per Aria's plan; validated against `reporting_lines` (Aria may only assign within her reporting tree for M001) |
| 7 | emit assignment events | `task.created` + `task.assigned` events per task |
| 8 | wake the correct employee | Worker's claim loop picks up the Researcher task (no unresolved dependencies) and starts a `run` |
| 9 | execute research | Researcher's run calls read-only tools (web search / company lookup) — no sending/publishing tools exist in the registry for this run |
| 10 | create an artifact | Researcher writes an `artifacts` row (`type = research_findings`) referencing the 10 companies + fit rationale |
| 11 | mark task state | Researcher's task → `completed`; `task.status_changed` + `task.completed` events emitted |
| 12 | wake Sana for review | Researcher's task completing satisfies Sana's task's dependency → `task.unblocked` → worker starts Sana's `run` |
| 13 | Sana approves/rejects/requests one revision | Sana's run produces a decision, persisted as an `approvals` row (`task_id` = Researcher's task) and reflected on `tasks.status`. `revision_requested` increments `tasks.revision_count`; a second `revision_requested` (i.e. exceeding `max_revisions = 1`) auto-escalates to Aria instead of looping back to Researcher again |
| 14 | wake Aria | Sana's review task completing (`approved`, or an escalation) satisfies Aria's summary task's dependency → worker starts Aria's `run` |
| 15 | Aria produces final executive summary | Aria's run writes an `artifacts` row (`type = executive_summary`) and a `messages` row addressed to the founder |
| 16 | complete the mandate | `mandates.status = completed`, `completed_at` set; `mandate.completed` event emitted |
| 17 | show the founder the result | Chat surface renders the final `messages` row; inspector shows the full mandate/task/event/run tree |

## What must be inspectable (verifies principles 9 and 10)

For this exact mandate, a human must be able to query and see, without reading logs:

- The mandate and its final status and cost.
- Every task, its assignee, its status, and its dependency edges.
- The full event timeline in order.
- Every run: which employee, which model, how many steps, success/failure.
- Every model call: tokens in/out, estimated cost, latency.
- Every tool call: which tool, input, output, whether it was side-effecting (none should be), status.
- Every artifact produced, with which task/run produced it.
- Any errors and retries, and which attempt eventually succeeded.
- The final result the founder actually saw.

## Explicitly out of scope for M001

- No sending, publishing, purchasing, or any other external side effect. The tool registry contains no such tool — this is not a prompt instruction, it's an absence of capability.
- No polished UI. The inspector can be raw tables/JSON views; the chat surface can be minimal.
- No billing, avatars, voice, browser automation, marketplace, or broad integrations.
- No more than these three AI employees.
- No full memory/retrieval system — `employee_memory` is scaffolded but not built out (see ARCHITECTURE.md §4.6).
- No multi-tenant provisioning UX — `company_id` exists on every table, but only one company is exercised.

## Definition of Done — Milestone 001 checklist

Implementation is not complete until every item below is true, verified against a live run of the exact test mandate above.

**Mandate intake**
- [ ] Submitting the test mandate creates exactly one `mandates` row with `status = received` and `constraints.no_external_actions = true`.
- [ ] `mandate.received` event is emitted and visible in the inspector.

**Planning**
- [ ] Aria's first run produces a structured plan with at least: one Researcher task, one Sana review task depending on it, and an implicit final Aria summary step.
- [ ] `tasks` and `task_dependencies` rows exist matching that plan before any task starts executing.
- [ ] Every task's `assigned_employee_id` is consistent with `reporting_lines` (Researcher under Sana, Sana under Aria).

**Delegation & waking**
- [ ] No code path exists that lets one employee's run directly invoke another employee's model/tool call — verified by inspection of the worker/tool code, not just by test passing.
- [ ] The Researcher task starts running only after being woken by the worker off an event/queue claim, not a direct call from Aria's run.
- [ ] The Sana review task remains `blocked` until the Researcher task reaches `completed`, then transitions and is picked up.

**Execution & artifacts**
- [ ] Researcher's run uses only read-only tools; `tool_calls.is_side_effecting = false` for every row in this mandate.
- [ ] Researcher produces exactly one `research_findings` artifact covering 10 companies with a fit rationale for each.
- [ ] The research task reaches `completed` and this is reflected in an event.

**Review**
- [ ] Sana's review produces an `approvals` row with a decision of `approved`, `rejected`, or `revision_requested`.
- [ ] If `revision_requested`, the Researcher task is re-run at most once (`revision_count <= max_revisions`), and a second rejection escalates to Aria rather than looping again.

**Summary & completion**
- [ ] Aria's final run produces one `executive_summary` artifact and one `messages` row addressed to the founder.
- [ ] `mandates.status = completed` with a non-null `completed_at`.
- [ ] The founder-facing chat surface displays the executive summary content, not a raw dump of intermediate task output.

**Observability (must hold for the whole run, not spot-checked)**
- [ ] Every run in the mandate has at least one `model_usage` row with real token counts and a computed `cost_usd`.
- [ ] Every tool call in the mandate has a `tool_calls` row with status progressing from `running`/`pending_approval` to a terminal state.
- [ ] The mandate's total estimated cost can be computed (query, not manual addition) from `model_usage` + `tool_calls` for that mandate.
- [ ] Injecting a deliberate failure (e.g., a forced tool error) results in a visible retry with backoff, respecting the run's max-retry limit, and does not silently disappear from the inspector.

**Safety limits actually enforced (not just documented)**
- [ ] A run that exceeds its max model-call count is stopped by the worker, not by the model choosing to stop.
- [ ] A mandate that would exceed `max_cost_usd` (test by setting it artificially low) halts and surfaces as `failed` or a blocked state to the founder, rather than continuing silently.
- [ ] Attempting to register a side-effecting tool for this mandate without an approval path is rejected by the policy layer in a test, proving the gate is real and not just absent by omission.

Milestone 001 is complete when every box above is checked against one actual execution of the test mandate, with the evidence (rows, event timeline) reviewable by a human — not just "the founder got a reasonable-looking summary."
