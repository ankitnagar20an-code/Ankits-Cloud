# Luma Workforce — Architecture

Status: **proposal, not yet implemented**. This document is the technical foundation for Milestone 001 and beyond. It covers the runtime model, components, repository structure, implementation sequence, and decisions that are expensive to reverse later.

> Note on this repository: at the time this document was written, this repo already contains an unrelated product — the **Luma Growth Lab marketing site + client portal** (Next.js + next-auth + JSON-file data adapter, under `src/`). Luma Workforce is a different product with a different data model (Postgres/Supabase, event-driven runtime) and should not be merged into that codebase's structure. See "Repository structure" below and the open question in the Ambiguities section.

## 1. What Luma Workforce is

Luma Workforce is a runtime for **persistent AI employees** organized into a company hierarchy. The product is not a chatbot wrapper — it is a system of record for who did what, why, with what authority, using what model, at what cost, with what result. Chat is the surface. The database is the product.

Core entities: company, employee, department, reporting line, mandate, task, task dependency, event, run, message, artifact, model usage, tool call, approval.

## 2. Foundational rules (non-negotiable for M001 and beyond)

1. **Employees never call each other directly.** There is no `callEmployee()` API, no function that lets one employee's execution context invoke another's model or code path. The *only* way work moves from one employee to another is: create a persisted task assigned to them → orchestrator emits an event → orchestrator wakes that employee's run when its dependencies are satisfied. This is enforced structurally (no such function exists in the codebase), not by prompting.
2. **Persistent identity, ephemeral execution.** An `employee` row is permanent state (name, role, department, manager, model config, system prompt). A `run` is a single, time-boxed, budget-capped execution attempt against one task. No employee has a standing process or loop. "Waking" an employee means starting a new run, not resuming a long-lived agent.
3. **Model providers are swappable infrastructure.** Employee identity, memory, tasks, and permissions live in Postgres and never reference a provider-specific concept. A `ModelProvider` interface is the only thing that talks to OpenAI/Anthropic/etc. Switching Aria from one model to another is a config change on the `employees` row, not a data migration.
4. **Every side effect is auditable and gated.** Every model call and every tool call is persisted (request at invocation, response at completion — so failures are visible too). Tool calls that produce external side effects (send, publish, purchase, delete) must pass a policy check and, where configured, an approval record, before they execute. For Milestone 001, no side-effecting tool is registered at all — enforced at the tool registry, not by instruction.
5. **Hard limits everywhere.** Every run has a max model-call count, max tool-call count, max retries (bounded exponential backoff), and a wall-clock timeout. Every mandate has a max cost ceiling and a max task fan-out/depth. Limits are enforced by the orchestrator/worker, not left to model good behavior.
6. **Idempotency for external side effects.** Any side-effecting tool call carries a deterministic idempotency key (`task_id:tool_name:attempt_number`). A retried tool call reuses the same key so a flaky network doesn't double-send an email or double-charge a purchase (again: no such tools exist in M001, but the mechanism must exist before any do).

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
  │  Sana approves / rejects / requests ONE revision (hard cap)
  ▼
task.approved → mandate's remaining tasks resolved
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
- Inspector views: mandate detail (tasks, dependencies, employee responsible, status), event timeline, run detail (model calls, tool calls, errors, retries), artifacts, cost breakdown. Read-only against the same Postgres tables the worker writes.
- API routes for: submitting a mandate, reading state for the inspector, approving/rejecting a review task (human-in-the-loop actions where applicable).
- Does **not** run model calls itself. It writes a mandate row and lets the worker pick it up. This keeps chat "reflecting operational state" rather than being the workflow engine (principle 12).

### 4.2 Orchestrator / worker process
- A Node/TypeScript worker (can run as a long-lived process, a scheduled function, or a Supabase Edge Function on a cron/queue trigger — see "Open questions").
- Polls a Postgres-backed queue using `FOR UPDATE SKIP LOCKED` over `tasks`/`events` (or a dedicated `run_queue` view) — no Kafka/Redis/Temporal for M001. This is the cheapest infrastructure that satisfies "event-driven" and "no uncontrolled loops."
- Responsibilities: evaluate task dependencies, decide when a task becomes runnable, start a `run` for the assigned employee, invoke the model-provider abstraction and tool registry, persist results, emit follow-on events, apply hard limits and cost ceilings, mark mandate complete.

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
- One concrete adapter for an OpenAI-compatible chat/completions+tool-calling API first (works for OpenAI directly and for most self-hosted/compatible endpoints).
- `employees.model_provider` / `employees.model_name` select the adapter and model per employee at runtime. Nothing else in the codebase branches on provider.

### 4.4 Tool / MCP execution layer
- A `ToolRegistry` maps tool name → implementation + metadata (`is_side_effecting: boolean`, input/output schema).
- For M001 the registry contains **read-only tools only** (e.g., web search / company lookup). Nothing capable of sending, publishing, purchasing, or deleting is registered — the model literally cannot reach such a capability, regardless of what it "decides" to do.
- Every invocation is persisted as a `tool_calls` row before execution and updated on completion.
- MCP-compatible tool interfaces preferred over ad hoc HTTP clients where a tool exists as an MCP server, per technical principle 5 (API/MCP before browser automation). No browser automation in M001.

### 4.5 Policy / approval gate
- Before any tool call marked `is_side_effecting = true` executes, the worker checks policy: is this tool allowed for this mandate/company? If yes and approval is required, an `approvals` row is created and the tool call blocks (`status = pending_approval`) until a human or the correct employee decides.
- M001 exercises this mechanism in a narrower form: Sana's **review of Researcher's output** is modeled as an approval decision on a task (approve / reject / request one revision), proving the approve/reject/revise state machine end-to-end without needing any external side effect to gate.

### 4.6 Memory (scaffolded, not built out)
- `employee_memory` table exists from day 1 (see DATA_MODEL.md) so the schema doesn't need to change later.
- M001 writes minimal memory (e.g., "Aria's own past mandate summaries") but implements no retrieval/ranking system. Full memory (embeddings, retrieval strategy, forgetting policy) is explicitly deferred — see Ambiguities.

## 5. Event model (CQRS-lite, not full event sourcing)

`events` is an append-only audit and trigger log. Current state (task status, mandate status, run status) lives in normal relational rows that are updated directly, **not derived by replaying events**. Events exist to (a) drive the worker's "what happens next" logic and (b) give a complete audit trail. Full event sourcing (state derived only from the event log) is deliberately out of scope — it's more machinery than a single-tenant M001 needs, and the relational tables already give cheap, indexable "current state" queries for the inspector UI (principle 14: avoid premature abstraction).

## 6. Multi-tenancy posture

Every table carries `company_id` from day 1, and Supabase Row-Level Security policies scope every query to the caller's company. M001 will in practice have one company/one founder, but retrofitting a tenant column onto a live schema is expensive; adding it now is nearly free. What's explicitly **not** built in M001: tenant self-serve signup, billing, plan limits, per-tenant admin UX. RLS is enabled but only exercised by a single tenant.

## 7. Proposed repository structure

```
/
  apps/
    web/                # Next.js app: founder chat + inspector UI, API routes
    worker/              # Node worker: event/task consumer, run executor
  packages/
    core/                # domain types, DB client (Supabase), task-graph + event helpers
    providers/           # ModelProvider interface + adapters (openai-compatible, ...)
    tools/               # ToolRegistry + built-in read-only tools (search, fetch)
    policy/              # hard-limit enforcement, approval gate, idempotency helpers
  supabase/
    migrations/          # SQL migrations for the tables in DATA_MODEL.md
  docs/
    ARCHITECTURE.md
    MILESTONE_001.md
    DATA_MODEL.md
    SECURITY_AND_EXECUTION.md
    COST_MODEL.md
```

This assumes npm/pnpm workspaces (no need for Nx/Turborepo at this size — add only if build times demand it). **Open question, needs your decision before scaffolding:** does this live in the current repo as a second app alongside the existing Luma Growth Lab site (`apps/website` + `apps/workforce`), or in a separate repository? See Ambiguities.

## 8. Proposed implementation sequence

0. **This review.** No code until architecture is approved.
1. Decide repo topology (this repo as monorepo vs. new repo). Scaffold workspace, Supabase project, base migration for the M001 tables.
2. `packages/providers`: `ModelProvider` interface + one real adapter + a deterministic stub/mock provider for tests.
3. `packages/core`: domain types + typed repository functions (CRUD) for every M001 table.
4. Postgres-backed queue primitive (`SKIP LOCKED` claim function) + event emission helpers.
5. `apps/worker` skeleton: mandate intake → invoke Aria → persist plan as tasks/dependencies → assignment/wake loop.
6. `packages/tools`: registry + policy gate; register only read-only research tools for M001.
7. Implement the three employee "run handlers": Aria (plan + summarize), Sana (review/approve/reject/revise), Researcher (research + write artifact).
8. Wire the full Milestone 001 task graph end-to-end without any UI; verify via direct DB inspection / a CLI script that runs the test mandate.
9. Minimal `apps/web` inspector UI + founder chat view against the same tables.
10. Wire hard limits, cost ceilings, retry/backoff, timeouts into the worker.
11. Run the exact Milestone 001 test mandate end-to-end and walk the Definition-of-Done checklist in MILESTONE_001.md.

## 9. Decisions that are expensive to reverse later

- **Postgres/Supabase as the single source of truth, with `company_id` on every table from day 1.** Retrofitting multi-tenancy onto a live, single-tenant schema is a painful migration; adding the column now costs nothing.
- **Event schema/semantics** (`event_type` vocabulary, payload shape). Once the worker, the inspector UI, and any future integrations read events, changing their contract is a breaking change across every consumer. Treat the initial event type list as a versioned contract.
- **No employee-to-employee invocation, structurally enforced.** This is meant to be permanent, but it's worth naming explicitly: never add a convenience function that lets a run reach into another employee's execution. Every future feature (groups, DMs, mandates) must route through tasks/events, or the audit and safety guarantees quietly erode.
- **Async, event-driven execution instead of synchronous request/response.** The founder's chat message does not block on a model call chain finishing. This shapes the UI (must poll/subscribe for updates) and the API (mandate submission returns immediately). Retrofitting synchronous chat later, or retrofitting async onto a sync design, both mean redesigning the web/worker boundary.
- **Approval gate and hard-limit enforcement as first-class, structural components** (not ad hoc checks scattered in prompt text or business logic). Bolting "all side effects require approval" onto a system that already has live side-effecting tools is much riskier than building the gate before any such tool exists — which is exactly the position M001 is in.
- **RLS-based tenant isolation** (vs. relying solely on application-layer `WHERE company_id = ?` filtering). Supabase supports this natively; adding RLS after a system has real multi-tenant data and existing queries is materially riskier than defining policies alongside the initial migration.
- **Task/dependency graph as a DAG (`task_dependencies` join table) rather than a strict tree.** A tree is simpler but would need a breaking schema change the first time a task legitimately depends on two upstream tasks. The DAG costs one extra table now.

## 10. Ambiguities and risks in the specification

See the end of this document set — consolidated in the final summary — but the ones that affect architecture directly:

- **"Wake the correct employee" is not a fully specified mechanism.** Chosen approach: worker polls a Postgres queue (`SKIP LOCKED`). Alternative would be Supabase Realtime/`pg_notify` push-wake. Polling is simpler and sufficient for M001 volume; documented here as the concrete choice so it isn't left implicit.
- **"Request one revision" has no defined behavior if the revision is still unacceptable.** Resolved in this design: `tasks.max_revisions` defaults to 1; a second rejection auto-escalates the task to Aria (and, if Aria can't resolve it, surfaces to the founder as a blocked mandate) rather than looping indefinitely. This directly implements technical principle 7 (no uncontrolled agent-to-agent loops) for the review cycle specifically.
- **"No external sending/publishing/purchasing" must be enforced by absence of capability, not by instruction.** If a future milestone adds a "send email" tool to the registry for a different mandate, it must not become reachable by Aria/Sana/Researcher's system prompts without an explicit allowlist change reviewed by a human. This is a standing constraint on how the tool registry is configured, not just an M001 note.
- **This repository already contains a different, unrelated product** (Luma Growth Lab marketing site). Recommend explicit sign-off on repo topology before any scaffolding (see Section 7 and the top-of-document note).

## 11. Initial stack (confirmed choices)

- TypeScript everywhere.
- Next.js (App Router) for the web app.
- Supabase/Postgres as source of truth, including auth (founder login) and RLS.
- A small Postgres-backed queue (no external broker) for M001.
- Model-provider abstraction with an OpenAI-compatible adapter as the first concrete implementation; no hardcoded OpenAI-specific types outside `packages/providers`.
- MCP/API tool integrations only; no browser automation.
- Vercel-compatible deployment for `apps/web`; `apps/worker` needs a place to run continuously or on a schedule (Vercel Cron / a small always-on Node process / Supabase Edge Function — pick one during Phase 1, not a blocker for this review).
