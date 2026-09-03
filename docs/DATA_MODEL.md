# Luma Workforce — Data Model

Status: **approved for foundation work**. All tables carry `company_id` for multi-tenant readiness (RLS-scoped) even though Milestone 001 runs with a single company. All primary keys are `uuid` unless noted. All tables have `created_at timestamptz default now()`; mutable tables also have `updated_at`.

Two tables beyond the spec's initial list are approved additions: `approvals` and `employee_memory`. No other additions.

## Entity overview

```
companies ─┬─ users
           ├─ employees ─┬─ departments (owner_employee_id)
           │              └─ reporting_lines (employee_id, manager_employee_id)
           ├─ mandates ─┬─ tasks ─┬─ task_dependencies (DAG edges)
           │             │         ├─ runs ─┬─ model_usage
           │             │         │         └─ tool_calls ─ approvals
           │             │         └─ approvals (task-level review decisions)
           │             ├─ messages
           │             └─ artifacts
           └─ employee_memory
```

## companies
Tenant root.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| name | text | |
| created_at | timestamptz | |

## users
Human users (founder, future team members). Maps 1:1 to Supabase `auth.users`.

| column | type | notes |
|---|---|---|
| id | uuid pk | = auth.users.id |
| company_id | uuid fk → companies | |
| email | text | |
| role | text | `founder` for M001; `admin`/`member` reserved |
| created_at | timestamptz | |

## employees
AI employee identity. Persistent; execution is ephemeral (`runs`).

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| name | text | e.g. "Aria" |
| title | text | e.g. "Chief of Staff" |
| department_id | uuid fk → departments, nullable | |
| system_prompt | text | persistent identity/instructions |
| model_provider | text | `mock` \| `bedrock` \| (later) `openai` \| `anthropic` \| `gemini` — selects a `ModelProvider` adapter; nothing provider-specific lives outside this column + `packages/providers` |
| model_name | text | e.g. `anthropic.claude-*` (Bedrock model id), or a mock scenario id when `model_provider = mock` |
| status | text enum | `active`, `disabled` |
| created_at / updated_at | timestamptz | |

Manager relationships live in `reporting_lines`, not as a column here, so an employee can (in future matrix orgs) have more than one reporting edge without a schema change; M001 gives every employee exactly one primary edge.

## departments

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| name | text | e.g. "Growth" |
| owner_employee_id | uuid fk → employees, nullable | the department owner/manager |
| created_at | timestamptz | |

## reporting_lines
Explicit, versionable reporting edges (who reports to whom).

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| employee_id | uuid fk → employees | |
| manager_employee_id | uuid fk → employees | |
| is_primary | boolean | true for the main line M001 relies on |
| effective_from | timestamptz | |
| effective_to | timestamptz nullable | null = current |

Unique partial index on `(employee_id) where is_primary and effective_to is null` keeps "current primary manager" a fast, unambiguous lookup while allowing history/matrix orgs later without migrating the shape. Escalation logic (MILESTONE_001.md) walks this table (`manager_employee_id` of the reviewing employee) rather than hardcoding "escalate to Aria."

## mandates
A founder's top-level ask. One mandate = one end-to-end run of the workforce.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| created_by_user_id | uuid fk → users | |
| owner_employee_id | uuid fk → employees | defaults to the Chief of Staff |
| title | text | short label |
| brief | text | the raw mandate text from the founder |
| status | text enum | `received`, `planning`, `in_progress`, `in_review`, `completed`, `failed`, `cancelled`, `blocked` (limit/budget breach) |
| constraints | jsonb | e.g. `{"no_external_actions": true}` — M001 always sets this |
| max_cost_usd | numeric nullable | budget ceiling; overridable per mandate, see `limits_override` and COST_MODEL.md |
| limits_override | jsonb nullable | per-mandate overrides of the default limits config (SECURITY_AND_EXECUTION.md §1) — e.g. a tighter `max_model_calls_per_run` for a cheap test mandate. Null = use defaults entirely. |
| created_at / updated_at / completed_at | timestamptz | |

`actual_cost_usd` is **not** a stored column — see COST_MODEL.md for why it's computed on read for M001.

## tasks
A unit of delegated work, assigned to exactly one employee.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| mandate_id | uuid fk → mandates | |
| parent_task_id | uuid fk → tasks, nullable | convenience for plan hierarchy display; the authoritative DAG is `task_dependencies` |
| assigned_employee_id | uuid fk → employees | who must act |
| created_by_employee_id | uuid fk → employees, nullable | which employee's run created this task (null = system/root, i.e. the mandate itself) |
| title | text | |
| description | text | instructions/context for the assignee |
| status | text enum | `pending`, `blocked`, `assigned`, `in_progress`, `in_review`, `revision_requested`, `escalated`, `approved`, `completed`, `failed`, `cancelled` |
| input | jsonb | structured input/context for the task |
| output | jsonb nullable | structured result reference (e.g. artifact ids) |
| revision_count | int default 0 | |
| max_revisions | int default 1 | hard cap — see SECURITY_AND_EXECUTION.md §1 |
| escalated_to_employee_id | uuid fk → employees, nullable | set when a second rejection auto-escalates the task past `max_revisions` |
| created_at / updated_at / started_at / completed_at | timestamptz | |

`blocked` means one or more `task_dependencies` are unresolved; the worker only considers a task runnable once every dependency is `completed`/`approved`. `escalated` means the manager's review rejected the work a second time and the task has been handed to the manager's own manager per the escalation rule.

## task_dependencies
DAG edges. A task cannot start until all its dependencies are resolved.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| task_id | uuid fk → tasks | the dependent task |
| depends_on_task_id | uuid fk → tasks | must complete first |
| created_at | timestamptz | |

Unique `(task_id, depends_on_task_id)`. Enforce acyclicity at the application layer when inserting (reject an edge that would create a cycle) — cheap and sufficient at M001 scale; a recursive-CTE cycle check can be added if the graph gets deep.

## events
Append-only audit + trigger log. Never updated, never deleted.

| column | type | notes |
|---|---|---|
| id | bigint identity pk | ordering matters, use a sequence not uuid |
| company_id | uuid fk → companies | |
| mandate_id | uuid fk → mandates, nullable | |
| task_id | uuid fk → tasks, nullable | |
| run_id | uuid fk → runs, nullable | |
| event_type | text | e.g. `mandate.received`, `task.created`, `task.assigned`, `task.status_changed`, `task.unblocked`, `task.escalated`, `run.started`, `run.completed`, `run.failed`, `run.limit_exceeded`, `mandate.budget_exceeded`, `employee.woken` |
| actor_type | text enum | `system`, `employee`, `user` |
| actor_id | uuid nullable | employee_id or user_id |
| payload | jsonb | event-specific detail |
| created_at | timestamptz | |

`event_type` is a versioned contract (see ARCHITECTURE.md §10) — treat additions as additive-only; never repurpose an existing type's meaning. This is also the table the orchestrator's claim loop reads to decide "what happens next" — no employee run ever queries or writes another employee's run directly (ARCHITECTURE.md §2a); it only ever produces events/tasks/messages that the orchestrator, reading this table, turns into the next run.

## runs
One execution attempt by one employee against one task. This is the primary causality record (ARCHITECTURE.md §7).

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| mandate_id | uuid fk → mandates | denormalized so causal queries don't require a join through `tasks` |
| task_id | uuid fk → tasks | |
| employee_id | uuid fk → employees | |
| trigger_event_id | uuid fk → events | the specific event that caused the orchestrator to start this run |
| parent_run_id | uuid fk → runs, nullable | set when this run exists as a causal consequence of another run's output (e.g. Sana's review run's outcome led to this Researcher re-run) — a causal link, never an invocation link (ARCHITECTURE.md §2a forbids the latter) |
| attempt | int | 1, 2, ... — attempt number within the task's retry budget |
| status | text enum | `queued`, `running`, `succeeded`, `failed`, `timed_out`, `cancelled` |
| model_provider | text | |
| model_name | text | |
| step_count | int default 0 | model calls made this run |
| tool_call_count | int default 0 | |
| effective_limits | jsonb | snapshot of the limits actually applied to this run at start (max model/tool calls, timeout, spend ceiling) — resolved from the shared config plus any `mandates.limits_override`, captured because config can change over time and a later audit must see what applied *then*, not what applies *now* |
| error | text nullable | |
| started_at / ended_at | timestamptz | |

## messages
Chat-visible communication. This is a *view* of what happened, not where work is coordinated (principle 12).

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| mandate_id | uuid fk → mandates | |
| sender_type | text enum | `user`, `employee` |
| sender_id | uuid | user_id or employee_id |
| recipient_type | text enum | `user`, `employee`, `all` — supports future groups/DMs without a schema change |
| recipient_id | uuid nullable | |
| body | text | |
| artifact_ids | uuid[] nullable | |
| created_at | timestamptz | |

## artifacts
Files/outputs produced by employees.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| mandate_id | uuid fk → mandates | |
| task_id | uuid fk → tasks, nullable | |
| created_by_employee_id | uuid fk → employees | |
| type | text | e.g. `research_findings`, `executive_summary` |
| title | text | |
| content | text or storage path | M001: inline text/markdown in the row or Supabase Storage object path for larger files |
| version | int default 1 | |
| created_at | timestamptz | |

## model_usage
Per model call telemetry, one row per completion request.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| run_id | uuid fk → runs | |
| company_id | uuid fk → companies | |
| provider | text | |
| model | text | |
| input_tokens | int | |
| output_tokens | int | |
| cost_usd | numeric | computed at write time from the current pricing config, see COST_MODEL.md |
| latency_ms | int | |
| created_at | timestamptz | |

## tool_calls
Per tool invocation telemetry, and the enforcement point for external side effects.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| run_id | uuid fk → runs | |
| company_id | uuid fk → companies | |
| tool_name | text | |
| input | jsonb | |
| output | jsonb nullable | |
| status | text enum | `pending_approval`, `running`, `succeeded`, `failed` |
| is_side_effecting | boolean | from the tool registry's metadata at call time |
| idempotency_key | text nullable | required when `is_side_effecting` |
| approval_id | uuid fk → approvals, nullable | |
| cost_usd | numeric nullable | |
| latency_ms | int nullable | |
| created_at / completed_at | timestamptz | |

## approvals
Generic decision gate. Serves two purposes with one shape: (a) a manager's review of a subordinate's work in M001 (Sana → Researcher), and (b) the future approval requirement for any side-effecting tool call. Modeling these as the same table now means the review workflow M001 builds is the same mechanism that will gate real side effects later — not a parallel one that needs reconciling.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| task_id | uuid fk → tasks, nullable | set for a task-review approval (Sana → Researcher's task) |
| tool_call_id | uuid fk → tool_calls, nullable | set for a side-effect approval (unused in M001) |
| requested_by_employee_id | uuid fk → employees | |
| decided_by_type | text enum | `employee`, `user` |
| decided_by_id | uuid nullable | |
| decision | text enum | `pending`, `approved`, `rejected`, `revision_requested` |
| notes | text nullable | |
| created_at / decided_at | timestamptz | |

Exactly one of `task_id` / `tool_call_id` is set (check constraint).

## employee_memory
Schema-only for M001; deliberately not implemented as a retrieval system yet (ARCHITECTURE.md §4.6). The column shape below is intentionally minimal — the actual provenance a future memory system needs to draw on lives in `events`, `messages`, `artifacts`, and `runs`, all already linked by `mandate_id`/`task_id`/`run_id`/`created_by_employee_id`. This table is a placeholder surface for whatever a future milestone decides to write into it, not the source of provenance itself.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| employee_id | uuid fk → employees | |
| scope | text enum | `mandate`, `long_term` |
| mandate_id | uuid fk → mandates, nullable | set when `scope = mandate` |
| source_event_id | uuid fk → events, nullable | if this memory row was derived from a specific event, preserve the link so provenance is never lost even at this minimal stage |
| content | text | |
| created_at | timestamptz | |

M001 writes at most one `long_term` row per employee per completed mandate (e.g., "last mandate summary"); no embeddings, no retrieval ranking, no automatic recall into future prompts beyond what's explicitly wired for the Chief of Staff.

## Indices (minimum set for M001)

- `tasks(mandate_id, status)`, `tasks(assigned_employee_id, status)`
- `task_dependencies(task_id)`, `task_dependencies(depends_on_task_id)`
- `events(mandate_id, created_at)`, `events(task_id, created_at)`
- `runs(task_id, attempt)`, `runs(mandate_id)`, `runs(trigger_event_id)`, `runs(parent_run_id)`
- `model_usage(run_id)`, `tool_calls(run_id)`
- Every `company_id` column indexed (RLS filters on it constantly)

## Row-Level Security

Every table above gets an RLS policy of the shape `company_id = current_company_id()` (a Postgres function reading the JWT claim), enabled from the first migration. The worker process uses the Supabase service-role key (bypasses RLS by design) since it legitimately operates across the single company it's running for; the web app's browser/client-facing queries always go through the anon/authenticated role and RLS.
