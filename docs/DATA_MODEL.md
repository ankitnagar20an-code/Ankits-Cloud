# Luma Workforce — Data Model

Status: **proposal, not yet implemented**. All tables carry `company_id` for multi-tenant readiness (RLS-scoped) even though Milestone 001 runs with a single company. All primary keys are `uuid` unless noted. All tables have `created_at timestamptz default now()`; mutable tables also have `updated_at`.

Two tables beyond the spec's initial list are proposed, each justified below: `approvals` and `employee_memory`. No other additions.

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
| model_provider | text | e.g. `openai` — selects a `ModelProvider` adapter |
| model_name | text | e.g. `gpt-4.1` |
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

Unique partial index on `(employee_id) where is_primary and effective_to is null` keeps "current primary manager" a fast, unambiguous lookup while allowing history/matrix orgs later without migrating the shape.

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
| status | text enum | `received`, `planning`, `in_progress`, `in_review`, `completed`, `failed`, `cancelled` |
| constraints | jsonb | e.g. `{"no_external_actions": true}` — M001 always sets this |
| max_cost_usd | numeric nullable | budget ceiling; see COST_MODEL.md |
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
| status | text enum | `pending`, `blocked`, `assigned`, `in_progress`, `in_review`, `revision_requested`, `approved`, `completed`, `failed`, `cancelled` |
| input | jsonb | structured input passed to the run |
| output | jsonb nullable | structured result (e.g. artifact ids) |
| revision_count | int default 0 | |
| max_revisions | int default 1 | hard cap — see SECURITY_AND_EXECUTION.md |
| created_at / updated_at / started_at / completed_at | timestamptz | |

`blocked` means one or more `task_dependencies` are unresolved; the worker only considers a task runnable once every dependency is `completed`/`approved`.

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
| event_type | text | e.g. `mandate.received`, `task.created`, `task.assigned`, `task.status_changed`, `task.unblocked`, `run.started`, `run.completed`, `run.failed`, `employee.woken` |
| actor_type | text enum | `system`, `employee`, `user` |
| actor_id | uuid nullable | employee_id or user_id |
| payload | jsonb | event-specific detail |
| created_at | timestamptz | |

`event_type` is a versioned contract (see ARCHITECTURE.md §9) — treat additions as additive-only; never repurpose an existing type's meaning.

## runs
One execution attempt by one employee against one task.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| task_id | uuid fk → tasks | |
| employee_id | uuid fk → employees | |
| attempt_number | int | 1, 2, ... (bounded by task-level retry limit) |
| status | text enum | `queued`, `running`, `succeeded`, `failed`, `timed_out`, `cancelled` |
| model_provider | text | |
| model_name | text | |
| step_count | int default 0 | model calls made this run |
| tool_call_count | int default 0 | |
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
Generic decision gate. Serves two purposes with one shape: (a) Sana's review of Researcher's work in M001, and (b) the future approval requirement for any side-effecting tool call. Modeling these as the same table now means the review workflow M001 builds is the same mechanism that will gate real side effects later — not a parallel one that needs reconciling.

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
Scaffolded, minimally used in M001. Full retrieval strategy is explicitly deferred — see ARCHITECTURE.md §4.6 and the open questions in the summary.

| column | type | notes |
|---|---|---|
| id | uuid pk | |
| company_id | uuid fk → companies | |
| employee_id | uuid fk → employees | |
| scope | text enum | `mandate`, `long_term` |
| mandate_id | uuid fk → mandates, nullable | set when `scope = mandate` |
| content | text | |
| created_at | timestamptz | |

M001 writes at most one `long_term` row per employee per completed mandate (e.g., "last mandate summary"); no embeddings, no retrieval ranking, no automatic recall into future prompts beyond what's explicitly wired for the Chief of Staff.

## Indices (minimum set for M001)

- `tasks(mandate_id, status)`, `tasks(assigned_employee_id, status)`
- `task_dependencies(task_id)`, `task_dependencies(depends_on_task_id)`
- `events(mandate_id, created_at)`, `events(task_id, created_at)`
- `runs(task_id, attempt_number)`
- `model_usage(run_id)`, `tool_calls(run_id)`
- Every `company_id` column indexed (RLS filters on it constantly)

## Row-Level Security

Every table above gets an RLS policy of the shape `company_id = current_company_id()` (a Postgres function reading the JWT claim), enabled from the first migration. The worker process uses the Supabase service-role key (bypasses RLS by design) since it legitimately operates across the single company it's running for; the web app's browser/client-facing queries always go through the anon/authenticated role and RLS.
