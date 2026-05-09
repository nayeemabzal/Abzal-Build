# AI_CONTEXT — Abzal Build

Ground this file in the current repo. Mark anything not directly supported by code as `inferred`.

## Identity
- **Product:** Abzal Build
- **Family:** Abzal Innovation
- **Package:** `abzal-build` version `0.1.0`
- **Runtime:** Vite + React 18 + React Router SPA
- **Default data posture:** local-first mock provider

## Product Purpose
Abzal Build is a general construction operations platform for builders, general contractors, remodelers, renovators, and flippers. The product should feel project-centered, operational, and production-minded.

The core operating motion visible in the repo is: dashboard / command center -> projects queue -> project workspace -> project-linked operations, documents, people, finance, and closeout follow-through.

## Target Users
- General contractors
- Builders and remodelers
- Renovation-focused teams
- Flippers / rehab operators
- Owner-builders and investor-led project operators

## What The App Is Not
- Not property management software.
- No tenant, lease, rent, rental-ops, or maintenance-ticket workflows.
- Not a complete production backend client.
- Not a direct Volt clone. Volt is a reference for density and operating posture, adapted to construction workflows.

## Current Architecture Understanding
- `index.html` and `src/main.tsx` mount the React app.
- `src/App.tsx` wraps the route tree in `BuildDataRuntimeProvider`, `BuildUploadRuntimeProvider`, and `Layout`.
- `src/App.tsx` lazy-loads 41 page modules and wires 42 route paths.
- `src/components/Layout.tsx` owns the global shell, left rail, topbar, page meta, secondary navigation, theme toggle, field compact mode controls, provider status, and context actions.
- `src/config/shell.ts` defines rail groups, secondary navigation, page metadata, and shell actions.
- `src/components/projects/ProjectsWorkspaceLayout.tsx` provides the newer project-family shell primitives.
- `src/components/projectWorkspace/ProjectWorkspaceLayout.tsx` and `src/components/projectWorkspace/ProjectWorkspacePage.tsx` provide the newer Project Detail module workspace.
- `src/components/page/PageKit.tsx` remains a broad shared UI primitive set used by many pages and detail/action panels.
- `src/lib/services/` contains domain-sliced local workspace services.
- `src/lib/providers/mock/` supplies the default repository/runtime path.
- `src/lib/supabase/` contains a draft Supabase read provider and mapping/repository code.
- `supabase/migrations/` and `supabase/schema_draft/` contain backend planning and migration assets.
- `growth-engine/` is out-of-band content/growth material and not part of the app runtime.

## Runtime Truth
- The default provider mode is `mock`, selected unless `VITE_BUILD_DATA_PROVIDER=supabase-draft`.
- `createBuildDataProvider()` can load `mock` or `supabase-draft`.
- The `supabase-draft` provider currently overrides workspace, clients, and projects repositories while leaving other modules mock-backed.
- `supabase-draft` has `supportsWrites: false` in code.
- `BuildUploadRuntimeProvider` stages uploads locally, handles interrupted uploads, and explicitly notes remote storage remains blocked until the Build backend is enabled.
- Auth, invites, production writes, production exports, and production storage-backed sharing are not complete shipped runtime features.

## Major Route Surfaces Found
- Dashboard / command center: `/`
- Projects: `/projects`, `/projects/archive`, `/projects/:id`, `/projects/:projectId/report`
- Preconstruction and estimating: `/preconstruction`, `/preconstruction/:id`, `/estimates`, `/estimates/:id`
- Operations: `/tasks`, `/crew-time`, `/field-capture`, `/rfi-submittals`, `/logs`, `/schedule`, `/permits`, `/change-orders`, `/punch-list`, `/closeout`
- Financials: `/finance`, `/invoices`, `/expenses`, `/purchase-orders`, `/project-outcomes`
- Records: `/documents`
- People: `/clients`, `/clients/:id`, `/team`, `/team/:id`, `/vendors`, `/vendors/:id`
- Workspace/support: `/company-workspace`, `/inbox`, `/chat`, `/communications`, `/activity`, `/audit`, `/learning-center`, `/settings`, `/admin`, `/pricing`, `/get-started`

## Core Workflows Visible In Code
- Project queue, archive, and project handoff
- Project Detail with overview, financial, estimator, inspections, documents, and progress modules
- Preconstruction -> estimate -> project continuity
- Finance overview, invoices, expenses, committed cost, and project outcomes
- Schedule, daily logs, permits/inspections, RFI/submittals, field capture, crew time, change orders, punch list, closeout/warranty
- Documents with preview and local upload recovery posture
- Clients, team, vendors/subs, communications, inbox/chat, activity/audit, settings, admin, company workspace
- Pricing/get-started plan surfaces with Starter, Pro, and Enterprise self-serve and Custom managed-only

## Non-Negotiable Rules
1. Keep the product construction-only and project-centered.
2. Preserve the routed shell and existing routes unless the task explicitly targets them.
3. Keep budget, cost, billing, committed cost, outcome, and variance context visible in project flow where it already exists.
4. Do not introduce property-management workflows.
5. Do not imply backend completeness. Mock is default; Supabase draft is hybrid read-only.
6. Treat Volt / `SparkTrack_Pro` as reference-only.
7. Prefer incremental passes over broad refactors.
8. Preserve Starter / Pro / Enterprise self-serve and Custom managed-only tier rules.

## UI / UX Rules
- Prefer compact, summary-first, workbench-style layouts.
- Use dense rows, status strips, active panes, mode rails, and context rails over giant card stacks.
- Utility/support surfaces must not visually outweigh project work.
- Preserve desktop and mobile usability; field capture and field compact mode are especially mobile-sensitive.
- Avoid giant empty sections, repetitive cards, and marketing-style layout inside operational surfaces.
- When aligning a route to the newer shell, use existing repo primitives instead of creating a parallel shell system.

## Current Risks / Watchouts
- Some route bodies and detail/action panels still use older `Card`/`PageKit`-heavy composition even when the outer route uses newer shell primitives.
- `Tasks.tsx`, `ProjectOutcomes.tsx`, and `EstimateDetail.tsx` are known pages to re-check for shell alignment because they still lean heavily on older composition.
- `ProjectDetail.tsx` still imports and contains some legacy helper/render code while delegating the live render to `ProjectWorkspacePage`; avoid reviving dead paths accidentally.
- Supabase migrations and draft repositories exist, but shipped writes remain disabled.
- Feature gates, access, and admin surfaces are local/draft posture unless a backend-specific pass proves otherwise.
- Mobile completeness is `inferred` unless a pass verifies affected routes at phone widths.

## Definition Of Done For Current Phase
- Targeted work is project-centered and construction-scoped.
- Existing routes and shell behavior keep working.
- Financial awareness is preserved where present.
- Backend behavior is described honestly.
- Loading, empty, locked, upgrade, and no-results states are considered for touched surfaces.
- Mobile usability is checked on touched surfaces.
- `npm run build` and `npx tsc --noEmit` pass before reporting completion.
