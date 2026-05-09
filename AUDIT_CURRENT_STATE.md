# Abzal Build Current-State Audit

> **Superseded 2026-05-02.** This document reflects the Mar 22 snapshot only. The app has since grown to ~42 routes with lazy loading, a provider/service runtime, command-header workspace shell, Supabase-draft REST scaffold, and upload recovery queue. For current state see `CURRENT_SPRINT_BOARD.md`. Retained here as a baseline reference.

Audit date: 2026-03-22

## Scope

This audit covers the current local-only state of `Abzal_Build` and compares it against the shared-core product maturity visible in read-only `SparkTrack_Pro` / Abzal Volt.

Hard constraints followed during this audit:

- `C:\Users\gtbad\Apps\SparkTrack_Pro` was treated as read-only reference material only.
- No Supabase connection work was started for Build.
- No env reuse, migrations, seed data, storage work, or remote writes were performed.

## Executive Summary

Abzal Build is currently a mock-data Vite/React scaffold with strong breadth inside two surfaces:

- `Dashboard`
- `Project Detail`

Those two pages show useful construction-domain thinking, but the app is still missing most of Volt's shared-core platform maturity:

- no Volt-style app shell or grouped workspace navigation
- no company workspace surface
- no team/users/employees/access model
- no audit/history views
- no saved views, permission-aware filtering, or plan-aware locked states
- no real document organizer/finder
- no mature finance/reporting workflow
- no admin or business-platform readiness layer

Build is not ready for deeper Build-only feature work yet. It needs shared-core parity first.

## Application Snapshot

Stack:

- React 18
- TypeScript
- Vite
- React Router

Runtime posture:

- local-only
- no auth
- no backend client
- no environment-variable usage
- no persistence beyond in-memory mock imports

Current route count:

- 9 routes total

Current data posture:

- 3 mock projects
- 3 mock clients
- 8 mock vendors
- 4 activity feed entries
- 8 unused quick-action definitions

## Route Inventory

| Route | Page | Current role |
| --- | --- | --- |
| `/` | Dashboard | Broad operations overview with many mock summary cards |
| `/projects` | Projects | Grid/table/timeline project index |
| `/projects/:id` | Project Detail | Most mature page; tabbed project workspace mock |
| `/schedule` | Schedule | Basic list/calendar/project schedule page |
| `/documents` | Documents | Simple global document list plus category chips |
| `/finance` | Finance | Basic metrics plus project snapshot list |
| `/clients` | Clients | Client cards only |
| `/vendors` | Vendors / Subs | Build-specific vendor/subcontractor cards |
| `/settings` | Settings | Four static settings cards |

## Shared Layout And Component Inventory

### Active shared pieces

- `src/components/Layout.tsx`
- `src/components/Card.tsx`
- `src/components/PageHeader.tsx`
- `src/components/Badge.tsx`
- `src/components/ProgressBar.tsx`
- `src/components/DocumentList.tsx`
- `src/components/PermitList.tsx`
- `src/components/ChangeOrderList.tsx`
- `src/components/PunchList.tsx`

### Disconnected or lightly used scaffolding

- `src/components/Stat.tsx` exists but is not wired into current pages.
- `src/components/PhaseList.tsx` exists but is not used.
- `src/components/BudgetBreakdown.tsx` exists but is not used.
- `src/data/quickActions.ts` is exported but not rendered anywhere.
- `src/data/mockProjects.json`, `src/data/mockClients.json`, and `src/data/mockVendors.json` appear disconnected from the live app.

### Layout verdict

Build currently uses one simple shell:

- permanent left sidebar
- top search bar
- single content container

This is functional, but it is much thinner than Volt's shared-core shell system:

- no grouped Operations / Workspace / System navigation
- no mobile-first navigation strategy beyond simple CSS collapse
- no page meta ribbon
- no role-aware nav visibility
- no billing/status banners
- no shared page hero kit

## Current Data Model Inventory

Build already models many construction concepts in `src/data/types.ts`:

- projects
- phases
- tasks
- schedule items
- permits
- inspections
- change orders
- punch items
- daily logs
- documents
- budgets
- selections
- closeout packages
- warranty items
- team contacts
- clients
- vendors
- activity feed

This is a strength. The weakness is that these shapes are not yet organized around Volt-level shared-core platform layers such as:

- company
- workspace
- users
- employees
- roles
- access state
- plan / entitlements
- audit trail
- template systems

## Page-By-Page Audit

| Page | Current status | V2 quality judgment | Main strengths | Main gaps |
| --- | --- | --- | --- | --- |
| Dashboard | Broad and information-rich | Partial V2 | Good category breadth, many operational cards, construction-aware copy | Still a card pile, not a Volt-style control center; quick actions are mostly route shortcuts, not workflows |
| Projects | Moderate maturity | Mid-tier only | Grid/table/timeline view switch, useful filters | No saved views, no dense operational queue, no permission-aware visibility, no row actions, no real search |
| Project Detail | Strongest page in Build | Partial V2 | Rich tab breadth: phases, tasks, budget, docs, permits, COs, punch, logs, closeout | Structurally behind Volt's project workspace; many buttons are placeholders; tabs lack deeper workflow tools |
| Schedule | Early scaffold | Below V2 | Clear route exists; schedule items connect to projects | No real calendar workflow, reminders, map, prep notes, or grouped operational planning |
| Documents | Early scaffold | Below V2 | Recognizes parent-child upload context | No finder, viewer, filters, preview panel, protection model, or company-wide organizing depth |
| Finance | Early scaffold | Below V2 | Core totals exist | Missing receivables pipeline, reporting tabs, exports, detail table, profitability tooling, and finance controls |
| Clients | Early scaffold | Below V2 | Client cards cover useful data fields | No client detail route, no lifecycle controls, no activity log, no duplicate handling, no financial rollups |
| Vendors / Subs | Build-specific first pass | Below V2 | Useful GC-specific module candidate | Isolated card page only; not integrated with workspace team or subcontractor systems |
| Settings | Minimal placeholder | Not V2 | Recognizes templates and config as future needs | No real settings system, no data tools, no company identity, no runtime readiness, no backup/import tools |

## Incomplete Or Inconsistent Areas

### Shared-core platform features missing entirely

- company workspace
- team / users / employees / roles / access
- audit / activity history
- billing / plan / feature-control surfaces
- admin console
- entitlement-aware navigation
- permission-aware route protection
- print/report surfaces
- loading / locked / upgrade states
- starter setup / onboarding progression

### UI areas that feel unfinished

- top search input is visual only
- many CTA buttons just route back to the same page or to a generic destination
- `More Actions` on Project Detail does nothing
- dashboard quick actions are not connected to creation flows
- settings page is four cards without actual settings tools
- documents page is a list, not a workspace-grade document hub
- clients has no client detail page

### Structural cleanup debt

- unused components and unused mock JSON should either be adopted or removed later
- README still points to an outdated `E:` path instead of the current `C:` workspace
- there is no centralized page-kit or shell-kit layer comparable to Volt's shared design system

## Weak / Inconsistent UI Areas

### Shell and navigation

- Build uses a static left rail, while Volt uses a denser, more operational shell with grouped nav and better mobile behavior.
- Build has no workspace grouping, no system grouping, and no secondary in-page structure beyond page-local chips.

### Card density and spacing

- Build uses generous spacing and large rounded surfaces almost everywhere.
- Volt is still polished, but more compact and more operationally dense.
- Build often stacks too many same-weight cards without enough hierarchy between primary and secondary information.

### Hierarchy

- Many Build pages read as a sequence of equally weighted cards.
- Volt uses stronger hero sections, stat strips, section headers, row systems, and focused side panels.

### Detail-page quality

- Build Project Detail has breadth but is still more of a tabbed mock comp than a mature project workspace.
- Volt's project page is more structured around ongoing editing, workflow transitions, financial controls, documents, labor, and print/report surfaces.

## Pages Closest To Volt Quality

These are the pages closest in ambition, not in full parity:

1. `Project Detail`
2. `Dashboard`
3. `Projects`

## Pages Clearly Behind Volt Quality

1. `Settings`
2. `Documents`
3. `Finance`
4. `Clients`
5. `Schedule`
6. `Vendors / Subs`
7. overall shell / navigation / workspace structure

## What Should Match Volt Vs What Is Build-Specific

### Should match Volt shared-core quality

- app shell and navigation system
- page hero / section / card density language
- dashboard structure
- project queue structure
- project detail layout framework
- clients module maturity
- finance module maturity
- company-wide document hub maturity
- workspace / settings / team / access surfaces
- audit visibility
- templates / communication defaults
- premium operational polish

### Should stay Build-specific after shared-core parity

- GC-centric project phase language
- vendors / subcontractors emphasis
- permit-heavy workflow details
- punch / closeout / warranty tracking
- selections / allowances / finish decisions
- flipper mode / investor workflows

## Current-State Conclusion

Abzal Build is not an empty repo. It already contains a substantial mock domain model and two promising UI surfaces. But it is still a foundation prototype, not a shared-core mature product.

The current gap is not mainly "missing more construction fields." The real gap is:

- platform shell maturity
- workspace/admin maturity
- interface density and polish
- reusable shared-core systems
- operational workflow depth

Those need to be brought much closer to Volt before Build goes deeper into specialty construction modules.
