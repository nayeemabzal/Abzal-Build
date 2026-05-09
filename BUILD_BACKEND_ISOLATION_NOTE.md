# Build Backend Isolation Note

Audit date: 2026-03-22

Status of this audit pass:

- No backend changes were executed.
- No remote connections were made.
- No Supabase work was started for Build.

## Current Backend Reality In Build

Abzal Build is currently a local-only frontend scaffold.

What exists now:

- local React routes
- local TypeScript mock data
- local TypeScript domain types
- no auth
- no API client
- no Supabase client
- no `.env` usage
- no database writes
- no storage integration
- no migrations
- no seeds

## Backend Assumptions Currently Present In Build

These are not live integrations, but they are embedded product assumptions:

1. Build assumes future business entities for projects, clients, vendors, permits, inspections, change orders, punch items, documents, selections, closeout, and team contacts.
2. Build assumes a future document-context model where uploads stay attached to parent records and also surface in a project-level hub.
3. Build assumes future finance concepts such as invoices, payments, outstanding receivables, projected profit, and change-order billing impact.
4. Build assumes future reusable settings/templates for phases, budget categories, document rules, and client/vendor templates.
5. Build does not yet assume a workspace/company/user/access model, which is a notable gap compared with Volt.

## What Must Be Removed Or Blocked

Until a dedicated Build backend exists, the following should stay blocked:

1. Adding `supabase` client code or any `lib/supabase.ts` equivalent.
2. Adding Build `.env` values copied from Volt.
3. Reusing Volt auth flows, company bootstrap flows, or route protection tied to Volt's backend.
4. Reusing Volt migrations, RLS policies, RPCs, Edge Functions, or storage bucket assumptions.
5. Turning the current document UI into a live upload/storage workflow.
6. Turning billing/plan UI into live Stripe or subscription operations.
7. Reusing Volt's company, profile, invite, employee, audit, or billing tables.
8. Adding any remote write path for projects, clients, documents, users, or settings.
9. Running migrations or seeds inside this repo before a dedicated target is approved.
10. Treating Volt runtime helpers as safe drop-in shared infrastructure for Build.

## What New Dedicated Backend Resources Build Will Eventually Need

When backend work is authorized later, Build should receive its own dedicated resources:

1. Dedicated backend project target for Build only
2. Dedicated environment variables for Build only
3. Dedicated auth setup for Build only
4. Dedicated company / profile / workspace settings model
5. Dedicated Build schema and migrations
6. Dedicated storage buckets and access rules
7. Dedicated audit/event model
8. Dedicated plan/billing configuration if monetization is added
9. Dedicated seed/backfill strategy for Build only
10. Dedicated runtime readiness checks for Build only

Likely future domain areas to design separately for Build:

- companies
- profiles
- workspace settings
- projects
- clients
- employees
- subcontractors / vendors
- permits / inspections
- project documents
- finance records
- audit events
- templates / communication defaults

## What Must Never Be Reused From Volt

Never reuse the following from `SparkTrack_Pro` / Abzal Volt:

1. Volt Supabase URL
2. Volt anon key
3. Volt service-role key
4. Volt migrations
5. Volt RLS policies
6. Volt storage buckets or bucket names
7. Volt seed data
8. Volt company/customer records
9. Volt billing catalog mappings or Stripe price IDs
10. Volt audit logs or workspace snapshots as active Build data

## Top 10 Backend Isolation Risks

| Risk | Why it matters | Required guardrail |
| --- | --- | --- |
| Copying Volt auth/provider code into Build | It would pull Build toward Volt's live backend assumptions immediately | Keep Build auth-free until a dedicated backend is approved |
| Reusing Volt env vars or keys | High risk of accidental live workspace access | Do not create Build env files from Volt values |
| Reusing Volt migrations | Would couple Build schema to the wrong product and live project | Backend requirements must be documented in markdown first, not executed |
| Reusing Volt storage logic | Could route Build uploads into Volt buckets or signed-URL flows | Keep documents metadata-only and local-only for now |
| Reusing Volt billing/plan code as active logic | Could introduce wrong Stripe catalog, entitlement, or workspace access rules | Billing UI may be mocked locally only |
| Reusing Volt company/user/audit tables | Would contaminate access and accountability boundaries | Build needs its own future company and audit model |
| Importing Volt runtime sync helpers | Those helpers are designed around Volt's snapshot/remote cutover work | Keep Build state local-only and mock-backed |
| Treating Build mock models as approved schema | The shapes are helpful but not yet backend-approved | Record future schema needs in markdown, not in migrations |
| Adding remote uploads before storage design exists | File visibility, retention, and ownership would be undefined | No live uploads until a dedicated storage plan exists |
| Starting backend work before shared-core UI parity | It would lock immature UI decisions into real infrastructure | Finish parity planning and local UI structure first |

## Recommended Isolation Policy For Upcoming Work

For the next implementation phase:

- UI scaffolding is allowed
- local mock data is allowed
- local stores/types/models are allowed
- planning docs are allowed
- schema drafts in markdown are allowed

But:

- no backend wiring
- no migrations
- no remote writes
- no seeded remote data
- no live auth
- no reused Volt infrastructure

## Bottom Line

Build is currently safe because it is local-only.

The main risk is not current code. The main risk is future shortcut behavior:

- copying Volt backend code too early
- treating Volt infrastructure as shared
- letting UI parity work quietly become backend reuse

That must stay blocked until Build receives its own dedicated backend target.
