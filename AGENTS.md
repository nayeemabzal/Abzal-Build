# AGENTS.md — Abzal Build

## Read first
Before any meaningful work in this repo, read:
1. `docs/AI_CONTEXT.md`
2. `docs/SESSION_BOOT.md`

## Repo rules
- **Product identity:** Abzal Build is a construction operations platform for general contractors, builders, remodelers, renovators, and flippers. It is not property management software.
- **Scope fence:** No tenant, lease, rent, maintenance-ticket, rental-ops, or property-management workflows.
- **Project-centered posture:** Keep `Projects` and `Project Detail` as the heart of the product. Do not shift the app toward company-admin-first navigation or detached back-office flows.
- **Preserve shell and routes:** Keep the routed shell in `src/components/Layout.tsx` and the workspace patterns in `src/components/projects/ProjectsWorkspaceLayout.tsx` and `src/components/projectWorkspace/ProjectWorkspaceLayout.tsx` unless the task explicitly targets them.
- **Keep money visible in the work:** Budget, cost, billing, committed cost, outcome, and variance context should stay visible inside project flow where the current product already supports it.
- **UI standard:** Follow the newer compact, summary-first, Volt-style direction where appropriate. Prefer dense rows, clear status strips, strong hierarchy, active panes, and context rails over oversized card stacks.
- **Incremental over broad:** Prefer one workspace, one route family, or one flow at a time. Avoid cross-app refactors unless the task explicitly requires them.
- **Preserve working surfaces:** Do not break routed flows already wired in `src/App.tsx`, especially Projects, Project Detail, Preconstruction, Estimates, Finance, Schedule, Documents, Tasks, Permits, Logs, Change Orders, Punch List, Closeout, Crew Time, Field Capture, RFI/Submittals, Purchase Orders, Vendors, Clients, Team, Communications, Activity/Audit, Admin, Company Workspace, Pricing, and Get Started.
- **Backend truth:** The default app path is still local-first and mock-backed. A `supabase-draft` hybrid read path exists for workspace shell, clients, and projects, but it has `supportsWrites: false`; auth, invites, production writes, live exports, and production-complete storage-backed workflows are not shipped app behavior unless a task explicitly targets authorized backend work.
- **Volt boundary:** `SparkTrack_Pro` / Volt is reference-only. Do not import code, env vars, keys, policies, storage setup, or backend runtime from it.
- **Build-only workspace:** Work only inside `C:\Users\gtbad\Apps\Abzal_Build`.
- **Tier rules:** Starter, Pro, and Enterprise are self-serve. Custom is managed-only. Preserve that rule in pricing, get-started, and company billing surfaces.
- **Stay in scope:** Do not do unrelated cleanup. Note rough edges in the response instead.

## Never hallucinate
- Do not claim a feature is complete unless the code proves it.
- Do not imply live backend behavior when the current path is mock/local or read-only draft.
- Do not claim tests, auth, exports, persistence, or remote storage exist unless you verified them.
- If something is uncertain, mark it as `inferred` or `unknown`.

## Discoverable commands
```bash
npm install
npm run dev
npm run build
npm run preview
npx tsc --noEmit
```
Windows helper: `./run-dev.ps1`

## Required response format for meaningful passes
1. **Momentum / milestone reached**
2. **Files modified**
3. **What changed**
4. **Why it changed**
5. **Remaining gaps / risks**
6. **Build / validation status** — include `npm run build` and `npx tsc --noEmit`

## Assumption policy
If you make an assumption about intent, scope, data shape, or target behavior, name it explicitly and mark the related doc line as `inferred`.
