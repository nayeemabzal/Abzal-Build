# Abzal Build Implementation Status Verification

Verification date: 2026-04-01  
Verification scope: actual repo state in `C:\Users\gtbad\Apps\Abzal_Build`  
Verification method:

- checked current route definitions
- checked page files under `src/pages`
- checked shared shell / page-kit files
- checked core mock data, service contracts, provider-backed view models, and backend-planning docs
- ran a local TypeScript check
- ran a local production build

## Latest Verified Pass / Change Orders Moved Into The New Workspace Shell

What improved in repo reality:

- `src/pages/ChangeOrders.tsx` no longer renders through the older `PageHero`, `PageSection`, `PageWorkspaceStage`, split-grid, and detail-card route composition
- the route now uses the same lighter project-family workspace shell as the newer `Projects`, `Project Archive`, `Preconstruction`, `Estimator`, and committed-cost routes:
- command header
- status strip
- left rail
- dominant active pane
- quieter context rail
- the left rail now carries:
- `CO Queue`
- `Approval Watch`
- `Risk Watch`
- `By Project`
- embedded focus filters
- the center pane now acts like one scope-control workbench with:
- inline lazy action workspace
- queue, approval, risk, and project-coverage lanes rendered through the same workspace-feed language as the rest of the newer route family
- secondary support posture for approval/risk watch and project exposure without falling back to a tile wall
- the right rail now keeps selected-change, approval/billing watch, linked proof/follow-through, and execution posture visible without using the older stacked detail-panel card
- `src/styles.css` now includes page-local change-order shell support styles for route-side row actions, watch columns, and detail-grid posture inside that new shell
- local verification passes:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- lazy `ChangeOrders` now builds at about `31.20 kB`
- startup entry remains about `55.16 kB`

What remains partial:

- `ChangeOrderActionWorkspace` still uses its earlier inner `Card` treatment, even though it now renders inside the new action surface
- some inner editing/action density can still be tightened in a later whole-app refinement pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no Volt file changes
- no backend or Supabase activation
- no unrelated shell rewrite in this pass

## Latest Verified Pass / Purchase Orders Moved Into The New Workspace Shell

What improved in repo reality:

- `src/pages/PurchaseOrders.tsx` no longer renders through the older hero, toolbar, split-layout, and detail-panel route composition
- the route now uses the same lighter project-family workspace shell as the newer `Projects` routes:
- command header
- status strip
- left rail
- dominant active pane
- quieter context rail
- the left rail now carries:
- `Committed Queue`
- `Delivery Watch`
- `By Project`
- embedded focus filters
- embedded partner filters
- the center pane now acts like one committed-cost workbench with:
- inline lazy action workspace
- queue, delivery, and project-coverage lanes rendered through the same workspace-feed language as the rest of the project family
- watch-lane support for approval and invoice carryover
- vendor-coverage follow-through
- the right rail now keeps selected-commitment packet readiness, line rollup, and receiving/invoice posture visible without falling back to the older stacked detail panel
- `src/styles.css` now includes page-local purchase-order shell support styles for route-side row actions, watch columns, and detail-grid posture inside that new shell
- local verification passes:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- lazy `PurchaseOrders` now builds at about `24.55 kB`
- startup entry remains about `55.16 kB`

What remains partial:

- `PurchaseOrderActionWorkspace` still uses its earlier inner `Card` treatment, even though it now renders inside the new action surface
- `PurchaseOrderDetailPanel` is no longer driving the route and can stay retired or be rewritten later if needed
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no Volt file changes
- no backend or Supabase activation
- no unrelated shell rewrite in this pass

## Latest Verified Pass / Preconstruction Moved Into The Project-Family Shell

What improved in repo reality:

- `src/pages/Preconstruction.tsx` no longer renders through the older `PageHero`, toolbar, split-layout, and triple-card lane composition
- the route now uses the same lighter project-family workspace shell as the newer `Projects` routes:
- command header
- status strip
- left rail
- dominant active pane
- quieter context rail
- the left rail now carries:
- pipeline views for `Opportunity Queue`, `Approval Watch`, and `Conversion Handoff`
- embedded focus filters
- embedded owner filters plus owner-mix cues
- the center pane now acts like one workbench with:
- inline lazy-loaded action workspace
- queue/approval/conversion rows rendered through the same workspace-feed language as the rest of the project family
- project-seed follow-through in the conversion lane
- the right rail now keeps selected-opportunity packet readiness, conversion plan, and workflow paths visible without falling back to the older stacked card detail panel
- `src/styles.css` now includes page-local preconstruction support styles for row actions, owner-mix rows, and detail-grid posture inside that new shell
- local verification passes:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- lazy `Preconstruction` now builds at about `16.78 kB`
- startup entry remains about `55.16 kB`

What remains partial:

- `PreconstructionDetail` still uses its earlier routed detail layout and has not yet been moved into the same newer project-family shell
- some row/action density in the new preconstruction shell can still be tightened in a later whole-app refinement pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no Volt file changes
- no backend or Supabase activation
- no unrelated route or shell rewrite in this pass

## Latest Verified Pass / Project Estimator Promoted To Top-Level Module

What improved in repo reality:

- `src/components/projectWorkspace/ProjectWorkspacePage.tsx` now treats `Estimator` as a first-class Project module instead of a financial sub-tab
- the left project rail now includes:
- `Overview`
- `Financial Workspace`
- `Estimator`
- `Inspections`
- `Documents`
- `Progress`
- the `Financial Workspace` segmented controls now stay focused on commercial-control lanes:
- `Summary`
- `Scope`
- `Change Orders`
- `Labor`
- `Subs`
- `Expenses`
- the new estimator module now has its own internal subviews for:
- `Line Items`
- `Scope / Groups`
- `Versions`
- `Outputs`
- `Material Quotes`
- line-by-line estimating is materially more visible again because the estimator center pane now renders grouped scope blocks with `EstimateLineItemTable`, version switching, totals, quote references, and support lanes instead of burying that editing experience inside finance
- `src/pages/ProjectDetail.tsx` now maps `?tab=Estimating` to the top-level `estimator` workspace module instead of opening finance
- `src/styles.css` now includes page-local estimator workspace styles so the promoted estimator lane stays inside the new lighter Project shell instead of reverting to the older card stack
- local verification passes:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- `ProjectDetail` now builds at about `95.47 kB`
- lazy `EstimateDetail` now builds at about `23.64 kB`
- `Finance` now builds at about `48.60 kB`
- startup entry is about `55.16 kB`

What remains partial:

- estimator subview state is still local and is not yet deep-linked into URL params
- the estimator workspace structure is now correct, but some editing rows can still be tightened in a later Project-page-only refinement pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no Volt file changes
- no backend or Supabase activation
- no unrelated route or shell rewrite in this pass

## Latest Verified Pass / Project Detail Financial Lane Controller

What improved in repo reality:

- `src/components/projectWorkspace/ProjectWorkspacePage.tsx` now treats the Project Detail financial sub-menu as a real lane controller rather than a passive tab row
- the financial workspace now has explicit lane coverage for:
- `Summary`
- `Scope`
- `Change Orders`
- `Labor`
- `Subs`
- `Expenses`
- each lane now shows a live count and short lane summary in the active pane chrome
- the active-pane actions now switch by selected financial lane, so the Project page can hand directly into `Finance`, `Invoices`, `Expenses`, `Crew Time`, `Change Orders`, `Purchase Orders`, or `Vendors` without leaving the project context first
- `src/styles.css` now gives the finance-lane area a lighter integrated summary bar under the tabs instead of another repeated boxed section
- local verification passes:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- `ProjectDetail` now builds at about `62.22 kB`
- startup entry is about `55.10 kB`

What remains partial:

- the financial lanes now behave more like real workspace modules, but some of the lower-pane content still carries inherited mini-card feel
- selected finance-lane state is still local to the page session and is not yet deep-linked into URL params
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no Volt file changes
- no backend or Supabase activation
- no global shell or route restructure in this pass

## Latest Verified Pass / Shared Shell And Page-Meta Density

What improved in repo reality:

- `src/components/Layout.tsx` now suppresses redundant contextual-nav bands when a route only has one exact current-page destination, so simple pages no longer spend vertical space on a second “you are here” card
- `src/styles.css` now tightens the shared shell chrome:
- smaller top-bar surface
- tighter workspace and profile chips
- lighter page-meta band
- lighter subnav band
- smaller first-line page-kit spacing for heroes and sections
- the shared subnav presentation is now much lighter:
- hidden long detail copy
- smaller pill-style link treatment
- less stacked copy above page content
- this improves the first impression on Dashboard and other simpler routes without changing their underlying workflows
- local verification passes:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- startup entry is about `55.61 kB`

What remains partial:

- the shared shell is calmer now, but the heaviest remaining “big” feeling is on some page bodies, especially Project Detail and Finance
- the local provider-loading interstitial still appears before routed content in dev and can blunt the visual impact of shell improvements during quick checks
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no Volt file changes
- no backend or Supabase activation
- no route or workflow removals
- no new design system; this stayed inside the existing Build/Volt-aligned shell and page-kit language

## Latest Verified Pass / Dashboard Cleanup And First-Screen Density

What improved in repo reality:

- `src/pages/Dashboard.tsx` now follows a much calmer first-screen order:
- hero
- one `Today` card
- filter chips
- project queue
- one lighter support band
- the old duplicate hero stat strip is gone, so the dashboard no longer repeats live-project counts in two separate first-screen blocks
- the old spotlight inline-state treatment is gone, which removes a large extra summary panel before the live move list
- the non-field dashboard now puts the project queue ahead of owner/setup support, reinforcing the accepted project-centered architecture
- the old `Attention Center`, `Owner Follow-Up`, and `Setup Watch` stack has been collapsed into one lighter `Support Watch` section that still keeps owner/billing and setup/schedule visibility available without turning the page into a tall admin wall
- the field-mode branch stayed intact, so field users still get the lighter queue + field-signals posture from the previous passes
- local verification passes again:
- `npx tsc --noEmit`: pass
- `npm run build`: pass
- the dashboard route chunk now builds at about `15.59 kB`

What remains partial:

- the first screen is cleaner, but some of the remaining “big” feeling now comes from shared shell/page-meta chrome above the page body rather than from the dashboard module itself
- the dashboard could still use one more selective content-tightening pass once the shared top-of-page chrome is calmer
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend or Supabase activation
- no estimator, finance-mode, or project-centered workflow rollback
- no Volt file changes
- no new module or route sprawl; this was a cleanup pass, not a new-surface pass

## Latest Verified Pass / Shared System Quality: Billing Trust, Field Mode, Upload Recovery, and Help

What improved in repo reality:

- plan / billing posture is now centralized:
- Build plan rules live in `src/config/buildPlans.ts`
- Starter, Pro, and Enterprise now read as self-serve across pricing, get-started, company billing, settings, and help
- Custom remains managed-only in the same shared definition
- the workspace layer now exposes a shared billing snapshot and reusable billing-trust card instead of repeating scattered plan assumptions
- the shell now carries a real field compact-mode toggle through a shared context:
- field mode can be `auto`, `on`, or `off`
- the shell rail and contextual subnav hide finance/admin-heavier surfaces when field mode is active
- Dashboard, Projects, Project Detail, and Learning Center now switch to a more execution-first posture
- Learning Center is now a searchable, compact, plan-aware, field-aware enablement surface instead of a thin static page
- documents, field capture, and finance receipts now share a local-only upload reliability stack:
- preparing / uploading / retrying / waiting / finalizing / interrupted / completed states
- image-only optimization before upload
- offline-aware waiting
- beforeunload protection during active uploads
- interrupted-upload recovery across reload with retry / clear actions and a recovery note
- heavier action-only workspaces are now lazy-loaded at action time in preconstruction, finance, documents, field capture, and settings
- the unfinished dashboard field-mode branch was repaired and the app is back to a clean compile / production build

What remains partial:

- field compact mode is strongest in the shell, dashboard, projects, project detail, and learning center, but it still needs the same polish across more field-facing routes
- upload reliability is local-only; no live storage or real resume flow exists yet
- the shared `data-runtime` chunk is still the next meaningful bundle hotspot
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no real Supabase reads or writes were enabled
- no live uploads, auth, billing, or checkout execution were introduced
- the accepted budget-only / hybrid / flip-capable financial architecture was preserved
- no Volt files or runtime code were touched

## Overall Verdict

Abzal Build now has a materially stronger shared-core platform layer than it did at audit start. The shell, page-kit, company management layer, Finance, Documents, Tasks, Vendors, Daily Logs, and the new Crew Time workbench all read as real product surfaces rather than raw scaffolds, and the remaining shared-core polish wave has now carried company posture, owner workflow watch, editable defaults, communication governance, admin investigations, activity watch queues, starter setup progress, setup-to-settings execution routing, broader preset coverage for finance, schedule, and document governance, communication preset alignment between Settings and Communications, lightweight affected-item previews on preset lanes across Finance, Schedule, Documents, and Communications, shared company-level preset watch composed into Workspace and Dashboard, project-specific and client-specific preset watches now composed into Project Detail and Client Detail, selected-relationship defaults watch now visible in the Clients queue, a stronger split-and-rail operating rhythm across Dashboard, Projects, and Project Detail, a reusable state-grid finish for core queue surfaces, a dedicated no-results state pattern for busy queue surfaces, a real project-workspace navigator instead of a flat tab-only flow, a cleaner project-first shell with a light premium left rail now organized around the seven broad work areas (`Dashboard`, `Projects`, `Operations`, `Financials`, `Documents`, `People`, `Workspace`), utility-only `Learning Center` / `Sign Out` footer items, `Settings` and `Platform Admin` now nested under `Workspace` context instead of competing in the rail, a lighter top bar, contextual page-level subnav, a true `/audit` shell alias, a `New Project` shell action into preconstruction, and tighter page-meta action language on narrow screens, a stronger `Project Briefing` / `Current Focus` split inside Project Detail, a lighter `Workspace Tabs` + `Lane Briefing` rhythm for tab continuity, deeper `Phases`, `Budget`, `Docs`, `Selections`, `Change Orders`, `Punch List`, `Logs`, and `Team / Vendors` follow-through inside Project Detail, a simpler watch-oriented project side rail, stronger project-health and owner/billing briefing lanes, richer queue spotlight and cross-module handoff depth on Dashboard and Projects, tab-aware deep-link handoff back into the correct project lane from the strongest project-linked global surfaces, stronger project-lane handoff from the Projects workbench itself, a real `Active Projects` shell entry point, URL-driven queue state on `Projects`, an explicit money-mode filter row on the Projects workbench so revenue / budget-only / hybrid posture is visible in the main queue, project-lane-aware people/access routing from Team-generated workflow and handoff investigations, a shared project-scope handoff layer across Finance, Documents, Daily Logs, Permits, Vendors, and Communications so downstream modules can open narrowed to the current project instead of resetting to global mode, a new Learning Center shell entry point, shorter and cleaner Dashboard and Projects hero copy, first-screen briefing notes that carry the operational summary inside the work cards instead of the shell, lighter `Current Focus` rails that prioritize next move and follow-through before runtime posture, a trimmed three-action launch band on the busiest shared-core first screens, a shared dense toolbar pattern for queue/finder/board controls, a shared project-queue row family reused between Dashboard and Projects, denser cards, rows, chips, and state panels, scroll-aware mobile action and filter behavior on the main control surfaces, a shared compact `PageWorkspaceStage` pattern that keeps major action-heavy modules in display-first mode until an action is explicitly opened and now behaves like a mobile-first bottom sheet on smaller screens, cleared hook-order regressions on Projects, Clients, Client Detail, and Settings after the whole-app QA pass, improved shared mobile page-meta overflow handling, real local-only invite/access/lifecycle execution lanes into the Team surface, deeper team/access follow-through through seat coverage, member drilldowns, shared workflow-path handoffs into jobs/tasks/logs/finance/activity/admin, route-guard investigations, linked-project handoff context, explicit project handoff-watch investigations, explicit activity-visibility investigations tied to real workload, selected-member backup-coverage recovery tied to real guarded routes, recommended-reviewer routing for guard follow-through, clearer selected-member follow-through hierarchy, deeper finance execution depth through receivable-aging clarity, a unified transaction feed, transaction-summary depth, selected-job handoff + drilldown posture, project reporting watch, report-investigation lanes, deeper document execution depth through a governance queue, richer selected-file drilldown, share-investigation posture, and a provider-backed labor domain that keeps crew hours, overtime watch, and labor-cost carryover project-linked instead of detached from job execution.

Most honest current state:

- shared shell / page-kit: partially built and materially improved, with a stronger split/rail pattern, reusable state-grid finish, a dedicated no-results state treatment, a shared dense toolbar / scroll-row control system, more useful operating posture, and a corrected Volt-aligned shell with a light premium left rail, a seven-area main rail, utility-only support items, workspace-nested settings/admin access, lighter top bar, contextual page subnav, and less tool-like chrome
- Dashboard / Projects / Project Detail: partially built and now running on the provider-backed runtime with stronger workspace, communication, setup-progress, shared company preset-watch, a project-specific preset watch inside Project Detail, module-handoff, queue-spotlight posture, richer workflow follow-through, a real project-workspace navigator, a stronger `Project Briefing` / `Current Focus` split, lighter workspace tabs plus lane briefing continuity, shorter first-screen hero copy, lighter follow-through rails, a smaller launch band, deeper `Phases`, `Budget`, `Docs`, and `Selections` tab maturity, a simpler watch-oriented project side rail, more consistent locked/upgrade finish on the busiest shared-core queue surfaces, a shared project-queue row family across Dashboard and Projects, denser first-screen rows, and scroll-aware mobile tab/control behavior, plus a fixed dashboard hook-order regression in the live runtime
- Tasks: partially built and now present as a standalone service-backed route
- Clients: partially built and now running on the provider-backed runtime with selected-relationship defaults watch in the queue and client-specific preset watch now visible inside Client Detail
- Finance: partially built and materially upgraded on the backend-ready service boundary with stronger receivable aging, a unified transaction feed, transaction-summary depth, selected-job handoff and drilldown posture, project reporting watch, report-investigation structure, and project-scoped module handoff from `Project Detail`
- Documents: partially built and materially upgraded on the backend-ready service boundary with a governance queue, richer selected-file drilldown, share-investigation posture, and project-scoped module handoff from `Project Detail`
- Company Workspace / Team / Settings / Activity / Admin / Communications: partially built and now form a real company-management page family with governance, investigation, watch-queue depth, setup execution routing, shared company-level preset watch, local-only team execution lanes, deeper access-triage posture, shared workflow-path handoffs plus linked-project handoff context, selected-member backup-coverage recovery, recommended-reviewer guard follow-through, and explicit handoff-watch / activity-visibility investigations on Team, stronger communication preset alignment, and preview-aware preset handoff posture
- Schedule: partially built and now running on the provider-backed runtime
- Communications, Permits, Daily Logs, and Vendors now also honor project-scoped module handoff where their existing service boundary already supports `projectId`
- Vendors / Subs: partially built as the first standalone Build-specific module
- Daily Logs / Site Journal: partially built as the second standalone Build-specific module
- Closeout / Warranty: partially built as the sixth standalone Build-specific module
- Punch List: partially built as the fifth standalone Build-specific module
- editable template/default tooling: partially built and now present as a real local-only settings workspace
- audit-backed communication history: still not fully mature even though the dedicated communication surface now exists

## Repo Reality Check

### Important mismatch corrected

The earlier chat-memory mismatch around Tasks V2 has now been corrected in repo reality.

The repo now contains:

- `src/pages/Tasks.tsx`
- a `/tasks` route in `src/App.tsx`

Tasks is no longer missing as a standalone surface.

### Confirmed current routes

From `src/App.tsx`, the app currently routes:

- `/`
- `/projects`
- `/tasks`
- `/crew-time`
- `/rfi-submittals`
- `/logs`
- `/permits`
- `/change-orders`
- `/punch-list`
- `/closeout`
- `/projects/:id`
- `/schedule`
- `/documents`
- `/finance`
- `/purchase-orders`
- `/crew-time`
- `/communications`
- `/clients`
- `/clients/:id`
- `/company-workspace`
- `/team`
- `/audit`
- `/activity`
- `/learning-center`
- `/admin`
- `/vendors`
- `/settings`

## Status Definitions Used Here

- `Fully built`: implemented in repo and reasonably matches the ledger intent at a meaningful product level
- `Partially built`: implemented and useful, but still clearly below the ledger and Volt benchmark
- `Scaffold only`: route or component exists, but still reads like an early placeholder surface
- `Missing entirely`: no dedicated route / page / platform surface currently exists in repo

## Shared-Core Status

| Surface | Status | Repo evidence | Verification note |
| --- | --- | --- | --- |
| Shell / grouped navigation | Partially built | `src/components/Layout.tsx`, `src/config/shell.ts`, `src/components/shell/ShellIcon.tsx` | The shell now uses a light premium left rail organized around the seven broad work areas (`Dashboard`, `Projects`, `Operations`, `Financials`, `Documents`, `People`, `Workspace`), keeps `Learning Center` and `Sign Out` low as utilities instead of peer destinations, nests `Settings` and `Platform Admin` under `Workspace` contextual navigation, keeps a lighter top bar for brand/workspace/`New Project`/profile actions, preserves mobile drawer behavior, keeps a true `/audit` alias, and reinforces more project-first fallback routing; ultra-narrow shell polish and later-stage profile/sign-out behavior still remain partial |
| Page-kit system | Partially built | `src/components/page/PageKit.tsx` | Hero, section, stat strip, action tiles, split/rail layout, a reusable state-grid wrapper, a dedicated no-results state, shared dense toolbars, scrollable control rows, tags, inline states, state panels, and a shared compact `PageWorkspaceStage` wrapper for action/edit posture now exist; deeper drawers and workflow shells still need growth |
| Global style density recovery | Partially built | `src/styles.css` | Spacing, hierarchy, row density, split/rail consistency, shared toolbar behavior, mobile scroll-aware controls, denser cards/rows/chips/state panels, the shared locked/upgrade finish, and the project-workspace navigator rhythm improved materially again, but some untouched or broader surfaces still lag behind Volt quality |
| Backend isolation | Fully built for current scope | repo-wide | No live backend wiring was added; app remains local-only and mock-backed |
| Backend-ready provider / service foundation | Partially built | `src/lib/`, `src/App.tsx` | Provider, repository, and service boundaries now exist and power Finance, Documents, Communications, Settings, Company Workspace, Team, Activity, Admin, Tasks, Dashboard, Projects, Clients, Client Detail, Schedule, and the project workspace frame |

## Page-By-Page Verification

| Surface | Status | Repo evidence | Reality check |
| --- | --- | --- | --- |
| Dashboard V2 | Partially built | `src/pages/Dashboard.tsx`, `src/components/projects/ProjectQueueRow.tsx` | Provider-backed command-deck layout now sits inside the corrected Volt-style top shell, leads with a shorter hero, stronger today-briefing card, in-card operational summary note, lighter focus rail, lower-weight quick-action band, company signals, setup progress, owner/billing workflow context, richer spotlight handoffs, better zero-result handling, a shared project-queue row family, and a consistent locked/upgrade finish; deeper launch workflows, later-section polish, and final Volt-style first-screen refinement still remain |
| Projects queue V2 | Partially built | `src/pages/Projects.tsx`, `src/components/projects/ProjectQueueRow.tsx` | Queue / board / timeline views now read more like the main app workbench: a stronger project-centered hero, in-card operational summary note, lighter focus rail, lower-weight compact action band, a phase-lane filter, a dedicated project workbench section, a clearer project-linked area card for Operations / Financials / Documents / People / Workspace, denser operational rows, the shared project-queue row family used by Dashboard, deeper row-level next-action/watch chips, a shared dense toolbar for search/filter/saved-view controls, a dedicated money-mode filter row, URL-driven workbench state for view/filter/sort/money-mode/phase, a shell-level `Active Projects` entry point, approval watch, provider-backed queue controls, a spotlight rail with stronger next-task / owner-flow / change-order depth, stronger queue-posture summaries, and more project-lane-aware handoff from spotlight cards, receivable-watch rows, board cards, and the timeline view all now exist, but deeper drawer workflows, archive readiness, mobile rhythm tuning, and future intake actions still remain |
| Project Detail V2 frame | Partially built | `src/pages/ProjectDetail.tsx`, `src/utils/projectDetailRouting.ts` | A cleaner Volt-like header, KPI strip, simplified hero actions, stronger `Project Briefing` / `Current Focus` split, real workspace tabs with a lane-briefing bridge, richer tab context, stronger overview briefing, deeper `Phases`, `Budget`, `Docs`, `Selections`, `Change Orders`, `Punch List`, `Logs`, and `Team / Vendors` follow-through, a simpler watch-oriented side rail, project-specific preset watch composed from company defaults, richer embedded tab follow-through, scroll-aware mobile tab handling, better in-tab empty / no-results / upgrade handling, and tab-aware URL handoff from major project-linked global surfaces now exist, but the workspace still remains partial relative to full Volt parity |
| Schedule V2 | Partially built | `src/pages/Schedule.tsx`, `src/components/schedule/`, `src/lib/services/`, `src/lib/providers/` | Real standalone coordination workspace now exists with timeline density, calendar grouping, project grouping, right-side detail, conflict watch, provider-backed schedule aggregation, a shared dense toolbar for search/focus/view controls, schedule-preset coverage surfaced through the service layer, and preview-aware preset handoff rows; live rescheduling and deeper municipality-specific execution remain intentionally blocked |
| Documents V2 | Partially built | `src/pages/Documents.tsx`, `src/components/documents/DocumentPreviewWorkspace.tsx`, `src/lib/providers/`, `src/lib/services/` | Real finder, category navigation, a shared dense toolbar for search/focus/category/view controls, richer preview workspace, governance queue, share-investigation lane, project hubs, document health watch, permission lanes, audit trail, governance-preset coverage, and preview-aware governance preset handoff now exist; live execution and permission-backed sharing still remain |
| Finance V2 | Partially built | `src/pages/Finance.tsx`, `src/components/finance/FinanceActionWorkspace.tsx`, `src/lib/providers/`, `src/lib/services/`, `src/lib/data/mockFinanceDraft.ts` | Real collections lane, receivable-aging clarity, clickable finance queue rows, a shared dense toolbar for search/scope/focus/view controls, unified transaction feed, transaction summary, selected-job handoff + drilldown rail, linked document/change-order cues, report-investigation lane, follow-up posture, payment-note framing, category breakdown, project financial queue, project reporting watch, finance signals, report summary, report history, report-pack readiness, finance-preset coverage, preview-aware preset handoff, and a shared compact action-stage pattern now exist; live export routes, persistent execution, and backend-backed reporting retention still remain |
| Clients V2 | Partially built | `src/pages/Clients.tsx`, `src/pages/ClientDetail.tsx` | The queue and detail route are materially stronger and now provider-backed, the queue now surfaces selected-relationship defaults watch, Client Detail now surfaces a client-specific preset watch composed from shared company defaults, and the QA pass cleared route-level hook-order regressions on both client surfaces, but edit persistence, audit history, and backend-backed lifecycle actions are still missing |
| Company Workspace | Partially built | `src/pages/CompanyWorkspace.tsx`, `src/lib/services/` | Workspace posture, defaults, control posture, starter setup progress, route-ready checklist stages, shared preset watch, next-step routing, owner/admin readiness, recent company movement, and estimator-default visibility plus direct estimating-admin handoff are now visible in one page |
| Team / access surface | Partially built | `src/pages/Team.tsx`, `src/components/team/TeamActionWorkspace.tsx`, `src/lib/services/` | Team roster, account posture, access matrix, workload signals, weekly coverage, seat coverage, member-level access drilldowns, shared workflow-path handoffs into jobs/tasks/logs/finance/activity/admin, selected-member backup-coverage recovery tied to guarded routes, recommended-reviewer guard follow-through, clearer selected-member follow-through hierarchy, linked-project handoff context, explicit handoff-watch investigations, route-guard investigations, project-lane-aware people/access routes back into `Project Detail -> Team / Vendors`, invite/lifecycle queue, and a local-only team action workspace now exist, but auth-backed route gating and live invite execution are still missing |
| Settings / workspace parity surface | Partially built | `src/pages/Settings.tsx`, `src/components/settings/SettingsTemplateWorkspace.tsx`, `src/lib/services/`, `src/lib/providers/` | Settings now behaves like a page-based company controls index with defaults, feature posture, route drafts, access policies, setup execution routing, and a real local-only template/default staging workspace whose finance, schedule, estimator, document-governance, and declared communication preset lanes now feed the live module surfaces through the service boundary with preview-aware handoff posture |
| Communications workflow surface | Partially built | `src/pages/Communications.tsx`, `src/components/communications/`, `src/lib/services/`, `src/lib/providers/`, `src/lib/data/mockCommunicationDraft.ts` | Real company communication workspace now exists with template library, outbound workflow queue, project coverage, template-set governance, service-backed preset alignment lanes, preview-aware preset handoff, blocked-delivery posture, audit-ready delivery trail, and provider-backed communication aggregation |
| Activity / audit readiness surface | Partially built | `src/pages/Activity.tsx`, `src/lib/services/` | Company activity, lane filtering, selected-event detail, and a real watch queue now exist, but exports and real audit execution do not |
| Admin / feature-control readiness surface | Partially built | `src/pages/Admin.tsx`, `src/lib/services/` | Feature override readiness, route posture, owner/admin structure, and a real investigation queue now exist, but live execution remains intentionally blocked |
| Learning Center shell entry | Partially built | `src/pages/LearningCenter.tsx`, `src/App.tsx` | A lightweight shell entry now exists so the new rail structure includes help/onboarding without breaking the rest of the app architecture, but the internal learning system is intentionally still light |
| Vendors / Subs V2 | Partially built | `src/pages/Vendors.tsx`, `src/components/vendors/VendorActionWorkspace.tsx`, `src/lib/services/`, `src/lib/providers/`, `src/lib/data/mockVendorDraft.ts` | Real partner directory, grouped views, assignments, compliance packet posture, payout watch, quick actions, and provider-backed coordination structure now exist, but live invites, uploads, and payout execution remain blocked |
| Daily Logs / Site Journal V2 | Partially built | `src/pages/Logs.tsx`, `src/components/logs/`, `src/lib/services/`, `src/lib/providers/` | Real standalone field-history workspace now exists with summary strip, action workspace, grouped journal views, blocker and movement watch lanes, right-side detail, photo/doc linkage awareness, and provider-backed field-log aggregation |
| Permits & Inspections V2 | Partially built | `src/pages/Permits.tsx`, `src/components/permits/`, `src/lib/services/`, `src/lib/providers/` | Real standalone compliance workspace now exists with permit queue, inspection and correction lanes, right-side detail, linked-document awareness, final-approval posture, and provider-backed permit aggregation |
| Change Orders V2 | Partially built | `src/pages/ChangeOrders.tsx`, `src/components/changeOrders/`, `src/lib/services/`, `src/lib/providers/` | Real standalone scope-control workspace now exists with approval watch, risk watch, packet posture, linked proof, billing impact framing, and provider-backed change-order aggregation |
| Punch List V2 | Partially built | `src/pages/PunchListPage.tsx`, `src/components/punch/`, `src/lib/services/`, `src/lib/providers/` | Real standalone closeout quality workspace now exists with summary strip, grouped area and trade views, walkthrough posture, right-side detail, linked task/log/doc context, and provider-backed punch aggregation |
| Closeout / Warranty V2 | Partially built | `src/pages/Closeout.tsx`, `src/components/closeout/`, `src/lib/services/`, `src/lib/providers/`, `src/lib/data/mockCloseoutDraft.ts` | Real standalone turnover workspace now exists with packet readiness, signoff watch, warranty issue posture, linked closeout docs, final billing framing, and provider-backed closeout aggregation |
| Tasks V2 standalone page | Partially built | `src/pages/Tasks.tsx`, `src/components/tasks/TaskDetailPanel.tsx`, `src/lib/services/` | Standalone list, board, grouped views, blocker watch, linked-record awareness, detail panel, and recent completions now exist on the provider/service boundary, but future task automation, reminder execution, and deeper cross-page adoption still remain |

## Build-Specific Module Verification

| Module | Status | Repo evidence | Reality check |
| --- | --- | --- | --- |
| Phases | Partially built | `ProjectDetail.tsx`, `PhaseList.tsx` | Usable inside project detail only; no broader dedicated module |
| Tasks | Partially built as a standalone page plus project/detail excerpts | `Tasks.tsx`, `ProjectDetail.tsx`, `Dashboard.tsx`, task service layer | Standalone task workspace now exists with grouped views, blocker visibility, recent completions, and right-rail detail, and Dashboard / Project Detail now read from the shared task workspace instead of duplicating page-local execution logic |
| Budget | Partially built | `ProjectDetail.tsx`, `Finance.tsx`, `BudgetBreakdown.tsx` | Budget data now has stronger embedded project follow-through through cost/procurement watch, committed-cost visibility, and linked finance/vendor/document handoff, but finance maturity is still partial |
| Preconstruction / Estimate-To-Project | Built as a standalone project-start module with routed opportunity follow-through | `src/pages/Preconstruction.tsx`, `src/pages/PreconstructionDetail.tsx`, `src/components/preconstruction/`, `src/lib/services/preconstructionWorkspace.ts`, `src/lib/providers/`, `src/pages/Projects.tsx`, `src/data/quickActions.ts`, `src/utils/projectDetailRouting.ts` | A real provider-backed preconstruction workbench now exists for inquiry intake, estimating posture, proposal packet watch, approval watch, ready-to-convert project seeds, and a dedicated routed estimate/proposal workspace at `/preconstruction/:id`, all kept project-linked under Projects rather than drifting into a separate CRM surface; live proposal send, signature capture, deposit collection, and actual project creation remain intentionally blocked |
| Embedded Estimator V1 | Built as a standalone project-linked estimating workspace with routed detail follow-through | `src/pages/Estimates.tsx`, `src/pages/EstimateDetail.tsx`, `src/components/estimates/`, `src/lib/services/estimateWorkspace.ts`, `src/lib/data/mockEstimateDraft.ts`, `src/lib/providers/mock/mockBuildDataProvider.ts`, `src/lib/services/localBuildServices.ts`, `src/lib/data/backendTypes.ts`, `src/lib/repositories/contracts.ts`, `src/lib/services/contracts.ts`, `src/pages/ProjectDetail.tsx`, `src/pages/Preconstruction.tsx`, `src/pages/Projects.tsx`, `src/config/shell.ts`, `src/utils/projectDetailRouting.ts`, `src/data/quickActions.ts` | A real provider-backed embedded estimator now exists at `/estimates` and `/estimates/:id` with grouped trade-neutral estimating, versioning, vendor quote support, markup controls, allowances, alternates, assumptions/exclusions, internal-vs-customer visibility, flipper/internal-budget posture, proposal/internal export foundations, and project-linked estimate-to-budget continuity; live quote extraction, persistent edits, PDF/Excel delivery, and backend-backed actual-vs-estimate reporting remain intentionally blocked |
| Purchase Orders / Committed Cost Control | Partially built as a standalone project-linked procurement module | `src/pages/PurchaseOrders.tsx`, `src/components/purchaseOrders/`, `src/lib/services/purchaseOrderWorkspace.ts`, `src/lib/data/mockPurchaseOrderDraft.ts`, `src/lib/providers/`, `src/pages/Finance.tsx`, `src/pages/ProjectDetail.tsx` | A real provider-backed committed-cost workbench now exists for PO drafting, approval watch, release readiness, delivery watch, invoice carryover, vendor packet posture, and project-linked budget handoff, and it stays tied to Finance, Vendors, and Project Detail instead of behaving like a detached admin table; live PO issuance, delivery receiving writes, invoice posting, and waiver retention remain intentionally blocked |
| Crew Time / Labor Cost | Partially built as a standalone project-linked labor module | `src/pages/CrewTime.tsx`, `src/components/crewTime/`, `src/lib/services/crewTimeWorkspace.ts`, `src/lib/data/mockLaborDraft.ts`, `src/lib/providers/`, `src/pages/Finance.tsx`, `src/pages/Team.tsx` | A real provider-backed local-only labor workspace now exists with journal rows, project-first grouping, crew grouping, overtime watch, cost-watch posture, project coverage, crew coverage, and direct handoff back into Project Detail, Finance, and Team; live time writes, payroll sync, accounting export, and remote approval chains remain intentionally blocked |
| RFI / Submittals | Partially built as a standalone project-linked controls module | `src/pages/RfiSubmittals.tsx`, `src/components/rfiSubmittals/`, `src/lib/services/rfiSubmittalWorkspace.ts`, `src/lib/data/mockRfiSubmittalDraft.ts`, `src/lib/providers/`, `src/pages/Documents.tsx`, `src/pages/Communications.tsx` | A real provider-backed local-only clarification workspace now exists with response watch, approval watch, packet posture, project grouping, linked records, and direct handoff back into Project Detail, Documents, Communications, and Vendors; live submission, uploads, outbound delivery, and remote approvals remain intentionally blocked |
| Schedule | Partially built as a standalone shared-core module plus project/detail excerpts | `src/pages/Schedule.tsx`, `src/components/schedule/`, `ProjectDetail.tsx`, schedule service layer | Standalone coordination board now exists with timeline, calendar, project grouping, conflict posture, inspection and vendor context, and selected-event detail, while Project Detail still retains embedded schedule context |
| Vendors / Subs | Partially built as a standalone module | `src/pages/Vendors.tsx`, `src/components/vendors/VendorActionWorkspace.tsx`, vendor service/provider layer | Construction partner control surface now exists with directory density, grouped views, right-rail detail, assignments, compliance docs, and payout watch |
| Documents | Partially built | `ProjectDetail.tsx`, `Documents.tsx`, `DocumentList.tsx` | Linked-document data and a real document hub now exist, and Project Detail now carries stronger record/packet follow-through into permits, scope packets, and field memory, but admin-grade controls and live execution remain unfinished |
| Permits & Inspections | Partially built as a standalone module plus project/detail excerpts | `src/pages/Permits.tsx`, `src/components/permits/`, `ProjectDetail.tsx`, permit service/provider layer | Standalone compliance workspace now exists with permit rows, inspection and correction watch, linked permit docs, final approval posture, and selected-permit detail, while Project Detail still retains embedded permit context |
| Change Orders | Partially built as a standalone module plus project/detail/dashboard excerpts | `src/pages/ChangeOrders.tsx`, `src/components/changeOrders/`, `ProjectDetail.tsx`, `Dashboard.tsx`, change-order service/provider layer | Standalone scope-control workspace now exists with approval, packet, cost/time risk, linked proof, and selected-CO detail, while Dashboard and Project Detail still retain embedded CO context |
| Punch List | Partially built as a standalone module plus project/detail/dashboard excerpts | `src/pages/PunchListPage.tsx`, `src/components/punch/`, `ProjectDetail.tsx`, `Dashboard.tsx`, punch service/provider layer | Standalone closeout quality workspace now exists with queue, grouped area and trade views, walkthrough posture, right-side detail, linked proof/task/log context, and selected-item detail, while Dashboard and Project Detail still retain embedded punch context |
| Daily Logs / Site Journal | Partially built as a standalone module plus project/detail excerpts | `src/pages/Logs.tsx`, `ProjectDetail.tsx`, `Dashboard.tsx`, field service layer | Standalone journal views, blocker/delivery/inspection lanes, selected-log detail, and project coverage now exist, while Dashboard and Project Detail still retain embedded field-history context |
| Selections / Finishes | Partially built inside project detail | `ProjectDetail.tsx` | Data and tab content exist, but no dedicated workflow surface |
| Material Deliveries | Partially built via dashboard and schedule data | `Dashboard.tsx`, `Schedule.tsx` | Delivery awareness exists, but no dedicated delivery workflow |
| Closeout / Warranty | Partially built as a standalone module plus project/detail excerpts | `src/pages/Closeout.tsx`, `src/components/closeout/`, `ProjectDetail.tsx`, closeout service/provider layer | Standalone turnover and warranty workspace now exists with checklist posture, signoff watch, linked docs/invoices/permits/punch context, warranty issue follow-through, and selected-package detail, while Project Detail still retains embedded closeout context |

## Workspace / Business Platform Verification

| Surface | Status | Repo evidence | Reality check |
| --- | --- | --- | --- |
| Company Workspace | Partially built | `src/pages/CompanyWorkspace.tsx`, workspace service layer | Real page surface now exists with route/access/activity posture plus shared preset-watch visibility, but live execution is intentionally blocked |
| Team / users / employees | Partially built | `src/pages/Team.tsx`, workspace service layer | Real page surface now exists with user accounts, access matrix, seat coverage, member drilldowns, shared workflow-path handoffs, clearer selected-member follow-through hierarchy, linked-project handoff context, explicit project handoff watch, explicit activity-visibility watch, and guard investigations, but invite flow and lifecycle tooling remain missing |
| Role / access readiness | Partially built | `src/pages/Team.tsx`, `src/pages/Settings.tsx`, `src/lib/data/mockWorkspaceDraft.ts`, `src/lib/data/mockWorkspaceAdminDraft.ts` | Draft access matrix, user accounts, route posture, and access notes exist, but there is still no enforced route protection in the app |
| Activity / audit readiness | Partially built | `src/pages/Activity.tsx`, workspace service layer | Activity lanes, filtered timeline, selected-event detail, and a watch queue now exist, but no exports or live audit ingestion |
| Admin / feature-control readiness | Partially built | `src/pages/Admin.tsx`, workspace service layer | Override posture, route access drafts, owner/admin structure, and investigation queue now exist, but not live execution |
| Templates / presets / defaults | Partially built | `src/pages/Settings.tsx`, `src/components/settings/SettingsTemplateWorkspace.tsx`, `src/pages/CompanyWorkspace.tsx`, `src/pages/Dashboard.tsx`, `src/pages/ProjectDetail.tsx`, `src/pages/Clients.tsx`, `src/pages/ClientDetail.tsx`, `src/pages/Communications.tsx`, `src/pages/Finance.tsx`, `src/pages/Schedule.tsx`, `src/pages/Documents.tsx`, `src/utils/presetWatch.ts` | Template/default groupings are visible in page-based workspace surfaces, now connect to a dedicated communication workflow page with template-set governance, service-backed preset alignment, preview-aware preset handoff, shared company-level preset watch in Workspace and Dashboard, project-specific preset watch in Project Detail, selected-relationship defaults watch in the Clients queue, client-specific preset watch in Client Detail, and audit-ready delivery posture, hand off through route-aware setup execution in Workspace, Dashboard, and Settings, and now feed richer finance, schedule, document-governance, and declared communication-preset coverage directly into live module surfaces, but audit-backed persistence and live save still remain |
| Communication workflow readiness | Partially built | `src/pages/Communications.tsx`, `src/components/communications/`, communication service/provider layer | Dedicated communication workflow surface now exists for owner updates, approvals, billing follow-up, schedule notices, and closeout packet posture, now includes template governance plus blocked-delivery audit posture, and now consumes service-backed preset alignment with Settings for declared communication defaults and preview-aware handoff, but live delivery and audit-backed send history remain blocked |
| Document finder / preview / organizer maturity | Partially built | `src/pages/Documents.tsx`, `src/components/documents/DocumentPreviewWorkspace.tsx` | Stronger finder, selected-file drilldown, governance queue, share-investigation lane, and permission/audit posture now exist, but live upload/preview execution and deeper admin controls still remain |
| Finance reporting / print readiness | Partially built | `src/pages/Finance.tsx`, `src/components/finance/FinanceActionWorkspace.tsx` | Report packs, report summary, report history, project reporting watch, packet-ready collections posture, and locked export states now exist, but dedicated print routes, exports, and backend-backed reporting retention are still missing |

## 2026-03-24 / Project Model Architecture Update

- `Project Type` and `Financial Mode` now exist as separate concepts in the shared Build model
- supported financial modes now include:
- `Revenue Project`
- `Budget-Only Project`
- `Hybrid Project`
- project and preconstruction records now carry revenue-side and budget-side financial fields cleanly enough to support contractor jobs, flipper rehabs, spec work, and internal renovation budgets without forcing one billing model onto all projects
- preconstruction / project-start now prompts for project type and financial mode explicitly and conditionally shows revenue or budget setup fields
- Dashboard, Projects, Project Detail, Finance, queue rows, budget breakdowns, and preconstruction surfaces now use shared financial-mode helpers so money labels and primary metrics adapt more cleanly by mode
- legacy project handling is safe by default:
- existing projects fall back to `Revenue Project` unless older flipper posture indicates `Budget-Only Project`
- `projectTypeDetail` now falls back safely if older records do not provide it

Remaining partial areas:

- deeper investor / flipper reporting is still missing
- some lower-frequency finance and document views still remain more revenue-oriented than the strongest project-first shared surfaces
- live edits, live project creation writes, and backend-backed reporting remain intentionally blocked

## 2026-03-24 / Modular Budget-Only + Flip Layer

- modular financial sections are now visible in repo reality for relevant budget-only and hybrid projects:
- `Acquisition / Purchase`
- `Rehab Budget`
- `Actual Spend`
- `Carrying Costs`
- `Sale / Disposition`
- `Project Outcome`
- shared module helpers now decide which sections belong on a project from `projectType` + `financialMode` instead of scattered page-local conditionals
- mock project and preconstruction records now carry acquisition fees, title/legal costs, due diligence, carrying targets, contingency, utility/setup, projected disposition cost, and projected outcome posture
- the project-start flow now scaffolds those budget-only / hybrid fields in `Preconstruction`
- `Project Detail` now shows acquisition, carrying-cost, and outcome / disposition cards when those modules belong
- `Finance` selected-job drilldowns and project rows now de-emphasize billing-first language for budget-only jobs and surface acquisition, carry, sale-target, and projected-outcome posture instead

Remaining partial areas:

- deeper disposition / exit reporting is still missing
- lower-frequency finance and closeout surfaces still need a second investor-style reporting pass
- live acquisition, disposition, or outcome writes remain intentionally blocked until the Build backend exists

## Current Classification Summary

### Fully built

- local-only backend isolation posture for current scope
- local TypeScript check passes
- local production build passes

### Partially built

- shell / grouped navigation / page meta
- page-kit foundation
- backend-ready provider / service architecture
- Dashboard
- Projects queue
- Tasks page
- Project Detail frame
- Finance page
- Purchase Orders page
- Documents page
- Schedule page
- Preconstruction page
- Clients page
- Client detail route
- Company Workspace page
- Team page
- Settings page
- Activity page
- Learning Center page
- Admin page
- Communications page
- Vendors / Subs page
- Daily Logs / Site Journal page
- Permits & Inspections page
- Change Orders page
- Punch List page
- Closeout / Warranty page
- local mock construction data model
- project-detail sub-surfaces for phases, tasks, budget, schedule, docs, permits, change orders, punch, logs, selections, and closeout

### Missing entirely

- none currently verified as dedicated routed surfaces; remaining gaps are maturity and depth gaps inside partial surfaces

## Verified Next Priority Order

Based on current repo reality, the next recommended sequence should be:

1. Continue the system pass on remaining list-heavy shared-core and Build-specific surfaces where bulky row/form patterns still remain
2. Add a shared mobile-first edit / drawer pattern so compact display mode can expand cleanly on demand across the app
3. Validate the next Build-specific expansion order after preconstruction and committed-cost control around crew time tracking, RFI / submittal workflow, investor exit reporting, and offline field capture
4. Keep Team / access follow-through incremental until live auth, route enforcement, and invite execution are authorized
5. Keep any further preset adoption selective and service-driven so shared defaults only expand where they remove page-local config drift or future backend remapping
6. Keep live save, live export, live sharing, live delivery, and backend-backed audit retention blocked until Build has its own authorized backend

## Build Verification

Local verification run:

- `npx tsc --noEmit`
- `npm run build`

Result:

- both pass successfully

Additional note:

- the Vite CJS Node API deprecation warning still appears during build, but it is non-blocking for the current repo state
- route-based code splitting is still in place, the provider runtime now loads asynchronously, and the startup entry is back down to `37.27 kB`; the remaining shared `data-runtime` chunk is `396.56 kB`, but the old over-500 kB main-bundle warning is now cleared

## Latest Verified Pass / Projects ↔ Project Detail Connected Workbench

What improved in repo reality:

- `Projects` and `Project Detail` now behave more like one continuous workbench instead of a queue and a separate detail page
- project links out of `Projects` now preserve queue posture through shared workbench context:
- view
- filter
- sort
- money mode
- phase
- project
- drawer
- opening intent
- `Projects` now has a shareable selected-project preview state, so the spotlight rail, workbench cards, and archive-readiness lane can stay focused on one visible job without leaving the queue
- `Projects` now also has an inline expanded-row mini workspace for `Summary`, `Operations`, `Financials`, `Records`, and `Closeout`, so the selected job can expand directly under its queue row before the operator leaves the queue
- `Project Detail` now carries that context forward through:
- smarter return-path routing back to the same queue posture
- restoration of the selected queue project and inline expanded-row state when returning from detail
- a visible workbench-origin state near the top of the project briefing
- a shared `Continue Next Move` action based on the same next-action helper used in the queue
- clearer project-type and financial-mode continuity in the project briefing grid
- `Projects` now includes completed / archive readiness inside the main workbench instead of splitting closeout review into another peer destination

What remains partial:

- direct preview/open controls embedded into the shared project-row family
- richer interactive execution inside some Project Detail lanes after the handoff lands
- longer-tail queue-context handoff cleanup on lower-frequency project-linked routes

What stayed intentionally unchanged:

- the accepted budget-only / hybrid / flip-capable financial architecture
- local-only backend posture
- no Supabase, auth, uploads, migrations, or live writes

## Latest Verified Pass / Safe Supabase Project Read Scaffold

What improved in repo reality:

- the backend-ready layer now has a dedicated first-swap scaffold for:
- `/projects`
- `/projects/:id`
- `projects.listProjects`
- `projects.getProjectById`
- `supabase-draft` no longer treats project reads as a completely generic blocked proxy; project repository calls now throw route-aware scaffold messages that explain what is prepared and what is still intentionally blocked
- a dedicated project draft query-plan file now documents the first live-read table scope and route scope without enabling a real connection
- a dedicated project draft mapping file now prepares normalization for project type, financial mode, owner type, finance snapshot posture, phase rows, and team assignments without changing the current local runtime
- provider-detail messaging is clearer if `supabase-draft` is intentionally selected later, but the repo still stays on `mock` by default

What remains partial:

- actual live read execution against the Build Supabase project
- any non-project repository live-read implementation
- real auth, writes, uploads, migrations, storage, exports, or invite lifecycle execution

What stayed intentionally unchanged:

- `VITE_BUILD_DATA_PROVIDER` still remains on `mock`
- the current repo rule still blocks real Supabase usage
- no Volt backend/runtime code or credentials were reused

Updated verification note:

- `npx tsc --noEmit` passes
- `npm run build` passes
- startup entry is now `37.27 kB`
- shared `data-runtime` chunk is now `396.56 kB`
- the previous over-500 kB main-bundle warning is no longer active

## Latest Verified Pass / Shared Project Row Actions

What improved in repo reality:

- the shared row system can now expose compact row-level actions without giving up the existing row click-through pattern
- `ProjectQueueRow` now owns preview/open behavior instead of forcing `Projects` to keep that logic in a separate preview card
- `Projects` queue rows now support:
- previewing a project
- opening/closing the inline expanded row
- opening the full workspace
- Dashboard active-project watchlist rows now use the same shared project row family for quick schedule and financial lane handoff

What remains partial:

- inline mutation or edit behavior inside the shared row system
- wider row-action adoption across lower-frequency non-project queues
- deeper lane execution after the row handoff lands

What stayed intentionally unchanged:

- local-only backend posture
- the accepted project type / financial mode architecture
- the current `Projects` inline expanded-row workbench structure

## Latest Verified Pass / Queue Search Continuity

What improved in repo reality:

- `Projects` search now syncs into the URL through `query`
- `Project Detail` drill-through paths now preserve that query through the shared workbench context
- returning from `Project Detail` now restores the same narrowed queue instead of silently widening back out when the operator had searched for a specific project, address, lead, or phase keyword
- `Project Detail` now explains when the current project was opened from search-filtered queue results

What remains partial:

- queue result-count carryover is still not surfaced in the workbench context
- lower-frequency project-linked global routes still do not all preserve the same level of queue context
- bundle pressure remains active

What stayed intentionally unchanged:

- local-only backend posture
- shared row-action behavior from the previous pass
- the broader project-centered navigation structure

## Latest Verified Pass / RFI / Submittal Workflow

What improved in repo reality:

- `/rfi-submittals` now exists as a route-split local-only operations module
- the backend-ready layer now includes real domain, repository, and service structure for RFI / submittal records
- the module now supports:
- project-scoped filtering through `?project=`
- compact queue view
- response watch
- approval lane
- project grouping
- linked project / document / communication / vendor / change-order context
- local-only action staging for RFIs, submittals, response requests, review outcomes, and scope / cost watch
- shell navigation, workspace feature posture, route-access drafts, and relevant local feature scopes now recognize the module

What remains partial:

- live submissions and uploads
- outbound response delivery
- remote approval / comment execution
- backend-backed clarification audit history
- bundle cleanup, because the shared runtime now weighs more than it should

What stayed intentionally unchanged:

- local-only backend posture
- no real Supabase connection, remote writes, migrations, seeds, or uploads
- the accepted project type / financial mode / budget-only architecture

## Latest Verified Pass / Project Outcomes

What improved in repo reality:

- `/project-outcomes` now exists as a route-split local-only financial module
- the accepted budget-only / hybrid architecture now has a real project-linked outcome workspace instead of only embedded budget cards
- the module now supports:
- project-scoped filtering through `?project=`
- ready-for-sale review
- sale-watch / carry-watch review
- recorded outcome review
- project-type grouping
- detail-side inspection of acquisition, carry, sale target, and supporting records
- local-only action staging for disposition prep, sale recording, projected-vs-actual comparison, and closeout outcome posture
- shell navigation, workspace feature posture, route-access drafts, and local feature scopes now recognize the module

What remains partial:

- live sale / disposition writes
- investor export packs
- final resale/disposition analytics depth
- backend-backed audit retention for outcome history

What stayed intentionally unchanged:

- budget-only / hybrid / revenue project architecture stays intact
- no billing-first language is forced onto non-revenue jobs
- local-only backend posture remains unchanged

## Latest Verified Pass / Field Capture

What improved in repo reality:

- `/field-capture` now exists as a route-split local-only operations module
- the backend-ready layer now has a real field-capture repository and service surfaced through an actual page, action workspace, and detail panel
- the module now supports:
- project-scoped filtering through `?project=`
- offline-ready proof kits
- markup watch
- sync watch
- project grouping
- linked record routing back into logs, permits, punch, documents, and project detail
- local-only action staging for offline kits, markup review, sync review, and proof linking
- shell navigation, workspace feature posture, route-access drafts, and storage-bucket linkage now recognize the module

What remains partial:

- live mobile sync
- uploads and remote storage execution
- backend-backed proof retention / audit history
- deeper annotation and markup tooling

What stayed intentionally unchanged:

- no live uploads, sync, or remote writes were introduced
- field proof remains project-linked first instead of becoming a detached media manager
- local-only backend posture remains unchanged

## Latest Verified Pass / Bundle Cleanup

What improved in repo reality:

- the provider runtime now loads asynchronously through `BuildDataRuntimeProvider` instead of forcing `createBuildDataProvider` into the synchronous startup path
- vendor, router, and data-runtime chunking now keep startup lighter without the circular-chunk warnings from the first over-split attempt
- the previous over-500 kB main-bundle warning is now gone
- current build output is materially healthier:
- startup entry `37.27 kB`
- `react-vendor` `142.19 kB`
- `router` `21.25 kB`
- `data-runtime` `396.56 kB`

What remains partial:

- the shared `data-runtime` chunk is still the next weight hotspot
- Vite's CJS Node API deprecation warning still appears
- route/page chunk strategy can still be refined further if the shared runtime keeps growing

What stayed intentionally unchanged:

- route-based code splitting remains in place
- no backend or provider mode behavior was activated
- no Volt or Supabase runtime code was introduced

## Latest Verified Pass / Platform Shell + Runtime Split Refinement

What improved in repo reality:

- the shell top bar is lighter and more coherent now:
- a shared utility menu now groups workspace/support actions
- provider posture now lives in compact shell chips and the utility menu instead of a longer page-meta runtime sentence
- page-meta actions stay intact while the shell chrome is less noisy on narrower widths
- `createBuildDataProvider` is now a true async factory, so mode-specific runtimes are no longer pulled through a sync wrapper
- the runtime split is materially cleaner now:
- startup entry `40.69 kB`
- `provider-runtime` `78.86 kB`
- `mock-drafts` `108.99 kB`
- `data-runtime` `208.26 kB`
- the old over-500 kB main-entry warning remains cleared

What remains partial:

- the shell still deserves one more ultra-narrow mobile pass
- the shared runtime is healthier, but the provider/mock/service chunks still deserve more trimming over time
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no live backend mode was activated
- no real Supabase reads/writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Ultra-Narrow Mobile Shell + Workbench Route-State Fixes

What improved in repo reality:

- the shared shell now behaves better on the narrowest phone widths:
- workspace identity stays full-width and readable
- `New Project` compresses to an icon-scale utility action instead of clipping
- the profile utility stays compact while keeping the same light premium shell language
- the shared page shell and common content containers now respect viewport width instead of expanding to content width on phone-sized layouts
- the mobile QA regression in `Projects` was fixed by removing the two-way search-param/state mirror loop
- the same route-state loop pattern was fixed in `Project Detail`
- targeted mobile checks now show:
- no `Maximum update depth exceeded` warnings on `Projects`
- no `Maximum update depth exceeded` warnings on `Project Detail`
- no document-width overflow on the checked `Projects` / `Project Detail` phone layouts

What remains partial:

- some dense page-meta/action areas can still use minor visual polish on the smallest widths
- long tab strips still rely on intentional horizontal scrolling rather than a deeper alternate mobile tab treatment
- lower-frequency routes have not all had the same manual phone-width review yet

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Finance Family Workspace Shell Rebuild

What improved in repo reality:

- `/finance` now renders on the newer command-header, status-strip, left-rail, active-pane, and context-rail shell instead of the older `PageHero` / `PageSection` / `PageSplitLayout` composition
- `/invoices` now uses the same newer workspace shell, with status filters and quick actions in the rail, a dominant billing queue pane, and quieter project-linked invoice detail on the right
- `/expenses` now uses the same newer workspace shell, with status and cost-type filters in the rail, a dominant expense queue pane, and quieter project-cost / receipt-recovery context on the right
- direct project scoping through `?project=` remains intact across all three routes
- the lazy `FinanceActionWorkspace` still mounts only when an action is opened, so the local-only execution posture did not regress

What remains partial:

- `Documents` and `Dashboard` are now the clearest remaining top-level legacy-shell holdouts in the current UI wave
- the finance-family routes still reuse some older inner action and row treatments that can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Audit Pass / Full App UI Sweep

What improved in repo reality:

- the routed app now has an explicit adoption map for the newer workspace shell instead of route-by-route guesswork
- the sweep confirmed the visible project-family and contractor-heavy routes already aligned on the newer shell:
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
- `ProjectDetail` was explicitly confirmed as a custom project workspace that should continue to be refined in place instead of being treated like a generic shell-conversion holdout
- the next three rework waves are now clear:
  - core top-level surfaces: `/dashboard`, `/documents`, `/finance`, `/invoices`, `/expenses`
  - people / relationship surfaces: `/clients`, `/clients/:id`, `/team`, `/team/:id`, `/vendors`, `/vendors/:id`
  - company / admin surfaces: `/company-workspace`, `/settings`, `/communications`, `/activity`, `/admin`, `/learning-center`

What remains partial:

- this was a sweep / IA pass, not a route rewrite pass
- older inner action workspace components still need a later flattening pass even inside routes already on the newer shell
- Vite's CJS Node API deprecation warning still appears

## Latest Verified Pass / Standalone Closeout Route Workspace Shell Rebuild

What improved in repo reality:

- `/closeout` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project scoping now lives in the route rail, so turnover review can be separated by project without depending only on upstream project handoff
- the route now has explicit finish-side lanes for:
  - `Closeout Queue`
  - `Turnover Lane`
  - `Warranty Watch`
  - `By Project`
- the local-only closeout action workspace now mounts inside the active pane instead of an older page-stage block
- selected-package, linked-record, checklist/signoff, project-turnover-watch, and execution-posture context now live in a quieter right rail instead of a louder split-card stack

What remains partial:

- `/closeout` view and focus state are still not deep-linked in the URL beyond `?project=`
- the route still reuses an older card-based action workspace component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone RFI / Submittals Route Workspace Shell Rebuild

What improved in repo reality:

- `/rfi-submittals` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project scoping now lives in the route rail, so clarification and approval review can be separated by job without depending only on upstream project handoff
- the route now has explicit clarification lanes for:
  - `Queue`
  - `Response Watch`
  - `Approval Lane`
  - `By Project`
- the local-only RFI / submittal action workspace now mounts inside the active pane instead of an older page-stage block
- selected clarification, linked records, workflow paths, project clarification watch, and execution posture now live in a quieter right rail instead of a louder split-card stack
- the older returned/project-coverage support cards have been replaced with flatter watch lanes and denser workspace-feed rows

What remains partial:

- `/rfi-submittals` view and focus state are still not deep-linked in the URL beyond `?project=`
- the route still reuses an older card-based action workspace component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone Field Capture Route Workspace Shell Rebuild

What improved in repo reality:

- `/field-capture` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project scoping now lives in the route rail, so field-proof review can be separated by job without depending only on upstream project handoff
- the route now has explicit field-proof lanes for:
  - `Capture Queue`
  - `Offline Lane`
  - `Sync Watch`
  - `By Project`
- the local-only field-capture action workspace now mounts inside the active pane instead of an older page-stage block
- staged uploads now stay inside the active workbench through the shared local-only recovery queue instead of sitting in the old split-card route structure
- selected proof set, linked records, workflow paths, project proof watch, and execution posture now live in a quieter right rail instead of a louder split-card stack

What remains partial:

- `/field-capture` view and focus state are still not deep-linked in the URL beyond `?project=`
- the route still reuses older card-based action/upload components inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Project Page Pass C - Inspections + Documents

What improved in repo reality:

- the `Inspections` module inside `Project Detail` now behaves like a real inspection workbench with a flatter status band, active queue, prep blockers, correction tracking, attachments shelf, and AHJ support instead of a generic supporting section
- the `Documents` module inside `Project Detail` now behaves like a project file room with a flatter status band, grouped library, quick shelves, recent file activity, closeout readiness, and missing-file posture instead of a simple records/visibility/outputs stack
- the right rail now changes with the active module, so inspections get inspection-specific pulse/blocker/site notes and documents get missing-file/closeout/recent-generation/permit posture instead of the same generic project sidebar every time
- page-local workspace support styles were added so these zones sit inside the current project shell without reverting to a heavy card wall
- a follow-up density trim now gives those modules calmer titles, more intentional lane actions, lighter button weight, and tighter section spacing without undoing the new workspace structure

What remains partial:

- the new inspection/document lanes are structurally correct, but they still need a later refinement pass for density and polish
- some inner feed rows still inherit older row density and can be tightened further
- `ProjectDetail.tsx` still contains legacy unreachable code below the new workspace return path
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Company-Side Estimator Defaults And Template Hooks

What improved in repo reality:

- `Company Workspace` now shows estimating as part of the company defaults layer instead of leaving it buried only inside `/estimates`
- `Settings` now loads estimator context and exposes focused company-side editors for:
- estimate template starter packs
- markup and labor defaults
- proposal assumptions, exclusions, and default terms
- the shared settings/defaults model now includes Build-specific estimating defaults for template set, grouping modes, markup profile keys, default assumptions, default exclusions, proposal term keys, and labor-rate posture
- the defaults studio side rail now includes an estimator library alongside the existing communication templates, so company admins can see starter estimating structure and markup profiles in the same settings workspace

What remains partial:

- estimator defaults are still local-only and not live-persisted
- company-level template/default editing does not yet write to a backend or feed real PDF/Excel delivery
- actual-vs-estimate comparison still needs a dedicated project/finance follow-through pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Completed And Archive Projects Routed Workbench

What improved in repo reality:

- `/projects/archive` now exists as a dedicated lazy Projects sub-workspace instead of keeping all archive review trapped inside one section on the main Projects page
- the new route carries a dense completed-job queue, selected-project spotlight, closeout watch, finish-side document and permit continuity, and next-move follow-through
- `Projects` now hands directly into that route from the existing archive-readiness lane
- the shell now treats `Completed / Archive` as a proper Projects secondary-nav item, and `/projects/archive` now gets Projects-aware page meta without being mistaken for a generic project-detail route

What remains partial:

- archive review is still local-only and not backed by persisted archive state, final retention execution, or export packs
- the new route is focused on closeout and readiness review, not deeper completed-project analytics yet
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Team Member Workspace Routed Follow-Through

What improved in repo reality:

- `/team/:id` now exists as a dedicated lazy routed people workspace instead of forcing deeper member review to stay inside the team directory side panel
- the new route carries member workload, access posture, linked projects, activity watch, handoff watch, route coverage, backup coverage, and workflow-path continuity in one routed surface
- `Team` now opens that member workspace from roster rows and the selected-member side panel
- the shell now treats `/team/:id` as part of the `People` work area through active-state handling, page meta, current-item secondary nav, and return-path behavior

What remains partial:

- team-member review is still local-only and not backed by live auth, invite delivery, or persisted lifecycle execution
- project-linked handoff into the team-member route is strongest from the People layer and can still expand later where specific employee ids are already known in other modules
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Vendor Workspace Routed Follow-Through

What improved in repo reality:

- `/vendors/:id` now exists as a dedicated lazy routed partner workspace instead of forcing deeper vendor review to stay trapped inside the vendor directory side rail
- the vendor route supports linked-project review, active assignments, packet coverage, payout watch, and recent vendor signals
- `Vendors`, `Project Detail`, `Schedule Detail`, and `Purchase Order Detail` now hand into the routed vendor workspace when a specific partner is already known
- the shell now treats `/vendors/:id` as part of the `People` work area through active state, page meta, and return-path behavior

What remains partial:

- vendor review is still local-only and not backed by live uploads, reminders, payout execution, or partner access
- there is still no dedicated vendor edit/persistence workflow; the new page is a routed review workspace first
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Expense Review Routed Cost Workbench

What improved in repo reality:

- `/expenses` now exists as a dedicated lazy routed cost workbench instead of forcing receipt and job-cost review to stay buried inside the broader finance overview
- the expense route supports project-scoped review, dense queue filtering, selected-cost side detail, receipt-recovery visibility, and grouped project cost watch
- `Finance` now hands directly into `Expense Review`, including project-scoped routing when the user is already narrowed to one job
- the shell now treats `Expense Review` as part of the `Financials` work area through contextual nav, page meta, and return-path behavior

What remains partial:

- expense review is still local-only and not backed by live receipt persistence, cost posting, or export workflows
- there is still no dedicated expense-detail route; the new page is a dense route-level workbench rather than a per-expense workspace
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Company-Aware Routed Continuity Into Activity And Communications

What improved in repo reality:

- `Company Workspace` now launches `Activity` and `Communications` through company-aware links instead of generic route jumps
- `Activity` now reads company-entry query state, initializes a company-relevant lane safely, and shows a company handoff section back into workspace, documents, and settings
- `Communications` now reads company-entry query state for company-relevant focus/view posture and shows a company handoff section back into workspace, settings, and activity
- the company/admin layer now behaves more like one connected routed system across `Company Workspace`, `Documents`, `Settings`, `Activity`, and `Communications`

What remains partial:

- company-entry-specific posture is still intentionally lightweight and not present on every lower-frequency admin route
- company execution is still local-only and not backed by live auth, outbound delivery, or audit ingestion
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Company-Aware Routed Continuity Into Documents And Settings

What improved in repo reality:

- `Company Workspace` now launches `Documents` and `Settings` through company-aware links instead of generic route jumps
- `Documents` now reads company-entry query state, initializes company-driven finder posture safely, and shows a company handoff section back into workspace and governance defaults
- `Settings` now reads company-entry query state and shows a company handoff section with clearer next-step routes into business records, activity, and focused defaults editors
- the company/admin layer now behaves more like one connected routed system and less like a hub plus unrelated admin pages

What remains partial:

- `Activity` and `Communications` still do not yet render company-entry-specific posture directly
- company execution is still local-only and not backed by live auth, invites, or backend writes
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Company Workspace Routed Follow-Through And Ordering Lift

What improved in repo reality:

- `Company Workspace` now reads in a stronger Volt-like order, with `Overview` and `Defaults` leading before `Plan & Billing`
- the page now has a dedicated `Business Documents & Workspace Records` lane that hands off into `Documents` and `Activity`
- the page now has a dedicated `Admin Surface Handoff` lane that points into `Team`, `Settings`, `Communications`, and `Activity`
- the company surface now behaves more like a routed business hub and less like a static admin summary wall

What remains partial:

- deeper inline business-document editing and template execution still live in routed pages rather than directly inside `Company Workspace`
- company execution is still local-only and not backed by live admin/auth/runtime behavior
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Company Workspace Parity Lift Toward Volt

What improved in repo reality:

- `Company Workspace` now has a stronger first-screen admin hierarchy with a tighter hero, compact KPI strip, and a scrollable section-jump row for `Overview`, `Plan & Billing`, `Defaults`, `Controls`, and `Oversight`
- the billing section now matches the accepted self-serve trust model more clearly by combining the billing trust card with centralized plan rules plus seat/storage headroom
- the company/defaults layer now reads more like a routed business hub, with stronger business identity framing, reusable-default visibility, preset-watch posture, and clearer handoff into `Settings`, `Team`, and `Communications`
- controls and oversight copy now fit the page better, so route readiness, module posture, recent signals, and blocked admin states feel like one company-admin surface instead of several unrelated cards

What remains partial:

- the company page is stronger, but some deeper workspace workflows still live in their dedicated routed surfaces rather than being fully folded into this hub
- a second pass can still tighten section order and deeper team/access or business-document follow-through if needed
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Delivery Watch Continuity Across Project, Schedule, And Purchase Orders

What improved in repo reality:

- `Schedule` now supports project-scoped delivery deep links instead of behaving only like an all-project timing board
- `Schedule` now carries a dedicated delivery-watch side lane next to inspection and conflict watch
- `Schedule` detail now routes delivery rows into committed-cost delivery watch while inspection rows keep permit follow-through
- `Dashboard` delivery rows now open the scoped delivery board rather than a generic project schedule tab
- `Purchase Orders` now accepts delivery-focused URL entry and its project coverage rows now hand back into the delivery board
- `Purchase Order` detail now exposes a direct delivery-board action beside budget and project PO review
- `Project Detail` now keeps delivery continuity stronger through next-delivery visibility, scoped schedule return paths, and delivery-item handoff into committed-cost delivery watch

What remains partial:

- delivery continuity is stronger, but still local-only and mock/provider-backed
- delivery-specific URL state is lighter than the fully URL-driven `Projects` workbench
- no live receipt posting, delivery notifications, or upload persistence exists yet
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase writes, uploads, migrations, or auth changes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Read-Only Supabase Project Validation Wiring

What improved in repo reality:

- `supabase-draft` is now a hybrid read-only provider instead of a blanket project-repo block
- `Projects` / `Project Detail` now have a real REST-backed repository path ready for live validation
- the new live repo reads the base `projects` table first, then applies best-effort enrichment from `clients`, `project_finance_snapshots`, `budget_line_items`, `project_phases`, and `project_team_assignments`
- missing optional enrichment tables no longer have to fail the whole project read path
- the configured Supabase project is reachable with the publishable key, and the live probe now clearly reports the current blocker:
- `public.projects` is missing from the schema cache
- `public.project_finance_snapshots` is missing from the schema cache
- `public.clients` is missing from the schema cache

What remains partial:

- the live project provider path is wired, but it cannot succeed until the planned Build tables exist in Supabase
- `.env.local` intentionally remains on `VITE_BUILD_DATA_PROVIDER=mock` so the app stays usable until those tables exist
- no broader live module validation has started yet beyond this first project-only path

What stayed intentionally unchanged:

- no live writes, uploads, auth, migrations, seeds, or non-project live repositories were introduced
- no Volt files or runtime code were touched
- Vite's CJS Node API deprecation warning still appears

## Latest Verified Pass / Field Compact Mode Expansion Across Routed Field Surfaces

What improved in repo reality:

- `Logs` now respects shared field compact mode with execution-first copy, tighter journal actions, and a simplified view set for field users
- `Permits` now respects shared field compact mode by prioritizing inspections, corrections, and final approval over broader office-side permit administration
- `Documents` now has a real field-vs-office split:
- field mode keeps proof, permit packets, missing-critical files, and project rollups visible
- office-only governance defaults, share investigations, permission/audit posture, and storage planning are hidden in field mode
- `Crew Time` now respects shared field compact mode with field-crew, overtime, and project coverage emphasis while finance-heavy actions and filters stay out of the default field posture
- `Field Capture` now reflects the same shared field-mode language so it reads like part of one field system instead of a standalone special case

What remains partial:

- lower-frequency routes like `Schedule`, `Tasks`, and `RFI / Submittals` can still use one more selective field-mode pass
- field mode still de-emphasizes office-heavy posture, but it is not yet a full permissions model
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Field Compact Mode Follow-Through on Lower-Frequency Operations Routes

What improved in repo reality:

- `Schedule` now has a field-first branch with lighter coordination wording, a narrower stat set, and office-facing preset coverage hidden in field mode
- `Tasks` now has a field-first branch with due-this-week and blocker posture promoted over office-style completion review, while completed-task and phase-grouping posture is suppressed in field mode
- `RFI / Submittals` now has a field-first branch with response, approval, impact, and packet-watch posture emphasized over broader grouped review
- the shared field-mode system now covers the main routed execution surfaces rather than stopping at the shell, dashboard, projects, and project detail

What remains partial:

- field compact mode is now broad, but it is still a UI posture rather than a backend-backed permission model
- future field-mode work should stay selective on any remaining routes that still feel too office-heavy
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Invoice Center Routed Billing Workbench

What improved in repo reality:

- `/invoices` now exists as a dedicated lazy routed billing workbench instead of forcing invoice review to stay buried inside the broader finance overview
- the invoice route supports project-scoped review, dense queue filtering, selected-invoice side detail, collections follow-through, payment context, and project billing continuity
- `Finance` now hands directly into `Invoice Center`, including project-scoped routing when the user is already narrowed to one job
- the shell now treats `Invoice Center` as part of the `Financials` work area through contextual nav, page meta, and return-path behavior

What remains partial:

- invoice review is still local-only and not backed by live invoice persistence, send workflows, or audit history
- there is still no dedicated invoice-detail route; the new page is a dense route-level workbench rather than a per-invoice workspace
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Estimate And Proposal Routed Follow-Through

What improved in repo reality:

- `/preconstruction/:id` now exists as a dedicated lazy routed estimate/proposal workspace instead of keeping deeper preconstruction review trapped in queue selection state and the side rail
- the routed workspace now carries opportunity summary, scope rollup, packet readiness, conversion planning, milestone seeds, financial framing, and estimate-to-billing handoff in one compact project-start flow
- the shared `getPreconstructionDetailPath(...)` helper now connects queue rows, approval-watch rows, selected-opportunity detail, and future preconstruction handoffs through one route pattern
- the shell now treats `/preconstruction/:id` as part of the Projects work area with correct page meta, `Current Opportunity` secondary navigation, and return-path continuity

What remains partial:

- preconstruction continuity is materially stronger, but the route still runs on the local preconstruction service and not live backend proposal records
- live proposal send, signature capture, deposit collection, and project creation writes remain intentionally blocked
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Shared Runtime Split Follow-Through

What improved in repo reality:

- the mock provider no longer eagerly hydrates `localBuildServices` during provider creation, so the shell startup path stays cleaner and the heavy local service layer is deferred until a view actually asks for it
- manual chunking now splits the local-only provider graph into `provider-runtime` `44.44 kB`, `project-seeds` `45.33 kB`, `data-runtime` `74.37 kB`, `service-runtime` `134.83 kB`, and `mock-drafts` `109.52 kB`
- the old over-500 kB main-entry warning remains cleared, and the local runtime is now easier to optimize intentionally because the main hotspot is explicit instead of hidden inside one giant shared data chunk

What remains partial:

- the combined local-only runtime still carries meaningful weight, with `service-runtime` now the clearest remaining hotspot
- live-data validation is still blocked by the missing Build tables in Supabase
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Shared Density And Scale Cleanup

What improved in repo reality:

- the shared shell is materially tighter: the left rail is narrower, the top bar and page meta band are less padded, and support/admin chrome no longer dominates the first screen
- the shared page-kit now reads closer to Volt's current compact rhythm, with smaller hero/section shells, shorter stat cards, shorter action tiles, lighter toolbars, denser row cards, and tighter pills/buttons
- ultra-narrow layouts were tightened again so the mobile shell, page hero, and page sections no longer feel like desktop-sized cards squeezed into a phone viewport
- desktop and phone checks on the running app confirmed the density pass improved scale without reintroducing overflow or breaking the routed shell

What remains partial:

- content-heavy routes may still need a second route-specific density pass once more live-data validation happens
- some individual pages still carry a lot of copy, even though the shared shell and component sizing is now much healthier
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Volt-Style Cleaner Surface Pass

What improved in repo reality:

- the shared shell page-meta band is quieter now because provider/runtime helper chips were removed from the default routed header
- `Dashboard` now opens with a cleaner primary operating card instead of a split hero plus extra focus rail, and the project-watch section no longer opens with a competing spotlight / collections side rail
- `Projects` is materially calmer: the hero-side focus rail, queue preview block, and queue spotlight / handoff rail are gone, leaving a clearer `hero -> controls -> main queue -> archive` structure closer to Volt's zoomed-out feel
- `Finance` now defaults to `Collections`, only expands the action workspace when an action is actually opened, exposes `Project Queue` as a named secondary lane, and no longer shows the extra default-side finance-signal / export-watch stack in the collections view

What remains partial:

- `Dashboard` still carries more explanatory copy than Volt on some lower sections
- `Finance` is cleaner, but its default collection lane still has more descriptive text than the Volt reference
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Embedded Estimator V1 Foundation

What improved in repo reality:

- `/estimates` now exists as a dedicated lazy routed Build estimating workbench instead of forcing estimate posture to stay trapped in preconstruction summary flows or finance-adjacent pages
- `/estimates/:id` now exists as a dedicated routed estimate workspace with a Build-specific, trade-neutral grouped scope builder that supports phase, division/trade, area/room, and budget-bucket posture without inheriting Volt's electrical-first structure
- the shared local backend-ready contract now includes `estimate`, `estimate_version`, `estimate_scope_group`, `estimate_line_item`, `vendor_quote`, `vendor_quote_line`, `markup_profile`, `estimate_allowance`, `estimate_alternate`, `estimate_assumption`, `estimate_exclusion`, and `estimate_template` records in Build's provider / repository / service layers
- grouped line items now carry labor, material, subcontract, equipment, and other cost buckets plus internal totals, sell totals, markup behavior, customer visibility, optional/alternate posture, and grouped rollup support
- vendor quotes now route into the estimating lane as planning records instead of being forced into expense flow, and Build-specific estimate routes now expose quote support, markup editing, allowances, alternates, exclusions, assumptions, customer visibility controls, and proposal/internal export foundations
- `Project Detail` now has an `Estimating` tab, and `Projects`, `Preconstruction`, plus quick actions can all hand into the shared estimator through one routed estimating path

What remains partial:

- the estimator is still local-only and mock-backed
- quote extraction, persistent line editing, company template/default management, PDF/Excel file delivery, and actual-vs-estimate reporting remain lighter than the future standalone estimator
- live write/save, uploads, auth, and backend-backed reporting or version retention do not exist yet
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Estimate Baseline Variance In Project Detail And Finance

What improved in repo reality:

- `Project Detail` now compares approved or active project-linked estimate baselines against live actual and committed cost inside both the `Estimating` lane and the `Budget` lane
- `Finance` now carries the same estimate-baseline story in the selected-job side rail for collections and the selected-job drilldown in `Project Queue`, so estimate follow-through is no longer trapped inside the estimator route
- a shared `estimateVariance` utility now selects the strongest project-linked estimate baseline and derives cost-bucket comparison across labor, materials, subcontractors, equipment, permits/fees, allowances, and other
- `FinanceProjectDrilldownView` now exposes project-level `costBreakdown` data, so selected-job finance review can compare estimate baseline against real project category movement instead of relying only on actual-only top-category summaries

What remains partial:

- baseline comparison is still local-only and mock-backed
- deeper variance reporting for dashboard, exports, audit history, and version-to-version estimate comparison still remains for later passes
- richer bucket mapping will benefit from Build's own backend schema once it exists
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Project Detail And Finance Body Density Cleanup

What improved in repo reality:

- `Project Detail` now opens with a denser `Workspace Pulse` and lighter `Project Context` rail instead of a taller hero filled with repeated execution, documents, compliance, and owner-flow rows
- the `Project Detail` hero stat strip is now shorter, so the page reaches the routed workspace lanes faster while keeping completion, money posture, open-item count, and inspection visibility
- `Finance` now opens with one compact inline finance state instead of a larger default action grid, and the summary strip now stays focused on four stronger metrics instead of six stacked first-screen stats
- the `Finance Controls` section now reads more like a queue-first workbench and less like a narrated explanation wall
- the route chunks moved in the right direction after the cleanup: `Finance` is now `45.55 kB` and `ProjectDetail` is now `121.67 kB`

What remains partial:

- the sampled local `Project Detail` route used during the quick browser check hit the existing provider-state fallback, so this pass has stronger structural/build validation than full rendered-content visual signoff
- both routes still carry a lot of lower-page content and may benefit from smaller follow-up cleanup later
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Project Page Mockup Alignment

What improved in repo reality:

- the new `Project Detail` workspace architecture is still intact, but the default `Financial Workspace` now opens with a stronger summary board, a clearer billing spotlight, tighter summary rows, and more deliberate invoice/cost follow-through instead of a sparse scaffold plus cramped ledger rows
- the right context rail is now flatter and more embedded, so it reads closer to the mockup's editorial side rail instead of a second column of floating cards
- the project header, status strip, and active-pane typography are all tighter, which reduces the remaining oversized feeling without abandoning Build's light visual language
- the local page check at `http://127.0.0.1:4180/projects/maple-street-renovation?tab=Budget` now shows the project page moving materially closer to the desired mockup direction while preserving the new workspace-first structure

What remains partial:

- lower-pane sections still reuse some inherited `PageDataRow` density and may need one more project-page-only refinement pass
- `ProjectDetail.tsx` still contains legacy unreachable code below the new project-workspace return path
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Project Page Cleanup + Flatter Center Pane

What improved in repo reality:

- the unreachable legacy `cmd-page` layout has now been removed from `src/pages/ProjectDetail.tsx`, so the new workspace shell is the only remaining rendered project-page architecture
- the active pane, section rhythm, status band, finance surfaces, inner zone groups, and right rail are now flatter and less shadow-heavy, which reduces the remaining nested-card feel without abandoning Build's light palette
- the project center pane now reads more like one continuous workspace with grouped working zones instead of smaller boxes stacked inside the larger shell

What remains partial:

- some lower feed rows and finance/detail rows still inherit older density and can be tightened more in a later page-only refinement pass
- `Preconstruction` is still the clearest visible project-family route that has not yet been moved into the newer workspace shell
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Shell-First Runtime Trim

What improved in repo reality:

- the shared shell path now resolves `workspace.getWorkspaceShellView()` through a dedicated lightweight service instead of importing the full local service graph
- the mock provider is now a thin lazy wrapper over deferred repositories, so provider initialization no longer has to pull the heavy mock repository implementation immediately
- manual chunking now isolates `workspace-shell-runtime`, `workspace-drafts`, and `mock-repository-runtime`, while reducing `provider-runtime` and `mock-drafts`
- the local browser check on `/pricing` confirmed the shell-only route path now avoids the heavy mock repository module and the broader `mock-drafts` chunk

What remains partial:

- `service-runtime` is still the largest remaining shared runtime hotspot
- once a data-heavy route opens, the broader local graph still loads as expected
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Projects Family Workspace Rework

What improved in repo reality:

- `/projects`, `/projects/archive`, and `/estimates` now share one lighter project-family workspace language instead of mixing the new project shell with older hero/card-stack routes
- the shared `ProjectsWorkspaceLayout` now carries the command header, status strip, left rail, active-pane, context-rail, and lightweight feed rows needed to keep multiple project-area routes visually aligned without reusing the old page hero wrappers
- `/projects/archive` now renders as a finish-side workspace with archive views and search on the left, one central archive workbench, and a selected-project context rail for finish watch and next move
- `/estimates` now renders as an estimator workspace with focus/grouping/output controls on the left, one central estimating workbench, and a selected-estimate rail for version/output/template context
- the local browser checks at `http://127.0.0.1:4181/projects`, `http://127.0.0.1:4181/projects/archive`, and `http://127.0.0.1:4181/estimates` all rendered successfully under the new shell

What remains partial:

- `Preconstruction` is still one of the visible project-menu routes living in the older hero/card composition
- the new archive and estimator routes are structurally aligned now, but both still need later copy and spacing refinement
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Schedule Workspace Rework

What improved in repo reality:

- `/schedule` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail workspace shell used by the newer project-family and operations routes
- the route keeps its real provider-backed coordination logic, but the main work now lives inside one dominant active pane with `Event Queue`, `Date Lanes`, `By Project`, and `Coordination` views instead of a hero plus stacked cards and a side detail panel
- selected-event detail, permit / AHJ context, partner coordination, blocker notes, and preset coverage now live in a quieter right rail instead of a separate `Card` detail surface
- the route still compiles and builds cleanly, and a live route-response check against `http://127.0.0.1:4180/schedule` returned `HTTP 200`

What remains partial:

- `ScheduleActionWorkspace` still uses its older inner `Card` surface and can be flattened later if the broader operations rework continues
- `PreconstructionDetail` is now the clearest routed holdout still outside the newer workspace shell
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Preconstruction Detail Workspace Rework + Build Permit Type Controls

What improved in repo reality:

- `/preconstruction/:id` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- the routed opportunity detail now has internal lanes for `Overview`, `Packet Readiness`, `Conversion Plan`, and `Kickoff Seeds`, so the estimate / proposal detail no longer falls back to the older hero, split-card, and side-stack composition
- the heavier estimate / proposal / conversion editor still lazy-loads, but it now mounts inside the active pane instead of a legacy page-stage wrapper
- the permit action workspace now offers broader Build-specific permit and inspection type dropdowns plus a `Custom` fill path, so local-only permit staging is no longer constrained to plain free-text entry

What remains partial:

- the standalone `/permits` route still uses the older hero/card-stack route composition
- on the Project page, permit posture should stay paired with `Inspections` as one contractor workflow with internal lanes instead of splitting into a separate top-level project submenu
- Vite's CJS Node API deprecation warning still appears

## Latest Verified Pass / Project Detail Permits & Inspections Internal Lanes

What improved in repo reality:

- the Project-page `Permits & Inspections` module now behaves as one paired workspace with internal lanes for `Inspections`, `Permits`, `Results`, and `Files` instead of a single mixed inspection stack
- the active compliance lane now controls the center-pane content, top lane summary, and right-rail support posture, so the Project page reads more like a contractor workbench and less like one long blended support section
- Build keeps the same paired permit/inspection IA direction now used in Volt, while preserving broader Build-specific permit and inspection type controls through the local permit action workspace

What remains partial:

- the standalone `/permits` route still needs to move onto the newer workspace shell
- the Project-page compliance lanes are not deep-linked in the URL yet
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone Permits Route Project Separation Controls

What improved in repo reality:

- `/permits` now exposes direct project scoping from inside the route, instead of depending only on arriving with an existing `?project=` query
- when the route is not scoped to one job, the permit queue is now grouped into explicit project sections so permit rows remain separated by project instead of blurring into one long mixed queue
- the standalone route now also keeps project-specific permit posture in the side stack through a `Project Permit Watch` section tied to the selected permit's job

What remains partial:

- `/permits` still uses the older hero / section / split-card route shell
- route controls beyond `?project=` are still not deep-linked in the URL
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone Permits Route Workspace Shell Rebuild

What improved in repo reality:

- `/permits` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project scoping now lives in the route rail, so permits can be separated by project more intentionally without relying on the older control-stack layout
- the route preserves the newer project-first compliance behavior while moving onto the newer shell:
  - grouped permit sections by project when unscoped
  - scoped permit queue for one job
  - inspection lane
  - correction lane
  - by-project coverage lane
  - selected-project permit watch in the context rail
- the local-only permit action workspace now mounts inside the active pane instead of a legacy page-stage block

What remains partial:

- `/permits` view and focus state are still not deep-linked in the URL beyond `?project=`
- some inner permit rows and grouped sections still carry older route-local styling and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone Daily Logs Route Workspace Shell Rebuild

What improved in repo reality:

- `/logs` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project scoping now lives in the route rail, so field-history review can be separated by project without depending only on upstream project handoff
- the route now has explicit field-journal lanes for:
  - `Journal`
  - `By Project`
  - `By Phase`
  - `Attention`
- the local-only daily-log action workspace now mounts inside the active pane instead of an older page-stage block
- selected-record, field-note, linked-proof, and execution-posture context now live in a quieter right rail instead of a louder split-card stack

What remains partial:

- `/logs` view and focus state are still not deep-linked in the URL beyond `?project=`
- some watch lanes and row treatments can still be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone Crew Time Route Workspace Shell Rebuild

What improved in repo reality:

- `/crew-time` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project and crew scoping now live in the route rail, so labor review can separate by job or worker without depending only on upstream scoped handoff
- the route now has explicit labor lanes for:
  - `Journal`
  - `By Project`
  - `By Crew`
  - `Cost Watch`
- the local-only crew-time action workspace now mounts inside the active pane instead of an older page-stage block
- selected labor entry, linked records, workflow paths, and coverage watch now live in a quieter right rail instead of a louder split-card stack

What remains partial:

- `/crew-time` view and focus state are still not deep-linked in the URL beyond project / employee scope
- the route still reuses an older card-based action workspace component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Standalone Punch List Route Workspace Shell Rebuild

What improved in repo reality:

- `/punch-list` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- direct project scoping now lives in the route rail, so punch review can be separated by project without depending only on upstream project handoff
- the route now has explicit closeout-quality lanes for:
  - `Punch Queue`
  - `By Area`
  - `By Trade`
  - `Walkthrough`
- the local-only punch action workspace now mounts inside the active pane instead of an older page-stage block
- selected-item, linked-proof, linked-task, recent-field-context, and project-closeout-watch context now live in a quieter right rail instead of a louder split-card stack

What remains partial:

- `/punch-list` view and focus state are still not deep-linked in the URL beyond `?project=`
- the route still reuses an older card-based action workspace component inside the active pane and can be flattened further in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / Documents And Dashboard Workspace Shell Rebuild

What improved in repo reality:

- `/documents` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer project-family and contractor-heavy routes
- the route now has explicit file-room lanes for:
  - `Library`
  - `Projects`
  - `Activity`
  - `Governance`
- selected-file preview now lives inside the active file-room lane while the route context rail carries selected-file posture, missing-file watch, storage watch, and company handoff
- upload recovery stays mounted inside the active file-room workspace instead of a detached hero/section block
- `/dashboard` now renders on the same newer workspace shell with left-rail mode switching, one dominant active pane, and a quieter right rail
- the Dashboard now keeps:
  - `Queue`
  - `Support`
  - `Field`
  - `Signals`
  as explicit workspace lanes instead of a hero plus section wall

What remains partial:

- `Documents` still reuses the older `DocumentPreviewWorkspace` inner card surface and can be flattened further in a later consistency pass
- `Dashboard` now has the right shell, but some inner rows and support lanes can still be tightened further over time
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched

## Latest Verified Pass / People Directory Workspace Shell Rebuild

What improved in repo reality:

- `/clients` now renders on the same command-header, status-strip, left-rail, active-pane, and context-rail shell used by the newer top-level routes
- the route now has explicit relationship lanes for:
  - `Queue`
  - `Approvals`
  - `Balance Watch`
  - `Recent Touches`
- selected relationship posture, linked project watch, and preset/defaults watch now live in a quieter right rail instead of an older split-card stack
- `/team` now renders on that same newer workspace shell with role/status filtering in the rail and explicit people lanes for:
  - `Roster`
  - `Lifecycle`
  - `Activity Watch`
  - `Access / Guards`
- the local-only `TeamActionWorkspace` now mounts inside the active pane instead of a separate page-stage block, while selected-member drilldown context now lives in the right rail
- `/vendors` now renders on the same newer workspace shell with explicit partner lanes for:
  - `Directory`
  - `By Trade`
  - `By Project`
  - `Signals`
- project scoping, focus/kind filtering, and selected-partner packet/payment context now stay inside the route shell instead of the older hero/card composition

What remains partial:

- `Client Detail`, `Team Member Detail`, and `Vendor Detail` still use the older routed-detail layout and are now the clearest next people-layer holdouts
- `ClientActionWorkspace`, `TeamActionWorkspace`, and `VendorActionWorkspace` still carry older card-based inner surfaces and can be flattened in a later consistency pass
- Vite's CJS Node API deprecation warning still appears

What stayed intentionally unchanged:

- no backend mode was activated
- no Supabase reads or writes were introduced
- no Volt files or runtime code were touched
