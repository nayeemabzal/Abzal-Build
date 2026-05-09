# Build Backend Architecture

Status:

- local-only backend-preparation pass
- no live backend connected
- no Supabase client usage enabled
- no migrations executed

## Goal

Prepare Abzal Build so the app can move from local mock data to a dedicated Build Supabase project later without a full backend redesign.

The architecture target is:

- UI reads service view models
- services orchestrate business use cases
- repositories own domain data access contracts
- providers swap the backing implementation
- `mock` works now
- `supabase-draft` is defined now and activated only after a dedicated Build backend exists

## Non-Negotiable Constraints

- `C:\Users\gtbad\Apps\SparkTrack_Pro` is read-only reference material only
- do not reuse Volt env vars, keys, migrations, RLS policies, storage, or backend runtime code
- do not connect Build to any live Supabase project in the current phase
- keep all backend prep local-only until a dedicated Build target is approved

## Folder Layout Added In This Pass

| Path | Purpose |
| --- | --- |
| `src/lib/data/` | Backend-ready domain aggregates, workspace readiness records, provider query types |
| `src/lib/repositories/` | Repository contracts for workspace, people, communications, clients, projects, finance, docs, tasks, vendors, and field ops |
| `src/lib/services/` | Service contracts and local service composition over repository interfaces |
| `src/lib/providers/` | Provider interface plus provider factory |
| `src/lib/providers/mock/` | Local mock provider backed by current repo mock data |
| `src/lib/supabase/` | Draft env/config/provider scaffolding for the future dedicated Build backend |
| `docs/backend/` | Durable backend architecture, schema, storage, and RLS planning docs |
| `supabase/schema_draft/` | Table inventory and schema-planning notes only |
| `supabase/migrations_draft/` | Draft SQL migration files only, never executed in this phase |

## Layer Boundaries

### UI layer

Current status:

- Dashboard, Projects, Clients, Client Detail, Finance, Documents, Communications, Tasks, Daily Logs, Vendors, Settings, Company Workspace, Team, Activity, and Admin now read through the backend-ready provider and service layer
- Project Detail now loads through the backend-ready runtime using provider/repository access plus the shared task service
- Schedule now reads through the backend-ready runtime as well
- no UI pages were moved to live backend usage in this phase

Target rule:

- future page rebuilds should consume service outputs instead of reading data files directly
- page components should not know whether the backing provider is mock or Supabase

### Service layer

Location:

- `src/lib/services/`

Role:

- prepare page-oriented view models
- combine repository results
- hold cross-repository orchestration

Examples added:

- workspace shell view
- company workspace view
- team workspace view
- settings workspace view
- admin workspace view
- activity workspace view
- communication workspace view with template posture, outbound workflow readiness, approvals watch, billing reminders, and project-linked communication coverage
- client directory and client workspace view
- finance overview view with project finance snapshots, invoices, payments, expenses, collections posture, collection follow-up drafts, report packs, report-summary posture, report history, and finance signals
- document hub view with linked-record metadata, project-rollup visibility, document health, recent uploads, permission lanes, audit-trail posture, and storage planning alignment
- schedule workspace view with timeline density, calendar grouping, vendor/inspection coordination, and blocker-driven conflict posture
- task workspace view with blocker posture, grouped execution context, linked-record awareness, recent completions, and assignee load
- daily-log workspace view with field-history summaries, blocker / delivery / inspection watch posture, linked record inference, and photo/doc linkage awareness
- permit workspace view with compliance summaries, inspection windows, correction watch, document linkage, and final approval posture
- change-order workspace view with approval watch, packet posture, cost / time risk, linked proof, and billing-ready visibility
- punch workspace view with trade responsibility, due pressure, walkthrough posture, photo-proof visibility, and closeout-readiness context
- closeout workspace view with turnover checklist posture, signoff watch, owner-packet readiness, linked approvals, and warranty issue follow-through
- operations readiness view

### Repository layer

Location:

- `src/lib/repositories/`

Role:

- define domain-specific data access contracts
- separate read models from provider implementation details

Current repository groups:

- workspace
- people / access
- communications
- clients
- projects
- finance
- documents
- tasks
- vendors
- field ops

### Provider layer

Location:

- `src/lib/providers/`
- `src/lib/providers/mock/`
- `src/lib/supabase/`

Role:

- expose a single application data provider shape
- swap backing implementations later

Current provider modes:

- `mock`
- `supabase-draft`

`mock`:

- active now
- backed by current local TypeScript mock data
- read-only

`supabase-draft`:

- intentionally blocked
- documents the future provider target
- throws if called before a dedicated Build project is approved

## Mock-To-Live Provider Strategy

### Current strategy

1. Keep current UI functional with local data.
2. Add the reusable provider / repository / service contracts now.
3. Add a mock provider that speaks the same contracts the future live provider will use.
4. Mount one app-level runtime provider so pages do not own provider selection.
5. Refactor pages gradually during future parity passes to read from services instead of direct data imports.

### Future strategy

Once a dedicated Build Supabase project is authorized:

1. fill in real Build-only env values
2. implement the Supabase provider behind the same repository contracts
3. keep service interfaces stable
4. migrate page modules one by one to the shared service layer
5. avoid rewriting page behavior around backend specifics

## Required Domain Coverage

The local backend-ready layer now includes draft coverage for:

- workspace / company identity
- users / employees / access readiness
- user accounts, feature overrides, route-access posture, and activity / audit readiness
- templates / presets / communication workflow readiness
- clients / owners
- projects
- project phases
- schedule / coordination readiness
- finance objects, collection follow-ups, report-pack readiness, and report-run history posture
- documents / files, visibility posture, and document-access audit readiness
- tasks
- vendors / subcontractors, partner assignments, compliance packets, and payout-watch readiness
- daily logs
- permits / inspections
- change orders
- punch items
- closeout / warranty readiness

## Important Current Limitation

The repo now has broad provider-backed adoption across the shared-core surfaces and the standalone Build-specific modules. It did not migrate every leaf display component or finish every maturity pass yet.

That is intentional.

The safe migration order is:

1. Future shared-core and Build-specific surfaces should start on the provider/repository/service boundary from day one
2. Finance and Documents follow-on work should stay on their existing repository/service contracts
3. Communication tooling should deepen on its current company/workflow contracts instead of drifting back into Settings-only cards
4. Project Detail should eventually gain a dedicated project-workspace service instead of mixing repository and service reads in the page

## What Still Waits On A Real Build Supabase Project

- real Build Supabase URL
- real Build anon key
- real Build service-role key
- actual auth integration
- actual RLS implementation
- real storage buckets
- actual executed migrations
- remote file uploads
- remote writes
- real invite / user / employee bootstrapping
- real audit retention, exports, and investigations

## Bottom Line

The repo now has a local backend-ready foundation with clear boundaries and a mock-to-live provider strategy.

What it does not have yet:

- a real backend target
- live Supabase usage
- complete page-by-page adoption of the new data layer across the whole app

Those should come later, in that order.
