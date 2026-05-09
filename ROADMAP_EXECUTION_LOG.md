# Abzal Build Roadmap Execution Log

Purpose:

- preserve durable roadmap memory inside the repo
- record what was implemented, recommended, deferred, or blocked
- keep parity gaps with Volt visible between passes
- keep Build-only future work separate from shared-core parity work

Maintenance rule:

- update this file at the end of every meaningful implementation or planning pass
- if a recommendation is made but not built, log it here and in `RECOMMENDATION_REGISTER.md`
- if repo reality changes, prefer verified current state over chat memory

Seeding note:

- this log was seeded on 2026-03-22 from current in-repo audit / verification files and the code currently present in `C:\Users\gtbad\Apps\Abzal_Build`
- it is not a git-history reconstruction

## 2026-04-01 / Change Orders Rebuilt Into The New Workspace Shell

Milestone worked on:

- carrying the broader app rework into `Change Orders` so one of the nearest contractor-heavy operations routes no longer sits on the older hero/card-stack composition

Summary of what was changed:

- replaced the older `PageHero`, `PageSection`, `PageWorkspaceStage`, split-grid, and detail-card composition in `src/pages/ChangeOrders.tsx` with the same project-family workspace shell already used by `Projects`, `Project Archive`, `Preconstruction`, `Estimator`, and the newly rebuilt procurement route
- rebuilt the route around:
  - `ProjectsCommandHeader`
  - `ProjectsStatusStrip`
  - `ProjectsModeRail`
  - `ProjectsActivePane`
  - `ProjectsContextRail`
  - `ProjectsPanelSection`
  - shared workspace-feed rows
- added project-scoped query support through `?project=` and preserved focus/view/record continuity without turning the route back into a second project-detail clone
- moved the main route posture into one dominant active pane with:
  - `CO Queue`
  - `Approval Watch`
  - `Risk Watch`
  - `By Project`
  - inline lazy action workspace
  - secondary support lanes for approval/risk watch or project exposure
- replaced the old `ChangeOrderDetailPanel`-driven side stack with a quieter context rail for:
  - selected change
  - approval and billing watch
  - linked proof and follow-through
  - execution posture
- added page-local change-order workspace styles in `src/styles.css` for flatter summary/detail grids, quieter watch columns, and route-specific row-side actions inside the new shell
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, startup entry remains about `55.16 kB`, the lazy `ChangeOrders` chunk now lands around `31.20 kB`, and the non-blocking Vite CJS Node API deprecation warning remains

Recommendations made during the pass:

- keep carrying the newer workspace shell outward through the nearest contractor-heavy operations pages instead of reopening more project-page-only refinements immediately
- keep route rewrites focused on command header / status strip / left rail / dominant center pane / quieter context rail rather than trying to theme the older card-stack routes into compliance
- move next into `Schedule` and then `PreconstructionDetail`, since those are now the clearest visible holdouts beside the newly aligned project-family and procurement/scope-control routes

Items intentionally deferred:

- rewriting `ChangeOrderActionWorkspace` itself into the lighter shell language; it still renders inside the new action surface and can be refined later
- deep-linking focus/view state back into the URL
- any live approval sends, signatures, billing writes, or backend execution

Blockers / risks:

- some inner action-workspace surfaces still inherit older `Card` treatment, even though the route shell is now correct
- the broader app rework is now visibly spreading, so inconsistent adjacent routes will stand out more until `Schedule` and `PreconstructionDetail` are aligned

## 2026-04-01 / Purchase Orders Rebuilt Into The New Workspace Shell

Milestone worked on:

- carrying the broader app rework into committed-cost control so `Purchase Orders` no longer sits on the older hero/toolbar/split-card route pattern

Summary of what was changed:

- replaced the older `PageHero`, toolbar, split-layout, and detail-panel composition in `src/pages/PurchaseOrders.tsx` with the same project-family workspace shell already used by `Projects`, `Project Archive`, `Preconstruction`, and `Estimator`
- rebuilt the route around:
  - `ProjectsCommandHeader`
  - `ProjectsStatusStrip`
  - `ProjectsModeRail`
  - `ProjectsActivePane`
  - `ProjectsContextRail`
  - shared workspace-feed rows
- the left rail now carries:
  - `Committed Queue`
  - `Delivery Watch`
  - `By Project`
  - focus filters
  - partner filters
- the center pane now acts like one committed-cost workbench with:
  - inline action workspace
  - queue / delivery / project coverage lanes
  - supporting watch lanes for approval and invoice carryover
  - vendor coverage follow-through
- the right rail now keeps:
  - selected commitment
  - packet readiness
  - line rollup
  - receiving and invoice watch
  without falling back to the older stacked detail-panel card
- added page-local purchase-order workspace styles in `src/styles.css` for flatter detail grids, quieter watch columns, and lighter row-side action treatment inside the new shell
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, startup entry remains about `55.16 kB`, the lazy `PurchaseOrders` chunk now lands around `24.55 kB`, and the non-blocking Vite CJS Node API deprecation warning remains

Recommendations made during the pass:

- keep procurement and committed-cost review inside the same newer workspace shell as the rest of the visible project family so contractor-heavy routes stop feeling like separate generations of the product
- keep `PurchaseOrderDetailPanel` retired from the main route path rather than pulling the route back toward the older card-stack composition
- use the same route-rebuild pattern for the next operations pages instead of trying to globally restyle every old route at once

Items intentionally deferred:

- a deeper rewrite of `PurchaseOrderActionWorkspace`
- live delivery receiving writes, invoice posting, or vendor packet execution
- broader procurement drilldown URLs beyond the current scoped route state

Blockers / risks:

- some inner procurement action surfaces still inherit older `Card` treatment, even though the route shell is now correct
- adjacent contractor-heavy routes stood out more after this pass, which is why `Change Orders`, `Schedule`, and `PreconstructionDetail` became the clearest next candidates

## 2026-04-01 / Project Detail Financial Lane Controller Pass

Milestone worked on:

- making the new Project workspace financial sub-menu behave like a real lane controller instead of a passive tab row

Summary of what was changed:

- updated `src/components/projectWorkspace/ProjectWorkspacePage.tsx` so the Project Detail financial workspace now carries explicit lane metadata for `Summary`, `Scope`, `Estimator`, `Change Orders`, `Labor`, `Subs`, and `Expenses`
- each financial lane now exposes:
- a live count
- a short lane summary
- lane-specific primary and secondary actions
- the active pane top-right actions now switch based on the selected financial lane, so the user can move directly into `Finance`, `Invoices`, `Expenses`, `Crew Time`, `Change Orders`, `Purchase Orders`, `Vendors`, or `Estimator` from the same project workspace
- the financial tab strip now shows per-lane counts instead of plain labels, which makes the sub-menu read more like a real workspace controller
- updated `src/styles.css` so the finance lane area now has a lighter integrated summary bar under the tabs rather than another boxed card stack
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, `ProjectDetail` now builds at about `62.22 kB`, startup entry is about `55.10 kB`, and the non-blocking Vite CJS Node API deprecation warning remains

Recommendations made during the pass:

- keep the financial workspace lane strip driving real actions and counts instead of treating it as decorative internal navigation
- keep future Project workspace rework focused on lane continuity and lighter embedded structure instead of adding new stacked summary cards
- extend the same lane-controller idea to the other Project modules as the page family rework spreads

Items intentionally deferred:

- deep-linking the selected finance lane into query params
- live create/edit execution for expenses, labor, change orders, or subcontractor rows
- broader route-level rework outside the Project family

Blockers / risks:

- the Project page now has stronger finance-lane control, but some lower pane content still carries old mini-card feel and needs a lighter second pass
- the legacy unreachable code still present lower in `src/pages/ProjectDetail.tsx` remains technical debt even though the new Project workspace is the rendered path

## 2026-03-30 / Shared Shell And Page-Meta Density Pass

Milestone worked on:

- tightening the shared chrome above page content so Build feels calmer at normal zoom and closer to Volt’s compact shell rhythm

Summary of what was changed:

- updated `src/components/Layout.tsx` so the secondary navigation band now hides itself when it would only repeat a single exact current-page route, removing redundant top-of-page chrome on simpler routes like Dashboard and other single-surface pages
- tightened shared shell sizing in `src/styles.css`, including the top bar, workspace chip, profile chip, page-meta band, subnav band, and the first-line page-kit spacing around heroes and section headers
- converted the shared subnav treatment into a lighter pill-style strip with hidden long detail copy, so contextual navigation reads more like a compact operating control row and less like another stack of intro cards
- trimmed the page-meta band so title/detail/actions consume less height while preserving context and page-level actions
- lightly tightened `page-shell`, `page-hero`, `page-section`, and section-title sizing so the first visible content block on major pages sits closer to the shell and reads less oversized
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the startup entry is now about `55.61 kB`, and the non-blocking Vite CJS Node API deprecation warning remains

Recommendations made during the pass:

- keep hiding redundant contextual-nav chrome when a route has only one obvious destination
- favor title-first pill nav in the shell layer, and keep long supporting descriptions inside the actual page body where they matter more
- keep the next visual pass focused on a couple of heaviest work pages instead of reopening another global shell rewrite immediately

Items intentionally deferred:

- a deeper rewrite of shell text content in `src/config/shell.ts`; this pass focused on rhythm and density first
- more aggressive page-kit reductions that could risk making Build feel cramped instead of premium
- any route-specific rewrites in Project Detail or Finance beyond the shared chrome layer

Blockers / risks:

- some routes still feel heavier than Volt because their own page bodies remain denser, even after the shared shell is tighter
- the provider-loading interstitial still appears before routed content in local dev, which can hide some first-impression improvements during instant browser checks

Next recommended order:

1. do a selective density pass on `ProjectDetail.tsx` and `Finance.tsx` now that the shared chrome is tighter
2. keep trimming `service-runtime` and the heavier mock/estimator graph
3. only then reopen new deep workflow modules

## 2026-03-30 / Dashboard Cleanup And First-Screen Density Pass

Milestone worked on:

- tightening the Build first screen so it reads more like Volt at a glance without undoing the newer estimator, finance-mode, or project-centered architecture work

Summary of what was changed:

- simplified `src/pages/Dashboard.tsx` so the opening flow now reads as `hero -> today card -> filters -> project queue -> one lighter support band` instead of stacking multiple separate briefing and admin sections before the active project list
- removed the extra spotlight inline-state treatment and duplicate stat strip from the hero so the first screen no longer repeats the same live-project numbers twice
- kept the stronger “today” move list, but shortened it to one cleaner card with compact metrics plus direct follow-through into Projects, Tasks, and Finance / Field Capture
- moved the non-field `Project Queue` ahead of the setup/owner support material so the project workbench stays central on the dashboard
- collapsed the older `Attention Center`, `Owner Follow-Up`, and `Setup Watch` stack into one lighter `Support Watch` band that now covers owner/billing follow-through plus setup/schedule/closeout pressure without pushing the queue too far down the page
- kept field mode intact while preserving the lighter field queue and field-signal sections already added in prior passes
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the dashboard route chunk now builds as `assets/Dashboard-*.js` at about `15.59 kB`, and the non-blocking Vite CJS Node API deprecation warning remains

Recommendations made during the pass:

- keep using project-first ordering on shared-core first screens so support/admin material does not crowd out the main workbench
- prefer one support band over multiple stacked “watch” sections when the dashboard starts feeling taller than Volt
- keep the next visual cleanup selective and content-focused rather than reopening a broad shell rewrite

Items intentionally deferred:

- a second content-copy pass on the top page-meta / dashboard-navigation shells that still sit above the page body
- deeper dashboard-side estimator / budget storytelling now that estimate-vs-actual exists elsewhere in the app
- route-level cleanup of the shared dashboard navigation chrome outside this page component

Blockers / risks:

- the dashboard page body is cleaner, but some of the remaining visual bulk now comes from shared shell/page-meta chrome rather than the dashboard body itself
- the Vite CJS Node API deprecation warning still appears during local build and dev

Next recommended order:

1. do one selective shell / page-meta calm-down pass if the app still feels oversized at normal zoom
2. keep trimming `service-runtime` and the newer mock/estimator graph so the app keeps getting lighter as features grow
3. only after that, move back into the next deeper Build workflow rather than continuing to polish the dashboard indefinitely

## 2026-03-25 / Crew Time / Labor Cost Workbench Pass

Milestone worked on:

- moving to the next non-project Build-specific section without undoing the project-first architecture, by adding a real project-linked crew time and labor-cost workbench

Summary of what was changed:

- added a new local-only `Crew Time / Labor Cost` route at `src/pages/CrewTime.tsx` plus supporting route-split components in `src/components/crewTime/`
- added backend-ready labor domain records and queries in `src/lib/data/backendTypes.ts` so labor entries now exist as a real draft model instead of being implied only through daily logs and finance expenses
- added `src/lib/data/mockLaborDraft.ts` with project-linked labor entries that cover field labor, management labor, overtime watch, and missing-rate cost watch across active revenue, hybrid, and budget-only projects
- extended `src/lib/repositories/contracts.ts`, `src/lib/services/contracts.ts`, `src/lib/providers/mock/mockBuildDataProvider.ts`, and `src/lib/services/localBuildServices.ts` so the provider/service boundary now supports a dedicated crew-time workspace rather than a page-local data hack
- added `src/lib/services/crewTimeWorkspace.ts` to keep labor focus, search, project coverage, crew coverage, and attention-note logic out of page components
- updated `src/App.tsx` and `src/config/shell.ts` so `Crew Time` now sits under the `Operations` work area and can run in project-scoped mode through `?project=...`
- kept the accepted financial-mode architecture intact, so budget-only, hybrid, and revenue projects all stay supported without forcing billing-first language onto labor review
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the new route is code-split as `assets/CrewTime-*.js`, the main JS bundle is now `548.10 kB`, and the non-blocking Vite CJS Node API deprecation plus chunk-size warnings remain

Recommendations made during the pass:

- treat crew time as an operations-and-cost bridge, not as payroll software
- keep future labor follow-through project-linked first, especially for finance, team coverage, and project budget review
- move next into `RFI / submittal workflow` and then `investor exit / disposition reporting` instead of reopening another long Projects-only pass immediately

Items intentionally deferred:

- live time entry writes, payroll sync, remote approvals, or accounting exports
- project-detail and finance-side deep links into crew time from every possible lane
- deeper timesheet approval chains, crew scheduling, and payroll-grade reporting

Blockers / risks:

- bundle pressure increased again because the main runtime is still carrying more shared data/service logic than it should
- the new labor module is useful and project-linked, but still intentionally local-only until the Build backend exists

Next recommended order:

1. Build `RFI / submittal workflow` as the next project-linked contractor control surface
2. Build `investor exit / disposition reporting` on top of the newer budget-only / hybrid financial architecture
3. Start a real bundle-cleanup pass so new route modules stop pushing the main chunk higher
4. Keep any live backend rollout limited to the already-scaffolded `Projects` / `Project Detail` read path first

## 2026-03-25 / Project-Scoped Downstream Workbench Pass

Milestone worked on:

- making the main downstream shared-core modules behave more like project-linked lanes instead of competing destinations after the recent Projects and Project Detail workbench passes

Summary of what was changed:

- added `getProjectScopedModulePath()` in `src/utils/projectDetailRouting.ts` so project-linked module handoff now uses one shared query-path helper instead of page-local string concatenation
- updated `src/pages/ProjectDetail.tsx` so the most visible project-workspace actions now hand off into scoped module routes for Finance, Documents, Logs, Permits, Vendors, and Communications instead of dropping job context
- updated `src/pages/Finance.tsx`, `src/pages/Documents.tsx`, `src/pages/Logs.tsx`, `src/pages/Permits.tsx`, `src/pages/Vendors.tsx`, and `src/pages/Communications.tsx` to honor `?project=` through their existing provider-backed service queries
- added clearer scoped copy plus `Back To Project` / `All Projects` controls on those destination pages so the handoff can narrow to one job without trapping the user there
- preserved the accepted financial-mode architecture for revenue, budget-only, hybrid, and investment-style projects; this pass only changed routing and page posture, not the newer money-model logic
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `531.31 kB`, and the non-blocking Vite CJS Node API deprecation plus chunk-size warnings remain

Recommendations made during the pass:

- keep downstream shared-core modules project-link-aware by default whenever their service contracts already support `projectId`
- keep using shared query-path helpers for project-scoped handoff instead of page-specific route building
- move to the next non-project maturity areas with the same project-linked rule rather than spending every pass inside Projects itself

Items intentionally deferred:

- task, schedule, change-order, punch, and closeout destination pages still need the same explicit `?project=` scoping pass where appropriate
- broader bundle cleanup and manual chunking work still remain separate from this workflow pass
- any live backend reads or writes remain blocked

Blockers / risks:

- downstream project-link posture is materially better now, but some lower-frequency module surfaces still open in global mode and need a follow-up sweep
- the main bundle remains above `500 kB`, so architecture cleanup and chunk hygiene still matter even when workflow passes are small

Next recommended order:

1. Move to the next non-project maturity area while keeping project-linked handoff rules intact
2. Sweep the remaining lower-frequency module pages for `?project=` support where the service boundary already allows it
3. Keep bundle cleanup visible so workflow continuity gains do not keep accumulating in the main chunk

## 2026-03-24 / Audit Alias + Shell Action Compactness Pass

Milestone worked on:

- tightening the new shell after the left-rail migration so route naming, page-meta actions, and narrow-width behavior feel more intentional instead of just functional

Summary of what was changed:

- added a real `/audit` alias in `src/App.tsx` so the shell destination name and route now line up cleanly while preserving the older `/activity` route
- updated `src/config/shell.ts` so the rail `Audit` item, contextual subnav, page meta, and admin back-linking all point through `Audit` language instead of mixing `Audit` and `Activity`
- shortened the shell page-meta action labels from longer `Open ...` wording to tighter labels like `Projects`, `Workspace`, `Settings`, and `Audit`
- updated `src/styles.css` so page-meta actions now collapse into a cleaner two-column narrow-screen layout before they fall to a single-column stack on the smallest widths
- kept the pass fully local-only with no backend wiring, no Volt changes, and no route removals
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `458.33 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep shell language and route language aligned where possible so the rail does not say one thing while the URL says another
- keep page-meta action labels short and task-oriented so the new shell stays usable on phone widths
- continue treating page-level actions as contextual controls, not as a second global nav system

Items intentionally deferred:

- a fuller profile menu / account utility pattern for the top bar
- deeper audit-page relabeling inside page content beyond the shell-level route and meta alignment

Blockers / risks:

- the compact action pass improves narrow-screen behavior materially, but ultra-tight widths and longer future action labels will still need another QA sweep

Next recommended order:

1. Keep tuning shell/header rhythm and profile utility behavior in small focused passes
2. Keep strengthening Projects and Project Detail together so the shell continues to reinforce project-first workflow
3. Keep live auth, real sign-out, and backend-backed audit retention blocked until the dedicated Build backend exists

## 2026-03-24 / Global Shell Left-Rail Navigation Pass

Milestone worked on:

- moving the crowded global top navigation into a lighter premium left rail so Build can scale without turning the shell into a dense top-strip utility bar
- keeping Projects central by treating the rail as global app destinations and leaving project/workspace navigation contextual inside the page shell

Summary of what was changed:

- rebuilt `src/components/Layout.tsx` around a new shell hierarchy:
  - left rail = global destinations
  - top bar = lightweight brand, workspace identity, `+ New`, and profile shell actions
  - page shell = page meta plus contextual subnav for the active work area
- rebuilt `src/config/shell.ts` around the new grouped rail order:
  - `Work`: Dashboard, Projects, Clients, Finance, Documents
  - `Operations`: Team, Company Workspace, Audit
  - `Support`: Learning Center, Settings, Platform Admin, Sign Out
- added a new lightweight `src/components/shell/ShellIcon.tsx` so the rail uses one restrained outline icon family instead of mixed page-local icon treatments
- added `src/pages/LearningCenter.tsx` and mounted `/learning-center` in `src/App.tsx` so the new shell entry point exists without breaking the rest of the app architecture
- kept `Activity` as the underlying audit-ready surface and exposed it through the shell as `Audit` instead of creating a duplicate competing route structure
- removed the old crowded global top nav strip from the header and replaced it with:
  - a light left rail on desktop
  - an off-canvas drawer on tablet/mobile
  - a lighter shell top bar with no duplicated global nav
- kept page-level navigation contextual through the existing subnav pattern instead of moving workspace tabs and lane nav into the left rail
- kept the pass local-only with no Volt edits, no Supabase wiring, no auth hookup, and no backend execution
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `458.32 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep the left rail reserved for stable global destinations only and continue using page-level contextual nav for project/workspace lanes
- keep Projects as the center of the app by mapping project-linked operations back into the Projects area instead of promoting every module to top-level shell status
- keep the shell visually light and premium; use spacing, grouping, and active-state pills for hierarchy instead of dark slabs or heavy admin-panel chrome
- keep support/admin utilities low in the rail and avoid reintroducing them into the top bar unless they are true shell utilities

Items intentionally deferred:

- richer Learning Center internal architecture beyond the new shell entry point
- a true auth-backed sign-out flow; the bottom shell action remains a local preview utility placeholder until live auth exists
- a second shell micro-polish pass for ultra-narrow widths and later-stage profile/menu behavior

Blockers / risks:

- the new left rail materially improves scale and hierarchy, but shell parity is still partial because some page-level header/action density and ultra-narrow mobile behavior still need refinement
- Platform Admin remains mock-gated through local shell/account posture rather than live permissions, which is the right limit for the current backend-blocked phase

Next recommended order:

1. Keep tuning page-level contextual subnav and page-meta actions so the new shell stays clean on narrow widths
2. Keep strengthening Projects and Project Detail together so the new shell truly leads users into project-first workflow
3. Keep Team / access follow-through incremental without pretending live auth exists
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-24 / Projects Workbench + Team Route Lane Pass

## 2026-03-24 / Shared Action Stage + Contractor App Research Pass

Milestone worked on:

- making the busiest action-heavy pages more compact by default so live-data testing does not feel like every workflow opens in full edit mode immediately
- researching current contractor/remodeler platforms to capture where Build can beat them once the dedicated backend is ready

Summary of what was changed:

- added a reusable `PageWorkspaceStage` wrapper in `src/components/page/PageKit.tsx` and supporting shared CSS in `src/styles.css`
- extended that shared stage into a real mobile-first bottom-sheet style presentation on narrow screens so action-heavy modules do not feel like desktop sections squeezed onto a phone
- shifted the major action-heavy pages away from always-open action workspaces and back toward compact display-first posture:
  - `Finance`
  - `Daily Logs`
  - `Schedule`
  - `Vendors`
  - `Change Orders`
  - `Permits`
  - `Punch List`
  - `Closeout`
  - `Team`
  - `Communications`
- each of those surfaces now stays in summary/review mode until the user explicitly opens an action lane, and each uses the same close/empty-stage pattern once opened
- kept the work inside the existing local provider / repository / service boundary with no backend wiring, no Volt reuse, and no new design system
- ran external product research across Buildertrend, JobTread, Contractor Foreman, BuildBook, Houzz Pro, and Procore to compare strengths and recurring weak spots

Competitive product takeaways captured during the pass:

- Buildertrend appears broad and recognizable, but repeated review themes point to feature overload, cost sensitivity for smaller remodelers, and UX roughness around some selection/setup flows
- JobTread looks strong on customization, estimating/process flexibility, and support reputation, but review signals still point to some ergonomics, messaging, and selection-flow rough edges
- Contractor Foreman appears to win on breadth and value, but is still associated with denser/older-feeling workflows that can overwhelm smaller teams
- BuildBook looks strong on client-facing selections and cleaner homeowner collaboration, but lighter on deep operational controls for bigger contractor workflows
- Houzz Pro looks strong on client presentation, mood boards, and collaboration, but review signals still point to billing confusion and slower/clunkier UX
- Procore remains the enterprise benchmark for depth, document control, and field/financial breadth, but is still heavy for the smaller contractor/remodeler segment Build is targeting

Recommendations made during the pass:

- keep action-heavy modules compact by default and only expand full action/edit posture when a user intentionally opens a lane
- continue standardizing action-stage behavior across the remaining pages that still have page-specific full-edit sections
- keep building the shared mobile drawer/bottom-sheet direction from `PageWorkspaceStage` instead of inventing separate per-page mobile edit treatments
- prioritize differentiation around cleaner project-first continuity, better client/field/finance handoff, and faster mobile scanning rather than trying to out-enterprise Procore
- once the live database is ready, prioritize the highest-value gaps repeatedly exposed by competitor research:
  - preconstruction intake and estimate / proposal to project conversion
  - committed-cost / purchase-order control
  - crew time tracking and labor-cost capture
  - RFI / submittal workflow
  - offline-friendly field capture and photo markup

Items intentionally deferred:

- a true shared mobile bottom-sheet / drawer edit system across all modules
- extending the compact action-stage pattern to every remaining lower-frequency page in this same pass
- live execution of any staged actions, because backend authorization is still intentionally blocked

Blockers / risks:

- the shared workspace-stage pattern improves display-vs-edit separation materially, but some pages still have heavier local action/edit posture and will need a second pass
- competitor research is directionally strong, but the live product test once the database is ready should validate which opportunities matter most to your actual workflows

Next recommended order:

1. Keep extending compact display-first posture to the remaining action-heavy surfaces that still feel edit-heavy by default
2. Add a true shared mobile-first drawer / bottom-sheet pattern so edit mode feels intentional on phone instead of just conditionally visible
3. When live data testing starts, validate the next Build-specific expansion order around preconstruction intake, committed cost / POs, labor tracking, and RFI / submittals
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until the dedicated Build backend is approved

## 2026-03-24 / Projects Workbench + Team Route Lane Pass

Milestone worked on:

- tightening the remaining generic project links so the Projects workbench and team-generated workflow routes act more like project-lane handoffs instead of falling back to generic overview or unrelated global pages

Summary of what was changed:

- extended the `Projects` workbench so more spotlight and queue-watch actions stay project-centered when a spotlight job is present:
  - schedule follow-through now routes into the project `Schedule` lane
  - collections / finance follow-through now routes into the project `Budget` lane
  - field execution now routes into the project `Tasks` lane
  - project records now routes into the project `Docs` lane
  - queue board rows and board cards now use shared project-detail routing instead of raw overview links
  - the timeline view now hands into the project `Schedule` lane instead of generic overview
- updated the shared team service so project-generated people/access routes now hand back into the project `Team / Vendors` lane:
  - top-job workflow paths
  - inactive handoff investigations
  - invite-gated handoff investigations
  - missing-account handoff investigations
- kept the pass inside the existing local provider / repository / service boundary with no backend wiring or Volt reuse
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `447.16 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep project-linked workbench actions project-specific whenever the current context already identifies the active job
- keep people/access project handoffs landing in the project `Team / Vendors` lane instead of generic overview so staffing and access follow-through stays project-first
- continue using shared routing helpers instead of reintroducing raw project URLs inside queue and spotlight sections

Items intentionally deferred:

- a wider sweep through lower-frequency project links outside the highest-value queue, spotlight, and people/access paths
- project-lane-specific routing for communication workflows, which still has no dedicated project tab
- any record-level deep-linking beyond project-tab selection

Blockers / risks:

- the workbench handoff model is materially better, but still partial because several global pages still need a second pass before every project-linked action is lane-aware
- Team / access routing is clearer now, but live invites, auth-backed gating, and audit-backed lifecycle execution remain intentionally blocked

Next recommended order:

1. Keep Project Detail and Projects evolving together so better project routing lands in richer embedded execution, not just better tabs
2. Keep Team / access follow-through incremental without pretending live auth exists
3. Keep further preset/default expansion selective and service-driven only where it reduces future remapping risk
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-24 / Project Detail Embedded Lanes Maturity Pass

Milestone worked on:

- deepening the lighter `Project Detail` lanes so improved project routing lands inside richer embedded execution instead of thinner summary cards

Summary of what was changed:

- strengthened the weaker embedded lanes inside `src/pages/ProjectDetail.tsx` instead of broadening the app surface:
  - `Change Orders` now carries stronger scope-packet, owner-approval, sequencing, and finance follow-through
  - `Punch List` now carries stronger closeout, document-proof, owner-handoff, and return-visit watch
  - `Logs` now carries a real field-signal watch for blockers, delivery/inspection movement, record coverage, and owner update posture
  - `Team / Vendors` now carries a clearer coverage and trade-handoff lane for internal ownership, lead trade movement, schedule watch, and quote / payout posture
- kept the pass inside the existing project frame, using current project/workflow/vendor/document data rather than adding a new module or backend dependency
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `447.16 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep tightening embedded project lanes where the job workspace still feels summary-first, especially where the queue and global surfaces now hand back into those tabs directly
- prefer project-native watch rows inside `Project Detail` before pushing users out to global modules for every follow-through decision
- keep the project frame focused on decisions, exceptions, and next moves, while global pages stay summary/control layers for cross-project work

Items intentionally deferred:

- deeper embedded maturity for the remaining lighter project lanes, especially `Closeout` and future richer history/record trails
- record-level deep linking from project tabs into individual global module records
- any live project writes, approval execution, or retained history

Blockers / risks:

- `Project Detail` is materially stronger, but still partial relative to full Volt parity because several embedded tabs still depend on global modules for full execution depth
- all richer follow-through remains local-only until a dedicated Build backend exists

Next recommended order:

1. Keep tightening the remaining lighter Project Detail lanes so the project frame becomes the clearest day-to-day command surface after the queue
2. Keep Team / access follow-through incremental without pretending live auth exists
3. Keep further preset/default expansion selective and service-driven only where it reduces future remapping risk
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-24 / Project-Centered Deep-Link Handoff Pass

Milestone worked on:

- tightening the handoff between project-linked global lanes and `Project Detail` so Projects works more like the center of the app instead of a separate queue plus detached modules

Summary of what was changed:

- added a shared `src/utils/projectDetailRouting.ts` helper so project links can target the right `Project Detail` tab instead of always dropping into generic overview
- updated `src/pages/ProjectDetail.tsx` so the workspace now accepts URL tab handoffs through `?tab=...` and keeps the selected lane in sync with the route
- updated the strongest project-linked detail panels and global surfaces so they return to the right project lane by default:
  - Tasks -> `Tasks`
  - Daily Logs -> `Logs`
  - Schedule -> `Schedule`
  - Permits -> `Permits`
  - Change Orders -> `Change Orders`
  - Punch -> `Punch List`
  - Closeout -> `Closeout`
  - Documents -> `Docs`
  - Finance -> `Budget`
  - Team / Vendors -> `Team / Vendors`
- updated project summary cards and cross-project rows on Dashboard, Finance, Documents, Logs, Schedule, Permits, Punch, Closeout, Change Orders, Vendors, Clients, Client Detail, Team, and the Projects workbench so project-linked movement now hands back into the correct project lane more consistently
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `446.85 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep project-linked global surfaces acting like summary and control layers, then hand back into the right project lane instead of duplicating deep workflow context locally
- prefer tab-aware project routing for future project-linked cards, detail panels, and action workspaces instead of adding more generic `Open Project` links
- keep Projects and Project Detail evolving together so the queue and the workspace stay one operating model

Items intentionally deferred:

- a broader sweep through lower-frequency project links in longer-tail pages where overview remains acceptable for now
- any project-detail query model beyond the `tab` handoff, such as preselecting individual records or filters
- backend-backed retained project history, which remains intentionally blocked

Blockers / risks:

- the handoff model is materially stronger, but still partial relative to full Volt parity because some module pages still summarize project-linked work more heavily than the project frame itself
- project routing is now clearer, but the app still needs more embedded execution depth before every global lane feels like a thin summary over a fully mature project workspace

Next recommended order:

1. Keep strengthening Project Detail and the Projects workbench together so tab-aware handoff lands in richer embedded execution, not just better routing
2. Keep Team / access follow-through incremental without pretending live auth exists
3. Keep further preset/default expansion selective and service-driven only where it reduces future remapping risk
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-24 / Navigation Grouping + Projects Workbench Pass

Milestone worked on:

- tightening the top-level navigation into broader work areas and strengthening `Projects` so it reads as the main operating workbench after Dashboard

Summary of what was changed:

- rebuilt `src/config/shell.ts` around seven top-level work areas: `Dashboard`, `Projects`, `Operations`, `Financials`, `Documents`, `People`, and `Workspace`
- updated `Layout.tsx` so desktop navigation now stays focused on those broader work areas, while grouped secondary navigation keeps access to Tasks, Logs, Schedule, Permits, Change Orders, Punch, Closeout, Clients, Team, Vendors, Company Workspace, Settings, Activity, Admin, and Communications without pushing them all into the top bar
- updated mobile navigation so the sheet groups pages under those broader work areas instead of flattening everything into a long peer list
- shifted more context actions back toward `Projects`, so Operations, Financials, Documents, Clients, Vendors, and Team now route users back toward the project queue instead of treating Dashboard as the universal fallback
- strengthened `Projects.tsx` so the page now reads more like the main workbench:
  - added a project-phase lane filter on top of the existing queue controls
  - added a new `Project Workbench` section that ties visible jobs back into project workspace, field execution, compliance / scope, billing / records, phase grouping, and attention mix
  - tightened the hero so the spotlight project and current queue are framed as the center of downstream work
  - deepened the shared `ProjectQueueRow` with next-action context and compact watch chips so rows carry stronger phase / money / permit / task / closeout signal without becoming bloated
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `446.78 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep top-level navigation disciplined around the seven broad work areas so new module growth does not re-flatten the shell
- keep routing secondary pages through grouped subnav and project drill-through instead of promoting every module to primary-nav status
- keep strengthening `Projects` as the main workbench by improving project-linked next moves, phase grouping, and cross-module handoff rather than turning it into a generic directory or utility view

Items intentionally deferred:

- completed / archive readiness as a deeper Projects subsection
- deeper project queue drawer behavior and inline execution inside rows
- broader People and Workspace subnav refinements beyond the first grouped pass

Blockers / risks:

- the shell is materially tighter, but it still remains partial relative to full Volt parity because page-level card rhythm, action consistency, and some mobile edge cases still need another maturity wave
- Projects is much more clearly the center of the app now, but it still remains partial relative to full Volt parity because deeper row actions, archived-project structure, and some longer-tail project workflows still need later passes

Next recommended order:

1. Keep Project Detail and Projects evolving together so the queue-to-workspace flow keeps getting stronger instead of drifting apart
2. Keep Team / access follow-through incremental without pretending live auth exists
3. Keep further preset/default expansion selective and service-driven only where it reduces future remapping risk
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Whole-App UI QA Pass After Shared-Component Refactor

Milestone worked on:

- verifying the whole-app shared-component, density, row-system, and mobile refactor across the highest-value shared-core routes and fixing the concrete regressions that surfaced during QA

Summary of what was changed:

- ran real desktop/mobile route QA against `/`, `/projects`, `/projects/:id`, `/finance`, `/documents`, `/schedule`, `/team`, `/clients`, `/clients/:id`, and `/settings`
- confirmed Dashboard and Projects now reuse the shared `ProjectQueueRow` family instead of maintaining separate active-project row markup
- fixed hook-order regressions on `Projects`, `Clients`, `ClientDetail`, and `Settings` so provider-backed route loads do not crash when local data resolves after the loading state
- tightened shared mobile page-meta behavior in `styles.css` so stacked context actions and provider notes behave better on narrow screens
- verified the major shared-core routes no longer throw hook-order errors during local route smoke checks
- re-ran `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `445.80 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep using cross-route runtime QA after shared-system refactors, not just TypeScript/build checks
- keep shared shell fixes global when the issue is systemic, especially mobile page-meta action behavior and overflow posture
- keep row/list reuse centered on the shared queue families instead of reintroducing page-specific queue markup

Items intentionally deferred:

- a second mobile shell pass for longer page-meta action labels that can still clip on the narrowest widths
- lower-frequency module sweeps for the remaining compact-display vs edit-mode conversions
- shared bottom-sheet / drawer work for mobile-first edit flows

Blockers / risks:

- the shared mobile shell is materially better, but page-meta actions with longer labels can still clip on some very narrow screens
- several lower-frequency module pages still need a second system pass for compact-display-first list/edit behavior even though the highest-value shared-core routes are stronger now

Next recommended order:

1. Finish the second shared mobile shell pass so page-meta action labels and stacked action rows never clip on narrow screens
2. Continue the compact row/list + display-vs-edit separation pass across the remaining lower-frequency modules
3. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
4. Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Project Detail Tab-Body + Side-Rail Maturity Pass

Milestone worked on:

- deepening the lighter Project Detail lanes and simplifying the project side rail so `/projects/:id` feels more like one connected Volt-style command surface

Summary of what was changed:

- deepened the `Phases` lane with stronger follow-through into schedule and field-memory context so the active production lane no longer stops at task and document counts alone
- deepened the `Selections` lane with stronger allowance and overage visibility, linked spec coverage, vendor packet posture, and next-install follow-through so it feels less like a placeholder register and more like a real decision lane
- simplified the project side rail by collapsing duplicated `Next Up`, `Execution Pressure`, `Owner And Billing Watch`, `Alerts`, and `Key Contacts` posture into fewer, stronger cards: `Snapshot And Timing`, `Execution And Owner Watch`, and a clearer `Key Contacts` block
- kept the pass inside the existing provider-backed project frame without adding new modules, Volt runtime reuse, or any live backend execution
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `445.80 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Project Detail focused on lane continuity, side-rail usefulness, and cross-module follow-through instead of reintroducing stacked diagnostic cards
- keep improving the weakest embedded lanes first, especially where a project tab still feels like a summary list instead of a real operating surface
- keep the right rail compact and watch-oriented so the job context supports the current lane instead of competing with it

Items intentionally deferred:

- deeper admin-grade project history and audit retention
- full standalone Selections workflow depth
- project-level write execution, packet delivery, or backend-backed tab history
- broader app-wide redesign or new standalone modules

Blockers / risks:

- Project Detail is materially stronger, but it still remains partial relative to full Volt parity because several embedded lanes are still lighter than the strongest shared-core surfaces
- Selections is much more useful now, but it still remains an embedded project lane and not a deeper dedicated workflow
- live writes, owner packet sends, audit retention, and auth-backed execution still remain intentionally blocked

Next recommended order:

1. Keep tightening the remaining lighter Project Detail lanes, especially where embedded tab bodies still feel summary-first rather than operational
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
4. Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Project Detail Budget + Docs Follow-Through Pass

Milestone worked on:

- deepening the `Budget` and `Docs` lanes inside `/projects/:id` so the lighter embedded tabs feel more like connected operating surfaces and less like summary-only placeholders

Summary of what was changed:

- deepened the `Budget` lane with a stronger `Budget Control` mini-stat strip, richer committed-cost and pending-change visibility, and a new `Cost And Procurement Watch` card that ties project cost pressure back into Finance, Vendors, and Documents instead of stopping at the embedded budget table
- deepened the `Docs` lane with clearer record-only visibility, change-order and closeout packet counts, stronger project-hub actions, and a new `Record And Packet Follow-Through` stack that points directly into permit, change-order, and field-memory packet posture
- kept the pass inside the existing provider-backed project frame without adding a new module, changing backend structure, or introducing any live execution
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `445.80 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep embedded Project Detail lanes focused on pressure, follow-through, and connected module handoff instead of duplicating the full standalone workspace inside the project page
- keep Budget tied closely to Finance, Vendors, and change-order posture so cost control reads as one connected workflow
- keep Docs tied closely to permit packets, scope packets, and field-memory coverage so the project hub remains source-record-first while still feeling operational

Items intentionally deferred:

- live procurement execution, purchase-order control, or committed-cost write flows
- live document sharing, packet delivery, or backend-backed document retention
- deeper standalone workflow expansion beyond the existing Finance and Documents modules

Blockers / risks:

- Project Detail is materially stronger, but it still remains partial relative to full Volt parity because several embedded lanes are still lighter than the strongest standalone shared-core surfaces
- Budget is more actionable now, but embedded project cost control still remains secondary to the deeper Finance workspace
- Docs is more operational now, but embedded packet posture still remains secondary to the deeper Documents workspace and no live uploads or sharing exist

Next recommended order:

1. Keep tightening the remaining lighter Project Detail lanes where embedded tabs still feel summary-first rather than operational
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
4. Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Whole-App UI System + Density Pass

Milestone worked on:

- tightening the app into one shared contractor SaaS system through reusable toolbars, a shared project-queue row family, denser list/panel behavior, and better mobile action/control handling across the highest-traffic shared-core surfaces

Summary of what was changed:

- added shared page-kit primitives for compact toolbars and scrollable control rows so search, filters, segmented views, and compact action clusters stop drifting page to page
- added a shared `ProjectQueueRow` component and moved both Dashboard and Projects onto the same queue-row family so the active project watchlist and full project queue no longer maintain separate but similar row systems
- tightened global density across cards, heroes, stats, data rows, buttons, chips, and state panels so the app scans faster without losing readability
- improved mobile behavior by making high-density filter and action rows scroll intentionally instead of clipping or collapsing into awkward multi-line stacks, and by making Project Detail tabs use the same scrollable control-row behavior
- moved the control sections in Finance, Documents, and Schedule onto the same shared toolbar pattern instead of keeping separate one-off control stacks
- kept the pass inside the existing local provider / repository / service boundary and did not introduce any live backend execution, Volt runtime reuse, or page-specific hacks for issues that belong in shared primitives
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `445.80 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep the shared toolbar pattern as the default for queue, finder, and board control sections instead of introducing new control layouts page by page
- keep list-heavy contractor workflows on shared compact row systems by default, and only expand into larger edit modes on demand
- continue converting the remaining bulky list-like surfaces to compact row/list presentation rather than allowing repeated mini-form or oversized-card drift
- keep mobile action behavior summary-first and scroll-aware rather than falling back to stacked desktop actions squeezed into phone layouts

Items intentionally deferred:

- a second system pass for inline edit / expandable row behavior across estimate lines, expenses, communications, and other list-heavy edit flows
- a shared bottom-sheet or drawer system for mobile-first edit / action behavior
- deeper row-family alignment across remaining module-specific queues like Tasks, Punch, Vendors, and Communications

Blockers / risks:

- the app now feels more coherent at the system level, but some lower-frequency modules still carry page-specific row, action, or edit patterns that need a second pass
- mobile behavior is materially better on the main control surfaces, but a few longer-tail pages still rely on older action and list patterns
- the current pass intentionally improved display and workflow consistency, not live persistence, live edit execution, or backend-backed behaviors

Next recommended order:

1. Continue the system pass on remaining list-heavy shared-core and Build-specific surfaces where bulky row/form patterns still remain
2. Add a shared mobile-first edit / drawer pattern so compact display mode can expand cleanly on demand across the app
3. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
4. Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Dashboard + Projects Volt First-Screen Alignment Pass

Milestone worked on:

- tightening the Dashboard and Projects first-screen hierarchy inside the corrected Volt-style top shell so the busiest shared-core pages lead with real work instead of utility chrome

Summary of what was changed:

- rebuilt the top of `Dashboard.tsx` around a shorter Volt-style hero description, a briefing-note summary inside `Today Briefing`, fewer launch tiles, and a lighter `Current Focus` rail that now prioritizes next move, setup follow-through, approvals, and team context before provider/runtime posture
- rebuilt the top of `Projects.tsx` around a shorter hero description, a queue-summary note inside `Queue Briefing`, fewer launch tiles, and a lighter `Current Focus` rail that now prioritizes active queue state, spotlight project follow-through, approval watch, and control-reset posture before provider/runtime posture
- added shared CSS for briefing notes, lighter provider/runtime footnotes, and a three-column compact action band so both pages feel less like stacked utility panels and more like Volt-style business dashboards
- kept all work inside the existing page-kit and provider-backed runtime without touching Volt backend/runtime code, Supabase, or live execution
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `445.80 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep the first screen of core shared-core pages work-first and utility-second, with provider/runtime posture treated as supporting context rather than primary content
- keep hero descriptions short and move longer operational summaries into briefing cards where they support follow-through
- continue using shared CSS and page-kit patterns for first-screen rhythm so Dashboard and Projects stay aligned instead of drifting into page-specific layout forks
- keep copying Volt's shell and business-app rhythm while stripping any electrical-only wording or live backend assumptions

Items intentionally deferred:

- another deeper Dashboard later-section maturity pass
- another deeper Projects queue drill-through and drawer pass
- broader shell or page-kit redesign outside the first-screen alignment scope
- any new standalone modules or backend execution

Blockers / risks:

- Dashboard and Projects are materially closer to Volt now, but both still remain partial relative to full Volt parity
- provider/runtime posture is now lighter, but future additions could still let utility chrome creep back into the first screen if not kept disciplined
- later sections below the hero are still stronger than before but not yet fully at Volt-grade rhythm and confidence

Next recommended order:

1. Continue tightening the next shared-core page rhythms that still feel heavier than Volt, starting with another focused Project Detail tab-body maturity wave
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
4. Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Volt Shell Audit Alignment + Project Detail Frame Pass

Milestone worked on:

- auditing the current Build shell against Volt and aligning the highest-value shared-core surfaces already in flight, with this pass focused on lighter top-shell posture and a more Volt-like Project Detail frame

Summary of what was changed:

- re-audited the current Build shell and shared-core rhythm against the read-only Volt reference and confirmed the biggest remaining drift was still shell weight and Project Detail framing, not missing modules
- simplified `Layout.tsx` further so the top shell now behaves more like Volt's business-app header: a lighter brand block, grouped pill-navigation clusters, less runtime chrome, and a cleaner page-meta note instead of stacked tool-style chips
- kept the corrected top-navigation pattern in place and reduced the visual weight that still made Build feel too much like a planning utility instead of a contractor operations workspace
- rebuilt the top of `ProjectDetail.tsx` around a stronger `Project Briefing` / `Current Focus` split, simplified hero actions, clearer job-health and next-action cues, a lighter `Workspace Tabs` strip, and a new `Lane Briefing` card so tab-to-tab continuity feels more intentional and less like stacked diagnostics
- kept the pass inside the existing provider / repository / service boundary and did not introduce any Volt backend, auth, storage, or Supabase wiring
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `445.80 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Volt as the shell and shared-core layout benchmark and do not let Build drift back toward heavier Atlas-like tool chrome
- keep future shell work focused on lighter top-nav discipline, clearer page-header rhythm, and stronger mobile-first content stacking rather than adding more shell controls
- continue tightening Project Detail around business-app tab continuity, lighter side-rail follow-through, and stronger module handoff usefulness before expanding new surface area
- keep shared-core alignment focused on copying Volt's product maturity and layout language while stripping electrical-only trade wording and never carrying over Volt backend/runtime bindings

Items intentionally deferred:

- another broader Dashboard pass inside the corrected shell
- another broader Projects queue pass beyond the first-screen alignment already completed
- deeper Project Detail tab-body rebuilds for every lighter lane
- any new standalone modules or backend execution

Blockers / risks:

- the shell is materially closer to Volt now, but it still remains partial because some page-level card rhythm and mobile stacking still need another parity wave
- Project Detail is materially stronger, but it still remains partial relative to full Volt parity because several embedded lanes are still lighter than the best shared-core surfaces
- top navigation is now lighter and cleaner, but future additions need discipline so the header does not become overcrowded again

Next recommended order:

1. Keep tightening Dashboard and Projects inside the corrected Volt-style top shell so first-screen rhythm and mobile stacking stay consistent across the main shared-core surfaces
2. Continue Project Detail tab-body maturity and side-rail simplification without reopening a broad redesign pass
3. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
4. Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Projects First-Screen Rhythm Pass

Milestone worked on:

- tightening the Projects queue first-screen structure inside the corrected Volt-style top shell

Summary of what was changed:

- refactored the new dashboard-style briefing/focus/action rhythm into reusable shell-page classes so the first-screen pattern can be shared across core surfaces instead of staying dashboard-only
- rebuilt the Projects hero so it now leads with a `Queue Briefing` card, a lighter `Current Focus` rail, a more useful visible-queue summary strip, and a lower-weight compact action band instead of putting tall action tiles and view controls first
- moved provider/runtime posture and reset behavior into the compact focus rail so the page reads more like a business operations queue and less like a control utility surface
- tightened the search/saved-view section so controls and saved views remain strong, but no longer dominate the overall page hierarchy
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `447.22 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep applying the shared briefing/focus/compact-actions pattern only where a first-screen operational summary actually improves the work
- keep Projects centered on live queue pressure, next workspace moves, and business follow-through instead of letting saved views and utility controls dominate the page
- future shared-core rhythm work should continue on lighter first screens before adding more modules or chrome
- longer-term construction-platform features worth tracking next are preconstruction intake and estimate-to-job conversion, crew time tracking, purchase orders and committed-cost control, RFI/submittal workflows, and offline/mobile field capture with annotated photo markup

Items intentionally deferred:

- deeper queue drill-through beyond the first-screen restructuring
- live saved-view persistence and live queue writes
- new standalone modules
- any backend execution, exports, or notification automation

Blockers / risks:

- Projects now reads more like a business queue, but it is still partial relative to full Volt parity
- saved views, spotlight handoffs, and queue controls are still local-only and metadata-first
- the longer-term feature recommendations above all depend on broader platform maturity and, in some cases, a dedicated backend

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep shared-core shell and page-kit refinement incremental rather than reopening a broad redesign pass
4. Track future construction-platform expansion around preconstruction, labor/time, purchasing, RFIs/submittals, and offline field capture once the remaining shared-core maturity work is steadier

## 2026-03-24 / Preconstruction Workbench And Estimate-To-Project Handoff

Milestone worked on:

- preconstruction intake, estimating, proposal watch, and project-conversion posture

Summary of what was changed:

- added a real provider-backed `/preconstruction` workbench under the Projects area instead of leaving project-start work as a vague future recommendation
- created local backend-ready preconstruction domain types, repository contracts, service contracts, mock data, and a dedicated preconstruction workspace builder
- added a dense preconstruction queue with inquiry, estimating, proposal, approval-watch, ready-to-convert, converted, investor, and owner-builder filters
- added a local-only preconstruction action workspace for inquiry capture, estimate staging, proposal preparation, and project-conversion planning without introducing live backend writes
- added a selected-row detail panel with packet posture, conversion checklist, workflow paths, and project-first handoff into Clients, Finance, Documents, and Projects
- routed `Start Project` quick actions into `/preconstruction` and surfaced preconstruction handoff visibility back inside the Projects workbench

Recommendations made during the pass:

- keep preconstruction project-linked under Projects instead of letting it drift into a CRM-first lane
- use the preconstruction workbench as the proving ground for the first live data flow once the Build backend is available
- sequence the next Build-specific depth after this around committed-cost / PO control, crew time tracking, RFI / submittal workflow, and offline field capture

Items intentionally deferred:

- live proposal generation and send behavior
- signature capture and deposit collection
- actual project creation writes and persistent conversion history
- richer estimator line editing and committed-cost carryover

Blockers / risks:

- preconstruction is real in repo reality, but it is still local-only and metadata-first
- approved opportunities can be staged as ready-to-convert, but no live project shell can be created until the Build backend exists
- estimate, proposal, and deposit posture still depend on draft mock data rather than live document, client, or finance records

Next recommended order:

1. Keep the shared mobile-first edit / drawer pass moving so compact display mode expands cleanly across the app
2. Start the next Build-specific expansion order around committed-cost / PO control
3. Follow committed-cost control with crew time / labor-cost capture
4. Add RFI / submittal workflow after document and communication governance mature further
5. Keep live save, exports, signatures, deposits, uploads, auth, and backend-backed audit retention blocked until Build has its own authorized backend

## 2026-03-24 / Purchase Orders And Committed Cost Control

Milestone worked on:

- project-linked purchase orders, buyout watch, and committed-cost control

Summary of what was changed:

- added a real provider-backed `/purchase-orders` workbench under the Finance area instead of leaving committed-cost control as summary-only budget language
- created local backend-ready purchase-order domain types, repository contracts, service contracts, mock data, and a dedicated purchase-order workspace builder
- added a dense PO queue with draft, approval-watch, ready-to-issue, delivery-watch, invoice-watch, materials, subcontractor, and received filters
- added a local-only purchase-order action workspace for PO staging, issue posture, receipt logging, and commitment closeout without introducing live backend writes
- added a selected-row detail panel with packet readiness, line rollup, workflow paths, and project-first handoff into Finance, Vendors, Documents, Schedule, and Project Detail
- linked Finance and Project Detail budget watch into the new committed-cost workspace so procurement posture now has a real routed destination

Recommendations made during the pass:

- keep purchase-order control project-linked first so committed cost always hands back into the live project budget and vendor lanes
- use the committed-cost workbench as one of the first real live-data validation targets once the Build backend is available
- sequence the next Build-specific depth after this around crew time / labor-cost capture, then RFI / submittal workflow, then offline field capture

Items intentionally deferred:

- live PO issuance and release writes
- delivery receiving writes, invoice posting, and waiver retention
- committed-cost carryover into live backend job-cost tables
- deeper PO-to-expense automation and vendor billing reconciliation

Blockers / risks:

- purchase-order control is real in repo reality, but it is still local-only and metadata-first
- the page gives Finance and Projects a real committed-cost destination, but downstream invoice and receipt execution remain blocked until the Build backend exists
- the main JS bundle is now `506.80 kB`, so Vite's chunk-size warning has returned even though `tsc` and `build` still pass

Next recommended order:

1. Keep the shared mobile-first edit / drawer pass moving so compact display mode expands cleanly across the app
2. Start the next Build-specific expansion order around crew time / labor-cost capture
3. Follow labor-cost capture with RFI / submittal workflow
4. Add offline/mobile field capture after the field and document layers are steadier
5. Keep live save, PO issuance, receiving writes, invoice posting, uploads, auth, and backend-backed audit retention blocked until Build has its own authorized backend

## 2026-03-23 / Dashboard First-Screen Rhythm Pass

Milestone worked on:

- tightening the Dashboard first-screen structure inside the corrected Volt-style top shell

Summary of what was changed:

- reworked `Dashboard.tsx` so the first screen now leads with a stronger `Today Briefing` card, a lighter `Current Focus` rail, a shorter summary strip, and a lower-weight quick-action band instead of letting tall action tiles dominate the hero
- removed the separate `Command Deck Runtime` section and folded refresh/runtime posture into the compact focus card so the page reads more like one operational dashboard instead of stacked utility blocks
- tightened the quick-action posture by reducing the hero action grid to the most relevant moves and pushing supporting routes into a lighter follow-through row
- added Dashboard-specific layout tuning in `styles.css` for the new briefing grid, focus grid, and compact action band, plus responsive behavior so the first screen stacks more cleanly on mobile
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle remains `447.22 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep the dashboard first screen centered on the live operating picture before exposing secondary controls
- continue reducing tall action-tile weight on shared-core pages when the work itself should lead the screen
- keep future dashboard work focused on real workflow depth and not on adding more shell chrome

Items intentionally deferred:

- deeper dashboard launch workflows beyond the first-screen restructuring
- broader Projects or Team changes outside the dashboard scope
- any backend execution, live automation, or notification behavior

Blockers / risks:

- Dashboard now reads more like a business operations view, but it is still partial relative to full Volt parity
- the first screen is tighter, but later dashboard sections can still use another maturity pass once more shared-core depth is settled

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep shared-core shell and page-kit refinement incremental rather than reopening a broad redesign pass
4. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Volt Shell Correction Pass

Milestone worked on:

- correcting the app shell direction away from the Atlas-style tool rail and back toward the Volt shell pattern

Summary of what was changed:

- rebuilt `Layout.tsx` around a Volt-style top shell with a lighter sticky header, horizontal grouped workspace navigation, lighter provider/runtime chips, and a cleaner page-meta card instead of the heavy left-rail posture
- removed the persistent left-side shell framing as the primary navigation pattern and replaced mobile navigation with a lighter sheet/dropdown posture that keeps the content stack primary on smaller screens
- updated `styles.css` so the shell now uses pill-style top navigation, lighter chrome, a cleaner brand/header row, softer page-meta framing, and mobile-first top-shell behavior instead of sidebar-first utility framing
- kept all existing Build pages and modules intact, but reframed them inside the new top-shell layout so Build reads more like Volt’s operational workspace and less like a planning/tool shell
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the shell renders through the local dev server, the main JS bundle is `447.22 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Volt as the shell benchmark and do not let Build drift back toward Atlas-style tool chrome
- keep future shell work focused on lighter navigation weight, stronger page-header rhythm, and stacked operational content instead of rebuilding a persistent rail
- finish Dashboard card rhythm and mobile stacking inside the corrected shell before treating shell parity as complete

Items intentionally deferred:

- a broader Dashboard content-architecture pass inside the new shell
- additional page-by-page card-rhythm tuning outside the shell/layout scope
- any new modules or backend work

Blockers / risks:

- shell direction is corrected, but the app still remains partial relative to full Volt parity because some page-level card rhythm and mobile stacking still need another maturity wave
- the navigation strip is lighter and more Volt-like now, but future additions should stay disciplined so the header does not become overcrowded

Next recommended order:

1. Finish Dashboard card rhythm and mobile-first stacking under the corrected top-shell pattern
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
4. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Dashboard Hook Order Runtime Fix

Milestone worked on:

- fixing the live blank-screen regression in the local app runtime after the latest Team/access passes

Summary of what was changed:

- identified the real browser error in the local dev runtime: `Dashboard.tsx` was calling `useMemo` only after early loading / locked returns, which changed hook order between renders and blanked the screen
- moved the dashboard memoized project-filter hooks above the early returns so hook order stays stable while provider data transitions from loading to ready
- re-ran `npx tsc --noEmit` and `npm run build`; both pass, the blank-screen hook-order error no longer reproduces in the local runtime, the main JS bundle remains `445.20 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep shared-core pages honest about hook placement when using provider-backed loading and locked states
- prefer hook-safe fallback arrays over placing memo hooks after early returns on routed pages
- keep runtime sanity checks part of local release discipline when a page can blank the whole shell

Items intentionally deferred:

- broader Dashboard maturity work
- any broad shell or page-kit pass unrelated to the runtime regression

Blockers / risks:

- the runtime crash is resolved, but Dashboard still remains partial relative to full Volt parity
- future shared-core maturity passes should watch for the same hook-order pattern on other provider-backed pages

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Team Guard Reviewer Focus Pass

Milestone worked on:

- turning route-guard follow-through into a more actionable Team review flow by pointing guard investigations at the best staged reviewer instead of raw eligible counts alone

Summary of what was changed:

- extended `TeamGuardInvestigationView` with ready-eligible counts and a recommended reviewer derived from the existing local roster and staged account posture
- updated `localBuildServices.ts` so guard investigations now rank eligible members by role, active status, and account staging before surfacing a recommended reviewer
- updated `Team.tsx` so both `Route Guard Watch` and `Guard Investigations` can jump directly into access review on the strongest staged reviewer instead of defaulting to the first eligible record
- updated `TeamActionWorkspace.tsx` so focused guard investigations now show ready reviewer counts and can pivot directly to the recommended reviewer during local-only access review
- kept the pass local-only and service-driven; no live auth, permission enforcement, or backend execution was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, route-based splitting remains healthy, the main JS bundle is now `445.20 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep route-guard follow-through focused on reviewer quality and account readiness rather than just counting eligible members
- prefer routing Team access review through the best staged reviewer so future admin enforcement has a clearer local rehearsal path
- keep future Team depth centered on actionable guard, handoff, and activity recovery instead of inventing fake live-auth execution

Items intentionally deferred:

- runtime route enforcement
- live invite delivery and acceptance
- destructive lifecycle execution and backend-backed audit retention

Blockers / risks:

- recommended reviewers are still chosen from local staged roster posture rather than live auth truth
- Team is materially stronger, but the page still remains partial relative to full Volt parity
- future guard depth should stay service-driven so Team and Admin do not drift into different local rule sets

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Team Backup Coverage Recovery Pass

Milestone worked on:

- deepening Team and access follow-through with selected-member backup-coverage recovery tied to real route posture instead of generic access warnings

Summary of what was changed:

- extended the team service contracts with `coverageRecovery` on `TeamMemberDrilldownView` so selected-member follow-through can surface alternate coverage posture through the provider-backed service layer
- updated `localBuildServices.ts` to derive backup-coverage recovery from guarded routes and eligible member posture, including ready backup counts, invited backup counts, and a recommended fallback member when one is already staged locally
- updated `Team.tsx` so the selected-member rail now shows a `Backup coverage` lane and can jump directly into access review on a recommended fallback person
- updated `TeamActionWorkspace.tsx` so the local-only access / lifecycle workspace can focus a backup candidate directly from the same selected-member context instead of forcing a separate page-local search step
- kept the pass local-only and service-driven; no live auth, invite delivery, permission enforcement, or backend coupling was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, route-based splitting remains healthy, the main JS bundle is now `444.79 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Team maturity focused on explicit operating recovery like backup coverage, guard posture, and lifecycle handoff instead of expanding into fake live-auth controls
- prefer service-backed member recovery cues over page-local heuristics so Team, Admin, and future access-aware surfaces can stay aligned
- keep backup coverage tied to real guarded routes and staged accounts rather than broad role-only assumptions

Items intentionally deferred:

- live invite delivery and acceptance
- runtime route enforcement
- destructive lifecycle execution and backend-backed audit retention

Blockers / risks:

- backup coverage is useful, but it is still based on local staged accounts and draft guard posture rather than live auth truth
- Team is materially stronger, but it still remains partial relative to full Volt parity
- future Team depth should stay selective so the people layer does not become a second admin system before backend authorization exists

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Clients Queue Preset Watch Pass

Milestone worked on:

- extending the Clients queue surface with selected-relationship defaults watch posture while consolidating preset-watch filtering into a shared utility

Summary of what was changed:

- created `src/utils/presetWatch.ts` so filtered preset-watch matching now lives in one reusable helper instead of diverging into page-local copies
- updated `ProjectDetail.tsx` and `ClientDetail.tsx` to use that shared preset-watch helper rather than maintaining duplicate local filtering logic
- updated `Clients.tsx` so the queue now also loads the shared company workspace view and shows a `Workspace Defaults Watch` card for the currently selected relationship
- reused the existing company preset lanes so the selected-client rail can surface only the finance, schedule, document, or communication defaults currently touching the selected relationship or its linked jobs
- kept the pass selective and service-driven; no new preset model, no backend coupling, and no page-local duplicate config logic were introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, route-based splitting remains healthy, the main JS bundle is now `443.40 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep preset-watch filtering centralized so relationship, project, and future workspace surfaces do not drift into subtly different matching logic
- prefer exposing shared defaults only on surfaces where they materially change owner, billing, document, or schedule follow-through
- keep the Clients queue and Client Detail aligned on the same shared-defaults posture instead of letting one become more settings-aware than the other

Items intentionally deferred:

- client-specific preset editing or persistence
- live settings writes, live preset rollout, and backend-backed defaults history
- broader preset expansion into additional queue surfaces that do not yet have a strong workflow reason to consume shared defaults

Blockers / risks:

- Clients is materially stronger, but still partial relative to full Volt parity
- the new defaults watch remains local-only and depends on preview items from the shared service layer rather than backend-backed retention
- future preset spread should stay disciplined so queue pages do not accumulate page-local configuration noise

Next recommended order:

1. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Client Detail Preset Watch Pass

Milestone worked on:

- extending Client Detail with relationship-specific workspace-defaults watch posture without widening into a broader CRM rewrite

Summary of what was changed:

- updated `ClientDetail.tsx` so the page now also loads the shared company workspace view alongside client, directory, and project queue context
- added a client-specific preset-watch filter that reuses the existing service-backed company preset lanes and surfaces only the finance, schedule, document, or communication defaults currently touching the selected relationship or its linked jobs
- added a new `Workspace Defaults Watch` card in the client detail side rail so shared defaults pressure is visible beside lifecycle, next-move, approvals, and document posture
- kept the pass selective and service-driven; no new preset model, no backend coupling, and no client-side duplicate config logic were introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, route-based splitting remains healthy, the main JS bundle remains `443.36 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep preset adoption selective and tied to relationship or job surfaces only where the shared defaults materially affect owner follow-through
- prefer composing existing company-level preset lanes into client and project workspaces over inventing CRM-specific default summaries
- keep any future client-side preset work focused on approvals, billing, documents, and owner communication relevance instead of turning the client route into a duplicate settings page

Items intentionally deferred:

- client-specific preset editing or persistence
- live settings writes, live preset rollout, and backend-backed defaults history
- broader preset expansion into relationship surfaces that do not yet have a clear workflow reason to consume shared defaults

Blockers / risks:

- Client Detail is stronger, but still partial relative to full Volt parity
- the new defaults watch is still local-only and depends on preview items from the shared service layer rather than backend-backed retention
- future preset spread should stay disciplined so relationship pages do not drift into page-local configuration noise

Next recommended order:

1. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Project Detail Preset Watch Pass

Milestone worked on:

- extending Project Detail with project-specific workspace-defaults watch posture without widening into a broader app rewrite

Summary of what was changed:

- updated `ProjectDetail.tsx` so the page now also loads the shared company workspace view alongside project, vendor, task, and communication context
- added a project-specific preset-watch filter that reuses the existing service-backed company preset lanes and surfaces only the finance, schedule, document, or communication defaults currently touching the active job
- added a new `Workspace Defaults Watch` card inside the Overview tab so shared defaults are visible where project follow-through is already being reviewed
- added a matching `Preset Watch` card in the project side rail so company defaults pressure stays visible even while working deeper tab content
- kept the pass selective and service-driven; no new preset model, no new backend coupling, and no page-local duplicate config logic were introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, route-based splitting remains healthy, the main JS bundle remains `443.36 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep preset adoption selective and tied to real workflow surfaces like Project Detail only where the shared defaults materially affect daily follow-through
- prefer composing existing company-level preset lanes into project and workspace surfaces over inventing one-off page-local preset summaries
- keep any future Project Detail preset work focused on job-execution relevance instead of turning the project frame into a duplicate settings hub

Items intentionally deferred:

- project-specific preset editing or persistence
- live settings writes, live preset rollout, and backend-backed defaults history
- broader preset expansion into surfaces that do not yet have a strong workflow reason to consume shared defaults

Blockers / risks:

- Project Detail is stronger, but still partial relative to full Volt parity
- the new preset watch is still local-only and depends on preview items from the existing service layer rather than backend-backed retention
- future preset spread should stay disciplined so the app does not drift into page-local configuration noise

Next recommended order:

1. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
2. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Team Workflow Follow-Through Pass

Milestone worked on:

- deepening the Team surface with shared workflow-path follow-through without introducing live auth, invite delivery, or backend execution

Summary of what was changed:

- extended the shared team service contract with reusable `workflowPaths` on member drilldowns so cross-surface follow-through can stay provider-backed instead of page-local
- updated the local team workspace builder so each selected member now carries a service-driven set of contextual routes into Job, Tasks, Daily Logs, Finance, Activity, and Admin based on real linked-job pressure, receivable watch, activity visibility, and route-guard posture
- updated `Team.tsx` so the selected-member rail now exposes those workflow paths directly, uses clearer `Open` follow-through on the next queued action, and replaces generic static shortcut buttons with member-specific route handoffs
- updated `TeamActionWorkspace.tsx` so invite/access/lifecycle staging can open the strongest linked workflow directly and reuse the same workflow-path list inside the workspace instead of inventing a second shortcut model
- kept the pass local-only and inside the existing provider / repository / service boundary; no backend auth, live invites, Supabase work, or remote persistence was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, route-based splitting remains healthy, the main JS bundle is now `443.36 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Team follow-through service-driven so route handoffs, action workspaces, and member drilldowns continue sharing one model instead of diverging into page-specific shortcuts
- prefer contextual job/task/log/finance/activity/admin handoffs over adding more static button bars to the Team page family
- keep any future Team depth focused on local guard, invite, lifecycle, and activity-trail posture until live auth is authorized

Items intentionally deferred:

- live invite delivery and acceptance
- auth-backed route gating and permission enforcement
- destructive lifecycle execution and backend-backed access/audit retention

Blockers / risks:

- Team is materially stronger, but it is still partial relative to full Volt parity
- workflow paths now make the surface more operational, but they still land in local-only shared-core surfaces rather than executing live account or invite behavior
- future Team depth should stay disciplined so the page does not pretend runtime auth exists before the Build backend is approved

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, or cross-surface workflow posture without pretending live auth exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell and page-kit refinement incremental instead of reopening a broad redesign pass

## 2026-03-23 / Finance Depth Pass

Milestone worked on:

- deepening `/finance` as a stronger shared-core financial control surface without adding a new module

Summary of what was changed:

- extended the finance service/view contract with stronger receivable-aging, transaction-summary, cost-summary, and project-drilldown fields so the page can deepen through the provider boundary instead of page-local finance logic
- updated `Finance.tsx` so collections now has clickable queue rows, aging balance clarity, stronger follow-up posture, and a selected-job handoff lane with direct routes into Job, Client, Documents, and Change Orders
- strengthened job-cost usefulness with explicit cost-mix visibility, better category no-results handling, and clearer recent billing movement alongside recent expense flow
- deepened the project finance queue and selected-job rail with linked document / change-order counts, invoice/payment/expense counts, latest financial movement cues, and stronger drill-through guidance
- strengthened execution and reporting depth with a transaction-summary card, no-results handling in the finance timeline, richer project reporting watch, and clearer packet/export posture without introducing live export execution
- kept the pass local-only and inside the existing provider / repository / service boundary; no backend wiring, Supabase work, or remote persistence was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; both pass, the main JS bundle is now `440.79 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Finance depth service-driven so collections, job-cost, and report posture continue to mature through reusable view builders rather than page-local one-offs
- prefer direct project/client/document/change-order handoffs inside Finance before adding more finance-only subflows
- keep print/export/report execution honestly blocked until Build has its own authorized backend and reporting pipeline

Items intentionally deferred:

- live export generation, remote delivery, and backend-backed report retention
- persistent collections execution, payment posting, and invoice release
- query-linked deep routing into Documents and Change Orders beyond the stronger finance handoff cues now present

Blockers / risks:

- Finance is materially stronger, but it is still partial relative to full Volt parity
- the page now has much better receivable and drilldown clarity, but execution remains local-only and metadata-first
- deeper print/export and audit-backed retention still remain intentionally blocked behind the future Build-only backend

Next recommended order:

1. Keep Team / access follow-through incremental until backend authorization exists
2. Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
3. Keep live save, live export, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Return to deeper Finance execution only when print/export authorization and backend-backed reporting retention become materially actionable

## 2026-03-23 / Project Detail Maturity Pass

Milestone worked on:

- deepening Project Detail as a stronger shared-core command surface without adding a new standalone module

Summary of what was changed:

- updated `ProjectDetail.tsx` so the overview lane now carries a stronger project-health briefing, richer execution watch, owner/billing watch, inspection timing, and more useful follow-through handoffs
- rebuilt weaker embedded tabs so Phases, Budget, Schedule, Docs, Permits, Change Orders, Punch, Logs, Team / Vendors, Selections, and Closeout all read as denser operating lanes instead of single placeholder-like cards
- strengthened project-side quick-action usefulness by turning the side-rail command stack into an operational follow-through lane with project-specific actions instead of generic shortcut links
- improved tab-to-tab continuity by adding stronger in-tab follow-through cards, better module handoffs, and a context-sensitive support action in the main project control bar
- expanded Project Detail state consistency with richer no-results and empty handling inside lighter tabs plus clearer upgrade posture in embedded selections and closeout lanes
- kept the pass local-only and inside the existing provider / repository / service boundary; no backend execution or data-model drift was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; the build remains green, route-based splitting remains healthy, the main JS bundle remains `438.28 kB`, and the Vite CJS Node API deprecation warning remains non-blocking

Recommendations made during the pass:

- keep Project Detail maturity incremental and module-aligned instead of turning the project page into a second standalone app shell
- prefer stronger embedded briefing and follow-through inside the project frame before adding any new project-only sub-systems
- keep Project Detail quick actions project-specific and pressure-aware instead of falling back to generic shortcut links
- keep partial embedded lanes like Selections and Closeout honest about their upgrade state until deeper execution and backend-backed history become materially actionable

Items intentionally deferred:

- live project writes, owner packet sends, and tab-level mutation
- backend-backed project history, audit retention, and saved tab posture
- deeper dedicated selection workflow execution beyond the stronger embedded lane
- phase-level upload tooling and richer project-specific document mutation

Blockers / risks:

- Project Detail is materially stronger, but it is still partial relative to full Volt parity
- several lanes are now useful briefing surfaces, but they still rely on local-only provider data and embedded project context instead of full execution depth
- backend-backed project history, mutation, and owner-side execution remain intentionally blocked

Next recommended order:

1. Keep Team / access follow-through incremental until backend authorization exists
2. Keep shared-core shell, page-kit, and state-polish refinement incremental instead of reopening a broad redesign pass
3. Keep any further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
4. Return to another Project Detail depth wave only when deeper Finance, Documents, Team/access, or backend-backed history become materially actionable

## 2026-03-23 / Shared-Core Maturity Depth Pass

Milestone worked on:

- tightening the highest-priority shared-core maturity gaps across Dashboard, Projects, Project Detail, Team, and shared state consistency

Summary of what was changed:

- extended the shared page-kit state model with a dedicated `no-results` state so high-traffic queue pages can stop improvising their own empty-result treatment
- updated `Dashboard.tsx` so the command deck now carries a stronger priority sequence, richer queue spotlight detail, and more actionable no-results recovery with direct handoffs into the queue, company workspace, and owner-flow lanes
- updated `Projects.tsx` so the queue spotlight now exposes the next task, change-order watch, owner workflow rows, and stronger module handoff context instead of stopping at shallow summary metrics
- updated `ProjectDetail.tsx` so the workspace now has a real tab navigator with status-rich tab context, more intentional tab-level handoff depth, and the same locked/upgrade finish already used on the stronger shared-core pages
- updated `Team.tsx` so the selected-member rail now has clearer next-step hierarchy, better labeled linked-project / handoff / activity / route-pressure sections, and stronger no-results recovery
- added the minimal CSS needed to support the new shared state and project-workspace navigator patterns while keeping the existing Volt-like shell and page rhythm intact
- verified the pass with `npx tsc --noEmit` and `npm run build`; the build remains green and the main JS bundle remains `438.28 kB`

Recommendations made during the pass:

- keep the remaining shared-core maturity work focused on workflow usefulness and hierarchy, not new surface count
- keep using shared page-kit state treatments so no-results, locked, upgrade, and loading posture do not drift page by page again
- keep Project Detail tab maturity incremental and navigator-driven instead of reopening a broad redesign of the project page family
- keep Team follow-through focused on real linked work, route posture, and handoff pressure instead of turning it into a second project queue

Items intentionally deferred:

- live task, project, owner-workflow, or access execution
- backend-backed saved views, queue persistence, or project-tab history
- another broad shell redesign
- new standalone modules

Blockers / risks:

- the core pages are materially stronger, but they are still partial relative to full Volt-level maturity
- Project Detail tab switching is more operational now, but deeper execution inside several tabs still remains lighter than the strongest shared-core surfaces
- Team follow-through is clearer, but live auth, invite delivery, route gating, and audit-backed lifecycle execution remain intentionally blocked

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, or activity-trail posture without pretending live auth exists
2. Keep shared-core shell, page-kit, and state-polish refinement incremental instead of reopening a broad redesign pass
3. Keep any further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping
4. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists

## 2026-03-23 / Company Preset Watch Pass

Milestone worked on:

- lifting preset/default pressure into the shared company layer so Workspace and Dashboard can consume it without page-local drift

Summary of what was changed:

- extended `CompanyWorkspaceView` with shared preset-watch lanes built from the same provider-backed finance, schedule, document, and communication preset structures already used in the deeper module pages
- refactored `createBuildServices` to mount a reusable `services` object so the company workspace can safely compose other shared service views instead of recreating preset logic locally
- updated `CompanyWorkspace.tsx` so the workspace health section now surfaces a real preset-watch card instead of generic pressure-only counters
- updated `Dashboard.tsx` so the company coverage card now shows the top preset-watch lanes beside setup and company posture
- kept the pass local-only and service-driven; no live save, share, export, auth, or backend execution was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `438.28 kB`

Recommendations made during the pass:

- keep company-level preset visibility composed from shared service views instead of duplicating module preset logic in company pages
- prefer cross-module preset-watch summaries only where they make Workspace or Dashboard more operational, not as a second settings surface
- keep any future preset adoption selective and service-driven so default coverage expands only where it removes backend remapping or page-local drift

Items intentionally deferred:

- any live preset persistence or backend-backed company default save behavior
- live export, sharing, delivery, or upload execution
- deeper company-side preset editing beyond the existing local Settings studio

Blockers / risks:

- company-level preset watch is now clearer, but it still depends on local-only service results and not live persistence
- the company layer now composes multiple service views, so future preset builders need to stay fast and shared to avoid drift or needless complexity
- real execution authority still remains blocked until Build gets its own backend

Next recommended order:

1. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
2. Keep Team / access follow-through incremental until backend authorization exists
3. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell, page-kit, and state-polish refinement incremental rather than reopening a broad redesign pass

## 2026-03-23 / Team Activity Visibility Watch Pass

Milestone worked on:

- making team lifecycle and access follow-through point at concrete activity-trail risk

Summary of what was changed:

- extended the team service contract with a dedicated activity-investigation view instead of leaving activity-visibility risk buried inside generic lifecycle notes
- rebuilt the local team service so it now derives activity-watch items for members carrying real project work without stable future activity posture
- updated `Team.tsx` so the page now surfaces an `Activity Watch` summary stat, a dedicated activity-visibility execution lane, and selected-member activity investigations beside the linked-project and handoff context
- expanded `TeamActionWorkspace` so lifecycle review now includes focused activity-watch items tied to linked jobs, open tasks, weekly logs, receivable pressure, and account posture
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `437.46 kB`

Recommendations made during the pass:

- keep people-layer follow-through tied to concrete workload and activity-trail risk instead of broad lifecycle warnings
- prefer dedicated activity-investigation views over overloading the generic action queue when the goal is to make future audit posture legible
- keep Team/access work incremental and service-driven until live auth, route enforcement, and audit-backed retention are authorized

Items intentionally deferred:

- live account creation, invite delivery, or auth-backed route enforcement
- backend-backed activity retention and export execution
- destructive lifecycle actions or remote audit writes

Blockers / risks:

- activity-watch items are now materially clearer, but they still depend on local-only mock-backed workload signals
- this improves review posture, not execution authority; live auth, invites, and audit retention remain intentionally blocked
- future people-surface depth should continue to flow through the shared service layer or the watch lanes can drift

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, or activity-trail posture without pretending live auth exists
2. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
3. Keep live save, export, sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists
4. Keep shared-core shell, page-kit, and state-polish refinement incremental rather than reopening a broad redesign pass

## 2026-03-23 / Preset Preview Handoff Pass

Milestone worked on:

- making shared preset coverage feel tied to real module work instead of count-only defaults

Summary of what was changed:

- extended the shared preset-lane contract so preset coverage can carry lightweight affected-item previews alongside metric counts and status
- rebuilt the finance, schedule, documents, and communications preset builders so each lane now derives preview items from real provider-backed rows instead of abstract counts only
- updated `Finance.tsx`, `Schedule.tsx`, `Documents.tsx`, and `Communications.tsx` so the preset sections now surface those previews in the existing dense card and row patterns without introducing a second UI system
- kept the pass service-driven and local-only; no live save, share, export, upload, or backend execution was introduced
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `435.60 kB`

Recommendations made during the pass:

- keep shared defaults visible only where the service layer can point at real affected rows, packets, or workflows instead of abstract counters
- prefer lightweight preview items over deeper page-local preset panels when the goal is to reduce drift without adding another workflow system
- keep further preset adoption selective and service-driven so defaults only spread where they remove future backend remapping risk

Items intentionally deferred:

- any live default persistence or remote preset save behavior
- communication delivery execution
- finance export execution
- document sharing or upload execution

Blockers / risks:

- preset previews are materially more concrete now, but they still depend on local-only mock-backed rows and not live persistence
- preview items can drift if future modules bypass the shared preset-lane builders and render page-local default context
- this improves handoff clarity, not execution authority; real save, share, export, and delivery remain intentionally blocked

Next recommended order:

1. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
2. Keep Team / access follow-through incremental until backend authorization exists
3. Keep live backend execution blocked until a dedicated Build backend exists
4. Keep shared-core shell, page-kit, and state-polish refinement incremental rather than reopening a broad redesign pass

## 2026-03-23 / Team Handoff Watch Pass

Milestone worked on:

- deepening lifecycle and invite follow-through with explicit project handoff-watch investigations

Summary of what was changed:

- extended the team service contract with a dedicated handoff-investigation view instead of relying on generic action-queue rows to describe project-impact risk
- rebuilt the local team service so it now derives project handoff watch items for inactive members, invite-pending members, and write-capable members who still lack staged account coverage
- updated `Team.tsx` so the page now surfaces a dedicated project handoff watch lane and a selected-member handoff watch block alongside the linked-project rail
- expanded `TeamActionWorkspace` so invite, access, and lifecycle staging now includes explicit handoff-watch items tied to real projects, milestone timing, task pressure, log activity, and receivable watch
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `434.06 kB`

Recommendations made during the pass:

- keep Team/access work incremental and service-driven so future lifecycle depth continues to inherit real project-impact context
- prefer dedicated handoff-watch views over overloading the generic action queue whenever the people layer needs to point at concrete project dependency
- avoid letting the people surface become a second full project queue; keep handoff watch focused on ownership risk, not general project operations

Items intentionally deferred:

- live invite delivery and acceptance
- auth-backed route gating
- destructive lifecycle execution
- backend-backed audit retention for access changes

Blockers / risks:

- handoff watch is materially more concrete now, but it is still local-only and mock-backed
- there is still no runtime auth enforcement behind the invite, access, or lifecycle posture
- future people-surface work can still drift if project-impact logic bypasses the shared handoff-investigation model

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, or lifecycle posture without pretending live auth exists
2. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
3. Keep live backend execution blocked until a dedicated Build backend exists
4. Keep shared-core shell, page-kit, and state-polish refinement incremental rather than reopening a broad redesign pass

## 2026-03-23 / Team Handoff Context Pass

Milestone worked on:

- tightening Team/access follow-through by tying selected-member review to concrete linked work instead of only policy posture

Summary of what was changed:

- extended the team service contract with linked-project handoff items on each member drilldown instead of leaving the selected-member rail limited to route and policy context
- rebuilt the team drilldown builder so it now derives project role, milestone timing, open task pressure, receivable watch, and weekly log activity for each selected member's linked jobs
- updated the selected-member rail in `Team.tsx` so access and lifecycle review now point at concrete projects and billing pressure instead of only account notes
- expanded `TeamActionWorkspace` so invite, access, and lifecycle staging now carries linked-job context alongside route scope and investigation posture
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `431.85 kB`

Recommendations made during the pass:

- keep Team/access work incremental and service-driven so any future lifecycle or invite depth continues to inherit real work context instead of adding page-only notes
- reuse the linked-handoff pattern anywhere a people/admin surface needs to point at concrete project impact without pretending live auth or destructive execution already exists
- avoid growing the people layer into a second project queue; keep it focused on handoff, seat, route, and account posture

Items intentionally deferred:

- live invite delivery and acceptance
- auth-backed route gating
- destructive lifecycle execution
- backend-backed audit retention for access changes

Blockers / risks:

- Team review is materially more concrete now, but the linked project context is still local-only and mock-backed
- there is still no runtime auth enforcement behind the access and route posture
- future people-surface growth can still drift if new lifecycle work bypasses the shared drilldown model

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, or lifecycle posture without pretending live auth exists
2. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
3. Keep live backend execution blocked until a dedicated Build backend exists
4. Keep shared-core shell, page-kit, and state-polish refinement incremental rather than reopening a broad redesign pass

## 2026-03-23 / Shared-Core State Consistency Pass

Milestone worked on:

- tightening shared-core state-treatment consistency across the highest-traffic queue surfaces

Summary of what was changed:

- extended the shared page-kit with a reusable `PageStateGrid` wrapper instead of continuing to hand-build footer-state layouts page by page
- applied the new state-grid finish to `Dashboard` and `Projects` so both pages now close with the same locked and upgrade posture already used by the stronger company-management surfaces
- kept the pass intentionally narrow: no new feature lane, no backend work, and no new visual system beyond standardizing the existing state-treatment language
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle remains `430.83 kB`

Recommendations made during the pass:

- keep shared-core shell and state polish incremental and page-kit-driven instead of reopening a broad redesign wave
- prefer the new page-state grid whenever a page needs paired locked/upgrade finish so state treatment stays uniform
- keep expanding final-state polish only where a surface is otherwise materially mature enough to benefit from the consistency

Items intentionally deferred:

- another broad shell redesign
- deeper workflow drawers for Dashboard and Projects
- backend-backed state execution or retention

Blockers / risks:

- state treatment is more consistent now, but not every partial page has been normalized onto the same footer-state rhythm yet
- it is still easy for future page work to drift again if a page adds one-off locked or upgrade sections without reusing the page-kit
- uniform finish does not change the underlying backend block: live execution, retention, and sync still remain intentionally unavailable

Next recommended order:

1. Keep Team / access follow-through incremental until backend authorization exists
2. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
3. Keep live backend execution blocked until a dedicated Build backend exists
4. Keep shared-core shell, page-kit, and state-polish refinement incremental rather than reopening a broad redesign pass

## 2026-03-23 / Communication Preset Alignment Pass

Milestone worked on:

- selective preset/default adoption for the communication workflow layer

Summary of what was changed:

- extended the communication workspace contract with service-backed preset coverage lanes instead of leaving communication preset posture implicit inside defaults and template rows
- updated the communication workspace builder so owner update, approval request, and billing follow-up preset keys now derive status, workflow pressure, and editor routing through the shared service layer
- rebuilt the Communications page so it now surfaces preset alignment directly in the workflow workspace with links back into the matching Settings editors
- expanded the Settings defaults studio to include direct local-only editors for approval request and billing follow-up presets, closing the gap between declared communication preset keys and editable defaults coverage
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `430.83 kB`

Recommendations made during the pass:

- keep any further preset adoption selective and service-driven so new defaults only expand where they reduce page-local drift or backend remapping risk
- treat Settings and Communications as the source of truth for communication preset posture rather than duplicating category defaults in page-local UI
- avoid adding new preset editors unless the preset already exists in workspace defaults or materially reduces future backend translation work

Items intentionally deferred:

- live settings persistence
- live outbound delivery
- backend-backed preset history
- auth-backed editor access enforcement

Blockers / risks:

- communication preset coverage is stronger now, but it is still local-only and mock-backed
- communications and settings now align better, but no live save or send behavior exists
- future preset growth can still drift again if pages bypass the service layer and read defaults directly

Next recommended order:

1. Keep any further preset adoption selective and service-driven only where it removes repeated page-local config or future backend remapping
2. Keep live backend execution blocked until a dedicated Build backend exists
3. Keep shared-core shell and state polish incremental rather than reopening a broad redesign pass
4. Return to deeper Finance or Documents only when live export/sharing and backend-backed retention become materially actionable

## 2026-03-23 / Team Access Drilldown Pass

Milestone worked on:

- deepening Team/access follow-through with seat coverage, member-level access drilldowns, and route-guard investigations

Summary of what was changed:

- extended the shared team workspace contract with seat-coverage summaries, member drilldowns, and guard-investigation views instead of keeping deeper access posture trapped in page copy
- expanded the local team service so it now derives seat posture, policy-note context, route scope, targeted next actions, and route guard investigations from the provider-backed workspace data
- rebuilt the Team page so the selected-member rail now exposes route issues, targeted actions, and policy notes, and added a new seat-coverage plus guard-investigation section to the main page
- expanded `TeamActionWorkspace` so access review, invite staging, and lifecycle follow-through now carry selected-member route context and route-guard investigation posture
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `429.70 kB`

Recommendations made during the pass:

- keep any further Team/access work incremental and service-driven so deeper guard or lifecycle posture does not fall back into page-local logic
- treat Team as materially deeper now, but still not backend-authorized for live invites, auth gating, or destructive lifecycle execution
- reuse the new seat-coverage and guard-investigation patterns if Admin or Settings needs similar access-triage lanes later

Items intentionally deferred:

- live invite delivery and acceptance
- auth-backed route gating
- destructive lifecycle execution
- backend-backed audit retention for access changes

Blockers / risks:

- Team now exposes much better access and route posture, but none of it is enforced by runtime auth yet
- seat coverage and guard investigations are still local-only and mock-backed
- future access work can drift again if route-guard or invite logic bypasses the provider/service boundary

Next recommended order:

1. Keep Team / access follow-through incremental only where it improves local guard, invite, or lifecycle posture without pretending live auth exists
2. Keep further preset/default expansion selective and service-driven
3. Keep live backend execution blocked until a dedicated Build backend exists
4. Keep shared-core shell and state polish incremental rather than reopening a broad redesign pass

## 2026-03-22 / Documents Execution Depth Pass

Milestone worked on:

- deepening Documents from a broad hub surface into a more operational governance and share-review workspace

Summary of what was changed:

- extended the shared document view contract with a governance queue, selected-file drilldowns, and a share-investigation lane instead of leaving governance depth buried in page-local state
- rebuilt the selected-file preview workspace so it now carries governance status, share posture, project-hub context, next moves, linked audit activity, and related source or hub files
- added a new execution-depth section to `Documents` with an interactive governance queue and a separate share-investigation lane that both drive back into the selected-file rail
- kept the new execution depth on the provider-backed document service boundary rather than introducing page-local governance rules
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `426.00 kB`

Recommendations made during the pass:

- treat Documents as materially deeper now and move the next implementation priority to incremental Team/access follow-through or other selective shared-core polish
- keep future Documents expansion on the service boundary so preview, permission posture, and governance watch do not fall back into page-local logic
- reuse the selected-row and split/rail patterns for other dense governance surfaces instead of inventing another detail-shell system

Items intentionally deferred:

- live uploads
- remote preview execution
- permission-backed sharing
- backend-backed governance retention
- delete/archive execution

Blockers / risks:

- Documents is materially stronger, but live sharing and upload execution are still intentionally blocked
- the new governance queue and share-investigation lane are still local-only and mock-backed
- future document growth can drift again if new governance behavior bypasses the provider/service layer

Next recommended order:

1. Keep Team / access follow-through incremental until backend authorization exists
2. Keep further preset/default expansion selective and service-driven
3. Keep live backend execution blocked until a dedicated Build backend exists
4. Return to deeper Finance and Documents execution only when live export/sharing and backend-backed retention become materially actionable

## 2026-03-22 / Finance Execution Depth Pass

Milestone worked on:

- deepening Finance from a broad parity surface into a more operational execution workspace

Summary of what was changed:

- extended the shared finance view contract with a provider-backed transaction feed, project drilldowns, and a report-investigation lane instead of leaving execution depth buried in page-local state
- added interactive dense project-row selection to the shared page-kit row system so Finance can open a selected-job rail without inventing a page-specific interaction pattern
- rebuilt the Finance project queue into a split main-and-rail workspace with selected-job metrics, next moves, cost-watch visibility, and linked report-pack posture
- added a shared finance transaction timeline that unifies invoice, payment, expense, and collections-follow-up movement through the service layer
- added a separate report-investigation lane so blocked exports, packet watch items, and audit-ready posture are visible before any live export route exists
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `418.97 kB`

Recommendations made during the pass:

- treat Finance as materially deeper now and move the next execution-depth priority to Documents governance and sharing posture
- keep future Finance expansion on the service boundary so transaction flow, drilldowns, and report watch do not fall back into page-local logic
- reuse the new interactive page-data-row pattern where dense list surfaces need selection or drilldown without inventing one-off button rows

Items intentionally deferred:

- live export routes
- persistent collections execution
- backend-backed report retention
- remote delivery or owner-share execution

Blockers / risks:

- Finance is materially stronger, but export execution and persistent follow-through still remain intentionally blocked
- the new drilldown and investigation depth are still local-only and mock-backed
- future finance growth can drift again if new detail behavior bypasses the provider/service layer

Next recommended order:

1. Deepen Documents execution depth
2. Keep Team / access follow-through incremental until backend authorization exists
3. Keep further preset/default expansion selective and service-driven
4. Keep live backend execution blocked until a dedicated Build backend exists

## 2026-03-22 / Team Access Execution Pass

Milestone worked on:

- deepening the Team surface from roster visibility into local-only invite, access, and lifecycle execution structure

Summary of what was changed:

- extended the provider-backed team workspace view with action-queue and route-coverage data instead of leaving invite and access posture buried in summary counts
- created a dedicated local-only `TeamActionWorkspace` so invite staging, route-review, and lifecycle handoff work now has a real execution lane
- rebuilt `Team.tsx` around stronger execution actions, deeper team stats, route-guard watch, access-exception visibility, and local-only follow-through buttons
- kept the whole pass on the local provider/runtime boundary with no live auth, no live invites, and no runtime route enforcement
- verified the pass with `npx tsc --noEmit` and `npm run build`; the main bundle remains under Vite's warning threshold at `413.40 kB`

Recommendations made during the pass:

- treat Team/access as materially advanced enough that the next deeper execution priority can move to Finance and Documents
- keep Team follow-through incremental until live auth, route enforcement, and invite execution are authorized
- continue reusing local-only action workspaces when a page needs execution structure before backend authorization exists

Items intentionally deferred:

- live invite delivery and acceptance
- auth-backed route gating
- destructive lifecycle execution
- backend-backed audit retention for access changes

Blockers / risks:

- the Team page is now more operational, but true auth-backed enforcement still does not exist
- access posture can now be reviewed and staged locally, but it is still not executed against a live runtime
- later backend hookup still needs to preserve these action lanes rather than replacing them with page-local logic

Next recommended order:

1. Deepen Finance execution depth
2. Deepen Documents governance and sharing depth
3. Keep Team/access follow-through incremental until backend authorization exists
4. Keep preset adoption selective and service-driven
5. Keep live backend execution blocked until a dedicated Build backend exists

## 2026-03-22 / Shared-Core Maturity Refinement Pass

Milestone worked on:

- tightening the remaining shared-core maturity gap across the shell, page-kit, Dashboard, Projects, and Project Detail

Summary of what was changed:

- added a reusable split-and-rail page-kit primitive so denser main/side operating layouts can be shared instead of recreated page by page
- tightened the shell copy and posture language so the sidebar and topbar now reflect current local-only operating reality instead of earlier sprint-only wording
- rebuilt Dashboard around a clearer priority sequence, better queue spotlighting, and cleaner zero-result handling
- rebuilt Projects around a stronger queue-posture summary, a spotlight rail, and more useful no-watch treatment
- tightened Project Detail with the shared split-and-rail structure plus a dedicated workspace-focus rail
- verified the pass with `npx tsc --noEmit` and `npm run build`; the main bundle remains under Vite's warning threshold at `410.38 kB`

Recommendations made during the pass:

- treat the shell/page-kit maturity gap as incremental now rather than the top monolithic recovery effort
- move the next major execution depth to Team/access, Finance, and Documents instead of reopening broad shell restructuring immediately
- keep future shared-core layout refinements on the reusable split-and-rail pattern instead of adding one-off page-specific side layouts

Items intentionally deferred:

- deeper Team/access execution
- deeper Finance drilldowns and print/export structure
- deeper Documents governance and permission/share posture
- live save, live sharing, live export, and backend-backed audit retention

Blockers / risks:

- shell and page-kit quality are materially stronger, but still below full Volt maturity
- several Project Detail tabs still remain broad summaries rather than fully mature workflow surfaces
- all execution beyond local-only posture remains blocked until Build receives its own backend

Next recommended order:

1. Deepen Team / access execution structure
2. Deepen Finance execution depth
3. Deepen Documents governance and sharing depth
4. Keep preset adoption selective and service-driven
5. Keep live backend execution blocked until a dedicated Build backend exists

## 2026-03-22 / One-Page Sprint Board Pass

Milestone worked on:

- compressing the verified repo state into a one-page sprint board that is easier to drive from pass to pass

Summary of what was changed:

- created `CURRENT_SPRINT_BOARD.md` as a concise execution board that rolls the current verified state into implemented, partial, deferred, and blocked checklists
- grouped the board by core rules, foundation, shared-core product surfaces, company/business platform, Build-specific modules, backend-ready architecture, active recommendations, and next recommended order
- kept the board aligned to repo reality instead of chat memory by sourcing it from the current verification, roadmap, recommendation, and ledger docs

Recommendations made during the pass:

- keep the sprint board current whenever a meaningful pass changes module status or next-order priority
- continue treating the verification and roadmap docs as the deeper source of truth, with the sprint board acting as the compressed operator view

Items intentionally deferred:

- auto-generating the board from code or docs
- splitting the board into historical sprint snapshots

Blockers / risks:

- the board is only useful if it stays synced with the verification and roadmap docs
- some surfaces are broad enough that their single checkbox still hides meaningful internal maturity gaps

Next recommended order:

1. Keep the sprint board synced at the end of meaningful passes
2. Finish the remaining shared-core maturity gap across shell, page-kit, Dashboard, Projects, Project Detail, and state consistency
3. Keep live backend execution blocked until a dedicated Build backend exists

## 2026-03-22 / Selective Module Preset Consumption Pass

Milestone worked on:

- carrying the broader finance, schedule, and document-governance presets out of Settings and into the live module surfaces through the provider/service boundary

Summary of what was changed:

- extended the shared service contracts so Finance, Schedule, and Documents can receive preset-coverage lanes without reaching into workspace defaults from page-local UI code
- updated the local build services so finance presets, schedule presets, and document-governance presets are now interpreted once in the service layer and exposed as module-ready preset coverage
- rebuilt the Finance, Schedule, and Documents pages so each one now shows the relevant preset posture directly in the live workspace with links back into the correct Settings editor lanes
- kept the broader preset adoption selective and architecture-driven instead of adding new editor sprawl or page-local config logic
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `409.70 kB`

Recommendations made during the pass:

- keep any further preset adoption selective and service-driven so shared defaults only expand where they remove page-local config drift or future backend remapping
- keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until Build gets its own authorized backend
- keep route-based chunk hygiene visible as more workflow depth is added, even though the main bundle remains under Vite's warning threshold

Items intentionally deferred:

- preset coverage for modules that do not yet show repeated defaults or backend-mapping risk
- live settings persistence
- backend-backed preset version history
- auth-backed editor access enforcement
- remote delivery, export, or sharing execution

Blockers / risks:

- preset coverage is stronger now, but it remains local-only and metadata-first
- the new module preset lanes are informative and routing-aware, not live execution or save flows
- future expansion can still drift if new modules bypass the service boundary and read workspace defaults directly

Next recommended order:

1. Keep any further preset adoption selective and service-driven so shared defaults only expand where they remove page-local config drift or future backend remapping
2. Keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until a dedicated Build backend exists
3. Keep chunk hygiene visible as more parity and Build-specific depth is added

## 2026-03-22 / Broader Preset Coverage Pass

Milestone worked on:

- expanding the local-only defaults system into richer finance, schedule, and document-governance preset lanes

Summary of what was changed:

- extended the shared workspace defaults model with finance preset keys, schedule preset keys, and document-governance preset keys instead of keeping preset coverage limited to phases, documents, budget, and communications
- updated the setup engine so finance, schedule, and document-governance watch items route into richer editor-specific settings lanes instead of falling back to narrower default editors
- expanded the editable defaults studio with dedicated editors for finance report/collections presets, schedule coordination presets, and document governance rules while keeping everything local-only
- updated Settings so the broader preset coverage is visible in page summary cards, focused editor routing, and company setup execution
- updated Company Workspace operational defaults so the new preset families are visible outside Settings too
- verified the pass with `npx tsc --noEmit` and `npm run build`; the main bundle remains under Vite's 500 kB warning threshold at `405.63 kB`

Recommendations made during the pass:

- extend the broader preset system into more module-specific execution defaults only where it clearly reduces future backend or workflow rewrites
- keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until Build gets its own authorized backend
- keep route-based chunk hygiene visible as new workflow depth is added, even though the current main bundle remains under Vite's warning threshold

Items intentionally deferred:

- live settings persistence
- backend-backed preset version history
- auth-backed editor access enforcement
- remote delivery or export execution
- tenant- or municipality-specific preset branching

Blockers / risks:

- the richer preset system is materially stronger, but it is still local-only and mock-backed
- finance, schedule, and governance presets are metadata-first and do not execute live workflows or saves
- future growth can still reintroduce chunk pressure if routed surfaces keep accumulating more workflow depth

Next recommended order:

1. Extend the broader preset system only where it clearly reduces future backend or workflow rewrites
2. Keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until a dedicated Build backend exists
3. Keep chunk hygiene visible as more parity and Build-specific depth is added

## 2026-03-22 / Setup Execution Follow-Through Pass

Milestone worked on:

- turning starter setup visibility into actionable editable-defaults execution

Summary of what was changed:

- corrected the shared setup-progress logic so the company layer now points to the next actionable watch item instead of defaulting to blocked backend work
- extended the company setup checklist with communication preset follow-through and routed finance/document setup stages into the defaults studio with editor-specific deep links
- rebuilt Settings so it now consumes the shared company setup progress, shows setup execution cards, supports editor-focused query-param routing, and ties the defaults studio directly to the company setup lane
- extended the editable defaults studio so it can open focused editors directly from the setup flow instead of relying on manual tab selection
- kept Company Workspace and Dashboard on the same provider-backed setup model, so their existing next-step routing now lands in the deeper defaults follow-through path automatically
- verified the pass with `npx tsc --noEmit` and `npm run build`; the main bundle remains under Vite's 500 kB warning threshold at `404.44 kB`

Recommendations made during the pass:

- expand editable defaults coverage into richer finance, schedule, and document-governance preset lanes while staying local-only
- keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until Build gets its own authorized backend
- keep route-based chunk hygiene visible as new workflow depth is added, even though the current main bundle remains under Vite's warning threshold

Items intentionally deferred:

- live settings persistence
- backend-backed setup completion tracking
- auth-backed route gating
- live communication delivery
- remote configuration saves

Blockers / risks:

- setup execution is materially stronger, but it is still local-only and mock-backed
- editor focus and staged-default routing are metadata-first and do not persist to a backend
- future growth can still reintroduce chunk pressure if routed surfaces keep accumulating more workflow depth

Next recommended order:

1. Expand editable defaults coverage into richer finance, schedule, and document-governance preset lanes
2. Keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until a dedicated Build backend exists
3. Keep chunk hygiene visible as more parity and Build-specific depth is added

## 2026-03-22 / Starter Setup Progress Pass

Milestone worked on:

- onboarding and starter setup visibility across the company-management layer

Summary of what was changed:

- extended the shared workspace service so company setup stages are now route-aware and carry a reusable setup-progress summary instead of living only as a passive checklist
- rebuilt Company Workspace so it now exposes starter setup progress, next-step routing, setup stage counts, and route-linked setup stages without changing the established shell or visual language
- rebuilt Dashboard so it now surfaces setup progress directly in the command deck, including the current next move and a progress-backed setup watch card
- kept the setup lane on the provider-backed company view model so Workspace and Dashboard share the same progress data instead of maintaining separate page-local onboarding logic
- verified the pass with `npx tsc --noEmit` and `npm run build`; the main bundle remains under Vite's 500 kB warning threshold at `403.36 kB`

Recommendations made during the pass:

- deepen setup execution and editable defaults follow-through now that Workspace and Dashboard expose starter setup progress
- keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until Build gets its own authorized backend
- keep route-based chunk hygiene visible as new workflow depth is added, even though the current main bundle remains under Vite's warning threshold

Items intentionally deferred:

- live onboarding persistence
- auth-backed route gating
- live company invites
- backend-backed setup completion tracking
- remote configuration saves

Blockers / risks:

- the setup lane is materially stronger, but it is still local-only and mock-backed
- setup progress is metadata-first and route-aware, not a live onboarding workflow with persistence or role enforcement
- future growth can still reintroduce chunk pressure if large routed surfaces keep accumulating more workflow depth

Next recommended order:

1. Deepen setup execution and editable defaults follow-through across Workspace, Settings, and Dashboard
2. Keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until a dedicated Build backend exists
3. Keep chunk hygiene visible as more parity and Build-specific depth is added

## 2026-03-22 / Communication Governance And Admin Investigation Pass

Milestone worked on:

- deeper governance, investigation, and watch-queue maturity across the company-management page family

Summary of what was changed:

- extended the provider-backed communication service so the Communications page now carries locked-template counts, blocked-workflow posture, template-set summaries, and audit-ready delivery trail rows
- rebuilt Communications around a new governance view without changing the established shell or visual language, so template families, blocked-delivery posture, and admin-visible workflow issues are now visible in repo reality
- upgraded the local-only communication staging workspace with editable draft fields instead of read-only placeholders and added textarea styling to support fuller template and packet drafting
- rebuilt Admin so it now exposes a searchable investigation queue, selected-investigation detail, communication-governance watch, and clearer company follow-through posture on top of the existing feature-control and route-access surfaces
- rebuilt Activity so it now exposes a watch queue beside the main activity feed, making warning, danger, and admin-visible issues visible in the company timeline instead of buried in raw events
- verified the pass with `npx tsc --noEmit` and `npm run build`; route-based splitting remains healthy and the main bundle is now `402.69 kB`

Recommendations made during the pass:

- add starter setup and onboarding progress now that the company-management layer, editable defaults studio, and governance surfaces are materially in place
- keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until Build gets its own authorized backend
- keep route-based chunk hygiene visible as new workflow depth is added, even though the current main bundle remains under Vite's 500 kB warning threshold

Items intentionally deferred:

- live communication sends
- backend-backed outbound history retention
- auth-backed admin investigations
- live invite execution
- backend-backed audit exports

Blockers / risks:

- the governance and investigation surfaces are materially stronger, but they are still local-only and mock-backed
- communication audits, blocked-delivery posture, and admin investigations are metadata-first until Build has a dedicated backend, auth, and audit model
- future growth can still reintroduce chunk pressure if large routed surfaces keep accumulating more workflow depth

Next recommended order:

1. Add starter setup and onboarding progress to Company Workspace and Dashboard
2. Keep live save, live export, live delivery, live sharing, and backend-backed audit retention blocked until a dedicated Build backend exists
3. Keep chunk hygiene visible as more parity and Build-specific depth is added

## 2026-03-22 / Shared-Core Polish And Route-Splitting Pass

Milestone worked on:

- final shared-core polish wave for Dashboard, Projects, Project Detail, and editable company template/default tooling

Summary of what was changed:

- rebuilt Dashboard so it now carries company signals, setup watch, team coverage, and owner/billing workflow posture instead of acting like a project-only command deck
- deepened Projects with real operational quick actions, saved-view action tiles, approval watch, receivable watch, and stronger queue signals
- tightened Project Detail with module handoff tiles, blocker-lane visibility, and owner/billing watch so the workspace frame feels less like stacked summary cards
- added a real local-only `SettingsTemplateWorkspace` so Settings now has editable defaults and preset staging for phase templates, document categories, budget groups, owner updates, and closeout packets
- enabled route-based code splitting in `src/App.tsx` so pages lazy-load through a shared loading shell instead of shipping as one oversized initial bundle
- verified that the main JS bundle is now `395.54 kB`, clearing Vite's prior 500 kB warning for the current repo state

Recommendations made during the pass:

- deepen editable template/default tooling and communication/admin investigations now that the local settings studio exists
- keep live save, live export, live sharing, and backend-backed audit retention blocked until Build gets its own authorized backend
- keep route-based chunk hygiene visible as future module growth continues, even though the immediate bundle warning is now resolved

Items intentionally deferred:

- live settings persistence
- auth-backed route gating
- live communication sends
- live finance exports
- live document sharing and audit retention

Blockers / risks:

- the polished shared-core surfaces are materially stronger, but they are still local-only and mock-backed
- the new settings studio is intentionally metadata-first and local-only until Build has a real backend, auth, and audit history
- route splitting improved the bundle immediately, but future growth can still reintroduce chunk pressure if large page modules keep expanding

Next recommended order:

1. Deepen editable template/default tooling and communication/admin investigations
2. Keep live save, live export, live sharing, and backend-backed audit retention blocked until a dedicated Build backend exists
3. Keep route-based chunk hygiene visible as new parity and Build-specific passes continue
4. Continue deeper Build-specific module maturity only where the shared-core company layer clearly supports it

## 2026-03-22 / Finance And Documents Governance Pass

Milestone worked on:

- deeper shared-core reporting, permission, and audit posture on the provider-backed runtime

Summary of what was changed:

- extended the finance service so report packs now also return report-summary posture and report-history rows instead of leaving reporting maturity trapped in page copy alone
- rebuilt the Finance reporting section so report-pack readiness, export watch, recent report history, and blocked export posture now read like a real Volt-style finance reporting lane
- extended the document service so the document hub now returns permission summary counts, permission lanes, and audit-trail rows alongside the existing finder, preview, and project-hub data
- rebuilt Documents so private/workspace/owner-share posture and document governance are visible as first-class sections instead of implicit metadata
- refined the document preview drawer so visibility posture and project-hub behavior stay explicit on the selected record
- expanded local activity mock data and backend-planning docs so future `finance_report_runs` and `document_access_events` are preserved in durable repo memory

Recommendations made during the pass:

- finish the remaining shared-core polish wave in Dashboard, Projects, Project Detail, and editable company template/default tooling now that Finance and Documents have deeper governance posture
- keep finance export execution, owner-share delivery, and audit-backed retention blocked until Build has its own backend, auth, and storage runtime
- move route-based code splitting closer to the active queue because the main JS bundle is now `870.68 kB` after minification

Items intentionally deferred:

- live finance exports
- remote report generation
- live uploads
- permission-backed document sharing
- audit retention or investigations

Blockers / risks:

- Finance and Documents are materially stronger, but they are still local-only and mock-backed
- reporting history and document audit posture are metadata-first and still depend on a future Build-only backend for real execution
- route-based code splitting is becoming more urgent as the main bundle continues to grow

Next recommended order:

1. Finish shared-core polish in Dashboard, Projects, Project Detail, and editable company template/default tooling
2. Keep deeper finance export and document-sharing execution blocked until a dedicated Build backend exists
3. Address route-based code splitting

## 2026-03-22 / Communications Shared-Core Pass

Milestone worked on:

- dedicated template and communication workflow surface added on the provider-backed runtime

Summary of what was changed:

- added a real `/communications` route and a standalone company communication workspace so owner updates, approval requests, billing follow-ups, schedule notices, and closeout packet posture now exist in repo reality outside Settings notes
- added a provider-backed communication service with template library views, outbound workflow queue, project coverage summaries, recent deliveries, and right-rail detail context
- added local-only `CommunicationActionWorkspace` and `CommunicationDetailPanel` components for template staging, owner updates, approval packets, billing follow-up, and schedule notices
- aligned shell navigation, quick actions, Settings, Company Workspace, and Activity so communications reads like a first-class company-management surface instead of a missing recommendation
- updated backend architecture, schema, storage, RLS, table inventory, and SQL draft notes so future `communication_templates` and `communication_workflows` planning is preserved in durable docs
- updated repo-truth docs so communication workflow tooling is no longer recorded as missing entirely

Recommendations made during the pass:

- deepen Finance reporting/export posture and Documents permission/audit posture as the next shared-core maturity layer
- keep Dashboard, Projects, Project Detail, and editable company template/default tooling visible as the remaining shared-core polish wave
- keep route-based code splitting on the roadmap because the main JS bundle is now `858.10 kB` after minification

Items intentionally deferred:

- live email or SMS delivery
- live owner-share packet delivery
- auth-backed send permissions
- audit-backed outbound history retention

Blockers / risks:

- the Communications module is materially stronger, but it is still local-only and mock-backed
- outbound workflows remain metadata-first until Build has its own backend, auth, and delivery services
- route-based code splitting is becoming more urgent as the main bundle continues to grow

Next recommended order:

1. Deepen Finance and Documents maturity where reporting, export, permission, and audit posture still lag
2. Finish shared-core polish in Dashboard, Projects, Project Detail, and editable company template/default tooling
3. Address route-based code splitting

## 2026-03-22 / Schedule Parity Recovery Pass

Milestone worked on:

- final scaffold-only shared-core page recovery on the provider-backed runtime

Summary of what was changed:

- rebuilt `/schedule` into a real standalone coordination board with timeline density, calendar grouping, project grouping, conflict watch, and a selected-event detail rail
- added a provider-backed schedule service that combines project schedule rows, permit inspections, vendor assignments, vendor posture, and blocker-aware field context
- added local-only `ScheduleActionWorkspace` and `ScheduleDetailPanel` components for event staging, inspection timing, delivery confirmation, trade visits, and conflict logging
- aligned shell copy, quick actions, and project-level schedule entry points so Schedule reads like a real shared-core surface instead of a placeholder list
- updated backend architecture, schema, RLS, table inventory, and SQL draft notes so future `schedule_events` and `schedule_event_links` planning is preserved in durable docs
- updated repo-truth docs so Schedule no longer appears as scaffold-only

Recommendations made during the pass:

- build templates / communication workflow tooling next so the company-management layer gains a real communication surface
- keep deeper Finance reporting/export posture and deeper Documents permission/audit posture visible as the next shared-core maturity layer
- keep route-based code splitting on the roadmap because the main JS bundle is now above 800 kB after minification

Items intentionally deferred:

- live reminders or notifications
- municipality-specific inspection integrations
- remote rescheduling
- automatic conflict resolution

Blockers / risks:

- the Schedule module is materially stronger, but it is still local-only and mock-backed
- conflict posture is heuristic and metadata-driven until a real backend and notification model exist
- route-based code splitting is becoming more important as the main bundle continues to grow

Next recommended order:

1. Build templates / communication workflow tooling
2. Deepen Finance and Documents maturity where audit/export/permission posture still lags
3. Address route-based code splitting

## 2026-03-22 / Closeout Warranty Standalone Module Pass

Milestone worked on:

- sixth standalone Build-specific module on the provider-backed runtime

Summary of what was changed:

- added a real `/closeout` route and a standalone `Closeout / Warranty` page so turnover and post-completion tracking now exist in repo reality outside Project Detail
- added a provider-backed closeout workspace service with turnover checklist posture, signoff watch, owner-packet readiness, linked finance / permit / punch / document context, and project-level closeout rollups
- added local-only `CloseoutActionWorkspace` and `CloseoutDetailPanel` components for closeout intake, signoff staging, warranty packet prep, warranty issue logging, and selected-package context
- added local warranty issue drafts plus backend-ready closeout query types so future Build-only backend work can model post-completion follow-through without reshaping the page
- aligned shell navigation, quick actions, and project-level closeout entry points so closeout reads like a first-class product surface instead of a project-tab-only summary
- updated backend architecture, schema, storage, RLS, table inventory, and SQL draft notes so `warranty_issues` and source-record-first closeout packet logic are preserved in durable planning docs
- updated repo-truth docs so Closeout / Warranty is no longer recorded as missing entirely

Recommendations made during the pass:

- rebuild Schedule next so the last scaffold-only shared-core page stops lagging behind the rest of the platform
- keep templates / communication tooling visible as the next shared-core maturity layer now that the planned standalone module sequence is materially in place
- keep route-based code splitting on the roadmap because the main JS bundle is still above Vite's 500 kB warning threshold

Items intentionally deferred:

- live signatures
- remote owner packet delivery
- remote uploads
- warranty callback execution
- destructive closeout state changes

Blockers / risks:

- the Closeout / Warranty module is materially stronger, but it is still local-only and mock-backed
- owner packet readiness remains structural and metadata-first until Build has dedicated auth and storage
- Schedule still lags behind the maturity of the rest of the platform as the remaining scaffold-only shared-core page

Next recommended order:

1. Rebuild Schedule
2. Add templates / communication workflow tooling
3. Keep route-based code splitting visible as a cleanup follow-up

## 2026-03-22 / Punch List Standalone Module Pass

Milestone worked on:

- fifth standalone Build-specific module on the provider-backed runtime

Summary of what was changed:

- added a real `/punch-list` route and a standalone `Punch List` page so closeout quality control now exists in repo reality outside Dashboard and Project Detail
- added a provider-backed punch workspace service with due pressure, grouped area and trade views, walkthrough posture, linked task/log/doc context, and project-level closeout snapshots
- added local-only `PunchActionWorkspace` and `PunchDetailPanel` components for punch intake, return-visit staging, walkthrough logging, completion verification, and selected-item context
- aligned shell navigation, quick actions, and project-level punch entry points so punch control reads like a first-class product surface instead of a hidden subview
- updated backend architecture, schema, storage, RLS, table inventory, and SQL draft notes so `punch_attachments` and source-record-first punch proof linkage are preserved in durable planning docs
- updated repo-truth docs so Punch List is no longer recorded as missing entirely

Recommendations made during the pass:

- build Closeout / Warranty next on the same provider / repository / service boundary
- keep punch proof source-record-first so project and closeout rollups never lose the originating field-quality record
- keep Schedule visible as the remaining scaffold-only shared-core page that still needs its dedicated parity pass
- keep route-based code splitting on the roadmap because the main JS bundle is still over Vite's 500 kB warning threshold

Items intentionally deferred:

- live punch writes
- remote photo uploads or owner-share behavior
- destructive closeout state changes
- standalone Closeout / Warranty beyond punch-linked readiness context

Blockers / risks:

- the Punch List module is materially stronger, but it is still local-only and mock-backed
- punch proof remains metadata-first and depends on local document and photo-reference context, not live uploads
- Schedule still lags behind the maturity of the rebuilt closeout-quality workspace

Next recommended order:

1. Build Closeout / Warranty
2. Return to Schedule and deeper shared-core maturity items as needed
3. Keep route-based code splitting visible as a cleanup follow-up

## 2026-03-22 / Change Orders Standalone Module Pass

Milestone worked on:

- fourth standalone Build-specific module on the provider-backed runtime

Summary of what was changed:

- added a real `/change-orders` route and a standalone `Change Orders` page so scope control now exists in repo reality outside Dashboard and Project Detail
- added a provider-backed change-order workspace service with approval watch, packet posture, cost and schedule risk, linked proof, billing-ready framing, and project-level rollups
- added local-only `ChangeOrderActionWorkspace` and `ChangeOrderDetailPanel` components for scope intake, approval requests, decision logging, impact updates, and selected-CO context
- aligned shell navigation, quick actions, and project-level CO entry points so scope control reads like a first-class product surface instead of a hidden subview
- updated backend architecture, schema, storage, RLS, table inventory, and SQL draft notes so `change_order_documents` and source-record-first CO file linkage are preserved in durable planning docs
- updated repo-truth docs so Change Orders is no longer recorded as missing entirely

Recommendations made during the pass:

- build Punch List next on the same provider / repository / service boundary
- keep change-order approval packets source-record-first so project, client, and finance rollups never lose the originating scope record
- keep Schedule visible as the remaining scaffold-only shared-core page that still needs its dedicated parity pass
- keep route-based code splitting on the roadmap because the main JS bundle is still over Vite's 500 kB warning threshold

Items intentionally deferred:

- live approval sends
- signed-doc execution
- remote notifications or reminders
- billing writes
- standalone Punch List or Closeout / Warranty modules beyond the CO integration points

Blockers / risks:

- the Change Orders module is materially stronger, but it is still local-only and mock-backed
- approval packets and linked proof remain metadata-first and depend on local document rows, not live uploads
- Schedule still lags behind the maturity of the rebuilt scope-control workspace

Next recommended order:

1. Build Punch List
2. Build Closeout / Warranty
3. Return to Schedule and deeper shared-core maturity items as needed

## 2026-03-22 / Permits And Inspections Standalone Module Pass

Milestone worked on:

- third standalone Build-specific module on the provider-backed runtime

Summary of what was changed:

- added a real `/permits` route and a standalone `Permits & Inspections` page so compliance now exists in repo reality outside Project Detail
- added a provider-backed permit workspace service with summary strips, inspection windows, correction watch, document-watch posture, project coverage summaries, and final-approval readiness
- added local-only `PermitActionWorkspace` and `PermitDetailPanel` components for permit intake, inspection scheduling, result logging, correction capture, and selected-permit context
- aligned shell navigation, quick actions, and project-level permit entry points so compliance reads like a first-class product surface instead of a hidden subview
- updated backend architecture, schema, storage, RLS, and SQL draft notes so inspection corrections and source-record-first permit file linkage are preserved in durable planning docs
- updated repo-truth docs so Permits & Inspections is no longer recorded as missing entirely

Recommendations made during the pass:

- build Change Orders next on the same provider / repository / service boundary
- keep permit, inspection, and correction files source-record-first so compliance history can roll into project and closeout views without losing origin context
- keep Schedule visible as the remaining scaffold-only shared-core page that still needs its dedicated parity pass
- keep route-based code splitting on the roadmap because the main JS bundle is still over Vite's 500 kB warning threshold

Items intentionally deferred:

- live permit writes
- remote file uploads or storage execution
- inspector notifications or reminders
- remote correction tracking
- standalone Change Orders, Punch List, or Closeout / Warranty modules beyond the permit integration points

Blockers / risks:

- the Permits & Inspections module is materially stronger, but it is still local-only and mock-backed
- inspection packets and correction docs are metadata-first and depend on local document records, not live uploads
- Schedule still lags behind the maturity of the rebuilt compliance workspace

Next recommended order:

1. Build Change Orders
2. Build Punch List
3. Build Closeout / Warranty
4. Return to Schedule and deeper shared-core maturity items as needed

## 2026-03-22 / Daily Logs And Site Journal Standalone Module Pass

Milestone worked on:

- second standalone Build-specific module on the provider-backed runtime

Summary of what was changed:

- added a real `/logs` route and a standalone `Daily Logs / Site Journal` page so field history now exists in repo reality outside Dashboard and Project Detail
- added a provider-backed daily-log workspace service with field-history summaries, linked-record inference, grouped journal views, blocker watch, delivery / inspection / owner-follow-up lanes, and project coverage summaries
- added local-only `DailyLogActionWorkspace` and `DailyLogDetailPanel` components for field capture, blocker notes, delivery notes, inspection notes, owner updates, and selected-log context
- aligned shell navigation, quick actions, and project-level log entry points so Daily Logs reads like a first-class product surface instead of a hidden subview
- updated backend architecture, schema, storage, RLS, table inventory, and SQL draft notes so daily-log attachments, linked task / phase metadata, owner follow-up, safety notes, and photo count are preserved in durable planning docs
- updated repo-truth docs so Daily Logs is no longer recorded as missing entirely

Recommendations made during the pass:

- build Permits & Inspections next on the same provider / repository / service boundary
- keep future field modules source-record-first so journal, permit, change-order, and punch history can all roll up without losing originating record context
- keep Schedule visible as the remaining scaffold-only shared-core page that still needs its dedicated parity pass
- keep route-based code splitting on the roadmap because the main JS bundle is still over Vite's 500 kB warning threshold

Items intentionally deferred:

- live daily-log writes
- remote photo uploads or storage execution
- notifications or reminder flows
- cross-role field comment threads
- standalone permit, change-order, punch, or closeout modules beyond the journal integration points

Blockers / risks:

- the Daily Logs module is materially stronger, but it is still local-only and mock-backed
- photo / doc linkage is metadata-first and depends on local document records, not live uploads
- Schedule still lags behind the maturity of the rebuilt field-history module

Next recommended order:

1. Build Permits & Inspections
2. Build Change Orders
3. Build Punch List
4. Build Closeout / Warranty
5. Return to Schedule and deeper shared-core maturity items as needed

## 2026-03-22 / Vendors And Subs Standalone Module Pass

Milestone worked on:

- first standalone Build-specific module on the provider-backed runtime

Summary of what was changed:

- rebuilt `/vendors` into a real construction partner control surface with a dense directory, grouped trade and project views, a right-side detail rail, quick actions, and polished empty / loading / locked / upgrade handling
- added a local-only `VendorActionWorkspace` for partner intake, trade scheduling, compliance requests, agreement staging, and payout-watch review
- extended the local backend-ready layer with vendor assignments, vendor compliance / agreement documents, vendor query shaping, and a provider-backed vendor workspace service
- added richer local vendor draft data for packet posture, assignments, agreements, payout watch, coordination ownership, and recent partner activity
- updated backend architecture, schema, storage, RLS, table inventory, and SQL draft notes so vendor assignments, partner packets, and `vendor-files` storage planning are preserved in repo memory
- updated project detail vendor context and repo-truth docs so Vendors is no longer recorded as a scaffold-only page

Recommendations made during the pass:

- build Daily Logs / Site Journal next on the same provider / repository / service boundary
- keep each remaining Build-specific module in the user’s requested order: Daily Logs, Permits & Inspections, Change Orders, Punch List, then Closeout / Warranty
- keep vendor invites, uploads, waivers, and payout execution blocked until Build has its own backend, storage, and auth runtime
- return later to Schedule so the last scaffold-only shared-core page stops lagging behind the rebuilt vendor module

Items intentionally deferred:

- live vendor invites
- live partner uploads or storage execution
- partner portal behavior
- payout writes, waiver execution, or remote reminders
- dedicated vendor performance scoring or archived partner lifecycle behavior

Blockers / risks:

- the vendor module is materially stronger, but it is still local-only and mock-backed
- partner assignments and packet posture now exist as draft local models, but they are not yet tied to real auth, storage, or payment execution
- Schedule remains the main scaffold-only shared-core page even after Vendors moved forward

Next recommended order:

1. Build Daily Logs / Site Journal
2. Build Permits & Inspections
3. Build Change Orders
4. Build Punch List
5. Build Closeout / Warranty
6. Return to Schedule and remaining shared-core maturity items as needed

## 2026-03-22 / Shared-Core Provider Adoption Follow-Through

Milestone worked on:

- finished the biggest remaining mixed-architecture gap across the core shared-core pages

Summary of what was changed:

- moved `Dashboard`, `Projects`, `Clients`, and `Client Detail` off direct page-level entity imports and onto the runtime provider through the existing client, project, and task boundaries
- updated `Project Detail` so the workspace now loads through the provider/repository layer and reads task execution posture from the shared task workspace instead of duplicating page-local task logic
- kept the existing Volt-style shell, page-kit rhythm, and construction scope while reducing the split between newer provider-backed pages and older direct-data pages
- reran local TypeScript and production build verification after the migration and confirmed both still pass

Recommendations made during the pass:

- make Documents permissions, preview execution, and audit-backed history the next shared-core maturity focus now that the core page family is no longer split across two entity-access patterns
- add template, preset, and communication workflow tooling on top of the company-management layer before reopening deeper Build-only module expansion
- treat route-based code splitting as a later cleanup because the main JS bundle is now slightly over Vite's 500 kB warning threshold

Items intentionally deferred:

- Schedule and Vendors parity rebuilds
- deeper Documents permission/sharing execution
- finance export routes and drilldowns
- communication workflow surface
- deeper standalone Build-specific modules

Blockers / risks:

- the core shared-core pages now use the provider-backed runtime, but scaffold-only pages still need the same treatment when they are rebuilt
- Project Detail still uses the provider/repository boundary directly for project loading instead of a dedicated project-workspace service
- the Vite CJS warning and main-chunk size warning remain non-blocking but should stay visible in roadmap memory

Next recommended order:

1. Deepen Documents with permission-backed sharing posture, richer preview execution, and audit-backed history structure
2. Add deeper template / preset / communication tooling on top of the company-management layer
3. Extend Finance with dedicated print/export routes, deeper collections drilldowns, and audit-backed report history
4. Rebuild Schedule and Vendors when their real shared-core parity passes begin
5. Only then push deeper into the remaining standalone Build-specific modules

## 2026-03-22 / Tasks Standalone V2 Reality Pass

Milestone worked on:

- corrected the repo-truth gap around Tasks and created a real standalone execution layer

Summary of what was changed:

- added a real `/tasks` route and a standalone `Tasks` page so the execution layer now exists in repo reality instead of only in chat memory
- added a provider-backed task service with a dedicated task workspace view model for blocker posture, linked-record awareness, recent completions, grouped execution views, and assignee load
- added a task detail panel component and task-specific dense list, board, grouped-view, and side-rail layouts so the new surface matches the existing shared-core shell and page-kit rhythm
- added recent-completion support to the local task model and staged completed mock tasks so the standalone page can show finished work honestly
- updated backend architecture and schema docs so the task layer is preserved as a standalone shared-core service surface instead of only a project-tab concept

Recommendations made during the pass:

- migrate Dashboard and Project Detail task excerpts onto the new task service where it improves consistency and reduces duplicated task logic
- keep future task deepening on the provider/repository/service boundary and avoid falling back to direct `src/data` page logic
- keep live reminders, notifications, and automation blocked until Build has an authorized backend and workspace auth/runtime

Items intentionally deferred:

- live task writes
- reminders and notifications
- task automation rules
- backend-backed assignment changes
- deeper change-order or permit task orchestration

Blockers / risks:

- the standalone task page is real now, but dashboard and project-detail task views still use older local logic
- task linked-record awareness is intentionally heuristic and local-only until the backend draft model is fully implemented
- more module pages still need the same service-boundary adoption for full shared-core consistency

Next recommended order:

1. Deepen Documents with permission-backed sharing posture, richer preview execution, and audit-backed history structure
2. Migrate Dashboard, Projects, Project Detail, and Clients further onto the service boundary
3. Fold Dashboard and Project Detail task excerpts onto the new standalone task service where it improves consistency
4. Add deeper template / preset / communication tooling on top of the company-management layer
5. Extend Finance later with dedicated print/export routes, collections drilldowns, and audit-backed report history

## 2026-03-22 / Finance Collections And Reporting Follow-On Pass

Milestone worked on:

- deeper finance collections workflow, payment posture, and report-pack readiness

Summary of what was changed:

- recovered and completed the lower half of `Finance.tsx` so the page now has real finance controls, no-results and empty-state handling, collections follow-up posture, recent finance signals, job-cost sidecards, a denser project financial queue, and a stronger reporting workspace
- expanded the Finance hero/action strip with a payment-note quick action and a broader summary strip covering spent-to-date and payments received
- kept the page on the provider/repository/service boundary while exposing collection follow-up posture, packet-ready counts, export-ready counts, and audit-ready report summary structure
- updated backend architecture, schema planning, RLS notes, table inventory, and the finance SQL draft so collection follow-ups and finance report packs are preserved as first-class draft backend entities
- reran local TypeScript and production build verification after fixing the truncated page state

Recommendations made during the pass:

- make Documents the next shared-core parity focus so permissions, preview execution, and audit-backed file history catch up to the stronger Finance and company-management layers
- keep future Finance work on the existing finance contracts and avoid falling back to direct `src/data` page logic
- return later for dedicated print/export routes, deeper collections drilldowns, and audit-backed finance report history only after Documents and more service-boundary migration work are stronger

Items intentionally deferred:

- real print/export execution
- live follow-up writes or reminders
- transaction drilldowns
- audit-backed finance history
- remote billing, payments, or uploads

Blockers / risks:

- Finance is materially stronger, but it is still local-only and mock-backed
- report packs and follow-ups are structurally ready, but they are not yet backed by live routing, exports, or audit retention
- large parts of Dashboard, Projects, Project Detail, and Clients still need migration onto the same service-boundary pattern for full shared-core consistency

Next recommended order:

1. Deepen Documents with permission-backed sharing posture, richer preview execution, and audit-backed history structure
2. Migrate Dashboard, Projects, Project Detail, and Clients further onto the service boundary
3. Add deeper template / preset / communication tooling on top of the company-management layer
4. Return to Finance for dedicated print/export routes, collections drilldowns, and audit-backed report history
5. Only then push deeper into standalone Tasks and Build-specific modules

## 2026-03-22 / Company Management Layer Parity Pass

Milestone worked on:

- shared-core company management layer parity recovery

Summary of what was changed:

- finished the local company page family so `Company Workspace`, `Team`, `Settings`, `Activity`, and `Admin` now read as one connected business-platform layer instead of scattered partial pages
- rebuilt `Company Workspace` around workspace posture, defaults, feature posture, route-access readiness, owner/admin structure, and recent company movement
- rebuilt `Team` around roster density, user-account posture, access matrix, activity-readiness context, and workload visibility
- tightened `Settings` into a page-based controls index for defaults, module posture, route drafts, access policies, and feature overrides
- kept `Activity` and `Admin` in the company page family and aligned the local company model around user accounts, feature overrides, route access, and activity events
- updated backend architecture, schema, RLS, schema inventory, and draft migration notes so the local auth/role/access/activity model is preserved in repo memory

Recommendations made during the pass:

- keep future company-layer work on the workspace/people repository and service boundary instead of falling back to page-local mock logic
- deepen Finance and Documents next so reporting, permissions, and audit posture can catch up to the stronger company-management layer
- migrate Dashboard, Projects, Project Detail, and Clients further onto the service boundary to reduce the split between older page-local data access and the newer provider-backed architecture
- add deeper communication templates, investigation tooling, and audit/export maturity only after the business-platform and document/finance layers are more complete

Items intentionally deferred:

- real auth wiring
- live invites
- enforced route gating
- backend-backed settings saves
- live feature toggles or billing/plan execution
- remote audit history, exports, or investigations

Blockers / risks:

- the company layer is now materially stronger, but it is still local-only and mock-backed
- route access, feature overrides, and activity visibility are structurally ready, but they are not yet enforced by a live auth/runtime system
- much of the operations layer still reads directly from `src/data`, so the app still spans two data-access patterns

Next recommended order:

1. Deepen Finance with print/export routes, collections follow-up workflow, and audit-backed reporting structure
2. Deepen Documents with permission-backed sharing posture, richer preview execution, and audit-backed history structure
3. Migrate Dashboard, Projects, Project Detail, and Clients further onto the service boundary
4. Add deeper template / preset / communication tooling on top of the company-management layer
5. Only then push deeper into standalone Tasks and Build-specific modules

## 2026-03-22 / Documents Shared-Core Parity Pass

Milestone worked on:

- Documents as the next major shared-core parity surface

Summary of what was changed:

- rebuilt `Documents` into a denser finder workspace with summary strip, real focus lanes, category navigation, recent uploads, project-rollup visibility, and a right-side preview/detail workspace
- added `DocumentPreviewWorkspace` so selected files now expose linked-record context, visibility posture, storage metadata, and parent-child audit framing
- expanded the document service layer to return category counts, focus counts, recent uploads, project hubs, and document health watch data instead of leaving that logic inside the page
- expanded the document aggregate and query boundary with source-record ids, file type, criticality, readiness, visibility draft, linked-record metadata, and permit / finance / signed flags
- aligned backend architecture, schema, storage, RLS, and draft SQL notes to the richer document metadata and project-rollup model

Recommendations made during the pass:

- keep all future Documents work on the repository/service/provider boundary and do not fall back to page-only file logic
- finish Settings / Company Workspace / Team parity and then admin/audit maturity before attempting live-like document execution behaviors
- use document link metadata and project-rollup visibility as the baseline for any future Build storage implementation
- keep source-record access authoritative even when a document also appears in the broader project hub

Items intentionally deferred:

- live uploads
- remote preview
- signed URL behavior
- delete/archive execution
- permission-backed sharing
- audit-backed document history

Blockers / risks:

- Documents is materially stronger, but it is still local-only and mock-backed
- preview is metadata-first only because there is still no authorized storage backend
- admin-grade permission controls still need to catch up before document sharing behavior can become real

Next recommended order:

1. Finish Settings / Company Workspace / Team parity with route-gating and richer controls
2. Add audit / admin / feature-control maturity
3. Extend Finance with print/export routes, collections follow-up workflow, and audit-backed reporting
4. Extend Documents with live-preview-ready execution and audit-backed history once admin maturity exists
5. Migrate Dashboard, Projects, and Project Detail further onto the service layer

## 2026-03-22 / Finance Shared-Core Parity Pass

Milestone worked on:

- Finance as the next major shared-core parity surface

Summary of what was changed:

- rebuilt `Finance` into a denser construction-finance control page with a stronger hero, real quick actions, tighter filters, collections watch, job-cost breakdown, project financial queue, and reporting-ready card structure
- added a local-only `FinanceActionWorkspace` for collections follow-up, invoice drafting, expense drafting, payment notes, and report-pack prep
- expanded the finance service layer so the page now reads aggregated project finance, invoices, payments, expenses, collections summary, and report packs through the provider/repository boundary
- added local backend-ready finance models and mock finance records for invoices, payments, and expenses so future Supabase mapping can happen without a page rewrite
- added finance-specific layout and density styles so the rebuilt page matches the stronger shared-core shell rhythm instead of rendering as an unstyled scaffold

Recommendations made during the pass:

- keep future Finance work on the repository/service/provider boundary and do not fall back to direct `src/data` page logic
- deepen Documents next so the reporting and attachment workflows can mature alongside Finance instead of leaving the business-platform layer uneven
- add finance print/export routes, deeper collections follow-up workflow, and audit-backed reporting only after Documents and admin maturity are stronger
- use the new invoice/payment/expense contracts as the baseline for any future Build backend schema decisions

Items intentionally deferred:

- live billing integrations
- remote payment or expense writes
- dedicated print/export routes
- audit-backed finance history and approval traces
- deeper transaction drilldowns and persistent action execution

Blockers / risks:

- Finance is materially stronger, but it is still local-only and mock-backed
- the page now has the right structure, but it is still short of full Volt maturity because export, audit, and deeper follow-up workflows are not built yet
- the rest of the app is still mixed between service-backed pages and direct `src/data` pages

Next recommended order:

1. Deepen Documents into a finder / preview / required-doc workspace
2. Finish Settings / Company Workspace / Team parity with route-gating and richer controls
3. Add audit / admin / feature-control maturity
4. Extend Finance with print/export routes, follow-up workflow, and audit-backed reporting
5. Migrate Dashboard, Projects, and Project Detail further onto the service layer

## 2026-03-22 / Company Workspace And Team Pass

Milestone worked on:

- shared business-platform parity recovery for company and people surfaces

Summary of what was changed:

- added `Company Workspace` as a real routed page surface
- added `Team` as a real routed page surface
- extended the workspace service layer with company and team view models
- enriched local mock workspace data with stronger feature flags, project-aligned employee records, and deeper access notes
- updated shell navigation and page meta so workspace/business-platform pages now feel like part of the main product shell
- tightened Settings so it now sits inside the new company page family instead of describing missing routes

Recommendations made during the pass:

- keep future workspace/admin maturity on the new workspace service boundary
- deepen Finance and Documents before opening audit/admin work, because those surfaces still lag behind the new company layer
- add route gating and audit-backed permission history after the Team surface, not before it
- migrate Dashboard, Projects, and Project Detail gradually so the app does not stay split between two data-access patterns for too long

Items intentionally deferred:

- audit / admin / feature-control pages
- real route gating and permission enforcement
- invite acceptance and destructive employee lifecycle behavior
- standalone Tasks and deeper Build-specific modules

Blockers / risks:

- Company Workspace and Team are real now, but they are still local-only and mock-backed
- the shell has stronger business-platform depth, but admin maturity and audit visibility are still missing
- Dashboard, Projects, Project Detail, and Clients still read directly from `src/data`

Next recommended order:

1. Deepen Finance into collections / reporting maturity
2. Deepen Documents into finder / preview / required-doc maturity
3. Finish Settings / Company Workspace / Team parity with route gating and richer controls
4. Add audit / admin / feature-control maturity
5. Migrate Dashboard, Projects, and Project Detail onto the service layer as shared-core polish continues

## 2026-03-22 / Backend Foundation Adoption Pass

Milestone worked on:

- first UI adoption of the local backend-ready provider layer

Summary of what was changed:

- added an app-level build data runtime provider and async view hook
- mounted the provider at the root so provider mode is selected once per app session
- updated shell status chips to reflect provider mode and write posture
- moved Finance, Documents, and Settings onto backend-ready services instead of direct page-local data imports
- added loading, locked, empty, and no-results handling around the new async service views
- updated backend architecture and implementation verification docs to reflect the first service-layer adoptions

Recommendations made during the pass:

- continue migrating shared-core parity pages through services rather than adding new direct `src/data` imports
- move the next major rebuilds, especially Finance deepening and Documents deepening, fully onto the new service layer instead of splitting patterns
- use future Company Workspace and Team surfaces as first-class consumers of the workspace and people repositories from day one
- keep the `supabase-draft` provider blocked until a dedicated Build backend project is authorized

Items intentionally deferred:

- Dashboard, Projects, Project Detail, Clients, Schedule, and Vendors still remain on direct mock-data imports for now
- no live Supabase client, auth, storage, migration, or write behavior was enabled
- no route protection or real access-control execution was added

Blockers / risks:

- the app now uses two data access patterns during the transition period, so consistency needs active attention
- the `supabase-draft` mode is still intentionally nonfunctional until a real Build backend exists
- service-layer adoption has started, but shared view-model patterns are not yet used across the whole app

Next recommended order:

1. Deepen Finance on the new service boundary
2. Deepen Documents on the new service boundary
3. Build Company Workspace on the workspace service layer
4. Build Team / access surfaces on the people and workspace service layer
5. Migrate Projects and Dashboard once shared-core business-platform surfaces are stronger

## 2026-03-22 / Roadmap Memory Baseline

Milestone worked on:

- durable roadmap memory setup

Summary of what was changed:

- created `ROADMAP_EXECUTION_LOG.md`
- created `RECOMMENDATION_REGISTER.md`
- seeded both files from the current repo truth baseline so roadmap decisions do not depend on chat memory alone

Recommendations made during the pass:

- keep these two roadmap files updated after every meaningful pass
- log implemented work, recommended work, deferred work, parity drift, and blockers every time
- use `IMPLEMENTATION_STATUS_VERIFICATION.md` as the truth baseline when chat claims and repo reality differ

Items intentionally deferred:

- no product UI or backend changes in this documentation-only pass

Blockers / risks:

- there is no git history available in this workspace to reconstruct every intermediate pass exactly
- some earlier execution history is preserved only through current docs and present code

Next recommended order:

1. Finance V2 shared-core rebuild
2. Documents V2 shared-core rebuild
3. Company Workspace surface
4. Team / access / Settings parity surfaces
5. Audit / admin / feature-control maturity

## 2026-03-22 / Local Backend-Ready Foundation

Milestone worked on:

- local backend-preparation architecture

Summary of what was changed:

- created local backend-ready folders under `src/lib/` for data, repositories, services, providers, and Supabase draft config
- created backend-ready TypeScript domain aggregates for workspace, people/access, clients, projects, finance, documents, tasks, vendors, daily logs, permits, change orders, punch, and closeout readiness
- added repository contracts and service contracts so future pages can read through stable abstractions instead of binding directly to one provider
- added a working local mock provider backed by current repo mock data
- added a blocked `supabase-draft` provider that documents the future swap target without enabling live backend usage
- created backend architecture, schema, storage, and RLS planning docs
- created draft schema and migration planning files under `supabase/schema_draft/` and `supabase/migrations_draft/`
- created `.env.example` with placeholders only

Recommendations made during the pass:

- future page rebuilds should gradually adopt the new service/provider layer instead of importing `src/data` directly
- Finance and Documents are the best next pages to migrate onto the new data abstraction during their parity rebuilds
- keep the Supabase provider blocked until a dedicated Build project is approved
- treat all SQL and storage files in this pass as planning artifacts only

Items intentionally deferred:

- real Supabase client wiring
- real auth
- real storage buckets
- migration execution
- remote writes
- full page-by-page migration to the new abstraction layer

Blockers / risks:

- the current UI still primarily reads from `src/data`, so the new backend-ready layer is present but not yet adopted everywhere
- final schema and RLS details still depend on a dedicated Build project, final auth model, and real workspace setup decisions
- there is still no authorized live backend target for Build

Next recommended order:

1. Rebuild Finance using the new service/provider boundary
2. Rebuild Documents using the new service/provider boundary
3. Add Company Workspace and Team/access surfaces directly on the new workspace/people repos
4. Keep real Supabase hookup blocked until a dedicated Build backend project is authorized

## 2026-03-22 / Clients Shared-Core Parity Pass

Milestone worked on:

- Clients as the first major shared-core parity surface

Summary of what was changed:

- rebuilt `Clients` into a denser control surface with stronger summary stats, filters, search, and operational quick actions
- added local-only action workspaces for client intake, project creation, notes, uploads, and approval requests
- added `/clients/:id` as a dedicated client workspace route
- added lifecycle-ready structure for edit, inactive, archive, follow-up, finance, approvals, notes/history, and documents
- improved empty / no-results / loading / locked / upgrade state coverage within the Clients flow

Recommendations made during the pass:

- keep client lifecycle actions local-only until broader shared-core business-platform surfaces exist
- use the client workspace as the relationship and owner control pattern for future Build shared-core pages
- keep client/property context limited to active construction, rehab, and flip work only

Items intentionally deferred:

- backend-backed edit persistence
- destructive lifecycle behavior
- audit-ready client history
- shared Company Workspace and Team surfaces that should eventually support access-aware client workflows

Blockers / risks:

- Clients is materially stronger, but still below full Volt maturity because audit, team, workspace, and backend-backed lifecycle systems do not exist yet
- Finance and Documents still lag behind, which limits how complete the client workspace can feel

Next recommended order:

1. Finance V2 rebuild
2. Documents V2 rebuild
3. Company Workspace
4. Team / access / Settings parity
5. Audit / admin maturity

## 2026-03-22 / Construction Scope Correction

Milestone worked on:

- product-scope correction and copy alignment

Summary of what was changed:

- corrected docs, shell copy, page copy, and mock data so Build stays scoped to construction and rehab workflows
- removed rental / tenant / rent-ready phrasing from active product copy and sample data
- reinforced that client and site lists exist only to support construction jobs, rehabs, and flips

Recommendations made during the pass:

- keep Build out of landlord, tenant, lease, rent, maintenance-ticket, and rental-operations workflows
- treat any remaining `propertyList` or `propertySummary` fields as jobsite / rehab context only, not property-management logic

Items intentionally deferred:

- no field-model rename pass was done because the wording was corrected without refactoring the whole mock-data layer

Blockers / risks:

- legacy field names like `propertyList` and `propertySummary` still exist in the mock model, so future work should keep their meaning construction-scoped

Next recommended order:

1. Continue shared-core parity work without introducing property-management workflows
2. Review new pages and modules for scope drift during every future pass

## 2026-03-22 / Shared-Core Sprint 1 Recovery

Milestone worked on:

- shared shell, page-kit, and primary operations surfaces

Summary of what was changed:

- rebuilt the shared shell with grouped navigation, denser layout rhythm, and a stronger product-shell feel
- introduced shared page-kit patterns for hero sections, stat strips, section blocks, action bars, quick-action tiles, and state panels
- upgraded Dashboard, Projects, and Project Detail toward a stronger Volt-like operational structure
- tightened spacing, card density, hierarchy, and surface rhythm across the key pages touched in Sprint 1

Recommendations made during the pass:

- propagate the shared page-kit and operational density standards across all remaining partial pages
- keep quick actions workflow-shaped rather than filler navigation
- preserve Volt’s shared-core product feel instead of introducing a new visual language

Items intentionally deferred:

- Finance V2
- Documents V2
- Company Workspace
- Team / access / Settings parity surfaces
- audit / admin / feature-control maturity

Blockers / risks:

- untouched pages still read as scaffold surfaces next to the stronger shell and primary operations pages
- shell and page-kit foundations are stronger, but they are still not at full Volt parity

Next recommended order:

1. Finish shared-core polish still missing from Sprint 1
2. Rebuild Clients
3. Rebuild Finance
4. Rebuild Documents
5. Add workspace / team / admin maturity later

## 2026-03-22 / Audit And Truth Baseline

Milestone worked on:

- repo audit, parity analysis, and durable truth baseline

Summary of what was changed:

- created the initial audit and planning docs:
- `AUDIT_CURRENT_STATE.md`
- `VOLT_PARITY_MATRIX.md`
- `UI_STYLE_GAP_REPORT.md`
- `BUILD_CATCHUP_PLAN.md`
- `BUILD_BACKEND_ISOLATION_NOTE.md`
- created the governing truth docs:
- `MASTER_REQUIREMENTS_LEDGER.md`
- `IMPLEMENTATION_STATUS_VERIFICATION.md`
- verified that repo reality overrides prior unverified chat claims

Recommendations made during the pass:

- treat Volt as the shared-core UI and maturity benchmark
- finish shared-core parity before deeper Build-only GC module expansion
- keep all work local-only until Build receives a dedicated backend target

Items intentionally deferred:

- all deeper implementation work pending audit and parity sequencing

Blockers / risks:

- no authorized backend target exists
- several shared-core business-platform surfaces are entirely missing
- Tasks V2 was claimed in chat memory but not verified as a standalone route in repo reality

Next recommended order:

1. Shared shell and page-kit recovery
2. Dashboard, Projects, and Project Detail maturity
3. Clients, Finance, and Documents shared-core parity
4. Company Workspace, Team/access, and audit/admin maturity
5. Build-specific modules only after shared-core parity is in place

## 2026-03-24 / Project Type + Financial Mode Architecture

Milestone worked on:

- project architecture update for contractor, flipper, investor, and internal rehab financial models

Summary of what was changed:

- separated `projectType` from `financialMode` in the shared project model instead of treating them as the same concept
- added explicit financial modes:
- `Revenue Project`
- `Budget-Only Project`
- `Hybrid Project`
- extended project and preconstruction records with budget-only and hybrid financial fields such as:
- `projectBudget`
- `budgetTarget`
- `totalInvested`
- `purchasePrice`
- `holdingCostBudget`
- `holdingCostActual`
- `estimatedSalePrice`
- `projectedNetProfit`
- updated mock project and preconstruction data so revenue, budget-only, and hybrid examples all exist in repo reality
- added shared financial-mode helpers so Dashboard, Projects, Project Detail, Finance, queue rows, budget breakdowns, and preconstruction surfaces can switch labels and calculations cleanly
- updated the preconstruction project-start flow so project type and financial mode are chosen explicitly and the right revenue or budget fields show conditionally
- updated core shared surfaces so budget-only projects no longer force contractor billing language in the most visible project and queue summaries

Recommendations made during the pass:

- keep future project-start, edit, and reporting work keyed off the explicit `financialMode` field rather than page-local label swaps
- keep revenue-side collections and invoice logic available only where revenue tracking is actually supported
- deepen investor and flipper workflows later on top of this architecture instead of introducing a second project model

Items intentionally deferred:

- live project creation writes
- live edit persistence for project type / financial mode changes
- investor-specific resale, draw, and exit reporting
- backend-backed reporting, exports, and audit retention

Blockers / risks:

- budget-only and hybrid support is now architected cleanly, but deeper investor reporting and acquisition / disposition workflows are still missing
- some lower-frequency finance and document surfaces still remain more revenue-oriented than the strongest shared project pages

Next recommended order:

1. Add crew time / labor-cost capture on top of the new financial-mode-aware project model
2. Add RFI / submittal workflow
3. Deepen investor / flipper reporting only after live backend testing is available
4. Keep bundle cleanup visible because the main chunk-size warning has returned

## 2026-03-24 / Modular Budget-Only + Flip Layer

Milestone worked on:

- second-stage modular financial architecture for budget-only, flip-style, internal rehab, and personal-renovation projects

Summary of what was changed:

- extended the shared project finance model with modular sections for:
- `Acquisition / Purchase`
- `Rehab Budget`
- `Actual Spend`
- `Carrying Costs`
- `Sale / Disposition`
- `Project Outcome`
- added shared helpers that decide which financial modules belong on a project from `projectType` and `financialMode`
- extended mock project and preconstruction records with acquisition, carrying, contingency, due-diligence, disposition, and projected-outcome data
- updated preconstruction action flows so budget-only and hybrid project starts can stage acquisition, carrying, sale-target, and outcome assumptions before a live project exists
- updated `Project Detail` so budget-driven projects now surface acquisition, carrying-cost, and disposition / outcome cards without forcing invoice-first language
- updated `Finance` so selected-job drilldowns and project rows now surface acquisition, carry, sale-target, and projected-outcome posture for budget-only and hybrid jobs instead of pretending every project is mainly an AR workflow
- kept revenue-style contractor jobs intact so contract value, invoices, payments, receivables, and margin still behave correctly where they belong

Recommendations made during the pass:

- keep future flip / personal-renovation work keyed off the shared module helpers instead of page-local conditional sprawl
- add deeper acquisition timelines, disposition reporting, and actual exit analysis only after live backend testing exists
- keep bundle cleanup visible because the added project-finance depth pushed the main bundle higher again

Items intentionally deferred:

- live acquisition, disposition, or outcome writes
- investor-specific resale packet exports
- deeper disposition reporting and actual exit analysis
- backend-backed audit history, uploads, and live persistence

Blockers / risks:

- modular budget-only support is now visible in the shared project shell, but lower-frequency finance and closeout surfaces still need a deeper investor-style reporting pass later
- the main JS bundle is now `523.37 kB`, so the Vite chunk-size warning remains active

Next recommended order:

1. Add crew time / labor-cost capture on top of the new budget-only / hybrid financial modules
2. Add RFI / submittal workflow
3. Deepen disposition / outcome reporting after live backend testing is available
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-24 / Navigation + Projects Workbench Pass

Milestone worked on:

- tighter project-centered shell architecture and stronger `Projects` workbench posture

Summary of what was changed:

- reduced the left-rail top-level architecture from many peer destinations to broader work areas:
- `Dashboard`
- `Projects`
- `Operations`
- `Financials`
- `Documents`
- `People`
- `Workspace`
- kept support/admin items low in the rail:
- `Learning Center`
- `Settings`
- `Platform Admin`
- `Sign Out`
- moved detailed destinations out of the global rail and into contextual subnav groups so operations, financials, people, and workspace routes feel like linked work areas instead of competing top-level product centers
- updated shell page-meta posture so route families now read as `Projects`, `Operations`, `Financials`, `Documents`, `People`, and `Workspace`
- changed the shell `New` action into `New Project` and routed it into preconstruction so project creation stays centered on the Projects architecture
- strengthened the `Projects` page as the main workbench after Dashboard with clearer project-linked routes into operations, financials, documents, people, and workspace tools from the selected project

Recommendations made during the pass:

- keep the rail reserved for broad destinations only and continue pushing detailed routes into contextual subnav
- keep using `Projects` as the default return point for project-linked modules so the app feels anchored to the workbench instead of a flat module list
- keep watching bundle growth because shell and project workbench depth continue to push the main chunk up

Items intentionally deferred:

- archive / completed-project readiness inside the Projects area
- deeper project drawer behavior on the queue
- broader shell polish for ultra-narrow widths

Blockers / risks:

- the navigation architecture is materially stronger, but some lower-frequency pages still need a second rhythm pass to fully match the new grouped shell
- the main JS bundle is now `523.37 kB`, so the Vite chunk-size warning remains active

Next recommended order:

1. Keep tightening `Projects` and `Project Detail` together so the queue-to-workspace flow keeps getting stronger
2. Add crew time / labor-cost capture on top of the stronger project-centered architecture
3. Add RFI / submittal workflow
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-24 / Projects ↔ Project Detail Connected Workbench

Milestone worked on:

- strengthen the connection between `/projects` and `/projects/:id` so they behave like one continuous operating workflow

Summary of what was changed:

- added shared project-workbench helpers so queue next-action logic and archive-readiness logic live in one place instead of being scattered across page-local conditionals
- upgraded project-detail routing so project links can carry:
- queue view
- queue filter
- queue sort
- queue money mode
- queue phase
- opening intent
- updated the `Projects` workbench so every meaningful project handoff now preserves queue context into Project Detail:
- primary queue rows
- spotlight rows
- board cards
- timeline rows
- financial-watch rows
- schedule handoffs
- change-order handoffs
- closeout/archive handoffs
- strengthened `Projects` spotlight continuity by using the shared next-action helper for the main next-move row instead of a looser task-only assumption
- added `Completed / Archive readiness` inside `Projects` so closeout review stays in the main workbench instead of becoming another peer destination
- updated `Project Detail` so it now:
- understands when it was opened from the `Projects` workbench
- preserves a smart return path back to the same queue posture
- shows the incoming queue context near the top of the workspace
- exposes a shared `Continue Next Move` action
- keeps project type and financial mode visible in the briefing grid
- kept the accepted revenue / budget-only / hybrid architecture intact and did not expand unrelated side surfaces in this pass

Recommendations made during the pass:

- keep `Projects` and `Project Detail` evolving together so queue state, next action, and project-lane continuity remain one system
- keep archive/completed-project readiness inside `Projects` rather than creating another top-level destination
- keep bundle cleanup visible, because the connected-workbench pass improved workflow continuity but did not solve chunk-size pressure

Items intentionally deferred:

- deeper queue drawers or row-level edit flows inside `Projects`
- longer-tail project-linked route handoff cleanup on lower-frequency pages
- live persistence, live task mutation, or backend-backed project history

Blockers / risks:

- the Projects ↔ Project Detail flow is materially stronger, but some deeper project-lane execution still remains metadata-first rather than fully interactive
- the main JS bundle is now `527.36 kB`, so the Vite chunk-size warning remains active

Next recommended order:

1. Keep tightening `Projects` and `Project Detail` together so queue state, next action, and closeout/archive posture feel even more continuous
2. Add deeper queue drawer or expanded-row behavior inside `Projects` once the connected workbench rhythm is stable
3. Add crew time / labor-cost capture on top of the stronger project-centered architecture
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-24 / Projects Queue Preview Deepening

Milestone worked on:

- deepen queue behavior inside `Projects` without adding a new module or breaking the connected workbench flow

Summary of what was changed:

- added a shareable selected-project preview state to `Projects` through the queue URL
- the spotlight rail, workbench cards, and archive-readiness lane now follow the selected project instead of always defaulting to the first visible row
- added a compact `Queue Preview` selector inside the primary queue so operators can keep one job in focus without leaving the list
- queue rows now visibly emphasize the selected project
- board cards now support quick preview selection without leaving the board view

Recommendations made during the pass:

- keep extending queue preview and row expansion inside `Projects` before starting another unrelated side-depth pass
- keep the preview state shareable and URL-driven so it stays consistent with the broader project workbench architecture

Items intentionally deferred:

- full drawer-style expanded queue rows
- inline queue editing or mutation actions
- lower-frequency preview selection on every project-linked global surface

Blockers / risks:

- queue preview is meaningfully better, but the next maturity step is still a richer expanded-row or drawer pattern
- the main JS bundle remains `527.36 kB`, so chunk cleanup is still a real follow-up need

Next recommended order:

1. Add deeper queue drawer or expanded-row behavior inside `Projects`
2. Keep tightening `Project Detail` lane execution after the stronger workbench handoff
3. Add crew time / labor-cost capture on top of the stronger project-centered architecture
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-24 / Projects Queue Drawer Workbench

Milestone worked on:

- add a deeper in-place mini workspace inside `Projects` so operators can keep working from the queue before opening full project detail

Summary of what was changed:

- added a URL-aware `drawer` state to the Projects workbench
- built a `Queue Drawer` mini workspace around the selected project using the shared `PageWorkspaceStage` pattern
- the drawer now supports focused views for:
- `Summary`
- `Operations`
- `Financials`
- `Records`
- `Closeout`
- the drawer reuses the selected project, next-action helper, archive-readiness summary, and existing project-lane routing instead of creating a second project model
- board preview selection now reopens the mini workspace when needed so the queue and board views both feed the same selected-project workbench

Recommendations made during the pass:

- keep deepening the Projects workbench before opening another major module
- use the queue drawer as the staging area for future expanded-row behavior instead of inventing a separate preview system

Items intentionally deferred:

- full row-by-row inline expansion directly under each queue row
- inline queue mutation actions
- cross-page drawer reuse beyond the Projects workbench

Blockers / risks:

- the queue drawer is materially stronger, but inline execution is still read-and-route first rather than true mutation
- the main JS bundle remains `527.36 kB`, so chunk cleanup is still a real follow-up need

Next recommended order:

1. Add deeper expanded-row behavior directly under the selected queue row
2. Keep tightening Project Detail lane execution after the stronger queue drawer handoff
3. Add crew time / labor-cost capture on top of the stronger project-centered architecture
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-24 / Navigation + Projects Workbench Tightening

Milestone worked on:

- tighten the global navigation further and make `Projects` feel more clearly like the center of the system

Summary of what was changed:

- reduced the left rail to the seven true work areas only:
- `Dashboard`
- `Projects`
- `Operations`
- `Financials`
- `Documents`
- `People`
- `Workspace`
- moved `Settings` and `Platform Admin` out of the global rail and into `Workspace` contextual navigation so they stop competing with the main workbench
- kept `Learning Center` and `Sign Out` low-visibility in a utility section instead of treating them like peer workflow destinations
- updated shell routing so `Settings` and `Admin` now activate the broader `Workspace` area rather than reading like separate product centers
- added a real `Active Projects` entry point inside the `Projects` contextual subnav
- updated the `Projects` page so queue state is URL-driven for:
- `view`
- `filter`
- `sort`
- `moneyMode`
- `phase`
- added a dedicated money-mode filter row in `Projects` so the accepted revenue / budget-only / hybrid architecture now strengthens the main workbench instead of living only in side surfaces
- updated queue summaries, focus cards, phase-lane summaries, and financial-watch posture in `Projects` so revenue, budget-only, and hybrid mixes are visible directly in the project-centered workbench
- kept the recent finance-mode architecture intact and did not expand unrelated side modules in this pass

Recommendations made during the pass:

- keep the rail reserved for broad work areas only and continue pushing lower-level destinations into contextual subnav or utility slots
- keep `Projects` as the main return point for most project-linked global pages
- keep using URL-driven queue state on `Projects` so project workbench entry points like `Active Projects` remain shareable and predictable
- keep bundle cleanup visible because the main chunk increased slightly again

Items intentionally deferred:

- archive / completed-project readiness inside `Projects`
- deeper project queue drawers and row-level edit behavior
- broader shell polish for the tightest mobile widths
- any backend wiring or live persistence

Blockers / risks:

- navigation is cleaner and more project-centered now, but some lower-frequency pages still need a second rhythm pass to fully match the tighter architecture
- the main JS bundle is now `525.29 kB`, so the Vite chunk-size warning remains active

Next recommended order:

1. Keep tightening `Projects` and `Project Detail` together so queue state, spotlight routing, and the project workspace stay even more connected
2. Add archive / completed-project readiness inside the `Projects` area instead of creating another peer destination
3. Add crew time / labor-cost capture on top of the stronger project-centered architecture
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-24 / Projects Inline Expansion + Return-Path Continuity

Milestone worked on:

- deepen the main `Projects` workbench so queue preview, inline expansion, and `Project Detail` round-trip more like one continuous operating surface

Summary of what was changed:

- converted the separate queue drawer stage into inline expanded-row behavior directly under the selected queue row in `Projects`
- kept the expanded-row mini workspace on the same shared `Summary / Operations / Financials / Records / Closeout` structure so the selected project can be worked in-place before opening full detail
- preserved selected-project state in the `Projects` URL with `project` and `drawer`, then extended project-detail routing so the return path now restores:
- queue filters
- sort
- money mode
- phase
- selected project preview
- inline expanded-row state when it was open on the originating project
- updated `Project Detail` so the workbench-origin state now explains whether returning will restore the selected queue project only or reopen the same expanded-row mini workspace

Recommendations made during the pass:

- keep using shared routing context instead of page-local state to preserve workbench continuity
- keep deepening `Projects` before opening another unrelated top-level feature wave
- use the inline expanded row as the staging ground for future row-level actions instead of inventing another preview system

Items intentionally deferred:

- true inline mutation actions inside the expanded row
- direct preview triggers embedded into the shared `ProjectQueueRow` primitive
- broader reuse of expanded-row behavior outside the `Projects` workbench

Blockers / risks:

- the connected workbench is materially stronger now, but row-level execution is still read-and-route first rather than live mutation
- the main JS bundle increased slightly again to `527.68 kB`, so chunk cleanup remains active follow-up work

Next recommended order:

1. Add direct preview/open controls into the shared project-row family without weakening row density or click behavior
2. Keep tightening `Projects` and `Project Detail` together so richer lane execution lands after the stronger row handoff
3. Add crew time / labor-cost capture on top of the stronger project-centered architecture
4. Revisit chunk cleanup because the main bundle remains over Vite's warning threshold

## 2026-03-25 / Safe Supabase Project Read Scaffold

Milestone worked on:

- prepare the first backend-ready live-read swap for `Projects` and `Project Detail` without activating the real backend or changing the current local-only runtime rule

Summary of what was changed:

- kept `VITE_BUILD_DATA_PROVIDER=mock` as the only active runtime path
- added a dedicated project-only Supabase draft plan at `src/lib/supabase/projectDraftPlan.ts` covering:
- `/projects`
- `/projects/:id`
- `projects.listProjects`
- `projects.getProjectById`
- documented the draft table/query scope for the first safe swap:
- `projects`
- `clients`
- `project_finance_snapshots`
- `budget_line_items`
- `project_phases`
- `project_team_assignments`
- plus the wider Project Detail follow-through tables staged for later detail reads
- added `src/lib/supabase/projectDraftMapping.ts` as a future row-mapping scaffold so project type, financial mode, owner type, queue metrics, and budget-only/hybrid posture can be normalized in one place once live reads are actually allowed
- replaced the generic blocked project repository inside `supabase-draft` with a project-specific blocked repository that now throws route-aware, operation-aware scaffold messaging instead of a generic hard-stop
- updated provider-detail presentation so if `supabase-draft` is intentionally enabled later, the shell and page provider notes will describe the project-read scaffold more clearly

Recommendations made during the pass:

- keep the first future live swap limited to `Projects` and `Project Detail` before touching lower-frequency modules
- keep the project mapper scaffold separate from the active runtime path so backend preparation does not keep bloating the main app shell
- keep all writes, auth, storage, invites, exports, and uploads blocked until the Build backend rule is intentionally changed

Items intentionally deferred:

- actual live Supabase reads
- any provider-mode flip away from `mock`
- finance/doc/task/vendor repository live-read work
- write execution, auth, storage, migrations, or uploads

Blockers / risks:

- the repo now has a cleaner first-swap scaffold, but the hard rule still forbids actually connecting Build to the real Supabase project
- the main JS bundle increased to `530.97 kB`, so Vite's chunk-size warning remains active and slightly worse than the previous pass

Next recommended order:

1. Keep Build on `mock` until live backend activation is explicitly authorized for this repo
2. When that rule changes, implement real read-only `projects.listProjects` and `projects.getProjectById` behind the new draft plan first
3. Keep the remaining repository groups blocked until the project-first read swap is proven stable
4. Revisit chunk cleanup because the scaffold pass raised the main bundle slightly again

## 2026-03-25 / Shared Project Row Actions

Milestone worked on:

- strengthen the project-centered workbench by moving preview/open controls into the shared project row family instead of keeping them as page-specific queue workarounds

Summary of what was changed:

- extended `PageDataRow` so rows can expose a separate compact action lane without breaking row-level drill-through
- extended `ProjectQueueRow` to consume that shared action lane
- moved `Projects` queue preview / expanded-row / open-workspace controls into each shared project row instead of relying on the queue preview card for all interaction
- simplified the `Projects` queue preview card so it now supports the selected project without repeating the same row controls
- added matching quick lane actions to the Dashboard active-project watchlist through the same `ProjectQueueRow` family so the queue pattern does not drift between Dashboard and Projects

Recommendations made during the pass:

- keep row-level workbench actions in the shared row family rather than rebuilding them in page-local cards
- keep `Projects` as the richer in-place workbench while Dashboard uses the same row language for lighter handoff
- keep watching chunk hygiene, but prefer small shared-pattern improvements over larger page-only rewrites

Items intentionally deferred:

- row-level mutation/edit flows
- drag/drop queue behavior
- broader adoption of row-action lanes across every non-project list surface

Blockers / risks:

- the shared row family is more capable now, but deeper inline execution is still read-and-route first
- main bundle pressure remains active even though this pass did not increase the main JS chunk beyond the prior `530.97 kB`

Next recommended order:

1. Keep tightening `Projects` and `Project Detail` together so stronger row actions land in richer project-lane execution
2. Add the next project-row-family refinements only where they reduce page-specific queue logic
3. Keep chunk cleanup visible because the main bundle is still above Vite's warning threshold

## 2026-03-25 / Queue Search Continuity

Milestone worked on:

- close the remaining queue-to-detail continuity gap where `Projects` search narrowed the queue locally, but `Project Detail` return paths did not preserve that narrowed workbench state

Summary of what was changed:

- added `queueQuery` to the shared `ProjectWorkbenchContext` in `src/utils/projectDetailRouting.ts`
- updated project-detail path building and return-path rebuilding so `Projects` search state now survives:
- row drill-through
- spotlight handoff
- next-action handoff
- expanded-row workbench return
- updated `Projects` so the queue search input now syncs with the URL through `query`
- updated `Project Detail` workbench-origin messaging so the operator can see when the current project was opened from a narrowed search result set

Recommendations made during the pass:

- keep queue state shareable whenever it materially changes what the operator sees
- keep workbench continuity focused on `Projects` and `Project Detail` instead of pushing more logic into unrelated global pages
- keep bundle cleanup visible because even small continuity passes are now pushing the main chunk up incrementally

Items intentionally deferred:

- preserving queue result counts in the workbench context
- broader queue-context carryover for lower-frequency project-linked routes outside the main Projects ↔ Project Detail loop
- live persistence of saved views or queue layouts

Blockers / risks:

- queue continuity is materially stronger now, but the main bundle rose slightly again to `531.17 kB`
- chunk cleanup is still active follow-up work because the build passes but the warning threshold remains exceeded

Next recommended order:

1. Keep tightening `Projects` and `Project Detail` together around richer lane execution after the handoff lands
2. Extend workbench context only where it clearly preserves real operating intent
3. Revisit chunk cleanup because connected-workbench passes are still nudging the main bundle upward

## 2026-03-25 / RFI / Submittal Workflow

Milestone worked on:

- add the next Build-specific project-controls module without drifting away from the project-centered architecture or undoing the accepted financial-mode work

Summary of what was changed:

- added a route-split local-only `RFI / Submittals` workspace at `/rfi-submittals`
- added backend-ready domain types, repository contracts, service contracts, mock records, provider filtering, and local workspace aggregation for RFIs and submittals
- added a dedicated action workspace plus detail panel for:
- staging RFIs
- staging submittals
- requesting responses
- recording review outcomes
- linking clarification work back into cost / scope watch
- wired the new module into `Operations` shell navigation, workspace feature flags, route-access drafts, and relevant local feature scopes
- kept the module project-linked first through:
- `?project=` scoped viewing
- drill-through back to `Project Detail`
- linked handoff into `Documents`, `Communications`, and `Vendors`
- clarification/workflow path routing that prefers project lanes over detached global review

Recommendations made during the pass:

- keep clarification and approval loops project-linked first instead of letting them become a detached admin inbox
- keep future RFI/submittal depth centered on packet posture, response timing, and downstream project follow-through before adding live delivery
- keep bundle cleanup visible because provider/service growth is now pushing the main chunk materially higher even when the page itself is route-split

Items intentionally deferred:

- live submission writes
- uploads and packet-file execution
- outbound response delivery
- remote approvals and comment threading
- backend-backed audit retention for clarification history

Blockers / risks:

- the new route is code-split cleanly, but the main JS bundle still climbed to `568.10 kB`
- Vite chunk-size warnings remain active, so Build-specific depth now needs to be paired with real bundle cleanup work

Next recommended order:

1. Build investor exit / disposition reporting on top of the accepted budget-only / hybrid architecture
2. Build offline-friendly field capture and photo-markup posture after the field layer is steadier
3. Revisit bundle cleanup because the shared runtime is now carrying too much weight even with route-based splitting in place

## 2026-03-25 / Project Outcomes + Field Capture + Bundle Cleanup

Milestone worked on:

- finish the next Build-specific project-linked modules while also cleaning up the runtime path so the app can keep growing without leaving the main startup bundle overweight

Summary of what was changed:

- added a route-split local-only `Project Outcomes` workspace at `/project-outcomes`
- added a route-split local-only `Field Capture` workspace at `/field-capture`
- finished the missing UI layer for the already-started backend-ready scaffolding:
- project outcome action workspace
- project outcome detail panel
- field capture action workspace
- field capture detail panel
- wired both modules into `App.tsx` lazy routes and the shell contextual navigation
- added shell metadata and project-centered return posture so the modules feel like linked financial and operations lanes instead of peer product centers
- updated workspace feature flags, access-policy drafts, route-access drafts, activity drafts, and storage-bucket linkage for:
- `project-outcomes`
- `field-capture`
- kept the accepted financial-mode architecture intact:
- budget-only projects still avoid billing-first language
- hybrid projects still support both budget and revenue posture
- no revenue-project behavior was removed or downgraded
- moved the heavy provider creation path out of the synchronous startup flow by loading `createBuildDataProvider` asynchronously inside `BuildDataRuntimeProvider`
- added a lighter manual chunk strategy in `vite.config.ts` for:
- `react-vendor`
- `router`
- `data-runtime`
- avoided the first over-split attempt that caused circular-chunk warnings
- reduced the startup entry back below the old Vite warning threshold while keeping the heavy local provider/service layer in a separate chunk

Recommendations made during the pass:

- keep new Build-specific modules route-split and project-linked instead of bolting them into the shell as new top-level product centers
- keep the budget-only / hybrid outcome layer modular so future investor and rehab depth can grow without contaminating revenue-job workflows
- keep the next bundle cleanup focused on the shared `data-runtime` chunk rather than re-fragmenting page chunks too aggressively

Items intentionally deferred:

- live sale / disposition writes
- investor export packs
- live mobile sync and uploads for field capture
- remote proof retention and audit-backed sync history
- acquisition timeline depth beyond the current shared outcome posture

Blockers / risks:

- the build warning about the main bundle being over `500 kB` is now resolved, but the shared `data-runtime` chunk is still large at `396.56 kB`
- Vite's CJS Node API deprecation warning still remains
- real mobile/offline behavior is still intentionally mocked until Build has its own backend and storage

Next recommended order:

1. Start trimming the shared `data-runtime` chunk by separating large mock data or service-only helpers where it removes startup weight cleanly
2. Return to the next highest-value cross-surface maturity pass instead of adding another brand-new module immediately
3. Keep any future live-backend swap limited to `Projects` / `Project Detail` first even though the new modules are now scaffolded cleanly

## 2026-03-25 / Platform Shell + Runtime Split Refinement

Milestone worked on:

- tighten the shared platform layer again instead of opening another isolated feature surface

Summary of what was changed:

- refined the shell header with a real utility menu so profile, workspace-support actions, and provider posture now live in one shared shell treatment
- replaced the verbose page-meta runtime line with compact provider / write-status chips plus a shorter detail note
- kept the page-level context actions intact while reducing header chrome weight on narrow screens
- converted `createBuildDataProvider` into a true async factory so provider-mode imports no longer flow through a synchronous wrapper
- split the shared runtime more intentionally in `vite.config.ts`:
- `provider-runtime` `78.86 kB`
- `mock-drafts` `108.99 kB`
- `data-runtime` `208.26 kB`
- kept the backend rules unchanged:
- mock remains the default runtime
- no real Supabase activation
- no writes, uploads, migrations, or auth execution

Recommendations made during the pass:

- keep the utility menu as the shared shell home for provider posture and support actions instead of repeating verbose runtime copy in page chrome
- keep the next mobile shell pass focused on ultra-narrow edge cases now that the basic overflow pressure is lower
- keep future bundle cleanup focused on the now-visible provider/mock/service hotspots instead of re-fragmenting route chunks too aggressively

Items intentionally deferred:

- deeper account/auth behavior behind the utility menu
- live profile and sign-out execution
- route-level prefetch strategy for heavy project-linked surfaces

Blockers / risks:

- the old over-500 kB main-entry warning remains resolved, but the shared runtime still has meaningful weight across `provider-runtime`, `mock-drafts`, and `data-runtime`
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep trimming shared runtime weight by separating any remaining large mock payloads or service-only helpers only where it removes startup/runtime drag cleanly.
2. Finish the second mobile shell pass on the narrowest widths now that the utility menu and compact page-meta status treatment are in place.
3. Start validating the newer Build-specific layers with live read-only data beginning at `Projects` / `Project Detail` once backend rules are explicitly relaxed.

## 2026-03-26 / Ultra-Narrow Mobile Shell + Workbench URL Sync Stabilization

Milestone worked on:

- finish the narrowest-width shell pass and remove the remaining mobile workbench route-state loops before moving on to another platform wave

Summary of what was changed:

- tightened the ultra-narrow shell so the top bar stays compact on phone widths:
- workspace identity now stays full-width
- `New Project` compresses to an icon-scale utility action on the smallest widths
- profile utility stays compact instead of turning into a full-width chip row
- kept the utility menu anchored as a light overlay instead of forcing a full-width static panel on phone widths
- added shared min-width / grid-track safeguards to the page shell and common content containers so the phone layout no longer expands to content width
- removed the recurring `Maximum update depth exceeded` loop from `Projects` by simplifying the workbench route-state sync to initialize from URL on mount and write back one way from local control state
- removed the same route-state loop from `Project Detail` by stabilizing the tab-sync effect against the serialized query string instead of the mutable `searchParams` object
- validated on 390px mobile checks that:
- `Projects` loads without the prior React depth warnings
- `Project Detail` loads without the same depth warnings
- shell/page containers now stay inside viewport width on the tested narrow layout

Recommendations made during the pass:

- keep shell-level mobile fixes shared and CSS-driven instead of adding page-specific phone overrides
- keep project workbench state URL-aware, but avoid two-way route-state mirroring effects when route remount already restores the correct local state
- keep the next platform wave focused on live-data validation or runtime trimming rather than reopening shell chrome unless another real regression shows up

Items intentionally deferred:

- route-by-route micro-polish for lower-frequency pages beyond the shared shell fix
- deeper mobile tuning for long horizontal tab strips beyond their current intentional scroll behavior
- live backend activation or write-path work

Blockers / risks:

- React Router future-flag warnings still appear in dev
- Vite's CJS Node API deprecation warning still remains
- the shared runtime is healthier, but `data-runtime` remains the next meaningful weight hotspot

Next recommended order:

1. Start read-only live-data validation with `Projects` and `Project Detail` once backend rules are explicitly relaxed.
2. Keep trimming shared runtime weight, especially `data-runtime`, without re-bloating the shell.
3. Return to the next highest-value cross-surface quality pass instead of reopening another Projects-only wave immediately.

## 2026-03-27 / Shared System Quality Pass: Plan Trust, Field Mode, Upload Recovery, and Help

Milestone worked on:

- mirror the most important recent Volt-quality shared-system improvements into Build without undoing the accepted budget-only / hybrid financial architecture

Summary of what was changed:

- centralized Build plan logic in `src/config/buildPlans.ts`, so Starter / Pro / Enterprise are now modeled as self-serve while Custom remains managed-only
- extended the local backend-ready workspace boundary with a billing snapshot and surfaced that shared plan posture in:
- `Company Workspace`
- `Settings`
- new app routes for `Pricing` and `Get Started`
- rebuilt `Learning Center` into a compact, searchable, plan-aware, field-mode-aware help surface instead of a thin static page
- added shared field compact-mode architecture:
- new `BuildFieldModeContext`
- shell-level field-mode controls in the utility menu
- centralized rail / subnav hiding for finance- and admin-heavier surfaces
- dashboard, projects, project detail, and learning center now react to field mode instead of always showing the full office posture
- added a shared estimate-to-invoice handoff card so preconstruction no longer drops users into billing with no next-step cue
- added action-time lazy loading for heavier workspaces and detail panels in preconstruction, finance, documents, field capture, and settings
- added a local-only upload reliability stack for documents, field capture, and finance receipts:
- image-only optimization before upload
- staged status progression
- retry / waiting / interrupted recovery
- offline-aware waiting
- beforeunload protection
- persistent interrupted-upload recovery across reload
- interrupted summary and last recovery note
- completed the unfinished dashboard field-mode branch and fixed the compile-breaking JSX branch left in progress during the earlier pass
- patched the Supabase draft project mapper to match the newer project aggregate shape without enabling any live backend reads

Recommendations made during the pass:

- keep plan definitions and self-serve / managed distinctions centralized instead of scattering plan assumptions through workspace, pricing, and signup copy
- keep field-mode visibility controlled from shared shell/context helpers rather than per-page ad hoc hiding
- keep upload reliability shared and local-only until the Build backend rules are explicitly relaxed
- keep action-time lazy loading targeted at heavy editors / preview workspaces instead of wrapping already-small route files

Items intentionally deferred:

- full field-mode treatment across every lower-frequency field-facing module
- real upload execution, storage wiring, and backend-backed recovery
- live billing / checkout execution
- live Supabase reads despite the new draft-read scaffolding

Blockers / risks:

- `data-runtime` remains the next meaningful shared-weight hotspot
- Vite's CJS Node API deprecation warning still remains
- field mode is materially stronger on the shell, dashboard, projects, project detail, and learning center, but it is still not complete app-wide

Next recommended order:

1. Extend field compact-mode behavior through the remaining field-facing routed modules so `Logs`, `Permits`, `Documents`, `Field Capture`, and `Crew Time` feel equally intentional.
2. Start read-only live-data validation with `Projects` and `Project Detail` once backend rules are explicitly relaxed.
3. Keep trimming shared runtime weight, especially `data-runtime`, while the shared-system surface area grows.

## 2026-03-27 / Field Compact Mode Expansion Across Remaining Field-Facing Routes

Milestone worked on:

- extend the shared field compact-mode architecture through the main remaining field-facing routed modules without adding backend work or creating page-specific one-off design branches

Summary of what was changed:

- `Logs` now respects shared field mode with a more execution-first journal posture:
- field-facing hero copy
- a tighter action set centered on new logs, blockers, inspections, photo proof, and owner updates
- a simplified view-mode set that drops the denser phase grouping in field mode
- `Permits` now respects shared field mode with a stronger inspection-first posture:
- scheduled inspections, results, corrections, and final approval become the primary actions
- permit-stage / broader office compliance posture no longer dominates the route in field mode
- the grouped `By Project` permit view is intentionally suppressed in field mode to keep the route focused on next inspection movement
- `Documents` now has the strongest office-vs-field split:
- field mode swaps in proof-first hero actions and stats
- cost-doc posture is no longer treated as a primary field lane
- governance defaults, share investigations, permission/audit posture, and storage-planning sections are hidden in field mode so the route behaves like a field proof hub instead of an office governance console
- `Crew Time` now respects shared field mode with an execution-first branch:
- field users see hours, overtime, field crew coverage, and office-review counts instead of labor-cost-first posture
- finance actions and cost-watch-heavy filters/views are suppressed in field mode
- row-level actions now stay project-first without leaking the heavier finance route by default
- `Field Capture` already had the right execution-first posture, but now it also reflects shared field-mode messaging so it feels like part of the same field-mode system instead of an isolated module
- all of the above stayed inside the current provider / repository / service boundary with no backend activation, no Supabase reads/writes, and no Volt reuse

Recommendations made during the pass:

- keep field compact mode centralized in shared context and shell rules, then let routes branch from that shared state instead of layering new permissions logic into each page
- use field mode mostly to reduce office-first emphasis, not to create a separate product or separate route tree
- keep the strongest office-vs-field split on document, finance-adjacent, and labor-adjacent routes where mixed posture creates the most confusion

Items intentionally deferred:

- a broader field-mode pass on lower-frequency operational routes like `Schedule`, `Tasks`, `RFI / Submittals`, and any later admin-adjacent execution surfaces
- live call/SMS/contact execution, since that still depends on a dedicated Build backend and explicit product decisions
- any backend activation, storage execution, or auth-aware field permissions

Blockers / risks:

- the named field-facing routes are materially more consistent now, but field compact mode is still not literally complete on every route in the app
- Vite's CJS Node API deprecation warning still remains
- `data-runtime` is still the next meaningful shared-weight hotspot even though startup stays healthy

Next recommended order:

1. Start read-only live-data validation with `Projects` and `Project Detail` once backend rules are explicitly relaxed.
2. Keep trimming shared runtime weight, especially `data-runtime`, while the shared-system surface area grows.
3. Extend field compact mode only where lower-frequency operational routes still feel too office-heavy after this pass.

## 2026-03-27 / Field Compact Mode Follow-Through on Lower-Frequency Operations Routes

Milestone worked on:

- extend shared field compact mode into the next operational routes that still felt office-heavy after the main field-facing pass

Summary of what was changed:

- `Schedule` now respects field compact mode:
- field-facing hero copy
- lighter field-first coordination wording
- simplified stat strip for inspections, deliveries, trade visits, conflicts, overdue, and projects
- the office-facing `Preset Coverage` section is now hidden in field mode
- the grouped `By Project` view is suppressed in field mode so the route stays closer to live coordination work
- `Tasks` now respects field compact mode:
- field-facing hero copy and action priorities
- due-this-week posture is promoted ahead of office-style completion review
- completed-task filter and phase grouping are suppressed in field mode
- stat strip now emphasizes blocked, due, overdue, projects, and assignees instead of completion/reporting posture
- `RFI / Submittals` now respects field compact mode:
- field-facing hero copy and action priorities
- project-grouped view is suppressed in field mode
- packet watch is promoted as a field-relevant action tile instead of broader project grouping
- stat strip now emphasizes awaiting answers, approvals, packet watch, overdue, and projects
- all changes stayed within the shared field-mode context and existing routed modules without adding backend work, new permissions logic, or page-specific shell forks

Recommendations made during the pass:

- treat field mode as a shared execution-first posture, not a separate product or route tree
- keep office-heavy configuration, audit, and grouped planning views available in office mode while hiding them in field mode only where they materially distract from the next move
- keep future field-mode work selective and focused on lower-frequency routes that still surface too much planning or admin detail by default

Items intentionally deferred:

- a deeper field-mode pass on any remaining lower-frequency routes not yet touched in this wave
- live field contact actions, notifications, uploads, or auth-aware permission gating
- any backend activation, storage execution, or remote delivery

Blockers / risks:

- field compact mode is now strong across the main routed execution surfaces, but it is still a UI posture rather than a real permission system
- Vite's CJS Node API deprecation warning still remains
- `data-runtime` is still the next meaningful shared-weight hotspot

Next recommended order:

1. Start read-only live-data validation with `Projects` and `Project Detail` once backend rules are explicitly relaxed.
2. Keep trimming shared runtime weight, especially `data-runtime`, while the shared-system surface area grows.
3. Return to the next broader platform-quality pass instead of reopening field mode again unless another route still feels materially office-heavy in day-to-day use.

## 2026-03-27 / Read-Only Supabase Project Validation Wiring

Milestone worked on:

- wire the first real read-only Supabase validation path for `Projects` and `Project Detail` without widening the app into full live-backend mode

Summary of what was changed:

- the `supabase-draft` provider is no longer a generic hard stop for every repository
- it now uses a hybrid model:
- `projects.listProjects`
- `projects.getProjectById`
- attempt live read-only Supabase queries
- every non-project repository stays mock-backed
- a new read-only project repository now queries the Supabase REST API directly with the existing publishable key instead of adding a heavier new client dependency
- the live project repository fetches the base `projects` table first, then layers in best-effort enrichment from:
- `clients`
- `project_finance_snapshots`
- `budget_line_items`
- `project_phases`
- `project_team_assignments`
- missing optional enrichment tables now degrade gracefully instead of failing the whole project read path
- missing core project tables produce clearer runtime errors tied directly to the prepared `/projects` and `/projects/:id` live-read scope
- the first live probe against the configured Build Supabase project confirmed:
- `public.projects` is not in the schema cache yet
- `public.project_finance_snapshots` is not in the schema cache yet
- `public.clients` is not in the schema cache yet
- because of that, `.env.local` was intentionally left on `VITE_BUILD_DATA_PROVIDER=mock` so the app keeps running cleanly while the provider wiring waits for the schema to exist

Recommendations made during the pass:

- keep the first real backend swap narrow: `Projects` and `Project Detail` only
- keep the provider hybrid until the project tables exist and the first live read succeeds cleanly
- use the current schema-cache probe result as the next backend setup checklist instead of widening into more modules prematurely

Items intentionally deferred:

- activating `supabase-draft` in the running app before the core tables exist
- any live writes, uploads, auth, migrations, seeds, or non-project live repositories
- broader live validation on Finance, Documents, or Build-specific modules

Blockers / risks:

- the Supabase project URL and publishable key are configured locally, but the core Build tables are not yet available in `public`
- until `projects`, `clients`, and finance snapshot tables exist, live project reads will fail exactly as designed
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Create the planned Build tables in Supabase so `public.projects`, `public.clients`, and `public.project_finance_snapshots` exist in the schema cache.
2. Flip local provider mode to `supabase-draft` only after those tables are present.
3. Validate `Projects` and `Project Detail` first before widening to other modules.

## 2026-03-27 / Delivery Watch Continuity Across Dashboard, Schedule, Purchase Orders, And Project Detail

Milestone worked on:

- tighten material-delivery continuity across the main contractor workflow surfaces without creating another standalone module

Summary of what was changed:

- added shared project-scoped delivery route helpers so delivery handoff stays consistent between `Dashboard`, `Schedule`, `Purchase Orders`, and `Project Detail`
- `Schedule` now accepts project scope plus delivery-focus deep links and exposes a dedicated delivery-watch side lane instead of behaving like an all-project timing board only
- `Schedule` detail now hands delivery rows directly into committed-cost delivery watch instead of forcing every schedule event through the same permit-first action path
- `Dashboard` delivery rows now open the scoped delivery board rather than a generic project schedule tab
- `Purchase Orders` now accepts delivery-focused URL entry and its project coverage rows now hand back into the delivery board
- `Purchase Order` detail now exposes a direct delivery-board action beside project budget and project PO review
- `Project Detail` now carries stronger delivery follow-through through next-delivery visibility, scoped schedule routing, and delivery-item handoff into committed-cost delivery watch

Recommendations made during the pass:

- keep contractor-specific delivery posture anchored to projects, schedule timing, and committed-cost control instead of spinning up a detached shipping-style module
- keep any deeper future delivery work inside shared schedule / purchase-order / field-log continuity before adding more standalone UI

Items intentionally deferred:

- live receiving writes
- live carrier/vendor notifications
- delivery-specific backend automation or upload persistence
- broader delivery analytics beyond the current project-linked continuity layer

Blockers / risks:

- delivery continuity is materially stronger, but still local-only and dependent on mock/provider data
- `Purchase Orders` now supports URL-driven delivery focus and view entry, but that state is still lightweight rather than a fully URL-driven board like `Projects`
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep the next cross-surface quality pass on contractor operations rather than reopening shell polish again.
2. Continue trimming shared runtime weight while these workflow links deepen.
3. Keep the first live backend validation narrow to `Projects` and `Project Detail` until the Build schema actually exists.

## 2026-03-27 / Company Workspace Parity Lift Toward Volt

Milestone worked on:

- finish the company/workspace page so it behaves more like Volt's admin layer and less like a flat stack of same-weight admin cards

Summary of what was changed:

- tightened the `Company Workspace` hero into a clearer company-admin first screen with a smaller action story, compact KPI strip, and scrollable section jump row
- added section-jump architecture for `Overview`, `Plan & Billing`, `Defaults`, `Controls`, and `Oversight` so the page reads more like one business hub instead of scattered workspace cards
- rebuilt the billing area to match the newer self-serve plan trust posture, showing centralized plan rules plus seat/storage headroom beside the billing trust card
- strengthened the company/defaults layer with a better business-profile block, reusable defaults summary, preset-watch posture, and quick routed follow-through into settings, team, and communications
- tightened controls and oversight labeling so module posture, route readiness, recent company signals, and blocked admin states all read as part of the same workspace-admin surface

Recommendations made during the pass:

- keep `Company Workspace` as the business hub behind projects, not a dumping ground for every secondary admin control
- keep routed surfaces like `Team`, `Settings`, `Activity`, and `Communications` linked from this page, but avoid duplicating their full workflows inside the company hub
- keep the strongest Volt pattern here focused on hierarchy and guided oversight rather than blindly copying electrical-company wording

Items intentionally deferred:

- deeper template-editing and business-document workflow directly inside the company page
- live invite execution, route enforcement, backend-backed admin writes, and audit retention
- a second-pass polish on section order and deeper team/access embedding if the current routed company surfaces still feel too separate

Blockers / risks:

- the page is materially stronger, but the company surface is still local-only and depends on mock/provider data
- some deeper company workflows still live in dedicated routed pages rather than being fully folded into this hub
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep the next company/workspace pass focused on deeper business documents, defaults, and template follow-through rather than adding new shell destinations.
2. Continue using `Company Workspace` as the company-admin hub while keeping heavy execution in the routed `Team`, `Settings`, `Activity`, and `Communications` pages.
3. Keep live admin execution blocked until Build has its own authorized backend.

## 2026-03-27 / Company Workspace Routed Follow-Through And Section-Order Cleanup

Milestone worked on:

- continue the company-admin pass by making `Company Workspace` read in the right order and hand off more clearly into routed business records, defaults, and admin surfaces

Summary of what was changed:

- reordered the company page so `Overview` and `Defaults` now lead before `Plan & Billing`, which makes the page feel closer to Volt's company/admin hierarchy
- added a `Business Documents & Workspace Records` card that links the company hub into `Documents` and `Activity` instead of leaving business records implied
- added an `Admin Surface Handoff` card so routed `Team`, `Settings`, `Communications`, and `Activity` feel like intentional follow-through surfaces rather than separate admin islands
- kept the self-serve billing trust block intact while moving it into a more natural second section of the page

Recommendations made during the pass:

- keep `Company Workspace` focused on visibility, routing, and company posture rather than duplicating full execution from `Documents`, `Settings`, or `Team`
- use routed follow-through cards for business records and admin surfaces whenever the company page starts feeling too summary-only
- keep the page sequence anchored around company posture first, then billing, then controls and oversight

Items intentionally deferred:

- deeper inline business-document editing or template editing directly inside the company page
- live invite execution, backend-backed audit history, and writable admin controls
- any new top-level shell destinations for company-specific functions

Blockers / risks:

- the company page is stronger, but company-side execution still depends on routed surfaces and mock/provider data
- the deeper business-documents workflow still lives primarily in `Documents`
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep the next company-quality pass focused on routed continuity, not more summary duplication.
2. If company depth needs another pass later, strengthen `Documents` and `Settings` continuity rather than adding another shell destination.
3. Keep live company execution blocked until Build has its own authorized backend.

## 2026-03-27 / Company Workspace To Documents And Settings Routed Continuity

Milestone worked on:

- deepen the company-admin layer by making `Documents` and `Settings` open in a clearer company-aware posture when launched from `Company Workspace`

Summary of what was changed:

- updated `Company Workspace` links so document and settings handoffs now carry company context instead of acting like generic route jumps
- taught `Documents` to read company-entry query state for company-driven business-record review and added a company handoff section that points back into `Company Workspace` and document-governance defaults
- taught `Settings` to read company-entry context and added a company handoff section that points into business records, activity, and the strongest next defaults editors
- kept the deeper work in routed pages rather than duplicating those workflows back inside the company page

Recommendations made during the pass:

- keep using company-aware routed entry paths when the company hub hands into `Documents` or `Settings`
- let `Company Workspace` stay the business hub while `Documents` owns records/governance execution and `Settings` owns defaults/template execution
- keep future company-depth work focused on continuity between routed surfaces instead of building more summary-only company cards

Items intentionally deferred:

- deeper inline company-record editing directly in the company page
- company-aware continuity for every lower-frequency admin route
- backend-backed company writes, auth, invites, and audit history

Blockers / risks:

- continuity is stronger, but company execution is still local-only and not backed by live admin/auth runtime
- some routed links such as `Activity` and `Communications` still do not yet consume company-entry query state directly
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. If another company/admin pass is needed later, extend the same company-aware continuity into `Activity` and `Communications`.
2. Keep routed execution in `Documents` and `Settings` rather than rebuilding those workflows inside `Company Workspace`.
3. Keep live company execution blocked until Build has its own authorized backend.

## 2026-03-27 / Company Workspace To Activity And Communications Continuity

Milestone worked on:

- extend the company-aware routed continuity pattern into `Activity` and `Communications` so the company layer behaves more like one connected admin hub

Summary of what was changed:

- updated `Company Workspace` links so activity and communication handoffs now carry company context instead of generic route jumps
- taught `Activity` to read company-entry query state, open in a company-relevant lane, and show a company handoff section back into workspace, documents, and settings
- taught `Communications` to read company-entry query state for company-focused view/focus posture and added a company handoff section back into workspace, settings, and activity
- updated company-entry links inside `Settings` so deeper admin follow-through keeps the same context instead of dropping it

Recommendations made during the pass:

- keep using company-aware routed entry state only where it materially improves company/admin continuity
- keep `Activity` and `Communications` as routed execution surfaces, not duplicated mini-workspaces inside `Company Workspace`
- use the same continuity pattern later only if lower-frequency admin pages still feel disconnected from the company hub

Items intentionally deferred:

- company-entry-specific UI in every lower-frequency admin route
- backend-backed audit ingestion, live outbound delivery, and permission-backed investigations
- any new shell destinations for company/admin workflows

Blockers / risks:

- continuity is stronger, but the company/admin layer is still local-only and not tied to live auth or backend audit data
- `Activity` and `Communications` now read company context, but deeper company-aware branching is still intentionally lightweight
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Leave the company/admin layer here unless a real continuity gap shows up elsewhere.
2. If another admin pass is needed later, extend this pattern selectively instead of widening shell complexity.
3. Keep live company execution blocked until Build has its own authorized backend.

## 2026-03-27 / Invoice Center Routed Billing Workbench

Milestone worked on:

- add a dedicated invoice-first routed billing surface so Finance can hand into a denser queue without forcing every billing task through the full finance overview

Summary of what was changed:

- created a new lazy `/invoices` route with dense invoice queue controls, project scoping, invoice-side detail, collection follow-through, payment context, and project billing continuity
- added `Invoice Center` to the Financials contextual navigation, shell metadata, and shell return/utility routing so it behaves like part of the same financial work area instead of an orphan page
- added a direct handoff from `Finance` into `Invoice Center`, including project-scoped routing when Finance is already narrowed to one project
- grouped invoice-active jobs into a second project watch section so invoice review still routes back into project-first billing posture

Recommendations made during the pass:

- keep invoice execution routed and invoice-first instead of widening the main Finance page further
- use project-scoped invoice links as the default handoff from project billing and collections surfaces where possible
- keep deeper invoice editing, send/delivery, and persistent payment writes blocked until the Build backend exists

Items intentionally deferred:

- dedicated invoice detail route
- live invoice send, print/export delivery, and payment persistence
- backend-backed invoice numbering, audit history, and outbound packet tracking

Blockers / risks:

- invoice review is now materially stronger, but the page still runs on the local finance service and not live backend data
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Add expense / receipt review as the matching cost-side financial route.
2. Keep any deeper billing execution local-only until Build has its own authorized backend.
3. Continue trimming shared runtime weight while new financial routes are added.

## 2026-03-27 / Expense Review Routed Cost Workbench

Milestone worked on:

- add a dedicated expense-first routed financial surface so receipts, job-cost review, and project cost continuity do not stay buried inside the broader finance overview

Summary of what was changed:

- created a new lazy `/expenses` route with dense expense queue controls, project scoping, selected-cost detail, receipt-recovery visibility, and grouped project cost watch
- added `Expense Review` to the Financials contextual navigation, shell metadata, and shell return/utility routing so it behaves like part of the same financial work area as `Finance` and `Invoice Center`
- updated `Finance` to hand directly into `Expense Review`, including project-scoped routing when Finance is already narrowed to one job
- reused the shared finance action workspace and shared upload recovery queue so the new page adds product depth without widening backend scope

Recommendations made during the pass:

- keep expense and invoice execution as separate routed workbenches instead of growing the main Finance page into a single oversized screen
- keep receipt handling inside the shared upload/recovery system rather than inventing a page-specific upload pattern
- keep live receipt persistence, export delivery, and backend-backed cost posting blocked until the Build backend exists

Items intentionally deferred:

- dedicated expense detail route
- live receipt upload/storage execution
- persistent expense editing, approval, and export workflows

Blockers / risks:

- expense review is stronger, but it still runs on the local finance service and not live backend cost tables
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Add a dedicated vendor detail workspace as the next financial/ops follow-through page.
2. Keep trimming shared runtime weight while the new routed financial surfaces settle.
3. Keep live cost posting, receipt persistence, and export delivery blocked until Build has its own authorized backend.

## 2026-03-27 / Vendor Workspace Routed Follow-Through

Milestone worked on:

- add a dedicated vendor detail route so partner review, packet posture, payout watch, and project continuity do not stay trapped inside the vendor directory side lane

Summary of what was changed:

- created a new lazy `/vendors/:id` route with company profile, linked projects, active assignments, packet coverage, payment watch, and recent vendor signals
- added a shared `getVendorDetailPath(...)` helper so vendor routing now stays consistent across the directory, project workspace, schedule detail, and purchase-order detail
- updated `Vendors` to open the new partner workspace from the selected detail area instead of forcing every deeper review to remain inside the directory
- updated `Project Detail`, `Schedule Detail`, and `Purchase Order Detail` to hand into the new vendor route when a specific partner is already known
- taught the shell to treat `/vendors/:id` as part of the People work area with the right active state, page meta, and return-path behavior

Recommendations made during the pass:

- keep deeper vendor review in the routed workspace instead of widening the directory page further
- reuse the shared vendor route helper anywhere a specific vendor is already known in project-linked workflows
- keep live invites, uploads, compliance reminders, and payout execution blocked until the Build backend exists

Items intentionally deferred:

- dedicated vendor edit flow with persistence
- live compliance reminders, uploads, and packet storage
- vendor portal or external partner access

Blockers / risks:

- vendor continuity is materially stronger, but the route still runs on the local vendor service and not live backend data
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Add a dedicated team member workspace as the matching people-side follow-through route.
2. Keep trimming shared runtime weight while the new routed people and financial surfaces settle.
3. Keep live access control, uploads, and backend-backed audit retention blocked until Build has its own authorized backend.

## 2026-03-27 / Completed And Archive Projects Routed Workbench

Milestone worked on:

- add a dedicated completed/archive Projects sub-route so closeout-ready jobs get a denser workbench without becoming a new top-level destination

Summary of what was changed:

- created a new lazy `/projects/archive` route with a dedicated archive queue, selected-project spotlight, closeout watch, finish-side document and permit continuity, and next-move follow-through
- added a shared `getProjectArchiveCandidates(...)` helper so archive candidate sorting now stays consistent between the main `Projects` page and the new routed workspace
- updated the existing archive-readiness section inside `Projects` to hand into the new route instead of keeping all finish-side review trapped in a single landing-page section
- updated the shell so `Completed / Archive` appears as a proper Projects secondary-nav item and `/projects/archive` gets Projects-aware page meta without being mistaken for a generic project-detail route

Recommendations made during the pass:

- keep archive review inside the Projects family instead of creating another peer work area
- keep using the shared project queue row system for completed and closeout-ready work so archive review stays visually consistent with the main queue
- keep live archive execution, retention, and backend-backed final record moves blocked until the Build backend exists

Items intentionally deferred:

- persisted archive-state changes
- archive export packs and final retention workflows
- deeper completed-project analytics beyond the closeout and archive watch currently visible

Blockers / risks:

- archive continuity is materially stronger, but the route still runs on the local project service and not live backend closeout/archive state
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Add a dedicated estimate/proposal detail route as the next preconstruction follow-through workspace.
2. Keep trimming shared runtime weight while the newer Projects, People, and Financials routes settle.
3. Keep live archive execution, uploads, auth, and backend-backed audit retention blocked until Build has its own authorized backend.

## 2026-03-27 / Team Member Workspace Routed Follow-Through

Milestone worked on:

- add a dedicated team-member detail route so people coverage, access posture, and project continuity do not stay trapped inside the team directory side panel

Summary of what was changed:

- created a new lazy `/team/:id` route with member workload, access posture, linked projects, activity watch, handoff watch, route coverage, backup coverage, and workflow-path continuity
- added a shared `getTeamMemberDetailPath(...)` helper so team-member routing now stays consistent across the people layer and project-scoped handoffs
- updated `Team` so roster rows and the selected-member side panel can open the new routed workspace directly instead of keeping deeper member review inside the directory
- taught the shell to treat `/team/:id` as part of the People work area with the right active state, page meta, current-item secondary nav, and return-path behavior
- kept the new route on the existing workspace service contract and existing team action workspace instead of widening backend or provider scope

Recommendations made during the pass:

- keep deeper member review in the routed workspace instead of widening the team directory further
- reuse the shared team-member route helper anywhere a specific employee is already known in project-linked workflows
- keep live invite sends, auth enforcement, and backend-backed lifecycle execution blocked until the Build backend exists

Items intentionally deferred:

- dedicated team-member edit persistence
- live invite delivery and acceptance
- auth-backed route enforcement and audit-retained access history

Blockers / risks:

- people continuity is materially stronger, but the route still runs on the local workspace service and not live backend user/account tables
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Add completed/archive projects as the next routed workspace inside `Projects`.
2. Keep trimming shared runtime weight while the newer people and financial surfaces settle.
3. Keep live access control, uploads, and backend-backed audit retention blocked until Build has its own authorized backend.

## 2026-03-27 / Estimate And Proposal Routed Follow-Through

Milestone worked on:

- add a dedicated estimate/proposal detail route so preconstruction can hand into a real routed workspace instead of stopping in the queue panel and side rail

Summary of what was changed:

- finished the lazy `/preconstruction/:id` route as a dedicated opportunity workspace for scope rollup, packet readiness, conversion planning, milestone seeds, financial framing, and estimate-to-billing handoff
- added a shared `getPreconstructionDetailPath(...)` helper so queue rows, approval-watch rows, side-rail detail, and future project-start handoffs all route through one preconstruction detail path
- updated the shell so `/preconstruction/:id` stays inside the Projects work area, gets `Current Opportunity` secondary-nav treatment, and carries correct page meta plus return-path behavior
- updated the main preconstruction queue and approval/conversion lanes so users can open a routed estimate/proposal workspace directly instead of relying only on local selection state
- kept the route on the existing preconstruction service contract and action workspace instead of widening backend or provider scope

Recommendations made during the pass:

- keep deeper estimate/proposal review in the routed workspace instead of further bloating the queue page
- keep preconstruction anchored to Projects and live project conversion, not a separate CRM branch
- keep live proposal send, signature capture, deposit collection, project creation writes, and backend-backed packet retention blocked until the Build backend exists

Items intentionally deferred:

- dedicated printable proposal packs
- persistent estimate/proposal edits and signatures
- live conversion writes into projects, documents, or billing

Blockers / risks:

- routed estimate/proposal continuity is materially stronger, but the page still runs on the local preconstruction service and not live backend proposal records
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Use live data to validate `Projects` and `Project Detail` first once the planned Build tables exist in Supabase.
2. Keep trimming shared runtime weight while the newer Projects, Preconstruction, People, and Financials routes settle.
3. Keep live proposal send, signature, deposit, upload, auth, and backend-backed audit retention blocked until Build has its own authorized backend.

## 2026-03-27 / Shared Runtime Split Follow-Through

Milestone worked on:

- keep trimming the shared mock/provider runtime so the shell stays lighter and the heaviest local graph is easier to optimize intentionally

Summary of what was changed:

- updated `vite.config.ts` so the heavy local graph is split more intentionally into `provider-runtime`, `project-seeds`, `data-runtime`, `service-runtime`, and `mock-drafts`
- updated `src/lib/providers/mock/mockBuildDataProvider.ts` so the mock provider no longer eagerly hydrates `localBuildServices` during provider creation and instead loads the service layer on first demand
- kept the startup entry healthy while making the real local-only hotspots much clearer in build output

Recommendations made during the pass:

- keep runtime trimming focused on the local provider graph instead of bloating route entries again
- treat `service-runtime` as the next meaningful weight hotspot now that `data-runtime` is much smaller and provider startup is cleaner
- keep live backend activation blocked until the Build tables exist and the current local-first architecture is ready to validate against them

Items intentionally deferred:

- refactoring `localBuildServices.ts` into smaller domain service modules
- widening any live Supabase validation beyond the existing project-only read scaffold
- changing any route-level product behavior just to chase chunk numbers

Blockers / risks:

- the provider graph is now more explicit, but the combined mock runtime still has meaningful weight because the local-only service layer remains large
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Use live data to validate `Projects` and `Project Detail` first once the planned Build tables exist in Supabase.
2. Keep trimming shared runtime weight, with `service-runtime` now the next meaningful hotspot.
3. Keep live save, uploads, auth, and backend-backed audit retention blocked until Build has its own authorized backend.

## 2026-03-27 / Shared Density And Scale Cleanup

Milestone worked on:

- tighten the oversized shell, page-kit, and shared row/card sizing so Build feels closer to Volt's current compact rhythm before adding more feature depth

Summary of what was changed:

- compared Build's shared shell and page-kit spacing against Volt's current `ShellLayout` and `AppPageKit` patterns in read-only mode
- tightened the shared left rail, top bar, page meta band, subnav cards, hero/section shells, stat strips, action tiles, toolbars, rows, pills, buttons, and mobile spacing in `src/styles.css`
- reduced oversized card heights and rail widths without changing the existing visual language or route structure
- verified the running app on desktop and phone widths so the density pass improved scale without reintroducing mobile overflow

Recommendations made during the pass:

- keep future visual cleanup in shared CSS first instead of page-local sizing hacks
- use Volt as the density and hierarchy reference, but keep Build-specific workflow wording and project-first posture intact
- follow this pass with targeted cleanup only where a specific page still reads bulkier than the shared system

Items intentionally deferred:

- rewriting page content or removing any existing workflows
- another shell architecture pass
- route-specific deep density tweaks outside the shared system

Blockers / risks:

- some content-heavy pages may still need a second density pass after more live-data validation
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Validate the tighter shared density across the highest-traffic routed pages while the local-only app is still the source of truth.
2. Keep trimming shared runtime weight, with `service-runtime` still the clearest technical hotspot.
3. Only do page-specific size cleanup where a route still feels bulkier than the new shared shell/page-kit baseline.

## 2026-03-27 / Volt-Style Cleaner Surface Pass

Milestone worked on:

- calm the default `Dashboard`, `Projects`, and `Finance` first screens so Build reads closer to Volt's current cleaner, less narrated surface rhythm when zoomed out

Summary of what was changed:

- removed provider/runtime status chips and helper copy from the shared shell page-meta area, keeping only the field-mode chip when it matters
- shortened shared shell route descriptions in `src/config/shell.ts` so the top-of-page context reads more like Volt and less like internal documentation
- simplified `Dashboard` by removing the hero-side focus rail and the extra project-queue side rail so the page reads as a primary operating surface instead of multiple competing briefings
- simplified `Projects` by removing the hero-side focus rail, the queue preview card, and the queue spotlight / queue handoff rail, leaving a clearer `hero -> controls -> main queue -> archive` structure
- simplified `Finance` by making `Collections` the default visible lane, hiding the empty action workspace until a finance action is opened, renaming the lane switcher to include `Project Queue`, and removing the default collections-side internal status / export-watch panels
- verified the changes locally against the running app so the calmer structure was visible in real route rendering instead of only in static code

Recommendations made during the pass:

- keep using Volt as the reference for first-screen calmness: one main workspace, one supporting rail at most, and much less explanatory narration
- prefer hiding secondary lanes until the user asks for them rather than keeping every workspace open by default
- keep future clean-up focused on the first visible screen of each route before spending time on deeper below-the-fold polish

Items intentionally deferred:

- a deeper rewrite of `Dashboard` company/setup content blocks
- a full rewrite of finance-side summaries to match Volt one-for-one
- any backend activation or live data wiring changes

Blockers / risks:

- some route sections still carry more copy than Volt, especially on `Dashboard`
- the app remains local-only and mock-backed by default
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Do a smaller second content-pass on `Dashboard` if we want it to feel even closer to Volt at a glance.
2. Keep trimming shared runtime weight, with `service-runtime` still the clearest technical hotspot.
3. After the surface-cleanup wave settles, resume local-first product expansion or read-only live-data validation from `Projects` and `Project Detail`.

## 2026-03-28 / Embedded Estimator V1 Foundation

Milestone worked on:

- build Abzal Build's embedded estimator foundation using the shared Abzal Innovation estimating architecture without inheriting Volt's electrical-first grouping model

Summary of what was changed:

- added a full local-only estimating domain layer across backend-ready types, repository contracts, service contracts, workspace builders, mock estimate data, and mock provider/service wiring
- created a new lazy `/estimates` route as the Build estimator queue/workbench with project, client, and preconstruction scoping plus focus/grouping/mode/output filtering
- created a new lazy `/estimates/:id` route as the routed estimate detail workspace with grouped scope editing, version posture, allowances, alternates, assumptions, exclusions, markup controls, customer visibility controls, vendor quote support, and proposal/internal export foundations
- added reusable Build estimator UI components for the version switcher, grouped scope cards, line-item table, vendor quote panel, markup editor, allowance and alternate managers, assumptions/exclusions editor, customer visibility controls, and export renderers
- added Build-specific route continuity so Projects, Project Detail, Preconstruction, and quick actions can all hand into the shared estimator, and Project Detail now exposes a dedicated `Estimating` tab for project-linked estimate review
- kept the estimator explicitly separate from finance actuals while still exposing estimate-to-budget and estimate-to-billing continuity where the project workflow needs it

Recommendations made during the pass:

- keep the embedded estimator trade-neutral and construction-oriented around phases, divisions, areas, and budget buckets
- keep quick/simple estimating compatible later rather than replacing it with only the detailed estimator
- keep vendor quotes routed into planning and estimating first, not automatically into expense flow
- keep Finance consuming approved estimate outputs later instead of turning Finance into the estimate builder

Items intentionally deferred:

- persistent estimate writes and version editing
- live vendor quote import/extraction
- real PDF / Excel file generation and delivery
- company-level estimate templates, markup defaults, and proposal terms editors
- actual-vs-estimate reporting and variance analytics

Blockers / risks:

- the estimator foundation is real, but it is still local-only and mock-backed
- future backend mapping will need Build's own schema, not a reused Volt contract
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Deepen estimator defaults/template hooks only where they remove future remapping risk, especially in Company Workspace and Settings.
2. Keep trimming shared runtime weight, with `service-runtime` and the heavier mock estimating graph now the clearest hotspots.
3. Keep live save, uploads, export delivery, auth, and backend-backed estimate retention blocked until Build has its own authorized backend.

## 2026-03-28 / Company-Side Estimator Defaults And Template Hooks

Milestone worked on:

- add the company/admin follow-through layer behind the new embedded estimator so Build estimating defaults do not live only inside `/estimates`

Summary of what was changed:

- extended the shared workspace defaults model with Build-specific estimating defaults for template set, grouping modes, markup profile keys, default assumptions, default exclusions, proposal term keys, and labor-rate posture
- updated `Settings` to load estimator context alongside workspace and communications, then added focused company-side editors for estimate starter templates, markup/labor defaults, and proposal assumptions/exclusions/terms
- updated the settings defaults studio so estimator defaults sit beside the existing phase, finance, schedule, document-governance, and communication editors instead of becoming a page-local estimator hack
- updated `Company Workspace` so estimating now appears as part of the company defaults layer, with visible estimator template/markup posture and direct routed handoff into both the estimator defaults editors and `/estimates`

Recommendations made during the pass:

- keep estimating defaults in the same company/admin layer as the other Build defaults rather than inventing a separate estimator-admin surface
- keep the embedded estimator trade-neutral and Build-specific by expressing behavior through templates, grouping defaults, markup profiles, and proposal terms instead of Volt-like electrical assumptions
- use this company-side layer as the future hook point for template persistence once Build has its own backend

Items intentionally deferred:

- live-persisted company estimator defaults
- deeper template assembly management
- quote extraction defaults and company-side vendor comparison logic
- actual-vs-estimate comparison and variance reporting

Blockers / risks:

- estimator defaults are now visible in the company layer, but they are still local-only drafts
- the heavier mock/runtime graph continues to grow as estimator/admin depth increases
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Build actual-vs-estimate comparison posture inside `Project Detail` and `Finance`.
2. Keep trimming the shared runtime, with `service-runtime` and the heavier mock estimating/defaults graph as the clearest hotspots.
3. Keep live save, uploads, export delivery, auth, and backend-backed estimator retention blocked until Build has its own authorized backend.

## 2026-04-01 / Projects Family Workspace Rework

Milestone worked on:

- keep carrying the new project-workspace UI language through the rest of the `Projects` family so `/projects`, `/projects/archive`, and `/estimates` feel like one system instead of one new page sitting beside older hero/card stacks

Summary of what was changed:

- extracted reusable project-family workspace primitives in `ProjectsWorkspaceLayout` so the lightweight shell can be shared across multiple project-area routes without dragging the old page hero and card-stack composition back in
- rebuilt `/projects` around the new command-header, status-strip, left-rail, active-pane, and context-rail structure, and moved the shared queue-feed pieces out of the page so neighboring routes can inherit the same UI language
- rebuilt `/projects/archive` into the same workspace model, with archive views/search/actions on the left rail, one finish-side workbench in the center, and a selected-project / finish-watch / next-move rail on the right
- rebuilt `/estimates` into the same workspace model, with focus/grouping/output controls on the left rail, one active estimator workbench in the center, and selected-estimate / versions-output / template-quote coverage on the right
- replaced the old `PageDataRow`-driven queue-shell in `ProjectQueueRow` with the lighter custom row structure already used by the new `Projects` workspace, so the row family stays closer to the new UI direction
- verified the new routed surfaces locally in browser at `http://127.0.0.1:4181/projects`, `http://127.0.0.1:4181/projects/archive`, and `http://127.0.0.1:4181/estimates`

Recommendations made during the pass:

- keep extending the new project-family shell into `Preconstruction` next, since it is still one of the visible remaining project-menu routes living in the older hero/card composition
- keep the wider app rework moving route family by route family instead of trying to restyle the whole app at once
- keep the project-family rails structural and editorial; do not let them drift back into mini-dashboard tile stacks as more content is added

Items intentionally deferred:

- reworking `Preconstruction` into the new project-family shell
- deeper visual polish or typography cleanup on the new archive and estimator routes
- any shared global shell redesign, backend activation, or live data wiring

Blockers / risks:

- `Preconstruction` still sits beside these updated project routes in the older card/hero language
- the archive and estimator routes are structurally aligned now, but both still need a later refinement pass to tighten copy and lower-pane rhythm
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Rebuild `Preconstruction` into the same project-family workspace shell.
2. Keep spreading the new UI route family by route family after that, starting with the next most visible workspace surfaces rather than global one-off polish.
3. Keep backend activation, live save, uploads, export delivery, and auth blocked until Build has its own authorized backend.

## 2026-03-28 / Estimate Baseline Variance In Project Detail And Finance

Milestone worked on:

- carry the new embedded estimator forward into the live project and finance workbenches so approved or active estimate baselines can compare against current project cost without collapsing estimating into finance

Summary of what was changed:

- added a shared `estimateVariance` utility that selects the strongest project-linked estimate baseline, derives estimate bucket totals, compares them against live actual and committed cost, and surfaces planning-target carryover for both project and finance contexts
- added a reusable `EstimateVarianceCard` so `Project Detail` and `Finance` can show the same estimate-baseline comparison story without creating two page-local versions of the same math
- updated `Project Detail` so both the `Estimating` lane and the `Budget` lane now surface estimate baseline vs live cost posture beside the existing project budget, procurement, and owner/budget watch cards
- extended `FinanceProjectDrilldownView` with project-level `costBreakdown` data, then updated the local finance service builder so selected-job finance drilldowns can compare estimate baseline against live category movement instead of only showing actual-only top categories
- updated `Finance` so the selected-job side rail now surfaces estimate baseline comparison in both the collections handoff rail and the project-queue drilldown rail

Recommendations made during the pass:

- keep actual-vs-estimate comparison as a shared Build-side utility and reusable card so future estimator, project, and finance maturity waves stay aligned
- keep estimate baseline selection project-linked and version-aware by preferring approved or budget-baseline posture before falling back to lighter estimate states
- keep finance consuming estimate outputs instead of building or editing estimates directly

Items intentionally deferred:

- persistent estimate baseline writes or manual project-baseline selection
- deeper variance reporting across dashboard, reports, and export packs
- real actual-vs-estimate history retention and backend-backed audit trails
- live PDF / Excel variance exports

Blockers / risks:

- the new variance posture is still local-only and mock-backed
- estimate bucket comparison is strong for the current Build cost model, but richer bucket mapping will benefit from Build's own backend schema once it exists
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep trimming the shared runtime, with `service-runtime` and the heavier mock estimating/defaults graph as the clearest hotspots.
2. Keep any remaining density cleanup selective and route-specific instead of reopening another broad shell rewrite.
3. Keep live save, uploads, export delivery, auth, and backend-backed estimator retention blocked until Build has its own authorized backend.

## 2026-03-30 / Project Detail And Finance Body Density Pass

Milestone worked on:

- calm the remaining oversized feeling on `Project Detail` and `Finance` after the shared shell and dashboard cleanup passes

Summary of what was changed:

- shortened the shared project-tab descriptions so the routed project workspace opens with lighter lane narration
- rebuilt the `Project Detail` hero into a denser `Workspace Pulse` plus lighter `Project Context` rail, removing several duplicated first-screen follow-through rows that were already repeated lower in the page
- reduced the `Project Detail` hero stat strip from six items to four so the page reaches the active lane faster without losing the key completion, money, item-count, and inspection posture
- simplified the `Finance` hero by removing the large default action-tile billboard, replacing it with one compact finance inline state, and trimming the stat strip to the strongest four summary numbers
- tightened the `Finance` controls section label and first-screen framing so the page reads more like a queue-first workbench and less like a stacked explanation panel
- verified that both routes still compile and build cleanly after the structure change, with `Finance` dropping to `45.55 kB` and `ProjectDetail` dropping to `121.67 kB`

Recommendations made during the pass:

- keep future density cleanup selective and structural by removing duplicated first-screen summary layers before introducing more CSS-only scale changes
- keep `Project Detail` anchored around one compact project pulse plus routed lane content instead of stacking multiple introductory briefing blocks above the live workspace
- keep `Finance` queue-first by only opening the heavier action workspace when an action is explicitly chosen

Items intentionally deferred:

- deeper lower-page content cleanup on `Project Detail` and `Finance`
- another dashboard rewrite
- any backend or live-data activation

Blockers / risks:

- a quick local visual check hit the existing provider-state fallback on the sampled project route, so the validation for this pass is strongest on structure/build output rather than a full rendered-content screenshot
- `Project Detail` is still one of the heaviest route chunks in the app even after this cleanup
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep trimming the shared runtime, with `service-runtime` and the heavier mock estimating/defaults graph as the clearest hotspots.
2. Keep any further density work focused on route-specific duplication lower in `Project Detail` and `Finance`, not another broad shell pass.
3. Keep live save, uploads, export delivery, auth, and backend-backed estimator retention blocked until Build has its own authorized backend.

## 2026-04-01 / Project Page Mockup Alignment Pass

Milestone worked on:

- keep the new project-workspace architecture, but build the default financial workspace and context rail further toward the new mockup direction without reverting to the old card stack

Summary of what was changed:

- expanded the default `Financial Workspace` inside `ProjectWorkspacePage` so the active pane now opens with a stronger summary board, a billing spotlight, more intentional invoice/cost runway content, and a tighter action dock instead of a sparse scaffold plus dense ledger rows
- added billing-focused project-side derived state including `openInvoices`, `billingSpotlightInvoice`, and `latestPayment` so the main project workspace can emphasize one primary billing story instead of treating all invoice data equally
- reworked the project-page-only CSS for the header, status strip, active-pane typography, financial summary rows, spotlight blocks, and billing surface so the page reads lighter and closer to the mockup while staying in Build's light palette
- flattened the right context rail so it now feels embedded in the same workspace object rather than like a second stack of floating cards
- verified the local page at `http://127.0.0.1:4180/projects/maple-street-renovation?tab=Budget` after the pass and captured the updated viewport as `project-page-refined-finance.png`

Recommendations made during the pass:

- keep future project-page work focused on tightening the center-pane continuity and trimming remaining helper copy, not reopening the old page-shell/card composition
- keep the right rail editorial and embedded instead of reintroducing separate card stacks as more project context is added
- keep any additional mockup-alignment work scoped to `ProjectDetail`, `ProjectWorkspacePage`, `ProjectWorkspaceLayout`, and page-local CSS only

Items intentionally deferred:

- removing the legacy unreachable code that still remains lower in `ProjectDetail.tsx`
- a broader global shell/page-meta redesign
- any backend wiring, live project saves, or remote finance execution

Blockers / risks:

- the project page is structurally much closer to the mockup now, but some lower-pane sections still inherit older `PageDataRow` density and may need another targeted refinement pass
- the route still contains legacy dead code below the new project-workspace return path
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Do one more project-page-only refinement pass to tighten lower-pane sections and reduce the remaining `mini-card inside the workspace` feel.
2. Remove dead legacy layout code from `ProjectDetail.tsx` once the new workspace direction is fully accepted.
3. Keep live save, uploads, export delivery, auth, and backend-backed estimator retention blocked until Build has its own authorized backend.

## 2026-03-30 / Shell-First Runtime Trim

Milestone worked on:

- reduce the cost of shell-only and lighter routed pages by stopping the shared shell from pulling the full mock provider and monolithic service graph up front

Summary of what was changed:

- extracted `workspace.getWorkspaceShellView()` into a new lightweight `localWorkspaceShellService` so the shell, pricing, and learning/help flows can resolve workspace identity without importing the full local service layer
- added a shared `createLazyBuildServices` provider utility and routed both `mock` and `supabase-draft` providers through it, keeping the shell-view fast path isolated from the heavier service import
- split the mock provider into a thin runtime wrapper plus a deferred `createMockBuildRepositories` module, so the provider can initialize without pulling the full mock repository graph immediately
- updated manual chunking to isolate `workspace-shell-runtime`, `workspace-drafts`, and `mock-repository-runtime`, while shrinking the generic `provider-runtime` and `mock-drafts` bundles
- verified in the local browser that `http://127.0.0.1:4180/pricing` now renders through the shell-only path without loading the heavy mock repository module or the larger shared mock-drafts chunk

Recommendations made during the pass:

- keep treating the shell-view path separately from the full module/runtime graph so lighter routes do not pay for project, finance, estimator, and field data they are not using
- keep future runtime trimming focused on the monolithic `service-runtime` and only split further where it changes real route behavior, not just chunk labels
- keep the heavier repository graph behind first true data access instead of provider initialization

Items intentionally deferred:

- deeper breakup of `service-runtime`
- wider repository-level lazy loading beyond the shell-first path
- any backend or live-data activation

Blockers / risks:

- `service-runtime` is still the largest remaining shared runtime hotspot
- data-heavy routes still load the broader local graph once their own service methods run
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Keep trimming `service-runtime`, since the shell-first path is now materially lighter and the next hotspot is clearer.
2. Keep any further density work selective and route-specific instead of reopening another broad shell/layout pass.
3. Keep live save, uploads, export delivery, auth, and backend-backed estimator retention blocked until Build has its own authorized backend.

## 2026-04-01 / Project Page Pass C - Inspections + Documents Workspaces

Milestone worked on:

- raise the `Inspections` and `Documents` modules inside the new `Project Detail` shell to the same operational level as the stronger `Financial Workspace`

Summary of what was changed:

- rebuilt the `Inspections` module in `src/components/projectWorkspace/ProjectWorkspacePage.tsx` into a real inspection workbench with:
  - a flatter inspection status band
  - `Inspection Queue`
  - `Prep Blockers`
  - `Results & Corrections`
  - `Attachments Shelf`
  - `AHJ Notes`
- rebuilt the `Documents` module in the same page into a true project file-room with:
  - a flatter document status band
  - `Document Library`
  - `Quick Shelves`
  - `Recent File Activity`
  - `Closeout Readiness`
  - explicit missing-file posture
- changed the right context rail so it now follows the active module:
  - inspection-specific pulse, blocker, and site/AHJ support when `Inspections` is active
  - document-specific missing-file, closeout, recent-generation, and permit-packet support when `Documents` is active
  - generic project context still remains for the other modules
- added page-local workspace support styles in `src/styles.css` for flatter status bands, quieter inner zones, and denser mini lists instead of falling back to the older repeated boxed-section pattern

Recommendations made during the pass:

- keep future Project-page work on page-local workspace primitives and avoid reintroducing generic stacked cards when expanding modules
- keep the right rail module-aware and quiet instead of repeating the same generic project summary beside every active lane
- keep future document and inspection depth focused on operational workbench behavior, not just more lists or uploads

Items intentionally deferred:

- visual polish on the new inspection/document zones
- URL-deep-linking for secondary finance and future module subviews
- removing the remaining legacy unreachable code still lower in `ProjectDetail.tsx`

Blockers / risks:

- the structure is now materially stronger, but some inner feed rows still inherit older density patterns and will need a later refinement pass
- `ProjectDetail.tsx` still contains legacy dead code below the new workspace return path
- Vite's CJS Node API deprecation warning still remains

Next recommended order:

1. Do one Project-page-only refinement pass to tighten lower-pane density and reduce the remaining mini-card feel inside the new module workspaces.
2. Remove dead legacy layout code from `ProjectDetail.tsx` once the new workspace direction is fully accepted.
3. Keep the remaining project-family route rework and broader app UI rework moving outward from this same workspace language instead of reopening older page shells.

## 2026-04-01 / Project Page Pass C Follow-Up - Calmer Module Headers

Milestone worked on:

- tighten the new `Project Detail` inspection/document/financial workspace chrome so the Project page reads less loud while keeping the new structure intact

Summary of what was changed:

- tuned the active module titles and subtitles so `Control Center`, `Inspection Workbench`, and `Project File Room` read more intentionally inside the current shell
- tightened the page-local button density, section spacing, status-cell padding, and inner zone padding in `src/styles.css`
- changed the `Documents` module actions so the lane now hands toward `Open Gallery` and `Open Closeout` instead of falling back to estimator-first follow-through
- refined module summaries so the Project page header actions and lane cues better match the contractor-native workbench story instead of generic support labels

What remains partial:

- the page is structurally much healthier, but the upper shared shell/meta bands still add visual weight above the Project workspace
- some inner rows still inherit older density and can be tightened more in a later project-page-only polish pass
- `ProjectDetail.tsx` still contains legacy unreachable code below the new workspace return path

## 2026-04-01 / Project Page Cleanup - Legacy Removal + Flatter Center Pane

Milestone worked on:

- lock the new `Project Detail` workspace architecture in as the only supported project page structure, then reduce the remaining nested-card feel inside the active pane

Summary of what was changed:

- removed the full unreachable legacy `cmd-page` layout still sitting below the live `ProjectWorkspacePage` return in `src/pages/ProjectDetail.tsx`
- tightened the active-pane header, nav, and section rhythm in `src/styles.css` so the project workspace reads more like one continuous operating surface instead of stacked inner sections
- flattened the inner project workbench surfaces by reducing shadow/radius weight on stats, notes, links, finance summaries, billing spotlight, and support shelves
- converted the inner zone split to feel more like editorial/workbench groupings with lighter separators and subtler backgrounds instead of mini-card boxes inside the center pane
- softened the right context rail background/padding so the rail stays quieter beside the main workspace

What remains partial:

- some feed rows and finance/detail rows still inherit older row density and can be tightened again in a later project-page-only polish pass
- `Preconstruction` is still the clearest visible project-family route that has not yet been moved into the newer workspace shell
- secondary module subviews are still local state and are not yet deep-linked in the URL

## 2026-04-01 / Project Page IA Correction - Estimator Promoted To First-Class Module

Milestone worked on:

- correct the Build Project page IA so `Estimator` no longer lives as a finance sub-tab and instead operates as its own first-class workspace module beside `Overview`, `Financial Workspace`, `Inspections`, `Documents`, and `Progress`

Summary of what was changed:

- removed `Estimator` from the `Financial Workspace` lane controller in `src/components/projectWorkspace/ProjectWorkspacePage.tsx`, so the finance lane now stays focused on commercial control work: `Summary`, `Scope`, `Change Orders`, `Labor`, `Subs`, and `Expenses`
- added `Estimator` as a top-level project rail module in `src/components/projectWorkspace/ProjectWorkspacePage.tsx` and updated `src/pages/ProjectDetail.tsx` so `?tab=Estimating` now opens that dedicated module instead of falling back into finance
- restored a more visible line-by-line estimating workflow by making the estimator center pane its own dominant work surface with grouped scope sections, inline `EstimateLineItemTable` rendering, version switching, totals, quote references, and output/support lanes
- added estimator-specific subviews for `Line Items`, `Scope / Groups`, `Versions`, `Outputs`, and `Material Quotes`, plus a quieter estimator-specific right rail for pulse, version watch, planning quotes, and budget handoff
- extended page-local project workspace CSS in `src/styles.css` so the promoted estimator lane reads as part of the same lighter Build workspace shell instead of reverting to the older stacked-card pattern

What remains partial:

- estimator subview state is still local to the page and is not yet deep-linked into URL params
- the estimator workspace structure is now correct, but some of the inner editing rows can still be tightened visually in a later project-page-only refinement pass
- `Preconstruction` is still the clearest project-family route that has not yet been moved into the newer workspace shell

## 2026-04-01 / Preconstruction Rebuilt Into The Project-Family Workspace Shell

Milestone worked on:

- move `Preconstruction` out of the older `PageHero + toolbar + split-card` composition and rebuild it into the same command-header, status-strip, left-rail, active-pane, and context-rail structure already used by `Projects`, `Project Archive`, and `Estimator`

Summary of what was changed:

- replaced the older `Preconstruction` page architecture in `src/pages/Preconstruction.tsx` with the shared project-family workspace shell from `src/components/projects/ProjectsWorkspaceLayout.tsx`
- introduced a left pipeline rail for `Opportunity Queue`, `Approval Watch`, and `Conversion Handoff`, plus embedded focus and owner filters so the route now feels like one coherent workbench instead of a hero followed by filter cards
- moved the active route work into one dominant center pane with:
  - a queue lane for intake and pricing rows
  - an approval lane for owner response and deposit posture
  - a conversion lane plus project-seed follow-through
  - an inline action workspace that still lazy-loads the heavier intake / estimate / proposal / conversion editor only when opened
- replaced the old side-card detail stack with a quieter selected-opportunity context rail for packet readiness, conversion plan, and workflow paths
- added page-local styles in `src/styles.css` for preconstruction-specific row actions, owner-mix cues, detail grids, and action-surface spacing without reintroducing the older card wall

What remains partial:

- `PreconstructionDetail` itself still uses its earlier routed detail layout and has not yet been pulled into the same newer project-family shell
- the new `Preconstruction` workspace is structurally aligned, but some row/action density can still be tightened in a later whole-app UI refinement pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-02 / Schedule Rebuilt Into The Project-Family Workspace Shell

Milestone worked on:

- move `Schedule` out of the older `PageHero + toolbar + card/side-panel` composition and rebuild it into the same command-header, status-strip, left-rail, active-pane, and context-rail structure already used by the rewired project-family and operations routes

Summary of what was changed:

- replaced the older `Schedule` route architecture in `src/pages/Schedule.tsx` with the shared workspace shell from `src/components/projects/ProjectsWorkspaceLayout.tsx`
- kept the existing schedule service and project scoping behavior, but moved the route into one dominant active pane with:
  - `Event Queue`
  - `Date Lanes`
  - `By Project`
  - `Coordination`
- replaced the old selected-event `Card` detail panel with a quieter context rail for:
  - selected event posture
  - permit / AHJ context
  - partner coordination
  - blocker watch
  - preset coverage
- kept the action workspace intact through `ScheduleActionWorkspace`, but now mounts it inside the new active-pane structure instead of a separate legacy stage block
- added route-local CSS in `src/styles.css` for the new schedule workbench zones, date groups, feed-side actions, selected-event detail grid, and supporting watch lanes

What remains partial:

- `ScheduleActionWorkspace` itself still renders on the older inner `Card` surface and can be flattened later if the broader operations rework keeps moving
- `PreconstructionDetail` is now the clearest next routed holdout still living outside the newer workspace shell
- Vite's CJS Node API deprecation warning still remains

## 2026-04-02 / Preconstruction Detail Rebuilt + Build Permit Type Controls Expanded

Milestone worked on:

- move `PreconstructionDetail` out of the older routed hero/section/split-card composition and into the same project-family workspace shell already used by `Projects`, `Preconstruction`, `Estimator`, `Purchase Orders`, `Change Orders`, and `Schedule`
- expand Build permit and inspection staging controls so the local-only permit workflows use broader GC/remodel-friendly type pickers instead of plain free-text fields

Summary of what was changed:

- replaced the older routed `PreconstructionDetail` layout in `src/pages/PreconstructionDetail.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left workspace rail
  - dominant active pane
  - quieter context rail
- reorganized the routed opportunity detail into explicit internal lanes for:
  - `Overview`
  - `Packet Readiness`
  - `Conversion Plan`
  - `Kickoff Seeds`
- kept the heavier estimate / proposal / conversion editor lazy-loaded, but now mounted it inside the center pane instead of a legacy page-stage block
- moved the current opportunity signal, workflow paths, and lane-specific support posture into the right rail so the routed detail now feels like part of the newer project-family system instead of a one-off detail page
- replaced the permit and inspection free-text inputs in `src/components/permits/PermitActionWorkspace.tsx` with broader Build-specific dropdowns plus `Custom` fill paths, covering GC/remodel-friendly permit types such as building, plumbing, HVAC, framing, foundation, structural, demolition, roofing, grading, occupancy, and broader inspection types such as footing, foundation, framing, rough trade inspections, insulation, drywall, and final inspections
- extended `src/styles.css` so the permit action workspace styles now cover `select` controls and custom fill fields without widening backend scope

What remains partial:

- the standalone `/permits` route still uses the older hero/card-stack route layout and should be brought into the newer workspace shell later
- on the Project page, permit posture should continue to stay paired with `Inspections` as one contractor workflow with internal lanes instead of becoming a separate top-level project submenu
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Project Detail Permits & Inspections Split Into Internal Lanes

Milestone worked on:

- align Build's Project-page compliance IA more directly with the newer Volt direction by keeping permits and inspections together as one paired project workspace while making the internal workbench behave as distinct operational lanes

Summary of what was changed:

- updated `src/components/projectWorkspace/ProjectWorkspacePage.tsx` so the Project-page `Permits & Inspections` module now uses explicit internal lanes:
  - `Inspections`
  - `Permits`
  - `Results`
  - `Files`
- replaced the old anchor-style mixed inspection navigation with a tabbed lane strip and lane summary bar inside the active project workspace
- changed the center pane so only one compliance lane is active at a time:
  - `Inspections` now focuses on queue plus prep watch
  - `Permits` now focuses on filing / approval / expiration posture
  - `Results` now focuses on corrections, reinspections, and result history
  - `Files` now focuses on permit / inspection shelf records plus missing evidence
- made the right rail switch with the selected compliance lane instead of repeating one generic inspection sidebar
- kept Build-specific permit and inspection type depth intact, including the broader GC/remodel-friendly dropdowns and `Custom` fill path already added in the permit action workspace

What remains partial:

- the standalone `/permits` route still needs to move onto the newer workspace shell so route-level compliance review matches the updated Project-page model
- the new `Permits & Inspections` lane tabs are internal state only right now and are not yet deep-linked in the URL
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Permits Route Gains Project-First Separation Controls

Milestone worked on:

- make the standalone compliance route easier to manage by project so permits do not blur together across jobs while the route still lives on its older page shell

Summary of what was changed:

- updated `src/pages/Permits.tsx` so the standalone route now exposes a dedicated project filter row using the visible project snapshots
- added route-level project scoping from the `/permits` page itself, not only by arriving with `?project=` from another module
- changed the default permit queue rendering so, when not scoped to a single job, permit rows are grouped into explicit per-project sections with:
  - project name
  - client
  - current phase
  - open permit count
  - scheduled inspection count
  - correction count
  - document-watch count
- added project-level actions directly inside those grouped permit sections:
  - `Scope Queue`
  - `Open Project`
- added side-panel `Project Permit Watch` context so the selected permit's project posture remains visible without leaving the route
- extended `src/styles.css` with lightweight grouped-permit and project-filter styles so the new management structure reads clearly

What remains partial:

- `/permits` still uses the older hero / section / split-card route shell and should still move onto the newer workspace shell later
- project scoping is now much easier from inside `/permits`, but view state and search are still not URL-deep-linked beyond `?project=`
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Permits Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the project-first compliance route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/permits` hero / controls / split-card composition in `src/pages/Permits.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- moved direct project scoping into the left rail so permits can be separated by job more intentionally without dropping back into a generic filter stack
- preserved the newer project-first management behavior:
  - `?project=` scoping
  - grouped permit sections by project when unscoped
  - selected-project permit watch in the context rail
- reorganized the center pane into explicit compliance lanes for:
  - `Permit Queue`
  - `Inspections`
  - `Corrections`
  - `By Project`
- kept the action workspace local-only but mounted it inside the active pane instead of a legacy page-stage block
- replaced the old side-card stack with quieter permit summary, inspection timeline, project permit watch, and execution-posture sections in the new context rail

What remains partial:

- `/permits` now matches the newer workspace shell, but its view and focus state still are not URL-deep-linked beyond `?project=`
- some inner permit groups still use older row styling and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Daily Logs Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the field-history route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/logs` hero / controls / split-card composition in `src/pages/Logs.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- added direct project scoping into the route rail so field-history review can be separated by job without relying only on upstream `?project=` handoff
- reorganized the center pane into explicit field-journal lanes for:
  - `Journal`
  - `By Project`
  - `By Phase`
  - `Attention`
- kept the action workspace local-only but mounted it inside the active pane instead of a legacy page-stage block
- rebuilt the support posture around quieter right-rail sections for:
  - selected field record
  - field notes
  - linked proof
  - execution posture
- replaced the older blocker / movement / coverage card stack with flatter grouped watch lanes and denser workspace-feed rows

What remains partial:

- `/logs` view and focus state are still not URL-deep-linked beyond `?project=`
- some inner watch lanes and row treatments can still be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Crew Time Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the labor operations route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/crew-time` hero / toolbar / split-card composition in `src/pages/CrewTime.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- moved direct project and crew scoping into the route rail so labor review can separate by job or worker without depending only on upstream scoped handoff
- reorganized the center pane into explicit labor lanes for:
  - `Journal`
  - `By Project`
  - `By Crew`
  - `Cost Watch`
- kept the local-only action workspace but mounted it inside the active pane instead of a legacy page-stage block
- replaced the older overtime / cost-watch / coverage card stack with flatter watch lanes and denser workspace-feed rows
- rebuilt the support posture around quieter right-rail sections for:
  - selected labor entry
  - linked records
  - workflow paths
  - coverage watch

What remains partial:

- `/crew-time` view and focus state are still not URL-deep-linked beyond project / employee scope
- the route still reuses the older card-based action workspace component inside the active pane and can be flattened further later
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Field Capture Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the field-proof route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/field-capture` hero / workspace-stage / split-card composition in `src/pages/FieldCapture.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- moved direct project scoping into the route rail so field-proof review can separate by job without relying only on upstream project handoff
- reorganized the center pane into explicit field-proof lanes for:
  - `Capture Queue`
  - `Offline Lane`
  - `Sync Watch`
  - `By Project`
- kept the local-only action workspace inside the active pane instead of a legacy page-stage block
- kept the upload-recovery stack local-only but moved it into the active pane so staged photos and PDFs read like part of the route workbench instead of a detached support card
- rebuilt the support posture around quieter right-rail sections for:
  - selected proof set
  - linked records
  - workflow paths
  - project proof watch
  - execution posture

What remains partial:

- `/field-capture` view and focus state are still not URL-deep-linked beyond `?project=`
- the route still reuses an older card-based action workspace and upload queue component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone RFI / Submittals Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the clarification / approval route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/rfi-submittals` hero / toolbar / split-card composition in `src/pages/RfiSubmittals.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- moved direct project scoping into the route rail so clarification and approval review can separate by job without relying only on upstream project handoff
- reorganized the center pane into explicit clarification lanes for:
  - `Queue`
  - `Response Watch`
  - `Approval Lane`
  - `By Project`
- kept the local-only action workspace inside the active pane instead of an older page-stage block
- replaced the older returned/project-coverage card stack with flatter watch lanes and denser workspace-feed rows
- rebuilt the support posture around quieter right-rail sections for:
  - selected clarification
  - linked records
  - workflow paths
  - project clarification watch
  - execution posture

What remains partial:

- `/rfi-submittals` view and focus state are still not URL-deep-linked beyond `?project=`
- the route still reuses the older card-based action workspace component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Punch List Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the punch / closeout-quality route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/punch-list` hero / page-stage / split-card composition in `src/pages/PunchListPage.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- added direct project scoping into the route rail so punch review can separate by job without relying only on upstream project handoff
- reorganized the center pane into explicit closeout-quality lanes for:
  - `Punch Queue`
  - `By Area`
  - `By Trade`
  - `Walkthrough`
- kept the local-only action workspace inside the active pane instead of the older page-stage block
- replaced the older grouped cards and detail-side-card stack with flatter grouped sections, denser workspace-feed rows, and quieter right-rail sections for:
  - selected punch item
  - linked docs / proof
  - linked tasks
  - recent field context
  - project closeout watch
  - execution posture

What remains partial:

- `/punch-list` view and focus state are still not URL-deep-linked beyond `?project=`
- the route still reuses the older card-based `PunchActionWorkspace` component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-03 / Standalone Closeout Route Moves Onto Newer Workspace Shell

Milestone worked on:

- carry the finish-side turnover and warranty route onto the same command-header / status-strip / rail workspace system now used across the newer project-family and contractor-heavy routes

Summary of what was changed:

- replaced the older `/closeout` hero / section / side-card composition in `src/pages/Closeout.tsx` with the shared `ProjectsWorkspaceLayout` shell:
  - command header
  - status strip
  - left mode rail
  - dominant active pane
  - quieter context rail
- added direct project scoping into the route rail so turnover review can separate naturally by job instead of living in one blended finish-side queue
- reorganized the center pane into explicit finish-side lanes for:
  - `Closeout Queue`
  - `Turnover Lane`
  - `Warranty Watch`
  - `By Project`
- kept the local-only action workspace inside the active pane instead of the older page-stage block
- replaced the older detail-side-card stack with quieter right-rail sections for:
  - selected closeout package
  - linked records
  - checklist / signoff watch
  - project turnover watch
  - execution posture

What remains partial:

- `/closeout` view and focus state are still not URL-deep-linked beyond `?project=`
- the route still reuses the older card-based `CloseoutActionWorkspace` component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-04 / Full App UI Sweep And New-Shell Adoption Map

Milestone worked on:

- sweep the routed Build app after the latest project-family and contractor-heavy route work so the next UI wave is driven by the real remaining legacy-shell holdouts instead of guesswork

Summary of what was reviewed:

- audited `src/App.tsx` and all routed page files in `src/pages`
- classified routed surfaces by whether they already use the newer workspace shell or still rely on the older `PageHero` / `PageSection` / `PageWorkspaceStage` composition
- separated the app into the next realistic UI rework waves instead of treating every remaining route as equal priority

What the sweep showed:

- the newer workspace shell is already in place across the visible project-family and contractor-heavy routes:
  - `/projects`
  - `/projects/archive`
  - `/preconstruction`
  - `/preconstruction/:id`
  - `/estimates`
  - `/purchase-orders`
  - `/change-orders`
  - `/schedule`
  - `/permits`
  - `/logs`
  - `/crew-time`
  - `/field-capture`
  - `/rfi-submittals`
  - `/punch-list`
  - `/closeout`
- `ProjectDetail` is not a standard shell-holdout; it already has its own newer workspace direction and should keep being refined as a custom project workspace instead of being force-converted back into a generic route shell
- the highest-priority remaining legacy-shell holdouts are now the core top-level surfaces:
  - `/dashboard`
  - `/documents`
  - `/finance`
  - `/invoices`
  - `/expenses`
- the next holdout wave after that is the people / relationship layer:
  - `/clients`
  - `/clients/:id`
  - `/team`
  - `/team/:id`
  - `/vendors`
  - `/vendors/:id`
- the following wave is the company / admin layer:
  - `/company-workspace`
  - `/settings`
  - `/communications`
  - `/activity`
  - `/admin`
  - `/learning-center`
- lower-priority secondary detail or utility holdouts still on the older shell include:
  - `/estimates/:id`
  - `/tasks`
  - `/project-outcomes`
  - `/pricing`
  - `/get-started`

What remains partial:

- this sweep was an architecture / prioritization pass, not a route rewrite pass
- the newer route shell still needs a follow-up flattening pass across older inner action workspace components that continue to mount `Card`-based surfaces inside upgraded routes
- Vite's CJS Node API deprecation warning still remains

## 2026-04-04 / Finance Family Moves Onto Newer Workspace Shell

Milestone worked on:

- start the next top-level UI rework wave by rebuilding the finance-family routes so `Finance`, `Invoice Center`, and `Expense Review` stop living on the older `PageHero` / `PageSection` / `PageSplitLayout` stack

Summary of what changed:

- rebuilt `/finance` onto the newer command-header / status-strip / left-rail / active-pane / context-rail shell
- kept the existing finance data model and action-time finance workspace intact while replacing the outer page architecture
- rebuilt `/invoices` onto the same newer shell so billing review now matches the reworked contractor-heavy routes instead of the older hero/card composition
- rebuilt `/expenses` onto the same newer shell so cost review, receipt recovery, and project-cost continuity now read as part of the same top-level finance family
- preserved project scoping through `?project=` across all three routes
- preserved local-only finance actions through the lazy `FinanceActionWorkspace` instead of widening backend behavior

What improved in repo reality:

- `/finance` now uses:
  - finance scope / focus / workspace / flow filters in the left rail
  - one dominant active pane for `Collections`, `Job Cost`, `Project Queue`, and `Reports`
  - a quieter right rail for selected-job posture, estimate baseline continuity, and lane-specific summary context
- `/invoices` now uses:
  - status filters and quick actions in the left rail
  - one active queue pane for billing rows and project billing watch
  - a quieter right rail for selected invoice, follow-up/payments, and project billing continuity
- `/expenses` now uses:
  - status and cost-type filters in the left rail
  - one active queue pane for cost rows and project cost watch
  - a quieter right rail for selected expense, project cost continuity, and receipt-recovery posture

What remains partial:

- `Documents` and `Dashboard` are still the clearest remaining top-level legacy-shell holdouts from the current UI wave
- the finance-family routes still reuse some older inner row/action surfaces and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still remains

## 2026-04-04 / Documents And Dashboard Move Onto Newer Workspace Shell

Milestone worked on:

- finish the current top-level UI rework wave by moving `Documents` and `Dashboard` off the older `PageHero` / `PageSection` stack and onto the same newer command-header / status-strip / left-rail / active-pane / context-rail shell already used across the rewired project and operations routes

Summary of what changed:

- rebuilt `/documents` as a real file-room workspace with:
  - a left rail for workspace, focus, display, category, and scope controls
  - one dominant active pane with `Library`, `Projects`, `Activity`, and `Governance` lanes
  - list/gallery file browsing with embedded selected-file preview
  - upload recovery kept inside the active workspace instead of a detached admin section
  - a quieter right rail for selected-file posture, missing-file watch, storage watch, and company handoff
- rebuilt `/` (`Dashboard`) onto the same newer workspace shell while keeping it lighter and summary-first instead of turning it into another heavy control center
- preserved the calmer Dashboard content direction by keeping:
  - `Today`
  - project queue
  - support watch
  - field queue
  - signal watch
  inside clearer workspace lanes rather than a hero plus section wall
- preserved existing local-only provider logic and route behavior instead of widening backend scope

What improved in repo reality:

- `/documents` now feels like a file-control workspace instead of a stacked document hub:
  - `Library` for active file review
  - `Projects` for project file rooms and missing-file watch
  - `Activity` for uploads and audit movement
  - `Governance` for permission watch, governance queue, and share investigations
- `/dashboard` now reads like an operations workspace instead of a hero with appended sections:
  - left rail for focus and workspace mode
  - one active pane for `Queue`, `Support`, `Field`, and `Signals`
  - a quieter right rail for command state, next moves, and setup/inspection/collections watch
- the last top-level legacy-shell holdouts from the current sweep are no longer `Dashboard` and `Documents`; the next UI wave should now move into the people / relationship layer and then the company / admin layer

What remains partial:

- `Documents` still reuses the older `DocumentPreviewWorkspace` inner card surface inside the active pane and can be flattened further in a later consistency pass
- `Dashboard` now has the right shell, but its inner rows can still be tightened further over time
- Vite's CJS Node API deprecation warning still remains

## 2026-04-05 / People Directory Routes Move Onto Newer Workspace Shell

Milestone worked on:

- start the next top-level UI wave by moving the people-directory routes onto the newer command-header / status-strip / left-rail / active-pane / context-rail shell so `Clients`, `Team`, and `Vendors` stop living on the older `PageHero` / `PageSection` / `Card` stack

Summary of what changed:

- rebuilt `/clients` onto the newer workspace shell while preserving the provider-backed client directory logic, selected relationship context, client action workspace, linked project continuity, and preset-watch follow-through
- rebuilt `/team` onto the newer workspace shell while preserving roster filtering, selected-member context, local-only invite/access/lifecycle action staging, linked-project drilldowns, and route-guard follow-through
- rebuilt `/vendors` onto the newer workspace shell while preserving project scoping, partner focus/kind filtering, grouped trade/project partner views, the local-only vendor action workspace, and selected-partner packet/payment context
- kept the existing backend-ready service boundaries intact instead of changing data contracts or widening backend scope

What improved in repo reality:

- `/clients` now uses:
  - a left rail for workspace, filter, sort, display, and route jumps
  - one dominant active pane for `Queue`, `Approvals`, `Balance Watch`, and `Recent Touches`
  - a quieter right rail for selected relationship posture, linked project watch, and preset/defaults watch
- `/team` now uses:
  - a left rail for workspace, role/status filtering, and route jumps
  - one dominant active pane for `Roster`, `Lifecycle`, `Activity Watch`, and `Access / Guards`
  - a quieter right rail for selected member posture, next follow-through, linked project pressure, and workflow-path watch
- `/vendors` now uses:
  - a left rail for workspace, partner focus, kind filtering, and project/finance jumps
  - one dominant active pane for `Directory`, `By Trade`, `By Project`, and `Signals`
  - a quieter right rail for selected partner posture, assignments, and compliance/agreement watch

What remains partial:

- `Client Detail`, `Team Member Detail`, and `Vendor Detail` still sit on the older routed-detail layout and are now the clearest next people-layer holdouts
- the reused inner action workspaces (`ClientActionWorkspace`, `TeamActionWorkspace`, `VendorActionWorkspace`) still carry older card-style surfaces and can be flattened later without reopening the outer page shell
- Vite's CJS Node API deprecation warning still remains

---

## 2026-04-18 — Volt-Sync: Invoice Safeguards, Client Report, Mobile Tightening, Company Admin Readiness

What triggered:

- Nayeem requested porting recent Volt UI upgrades (last ~10 days) into Build

What was ported:

1. **Invoice lifecycle safeguards** — `voided` status added to `BuildInvoiceStatus` and `deliveryStatus` field to `BuildInvoiceRecord`. New `src/utils/invoiceState.ts` provides `isVoidedInvoice`, `isCommittedInvoice`, `canDeleteInvoice`, `canVoidInvoice`, `getActiveBillingTotal`, `getActiveOpenBalance`. The Invoices page now excludes voided records from open-balance totals, adds a Voided filter and KPI pill, and protects committed invoices from deletion.

2. **Client Project Report** — new configurable report builder at `/projects/:projectId/report`. Section config in `src/utils/clientProjectReport.ts` with 10 sections (Overview, Scope & Phases, COs, Billing, Payments, Selections, Permits, Punch, Comms, Closeout) and 4 presets (Full, Progress, Billing, Closeout). Build adds Selections, Punch, and Scope sections beyond Volt's original 7. Print CSS hides config UI. Intro/closing note fields.

3. **Phone-width mobile CSS (420px)** — tighter module rail items, status pills, command headers, and button rows on narrow phones. Ported from Volt commit 7190e63.

4. **Company Workspace admin readiness** — readiness stat tile grid with Identity, Team Access, Defaults, and Billing tiles, each tone-aware with left border color. Responsive 420px grid. Mobile action overflow menu CSS pattern ported from Volt commit cc27350.

Files changed:

- `src/lib/data/backendTypes.ts` — `BuildInvoiceStatus` + `BuildInvoiceRecord.deliveryStatus`
- `src/utils/invoiceState.ts` — **new** invoice safeguard util
- `src/utils/clientProjectReport.ts` — **new** report section/preset config
- `src/utils/toneMappers.ts` — voided tone handling
- `src/pages/Invoices.tsx` — voided filter, safe totals, KPI
- `src/pages/ClientProjectReport.tsx` — **new** report page
- `src/pages/CompanyWorkspace.tsx` — readiness tile grid
- `src/App.tsx` — client report route
- `src/styles.css` — readiness tiles, client report, phone-width mobile, overflow menu CSS
- `CURRENT_SPRINT_BOARD.md` — milestone entry

Verification:

- `tsc --noEmit` passes clean (zero errors)
- `npm run build` fails only due to environment mismatch (Windows node_modules on Linux VM; not a code issue)

---

## Session: 2026-04-18 (continued) — Finance deepening + Chat module

### Finance deepening

Invoice Center active pane upgraded with three new sections replacing the flat billing queue:

1. **Invoice Status Guide** — visual card grid explaining Draft/Voided/Committed lifecycle states. Each card has a tone-colored left border and concise description. Uses `data-tone` attribute for CSS-driven color.

2. **Selected Invoice Detail** — stat strip showing amount, paid, open, status, source, issue date, due date. Action buttons for Delete Draft (guarded by `canDeleteInvoice`) and Void Invoice (guarded by `canVoidInvoice`). Committed and Voided badges shown contextually. Links to Client Project Report with billing preset.

3. **Invoice Ledger** — lifecycle-grouped display separating Active, Paid, Draft, and Voided invoices. `buildInvoiceLedgerGroups()` function classifies invoices into groups with human-readable labels and metadata. Filter buttons let the user scope to a single group. Per-group badge counts use tone-aware colors.

New CSS classes: `.invoice-status-guide` (guide + grid + card), `.invoice-detail-strip` (stat strip), `.invoice-ledger-groups` (grouped list), `.button-danger`, `.button-warning`, `.button-sm` (utility button variants). 420px responsive breakpoints included.

### Chat module — full build

Complete in-app messaging system built from scratch, following Build's provider/service/view architecture.

**Data types** (`src/lib/data/backendTypes.ts`):
- `BuildChatThreadType` — 8 thread categories: general, rfi, change-order, schedule, billing, punch, closeout, safety
- `BuildChatThreadStatus` — open, resolved, archived
- `BuildChatMessageStatus` — sent, delivered, read
- `BuildChatParticipant` — userId, displayName, role (7 roles from owner to viewer)
- `BuildChatMention` — mention targeting with offset/length for rich-text rendering
- `BuildChatAttachment` — file references with type and size
- `BuildChatMessageRecord` — message with sender, body, mentions, attachments, status
- `BuildChatThreadRecord` — thread with participants, last message, unread count, pinned state, linked record reference
- `BuildChatQuery` — extends `BuildListQuery` with focus, threadType, threadStatus filters
- `BuildChatFocus` — 6 focus modes: all, unread, mentions, pinned, resolved, archived

**Service contract** (`src/lib/services/contracts.ts`):
- `ChatThreadSummaryView` — thread with preview, sender name, activity date, counts
- `ChatWorkspaceView` — threads, messages, activeThreadId, summary stats, focus lanes, type lanes, project coverage
- `ChatService` — `getChatWorkspace(query?)` + `getThreadMessages(threadId)`

**Mock service** (`src/lib/services/chatWorkspace.ts` — **new**, 311 lines):
- 6 seed participants (owner, PM, field lead, admin, sub, client)
- 14 seed messages across 7 threads and 3 projects (Maple Ridge, Lakewood, Cedar Point)
- Messages include mentions (@Jordan Lee, @Dave Rivera) and attachments (Draw4_Revised.pdf)
- Thread types cover general, RFI, billing, punch, schedule, change-order, safety
- Workspace builder with search, focus, type, status, and project filters
- Pinned threads sort first, then by last activity

**Chat page** (`src/pages/Chat.tsx` — **new**, 491 lines):
- Full command workspace layout with three-zone split
- Mode rail: focus filters (all/unread/mentions/pinned/resolved/archived), thread type filters, project coverage links
- Active pane: search bar, selectable thread list with unread badges and type tags, message pane with sender roles and relative timestamps, read-only composer (activates with live backend)
- Context rail: workspace state, thread detail, participant list
- Own messages highlighted with accent-tinted background

**Inbox page** (`src/pages/Inbox.tsx` — **new**, 306 lines):
- Cross-project triage view for unread/mention/pinned threads
- Filter rail with all/unread/mentions/pinned
- Project coverage sidebar with unread counts
- Thread cards linking to Chat workspace
- Summary stats in context rail

**Project integration**:
- `Chat` tab added to `projectDetailTabs` in `projectDetailRouting.ts`
- All 4 Record maps in `ProjectDetail.tsx` updated (tabDescriptions, tabRoutes, tabDisplayLabels, workspaceTitles, moduleNavCounts)
- Shell navigation: Inbox and Chat entries added to workspace group in `config/shell.ts`
- All 6 shell routing functions updated to include `/inbox` and `/chat` routes
- Routes registered in `App.tsx`

**CSS** (`src/styles.css`):
- `.chat-message-list` — scrollable message container (500px max, 350px on mobile)
- `.chat-message` / `.chat-message-own` — message bubble with accent-tinted own messages
- `.chat-message-header` — sender, role badge, timestamp
- `.chat-message-body` — message text
- `.chat-attachment-pill` — file attachment indicator
- `.chat-composer` — textarea + send button + helper text
- 420px responsive: role badges hidden, tighter gaps

Files changed:

- `src/lib/data/backendTypes.ts` — chat types, `BuildModuleKey` + `'chat'`
- `src/lib/services/contracts.ts` — `ChatService`, `ChatWorkspaceView`, `ChatThreadSummaryView`, `BuildServices.chat`
- `src/lib/services/chatWorkspace.ts` — **new** mock chat service with seed data
- `src/lib/services/localBuildServices.ts` — wired `createChatService()` into `BuildServices`
- `src/pages/Chat.tsx` — **new** chat workspace page
- `src/pages/Inbox.tsx` — **new** inbox triage page
- `src/pages/Invoices.tsx` — invoice status guide, detail strip, ledger groups
- `src/pages/ProjectDetail.tsx` — Chat tab in all Record maps
- `src/utils/projectDetailRouting.ts` — `'Chat'` added to tabs array
- `src/config/shell.ts` — inbox + chat nav entries and routing
- `src/App.tsx` — `/chat`, `/inbox` routes
- `src/styles.css` — invoice UI CSS, chat CSS, 420px responsive
- `CURRENT_SPRINT_BOARD.md` — milestone entries
- `ROADMAP_EXECUTION_LOG.md` — this entry

Verification:

- `tsc --noEmit` passes clean (zero errors)
- All new pages follow the established command workspace layout pattern
- Chat service is mock-backed with realistic construction project seed data
- Module key `'chat'` registered; project detail tab wired end-to-end

---

## Session: Five-Priority Execution Pass — 2026-04-19

**Scope**: Dashboard + Project Detail calmer first-screens, Company Workspace depth, Investor/flipper variant depth in Project Outcomes, Finance mock report-generation workflow, Field mode completeness pass

### 1. Dashboard + Project Detail Calmer First-Screens

Trimmed verbose copy across Dashboard.tsx and ProjectDetail.tsx overview to reduce cognitive load on landing. Loading titles shortened, eyebrows simplified, section subtitles cut to essentials.

### 2. Company Workspace Depth

Added two new inline cards to the Company Workspace overview section:
- **Team Roster card**: shows first 6 employees with account status badges, role tags, labor class, and invite state. Links to full Team surface and Access Policies.
- **Document Governance card**: shows visible document count, governance key count, communication preset count, storage usage percent. Chips showing each governance key. Links to Documents workspace and Governance Settings.
- Trimmed all 5 section rail descriptions, header subtitle, loading/error state copy.

### 3. Investor/Flipper Variant Depth in Project Outcomes

Added investment-style return metrics to `ProjectOutcomeDetailPanel.tsx`:
- ROI, hold period, annualized return, and disposition costs in a metric grid
- Acquisition timeline with closing date display and hold-period calculation
- Investor export pack framing: document category breakdown (acquisition/financial/photo/closeout) with readiness state

Added portfolio-level investor metrics strip to `ProjectOutcomes.tsx`:
- Portfolio ROI, actual ROI, active capital, and exit pipeline stats

### 4. Finance Mock Report-Generation Workflow

Replaced the simple report pack list in `FinanceActionWorkspace.tsx` "prepare-report" action with a 4-stage interactive workflow:
1. **Select**: Choose from 5 report types (Job Cost, Collections, Budget vs Actual, Executive Summary, Owner Billing)
2. **Scope**: Select projects and date range with select-all/clear controls
3. **Preview**: See scoped metrics, project list, and expected output format
4. **Generated**: Mock completion state with format/date/status confirmation

Full back/forward navigation, sidebar guidance at each stage, and format-specific output descriptions (PDF vs Excel).

### 5. Field Mode Completeness Pass

Added `useBuildFieldMode()` hook to 5 field-relevant pages that were missing it:
- **Chat.tsx**: field subtitle "Quick field messages, RFIs, and crew coordination."
- **Inbox.tsx**: field subtitle "Unread messages and mentions across your jobs."
- **Expenses.tsx**: field subtitle "Log receipts, material costs, and field expenses."
- **Invoices.tsx**: field subtitle "View billing status and open balances from the field."
- **ChangeOrders.tsx**: field subtitle "Scope changes, approvals, and field-initiated COs."

Each page shows a "field mode" tag in header meta when active. Total field-mode-aware pages: 20 (up from 15).

Files changed:

- `src/pages/Dashboard.tsx` — copy trimming (8 edits)
- `src/pages/ProjectDetail.tsx` — overview copy trimming (6 edits)
- `src/pages/CompanyWorkspace.tsx` — Team Roster card, Document Governance card, 7 copy trims
- `src/components/projectOutcomes/ProjectOutcomeDetailPanel.tsx` — investor ROI metrics, acquisition timeline, export pack framing
- `src/pages/ProjectOutcomes.tsx` — portfolio-level investor metrics strip
- `src/components/finance/FinanceActionWorkspace.tsx` — 4-stage report generation workflow (ReportGenerationWorkflow component)
- `src/pages/Chat.tsx` — field mode import, hook, header awareness
- `src/pages/Inbox.tsx` — field mode import, hook, header awareness
- `src/pages/Expenses.tsx` — field mode import, hook, header awareness
- `src/pages/Invoices.tsx` — field mode import, hook, header awareness
- `src/pages/ChangeOrders.tsx` — field mode import, hook, header awareness
- `CURRENT_SPRINT_BOARD.md` — milestone entry
- `ROADMAP_EXECUTION_LOG.md` — this entry

Verification:

- `tsc --noEmit` passes clean (zero errors) after all changes
- All edits follow established Build patterns (provider/service/view, command workspace layout, tone mappers, field mode context)
- No new dependencies or services introduced — all changes work with existing data structures

---

## Session: 2026-04-19 — Field-Facing Page Deepening Pass

Context: continued from five-priority execution pass. Identified 4 thin field-facing pages (Closeout, Expenses, Schedule, Vendors) and deepened each with substantive new panels, workflows, and field mode support.

### Changes

**Closeout (505→645 lines) + CloseoutActionWorkspace (393→602 lines)**
- Added `useBuildFieldMode()` with field-aware subtitle and meta tag
- Added Warranty Severity Breakdown panel: high/medium/low/overdue counts, priority issue rows
- Added Turnover Document Checklist: 10 required/optional categories with received/missing status
- Added Final Inspection & Completion panel: certificate of completion readiness, blocker enumeration, actionable buttons
- StageCloseout replaced with 4-step multi-stage workflow: Document Checklist → Billing & Signoff → Final Review → Staged
- LogWarrantyIssue replaced with 4-step capture workflow: Capture → Classify (severity selector) → Assign (sub contact, callback window) → Staged
- Trimmed verbose loading/error copy strings

**Expenses (441→499 lines)**
- Added Approval Pipeline panel: draft/committed/posted breakdown with totals and missing receipt alerts
- Added Cost Category Breakdown panel: clickable per-type distribution with percentage and cost totals

**Schedule (680→779 lines)**
- Added Milestone Dependencies panel: upstream predecessors, downstream successors, same-day overlap
- Added Critical Path Watch panel: events scored by overdue/delayed/conflict/inspection, top-5 display
- Trimmed verbose loading/error copy

**Vendors (588→675 lines)**
- Added Insurance & Expiration Watch panel: COI/license/W-9/safety/waiver tracking, expiring alerts, required-category checklist
- Added Compliance Matrix panel: cross-partner compliance/payment/packet/at-risk aggregates with drill-down
- Trimmed verbose loading/error copy

### Files Changed

- `src/pages/Closeout.tsx` — field mode, 3 new context rail panels, copy trimming
- `src/components/closeout/CloseoutActionWorkspace.tsx` — 2 multi-stage workflows (StageCloseoutWorkflow, WarrantyIssueWorkflow)
- `src/pages/Expenses.tsx` — approval pipeline, cost category breakdown
- `src/pages/Schedule.tsx` — milestone dependencies, critical path watch, copy trimming
- `src/pages/Vendors.tsx` — insurance expiration, compliance matrix, copy trimming
- `CURRENT_SPRINT_BOARD.md` — milestone entry
- `ROADMAP_EXECUTION_LOG.md` — this entry

Verification:

- `tsc --noEmit` passes clean (zero errors) after all changes
- All edits follow established Build patterns (provider/service/view, command workspace layout, tone mappers, field mode context)
- No new types, services, or dependencies introduced — all panels derive from existing data structures

---

## Session: Workspace Page Deepening — 2026-04-19

### Summary
Deepened 4 thin workspace pages (Inbox, Chat, Activity, Admin) with substantive new context rail panels, computed analytics, priority-weighted lists, and richer selected-item detail. Total +716 net lines, all type-checked clean.

### Files Changed
- `src/pages/Inbox.tsx` (308→531): Thread preview, priority triage, type distribution, project activity stats
- `src/pages/Chat.tsx` (493→650): Participant roles, sender activity, mention tracking, attachment gallery
- `src/pages/Activity.tsx` (510→661): Module breakdown, actor attribution, day summary, related events
- `src/pages/Admin.tsx` (538→723): Feature flag impact, access policy matrix, route posture, account breakdown

### Verification
- `tsc --noEmit`: clean after each file
- No new types or services added — all panels derived from existing workspace view data

---

## Session: Supabase Backend + Demo Flow + Mobile Polish + Landing Page — 2026-04-29

### Summary
Activated Supabase backend for Projects, Clients, and Workspace (hybrid read mode). Fixed critical env wiring bug (`createSupabaseDraftConfig` was receiving empty source). Added RLS anon-read policies. Seeded 5 clients, 8 projects with finance/phases/tasks data. Then shipped 3 strategic features: interactive 8-step demo flow page (`/demo`), mobile field polish CSS pass (+140 lines), and standalone landing page with waitlist form. Also added `START.bat` for Windows double-click launch.

### Files Changed
- `.env` — Created with `supabase-draft` provider + live credentials
- `src/lib/supabase/createSupabaseDraftProvider.ts` — Pass `import.meta.env` to config
- `src/pages/DemoFlow.tsx` — New 325-line interactive lifecycle walkthrough
- `src/App.tsx` — Added DemoFlow lazy import + `/demo` route
- `src/config/shell.ts` — Registered `/demo` route in navigation
- `src/styles.css` — +140 lines mobile field polish (touch targets, overflow, safe area)
- `landing/index.html` — New standalone marketing/landing page
- `START.bat` — New Windows batch dev server launcher
- `CURRENT_SPRINT_BOARD.md` — Updated with both milestones

### Verification
- `tsc --noEmit`: zero errors
- Supabase provider pipeline verified end-to-end

---

## Session — 2026-04-30 — Dashboard Depth + Wizard Everywhere + Quick Capture

### Objective
Continue perfecting Build by deepening the dashboard and ensuring the NewProjectWizard is accessible from every major surface.

### What was done

**1. Dashboard Attention Center**
Added a contextual hero panel at the top of the dashboard showing the most critical issue (overdue tasks → at-risk projects → inspections → "all clear") with a compact stat strip and up to 3 linked attention cards. Adapts for field mode.

**2. Quick Capture Bar**
Always-visible input bar for fast task/log/expense creation. Shows shortcut links when empty, action buttons when text is entered.

**3. Wizard Everywhere**
Wired the NewProjectWizard portal into Dashboard, Preconstruction, and Estimates pages — so "New Project" is accessible from any major surface. Improved the Estimates empty state with a clear CTA path (New Project + Quick Budget).

### Files changed
- `src/pages/Dashboard.tsx` — Attention center, quick capture bar, wizard integration
- `src/pages/Preconstruction.tsx` — Wizard trigger + portal
- `src/pages/Estimates.tsx` — Wizard trigger + portal, improved empty state
- `src/styles.css` — Attention center + quick capture CSS (~160 lines)
- `CURRENT_SPRINT_BOARD.md` — Added UX Polish Batch milestone

### Verification
- `tsc --noEmit`: zero errors

---

## Session — 2026-04-29 (continued) — New Project Wizard

### Objective
Address user feedback: "the new project page needs some work, it's a bit hard to understand on how to create a project and estimate." The "New Project" button on Projects was routing to `/preconstruction` — a complex multi-lane pipeline workspace — instead of providing a clear guided creation flow.

### What was done
Built a `NewProjectWizard` modal component mirroring Volt's `EstimateWizardModal` pattern:

1. **3-step guided flow**: Project Basics → Scope & Budget → Review & Create
2. **Adaptive financial fields**: Form adapts based on selected financial mode — Revenue shows contract/deposit fields, Budget-Only shows purchase/rehab/holding/outcome fields, Hybrid shows both
3. **Portal-rendered modal**: Opens via `createPortal` from Projects page, closes on Escape or backdrop click
4. **Step indicator**: Visual progress dots with back-navigation to completed steps
5. **Review step**: Summarizes all entered data with projected outcome calculation for budget projects
6. **Success state**: Confirmation animation with auto-redirect to project queue
7. **Mobile responsive**: Full-screen on mobile (<640px), single-column form layout

Changed Projects page: "New Project" button now triggers the wizard; added "Pipeline" button for users who need the full preconstruction workspace.

### Files changed
- `src/components/projects/NewProjectWizard.tsx` — New (~340 lines)
- `src/pages/Projects.tsx` — Wizard integration (lazy import, portal, state toggle)
- `src/styles.css` — Wizard CSS section (~270 lines)
- `CURRENT_SPRINT_BOARD.md` — Added UX Parity milestone
- `ROADMAP_EXECUTION_LOG.md` — This entry

### Verification
- `tsc --noEmit`: zero errors

---

## Session — 2026-04-30 (continued) — Get Started Onboarding + Auth Page Shell

### Summary
Continued the UX polish batch. Rewrote the Get Started page from a static plan listing into a proper 6-step onboarding guide, and created the Auth page shell with login/signup/forgot-password flows.

### Changes

**GetStarted.tsx rewrite** — Replaced 95-line plan page with ~310-line onboarding flow:
- 6 setup steps with clickable step list (sidebar) and detail panel (main)
- Wizard integration for project creation step
- Quick Reference cards for key concepts
- Plan details section preserved at bottom

**Auth.tsx** — New standalone auth page (~280 lines):
- Login / Signup / Forgot password modes with validation
- Full signup form with name, email, password, company, phone, terms
- Success states with contextual navigation
- Google SSO placeholder
- Branded header with Build logo

**App.tsx restructure** — Conditional Layout wrapping:
- `AppRoutes` component checks `useLocation` against `AUTH_PATHS`
- Auth routes render without sidebar Layout
- All other routes render inside Layout as before

### Files changed
- `src/pages/GetStarted.tsx` — Rewritten
- `src/pages/Auth.tsx` — New
- `src/App.tsx` — Restructured with AppRoutes, Auth lazy import
- `src/styles.css` — +360 lines (onboarding steps + auth page)
- `CURRENT_SPRINT_BOARD.md` — Added milestone
- `ROADMAP_EXECUTION_LOG.md` — This entry

### Verification
- `tsc --noEmit`: zero errors

---

## Session — 2026-05-01 — 404 Page, Auth Wiring, Pricing Depth

### Summary
Filled remaining UX completeness gaps: proper 404 handling, auth link connectivity across the app, and a deep pricing page with feature comparison and FAQ.

### Changes

**NotFound.tsx** — New catch-all 404 page with helpful state panel and quick-link tiles to Dashboard, Projects, Estimator, and Get Started.

**Auth wiring** — Connected `/login` and `/signup` throughout:
- Shell Sign Out → `/login`
- Pricing hero → Sign Up Free + Sign In buttons
- Pricing self-serve plan tiles → `/signup?plan=X`
- Demo Flow → Sign Up Free button

**Pricing depth** — Expanded from 163 to ~300 lines:
- 27-row feature comparison table with categories and plan columns
- 6-item FAQ accordion with toggle state
- Bottom CTA section with signup/demo/get-started

### Files changed
- `src/pages/NotFound.tsx` — New
- `src/pages/Pricing.tsx` — Deepened
- `src/pages/DemoFlow.tsx` — Auth link
- `src/components/Layout.tsx` — Sign Out route
- `src/App.tsx` — NotFound route + import
- `src/styles.css` — +130 lines (pricing table + FAQ)
- `CURRENT_SPRINT_BOARD.md` — Added milestone
- `ROADMAP_EXECUTION_LOG.md` — This entry

### Verification
- `tsc --noEmit`: zero errors
