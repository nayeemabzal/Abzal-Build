# SESSION_BOOT — Abzal Build

Read this before any implementation pass. Pair it with `docs/AI_CONTEXT.md`.

## Current Apparent State
- The repo is a Vite React SPA named `abzal-build` at version `0.1.0`.
- `src/App.tsx` lazy-loads 41 page modules and wires 42 route paths.
- `src/components/Layout.tsx` is the routed shell and should be preserved unless the task targets it.
- The global shell is already organized around Dashboard, Projects, Operations, Financials, Documents, People, and Workspace.
- Most major route families have adopted newer workspace-shell language through `ProjectsWorkspaceLayout` or `ProjectWorkspaceLayout`.
- `ProjectDetail` is the strongest project-centered surface and delegates its live render to `ProjectWorkspacePage`.
- The default runtime remains mock/local. `supabase-draft` is a hybrid read path for workspace, clients, and projects, with writes disabled.
- Local upload staging/recovery exists; production remote storage behavior is still blocked.

## What Appears Recently Improved
- Durable AI context docs already existed and are being refreshed from the current repo state.
- Route-based code splitting and async provider loading are in place.
- Project Detail supports hash-based deep links into modules.
- Supabase draft reads have advanced beyond inert planning: workspace, clients, and project aggregates are partially wired.
- Applied Supabase migrations and demo seeds exist in `supabase/migrations/`, but app writes are still disabled.
- Pricing and Get Started preserve the tier rule: Starter, Pro, and Enterprise self-serve; Custom managed-only.
- Field compact mode and upload recovery are visible in current code.

## Still Thin, Missing, Or Inconsistent
- Some pages and inner workspaces still feel older/card-heavy compared with the newer compact workbench standard.
- `Tasks.tsx`, `ProjectOutcomes.tsx`, and `EstimateDetail.tsx` remain likely shell/body alignment targets.
- Some panels in `src/components/*/*ActionWorkspace.tsx` and `*DetailPanel.tsx` still rely heavily on `Card` and older `PageKit` composition.
- Backend write flows, auth, invites, production exports, and production storage-backed sharing are not shipped.
- Supabase draft read coverage is partial; many non-project modules still rely on mock repositories/services.
- Mobile polish is uneven unless a route has been explicitly checked in the current pass.

## Most Likely Next Best Implementation Focus
**Primary recommendation:** finish compact workspace alignment on the remaining operational or financial holdouts.

Likely files:
- `src/pages/Tasks.tsx`
- `src/pages/ProjectOutcomes.tsx`
- `src/pages/EstimateDetail.tsx`
- Related action/detail components only if the target page requires them
- `src/styles.css` only for tightly scoped layout support

Why this is the best next pass:
- It improves the clearest remaining UI consistency gap without broad refactoring.
- It keeps Projects and Project Detail as the center of the product.
- It strengthens the summary-first, production-minded operating posture.
- It does not require pretending the backend is complete.

## Guardrails For Next Passes
- Preserve `src/components/Layout.tsx`.
- Preserve route paths in `src/App.tsx`.
- Preserve project-scoped handoff behavior and budget/cost visibility.
- Do not import from Volt or any sibling repo.
- Do not make utility/admin/company surfaces visually outweigh project work.
- Do not introduce property-management vocabulary or workflows.

## Acceptance Criteria Template
- [ ] Scope is narrow and named up front.
- [ ] Project-centered posture is preserved or improved.
- [ ] Existing routes and shell behavior still work.
- [ ] Finance visibility inside project flow is preserved where applicable.
- [ ] Backend claims remain honest: mock default, draft reads partial, writes disabled.
- [ ] Loading / empty / locked / upgrade / no-results states are handled for touched surfaces.
- [ ] Mobile usability is checked for touched surfaces.
- [ ] `npm run build` passes.
- [ ] `npx tsc --noEmit` passes.

## Required Response Format
1. **Momentum / milestone reached**
2. **Files modified**
3. **What changed**
4. **Why it changed**
5. **Remaining gaps / risks**
6. **Build / validation status**

## Assumption Policy
If intent, data shape, target behavior, or next focus is inferred rather than directly visible in code, mark it as `inferred`.
