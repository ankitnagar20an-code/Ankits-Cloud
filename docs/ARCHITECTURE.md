# Luma Workforce — Architecture

Status: **approved for foundation work** (architecture review completed; decisions below are final for Milestone 001 unless stated otherwise). This document is the technical foundation for Milestone 001 and beyond: the runtime model, components, repository structure, implementation sequence, and decisions that are expensive to reverse later.

> **Repository.** Luma Workforce lives in its own private repository, `luma-workforce`, independent of the Luma Growth Lab marketing site/client portal. It is a separate product, codebase, and deployment. Luma Growth Lab is expected to become Workforce's first customer ("Customer Zero") eventually, but that is a future usage relationship, not a code dependency. This document set was originally drafted inside the Growth Lab repo for review purposes and has been migrated verbatim (with the amendments below) into `luma-workforce`.

## 1. What Luma Workforce is

Luma Workforce is a runtime for **persistent AI employees** organized into a company hierarchy. The product is not a chatbot wrapper — it is a system of record for who did what, why, with what authority, using what model, at what cost, with what result. Chat is the surface. The database is the product.

Core entities: company, employee, department, reporting line, mandate, task, task dependency, event, run, message, artifact, model usage, tool call, approval.

## 2. Foundational rules (non-negotiable for M001 and beyond)

1. **The employee invocation invariant.** An employee/model runtime may never synchronously or directly invoke another employee's model/runtime. Employees communicate only through persisted messages, tasks, and events; every wake-up is authorized, persisted, and executed by the orchestration layer, which exclusively owns employee execution. See §2a for the full statement and examples — this is the single most important structural rule in the system.
2. **Persistent identity, ephemeral execution.** An `employee` row is permanent state (name, role, department, manager, model config, system prompt). A `run` is a single, time-boxed, budget-capped execution attempt against one task. No employee has a standing process or loop. "Waking" an employee means starting a new run, not resuming a long-lived agent.
3. **Model providers are swappable infrastructure.** Employee identity, memory, tasks, skills, mandates, and orchestration never reference a provider-specific concept. A `ModelProvider` interface is the only thing that talks to a concrete provider (mock, Bedrock, and later OpenAI/Anthropic/Gemini). Switching Aria from one model to another is a config change on the `employees` row, not a data migration, and never touches domain logic. See §4.3.
4. **Every side effect is auditable and gated.** Every model call and every tool call is persisted (request at invocation, response at completion — so failures are visible too). Tool calls that produce external side effects (send, publish, purchase, delete) must pass a policy check and, where configured, an approval record, before they execute. For Milestone 001, no side-effecting tool is registered at all — enforced at the tool registry, not by instruction.
5. **Hard limits everywhere, and they are configuration, not scattered constants.** Every run has a max model-call count, max tool-call count, max retries, a wall-clock timeout, and a spend ceiling. Every mandate has a max cost ceiling, a max runtime, and a max number of concurrent employee runs. Limits are enforced by the orchestrator/worker, sourced from one configuration surface, and a breach is deterministic and auditable. See SECURITY_AND_EXECUTION.md §1.
6. **Idempotency for external side effects.** Any side-effecting tool call carries a deterministic idempotency key (`task_id:tool_name:attempt_number`). A retried tool call reuses the same key so a flaky network doesn't double-send an email or double-charge a purchase (again: no such tools exist in M001, but the mechanism must exist before any do).
7. **Every run is causally traceable.** A run must always answer "why does this exist" — which employee, which mandate, which task, which event triggered it, which run (if any) preceded it in the causal chain, and what limits applied to it. See §7 (Run causality).

## 2a. The employee invocation invariant (refined)

The plain rule ("employees never call each other") undersold what's actually enforced. The precise invariant:

> An employee/model runtime may **never** synchronously or directly invoke another employee's model/runtime.
> Employees **may** communicate through persisted messages, tasks, and events.
> All wake-ups must be authorized, persisted, and executed by the orchestration layer. The orchestrator exclusively owns employee execution.

**Allowed** — the only legal path from one employee's work to another employee's execution:

```
Employee A's run
  → writes a persisted message / task / event
  → orchestrator observes it (via the queue/claim loop)
  → orchestrator authorizes and starts Employee B's run
```

**Forbidden** — no code path may look like this, anywhere in the codebase, ever:

```
employeeA.run()
  → employeeB.run()     // direct/synchronous invocation — forbidden regardless of
                         // whether it's awaited, fire-and-forget, or in-process
```

This is enforced by construction: there is no function in `packages/core`, `packages/orchestrator`, or any employee run handler that accepts another employee's identity and starts its execution. The only component with the authority to start a run is the orchestrator's claim loop, and it only starts runs for tasks/events it reads back out of Postgres — never for an in-memory handoff from another run. This also means a run handler cannot "wait" on another employee's run in-process; if Task B genuinely depends on Task A's output, that dependency is expressed as a `task_dependencies` row, and Task B's run simply does not start until the orchestrator sees Task A resolved.

## 3. High-level flow

```
Founder
  │  submits mandate (chat)
  ▼
Mandates API  ──persist──▶  mandates (status=received)
  │
  ▼
Orchestrator: emit event mandate.received
  │
  ▼
Worker wakes Aria (Chief of Staff) → run
  │  Aria produces a structured plan (tasks + dependencies + assignees)
  ▼
Orchestrator persists tasks + task_dependencies, emits task.created / task.assigned
  │
  ▼
Worker wakes Sana (Growth Owner) for her task → run
  │  Sana's task depends on Researcher's task → stays "blocked" until unblocked
  ▼
Worker wakes Researcher → run
  │  Researcher calls read-only tools (search/fetch), writes an artifact
  ▼
task.completed → dependency satisfied → task.unblocked
  │
  ▼
Worker wakes Sana → run (review)
  │  Sana approves / rejects / requests ONE revision (hard cap; second rejection escalates to Aria)
  ▼
task.approved (or task.escalated) → mandate's remaining tasks resolved
  │
  ▼
Worker wakes Aria → run (executive summary)
  │  Aria writes final artifact + message to founder
  ▼
mandate.completed → Founder sees result in chat + inspector
```

Every arrow above is an **event**, not a function call. The worker is the only thing that decides "whose turn is it" and starts a run.

## 4. Runtime components

### 4.1 Web app (Next.js, App Router)
- Founder-facing chat surface, scoped to talking to the Chief of Staff (Aria). Chat renders `messages`.
- Inspector views: mandate detail (tasks, dependencies, employee responsible, status), event timeline, run detail (model calls, tool calls, errors, retries, effective limits), artifacts, cost breakdown. Read-only against the same Postgres tables the worker writes.
- API routes for: submitting a mandate, reading state for the inspector, approving/rejecting a review task (human-in-the-loop actions where applicable).
- Does **not** run model calls itself. It writes a mandate row and lets the worker pick it up. This keeps chat "reflecting operational state" rather than being the workflow engine (principle 12).

### 4.2 Orchestrator / worker process
- A Node/TypeScript worker (long-lived process for local dev; a scheduled/always-on process in deployment — exact hosting TBD in Phase 1, not a blocker).
- **Approved for M001:** polls a Postgres-backed queue using `FOR UPDATE SKIP LOCKED` over a `run_queue`-shaped view/table. No Redis, Kafka, or Temporal yet.
- **Interface separation requirement:** the worker never issues raw `SKIP LOCKED` SQL inline in orchestration logic. All queue interaction goes through a narrow `RunQueue` interface (`claimNext(): Promise<ClaimedWork | null>`, `ack(workId)`, `release(workId, reason)`, `enqueue(work)`), implemented today by a `PostgresPollingQueue`. Domain/orchestration code (dependency resolution, wake authorization, limit enforcement) depends only on `RunQueue`, never on Postgres polling details. This is what makes it possible to later swap in a `pg_notify`-pushed queue, or an external broker, by writing a new `RunQueue` implementation with zero changes to orchestration semantics.
- Responsibilities: evaluate task dependencies, decide when a task becomes runnable, start a `run` for the assigned employee, invoke the model-provider abstraction and tool registry, persist results, emit follow-on events, apply hard limits and cost ceilings (via the shared limits config, see SECURITY_AND_EXECUTION.md §1), mark mandate complete.
- Enforces `max_concurrent_employee_runs_per_mandate` by checking in-flight (`running`) `runs` rows for the mandate before claiming a new one — a concurrency gate, not a queue-shape change.

### 4.3 Model-provider abstraction
```ts
interface ModelProvider {
  complete(input: {
    systemPrompt: string;
    messages: ModelMessage[];
    tools?: ToolSpec[];
    maxOutputTokens?: number;
  }): Promise<{
    content: string;
    toolCalls?: ToolInvocationRequest[];
    usage: { inputTokens: number; outputTokens: number };
  }>;
}
```
- `employees.model_provider` / `employees.model_name` select the adapter and model per employee at runtime. Nothing outside `packages/providers` branches on provider identity — not the orchestrator, not run handlers, not the data model.
- **Approved concrete implementations for foundation work:**
  - `DeterministicMockProvider` — returns scripted/deterministic responses (including deterministic tool-call requests) keyed off input, with fixed token-usage numbers. This is what lets the entire M001 orchestration/state machine — planning, delegation, waking, review, revision, escalation, completion — be tested with zero inference cost and no flakiness. This is the default provider for all automated tests.
  - `BedrockProvider` — the first **live** provider, using AWS Bedrock, subject to available models/credentials at implementation time. It is one adapter among several the interface supports, not a privileged one; nothing in `packages/core` knows Bedrock exists.
  - Later, without touching domain logic: OpenAI-compatible, Anthropic, Gemini adapters — same interface, same registration pattern (`employees.model_provider = "openai" | "anthropic" | "bedrock" | "mock"`).

### 4.4 Tool / MCP execution layer
- A `ToolRegistry` maps tool name → implementation + metadata (`is_side_effecting: boolean`, input/output schema).
- For M001 the registry contains **read-only tools only** (e.g., web search / company lookup). Nothing capable of sending, publishing, purchasing, or deleting is registered — the model literally cannot reach such a capability, regardless of what it "decides" to do.
- Every invocation is persisted as a `tool_calls` row before execution and updated on completion.
- MCP-compatible tool interfaces preferred over ad hoc HTTP clients where a tool exists as an MCP server, per technical principle 5 (API/MCP before browser automation). No browser automation in M001.

### 4.5 Policy / approval gate
- Before any tool call marked `is_side_effecting = true` executes, the worker checks policy: is this tool allowed for this mandate/company? If yes and approval is required, an `approvals` row is created and the tool call blocks (`status = pending_approval`) until a human or the correct employee decides.
- M001 exercises this mechanism in a narrower form: a manager's **review of a subordinate's output** (Sana reviewing Researcher's task) is modeled as an approval decision on a task (approve / reject / request one revision), proving the approve/reject/revise state machine end-to-end without needing any external side effect to gate.
- Limit breaches (§SECURITY_AND_EXECUTION.md §1) also produce a deterministic, auditable event and, where configured, block/escalate through this same mechanism rather than failing silently.

### 4.6 Memory (schema-only for M001, provenance-preserving)
- `employee_memory` exists from day 1 (DATA_MODEL.md) so the schema doesn't need to change when retrieval is built later.
- **Explicitly not built in M001:** semantic retrieval, embeddings, automatic memory extraction, or consolidation.
- What M001 *does* do: every source an eventual memory system would need is already persisted with enough linkage to reconstruct it without loss — `events` carries `mandate_id`/`task_id`/`run_id`, `messages` and `artifacts` carry `mandate_id`/`task_id`/`created_by_employee_id`, and `runs` carry full causality (§7). A future memory implementation is built by reading and indexing this existing provenance trail, not by re-instrumenting the runtime to start recording things it didn't record before.

## 5. Event model (CQRS-lite, not full event sourcing)

`events` is an append-only audit and trigger log. Current state (task status, mandate status, run status) lives in normal relational rows that are updated directly, **not derived by replaying events**. Events exist to (a) drive the worker's "what happens next" logic and (b) give a complete audit trail. Full event sourcing (state derived only from the event log) is deliberately out of scope — it's more machinery than a single-tenant M001 needs, and the relational tables already give cheap, indexable "current state" queries for the inspector UI (principle 14: avoid premature abstraction).

## 6. Multi-tenancy posture

Every table carries `company_id` from day 1, and Supabase Row-Level Security policies scope every query to the caller's company. M001 will in practice have one company/one founder, but retrofitting a tenant column onto a live schema is expensive; adding it now is nearly free. What's explicitly **not** built in M001: tenant self-serve signup, billing, plan limits, per-tenant admin UX. RLS is enabled but only exercised by a single tenant.

## 7. Run causality

Every `run` must be traceable to exactly why it exists, without inference or log-spelunking. At minimum, every `runs` row persists:

- `employee_id` — who ran
- `mandate_id` — denormalized directly onto the row (not only reachable via `task_id → tasks.mandate_id`) so causal queries never require a join to answer "which mandate is this run part of"
- `task_id` — nullable only for the rare non-task-bound system run (none expected in M001; every M001 run is task-bound)
- `trigger_event_id` — the specific `events` row that caused the orchestrator to start this run
- `parent_run_id` — nullable; set when this run's task was unblocked or created as a causal consequence of another run's output, so a causal chain (not an invocation chain — see §2a) can be walked
- `attempt` — attempt number within the task's retry budget
- `status`, `started_at`, `finished_at`
- `effective_limits` — a snapshot (jsonb) of the actual budget/limits applied to this specific run at start time (max model calls, max tool calls, timeout, spend ceiling) — captured because limits are configurable and can change between runs; without this snapshot, "was this run within budget" becomes unanswerable after the fact if config later changes

Full schema in DATA_MODEL.md. The required end-to-end trace:

```
Mandate → Task → Event → Run → Model/tool calls → Artifact → Review → Completion
```

must be answerable as straight foreign-key/indexed lookups, never a reconstruction exercise.

## 8. Proposed repository structure

```
/  (luma-workforce)
  apps/
    web/                # Next.js app: founder chat + inspector UI, API routes
    worker/              # Node worker: event/task consumer, run executor
  packages/
    core/                # domain types, DB client (Supabase), task-graph + event helpers
    providers/           # ModelProvider interface + adapters (mock, bedrock, ...)
    tools/               # ToolRegistry + built-in read-only tools (search, fetch)
    policy/              # hard-limit config + enforcement, approval gate, idempotency helpers
    queue/                # RunQueue interface + PostgresPollingQueue implementation
  supabase/
    migrations/          # SQL migrations for the tables in DATA_MODEL.md
  docs/
    ARCHITECTURE.md
    MILESTONE_001.md
    DATA_MODEL.md
    SECURITY_AND_EXECUTION.md
    COST_MODEL.md
```

npm/pnpm workspaces (no Nx/Turborepo at this size — add only if build times demand it). `packages/queue` is broken out as its own package (rather than living inside `packages/core`) specifically so the `RunQueue` interface boundary from §4.2 is a real package boundary, not just a file convention — makes a future non-Postgres implementation a new package, not a refactor of `core`.

## 9. Proposed implementation sequence

0. ~~Architecture review.~~ Done — this document reflects the approved decisions.
1. **Repository separation (this phase).** Create `luma-workforce` as an independent private repository. Migrate this doc set into it. Scaffold the workspace (folder structure above, root `package.json`/`tsconfig`/`eslint`/`.gitignore`/`.env.example`), and write the first Supabase migration implementing the M001 schema (DATA_MODEL.md). No feature/orchestration code yet.
2. `packages/providers`: `ModelProvider` interface, `DeterministicMockProvider`, and a `BedrockProvider` adapter. Mock provider becomes the default for all subsequent test suites.
3. `packages/core`: domain types + typed repository functions (CRUD) for every M001 table.
4. `packages/queue`: `RunQueue` interface + `PostgresPollingQueue` (`SKIP LOCKED` claim) + event emission helpers.
5. `packages/policy`: central limits configuration (SECURITY_AND_EXECUTION.md §1) + enforcement helpers + approval gate.
6. `apps/worker` skeleton: mandate intake → invoke Aria → persist plan as tasks/dependencies → assignment/wake loop, using `RunQueue` and the limits config.
7. `packages/tools`: registry; register only read-only research tools for M001.
8. Implement the three employee "run handlers": Aria (plan + summarize), Sana (review/approve/reject/revise + escalate), Researcher (research + write artifact) — built and tested against `DeterministicMockProvider` first.
9. Wire the full Milestone 001 task graph end-to-end without any UI; verify via direct DB inspection / a CLI script that runs the test mandate against the mock provider.
10. Repeat step 9 against `BedrockProvider` once credentials are available, to validate the live-provider path.
11. Minimal `apps/web` inspector UI + founder chat view against the same tables.
12. Run the exact Milestone 001 test mandate end-to-end and walk the Definition-of-Done checklist in MILESTONE_001.md.

## 10. Decisions that are expensive to reverse later

- **Postgres/Supabase as the single source of truth, with `company_id` on every table from day 1.** Retrofitting multi-tenancy onto a live, single-tenant schema is a painful migration; adding the column now costs nothing.
- **Event schema/semantics** (`event_type` vocabulary, payload shape). Once the worker, the inspector UI, and any future integrations read events, changing their contract is a breaking change across every consumer. Treat the initial event type list as a versioned contract.
- **The employee invocation invariant, structurally enforced** (§2a). Never add a convenience function that lets a run reach into another employee's execution, even indirectly. Every future feature (groups, DMs, mandates) must route through tasks/events, or the audit and safety guarantees quietly erode.
- **Async, event-driven execution instead of synchronous request/response.** The founder's chat message does not block on a model call chain finishing. This shapes the UI (must poll/subscribe for updates) and the API (mandate submission returns immediately).
- **Approval gate and hard-limit enforcement as first-class, structural, configuration-driven components** (not ad hoc checks scattered in prompt text or business logic). Bolting "all side effects require approval" onto a system that already has live side-effecting tools is much riskier than building the gate before any such tool exists — which is exactly the position M001 is in.
- **RLS-based tenant isolation** (vs. relying solely on application-layer `WHERE company_id = ?` filtering). Supabase supports this natively; adding RLS after a system has real multi-tenant data and existing queries is materially riskier than defining policies alongside the initial migration.
- **Task/dependency graph as a DAG (`task_dependencies` join table) rather than a strict tree.** A tree is simpler but would need a breaking schema change the first time a task legitimately depends on two upstream tasks. The DAG costs one extra table now.
- **Provider independence via the `ModelProvider` interface, with Bedrock as first live provider but never a privileged one.** Choosing Bedrock as the first real adapter must not leak into domain types, prompts stored per-employee, or orchestration logic. Getting this wrong now (e.g., a Bedrock-shaped field on `employees` instead of the generic `model_provider`/`model_name` pair already in the schema) would require a data migration later; the schema as specified already avoids it.
- **`RunQueue` as a package-level interface boundary**, not just an internal abstraction inside the worker. Making the queue swap a "write a new package" operation instead of "refactor the worker" is what actually delivers on "replace the queue implementation without changing domain semantics."

## 11. Resolved from the initial review

These were open questions in the first draft of this document; all are now decided:

- **Repo topology** → separate private repository `luma-workforce` (§ top of document).
- **Wake mechanism** → Postgres `SKIP LOCKED` polling for M001, behind a `RunQueue` interface (§4.2).
- **Revision-cap behavior** → one revision maximum; a second rejection auto-escalates to the manager's manager (Aria in M001) rather than looping (§4.5, MILESTONE_001.md).
- **`approvals` and `employee_memory` tables** → approved additions to the base spec's table list (DATA_MODEL.md).
- **Concrete M001 hard-limit numbers** → set in SECURITY_AND_EXECUTION.md §1, configurable rather than hardcoded.
- **Model provider strategy** → `ModelProvider` interface + `DeterministicMockProvider` + `BedrockProvider`, provider-independent domain (§4.3).

## 12. Still open (not blocking repository foundation work)

- Exact hosting for `apps/worker` in a real deployment (always-on Node process vs. a scheduled function vs. Supabase Edge Function) — needed before any deployment, not before repository/schema foundation.
- AWS Bedrock model/region/credential availability — `BedrockProvider` can be written against the SDK now; it cannot be exercised live until credentials exist. `DeterministicMockProvider` unblocks all orchestration testing in the meantime.
- Whether `apps/web`'s founder chat is polling- or subscription-based (Supabase Realtime) against `messages`/`mandates` — a UI-layer decision, deferred to implementation step 11.

## 13. Initial stack (confirmed choices)

- TypeScript everywhere.
- Next.js (App Router) for the web app.
- Supabase/Postgres as source of truth, including auth (founder login) and RLS.
- A Postgres-backed `SKIP LOCKED` queue for M001, behind a `RunQueue` interface.
- Model-provider abstraction: `DeterministicMockProvider` for all tests, `BedrockProvider` as the first live adapter; no provider-specific types outside `packages/providers`.
- MCP/API tool integrations only; no browser automation.
- Vercel-compatible deployment for `apps/web`; `apps/worker` hosting is an open, non-blocking question (§12).
