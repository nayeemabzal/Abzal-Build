# ROADMAP — Abzal Build

Practical roadmap based on the current repo state. Items not directly proven by code are marked `inferred`.

## Shell / Layout Alignment
- Finish compact workbench alignment for remaining older-feeling pages, especially `Tasks.tsx`, `ProjectOutcomes.tsx`, and `EstimateDetail.tsx`.
- Reduce older card-heavy inner panels where they conflict with the newer active-pane/context-rail posture.
- Keep `Layout.tsx`, `ProjectsWorkspaceLayout.tsx`, and `ProjectWorkspaceLayout.tsx` as the shell foundation.
- Keep utility surfaces lighter than Projects and Project Detail.
- Continue verifying page meta and secondary navigation in `src/config/shell.ts` as routes evolve.

## Workflow Depth
- Strengthen Project Detail as the operating hub for finance, estimator, inspections, documents, and progress.
- Keep preconstruction and estimates tied to project creation, budget baseline, and proposal records.
- Improve continuity from tasks, logs, RFI/submittals, permits, punch, and closeout back into the current project workspace.
- Make crew time and purchase orders feed visible labor/committed-cost context into project budget posture.
- Keep field capture focused on mobile-safe, project-linked proof and recovery.

## Finance / Ops Maturity
- Preserve Finance as a project-linked business surface, not a detached accounting back office.
- Keep budget, actual cost, committed cost, receivables, billing, and outcomes visible where the project workflow already supports them.
- Tighten invoice, expense, purchase-order, and project-outcome drill-through without implying live write/export behavior.
- Keep change orders connected to billing impact and project financial posture.
- Preserve support for contractor-style, budget-only, and hybrid financial modes where currently represented.

## Backend / Storage / Data Integrity
- Default runtime remains mock/local. Keep that honest in UI copy and docs.
- Treat `supabase-draft` as partial read coverage: workspace, clients, and projects are wired; writes remain disabled.
- Do not add production write, auth, invite, export, or storage claims until backend work explicitly authorizes and verifies them.
- Continue aligning Supabase repository mappers to the applied schema when backend work is in scope.
- Keep local upload recovery robust; remote storage remains blocked in shipped runtime.
- Document schema and runtime drift immediately when found.

## Mobile Refinement
- Verify every touched workspace at phone width, especially context rails, active panes, filter strips, and action bars.
- Treat Field Capture and field compact mode as high-priority mobile paths.
- Prefer dense, collapsible, readable controls over large card stacks.
- Ensure primary CTAs remain reachable on small screens.

## QA / Release Readiness
- Keep `npm run build` and `npx tsc --noEmit` green for meaningful passes.
- Add route smoke coverage or scripted click-through when feasible.
- Verify Projects -> Project Detail -> Finance -> Schedule -> Documents as a minimum manual regression path after broad UI work.
- Standardize loading, empty, locked, upgrade, and no-results states across route families.
- Avoid public or product claims that outrun the verified runtime.
