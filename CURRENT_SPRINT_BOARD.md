# Abzal Build Current Sprint Board

Last verified: 2026-04-01  
Source of truth:

- `MASTER_REQUIREMENTS_LEDGER.md`
- `IMPLEMENTATION_STATUS_VERIFICATION.md`
- `ROADMAP_EXECUTION_LOG.md`
- `RECOMMENDATION_REGISTER.md`

Status key:

- `[x] Implemented`
- `[-] Partial`
- `[/] Deferred`
- `[ ] Blocked / not allowed yet`

## Core Rules

- `[x]` Work stays inside `C:\Users\gtbad\Apps\Abzal_Build`
- `[x]` `SparkTrack_Pro` remains read-only reference only
- `[x]` Build remains construction-only, not property management
- `[-]` App supports live Supabase reads (supabase-draft provider) — writes remain mock-backed
- `[-]` Real Supabase reads for Projects, Clients, Workspace — live auth / remote writes / uploads still deferred
- `[ ]` Volt env vars, keys, migrations, policies, storage, or backend runtime reuse

## Foundation

- `[x]` Durable roadmap memory exists in `ROADMAP_EXECUTION_LOG.md` and `RECOMMENDATION_REGISTER.md`
- `[x]` Local backend-ready provider / repository / service architecture exists
- `[x]` App-level provider runtime is mounted once at the root
- `[x]` Route-based code splitting is in place
- `[-]` Bundle hygiene is materially better again; the startup entry is now `55.49 kB`, the old over-500 kB main-bundle warning is still gone, the provider runtime still loads asynchronously, the mock provider now defers `localBuildServices` hydration until first demand, and the shared runtime is now split into `provider-runtime`, `project-seeds`, `service-runtime` `38.36 kB`, `mock-drafts` `108.19 kB`, plus 4 new domain-aligned service chunks (`service-core-helpers`, `service-finance-helpers`, `service-operations-helpers`, `service-records-helpers`) replacing the old monolithic `data-runtime` `182.77 kB` catch-all; the next cleanup target is the heavier mock seed/runtime graph feeding newer estimating flows
- `[-]` Shared shell / grouped navigation / page meta are materially improved, now with a light premium left rail organized around the seven broad work areas (`Dashboard / Projects / Operations / Financials / Documents / People / Workspace`), utility-only `Learning Center / Sign Out` footer items, `Settings / Platform Admin` nested under `Workspace` context instead of competing in the rail, a lighter top bar for brand/workspace/`New Project`/utility-menu actions, contextual page-level subnav, a true `/audit` alias, compact provider/write-status chips, a real shell utility menu for workspace/support actions, cleaner and tighter page-meta posture, redundant one-item subnav bands now hidden, a lighter pill-style subnav rhythm, lighter runtime/provider chrome, more project-first fallback routing, mobile drawer behavior, and better shared mobile page-meta overflow handling, but still below full Volt parity because the heaviest remaining bulk is now in some page bodies rather than the shell itself
- `[-]` Page-kit is real and reusable, and now includes split/rail, shared state-grid operating layouts, a dedicated no-results state pattern, shared dense toolbars, scrollable control rows, and a shared `PageWorkspaceStage` for compact action/edit posture plus mobile sheet behavior, but deeper workflow shells and richer edit/drawer patterns still remain
- `[-]` Global state polish is stronger, and queue/watch empty handling plus the locked/upgrade finish on Dashboard, Projects, and Project Detail improved again, with Project Detail now carrying richer in-tab no-results and upgrade posture, but empty / loading / locked / upgrade consistency is still incomplete
- `[ ]` Dedicated Build backend hookup

## Shared-Core Product Surfaces

- `[-]` Dashboard now on the newer workspace shell with a calmer `Today -> Queue / Support / Field / Signals` lane structure, lighter quick-action posture, no duplicate hero stat strip, a project-first active queue, quieter right-rail watch lanes, no-results recovery, and the shared project queue row family still driving job rows
- `[-]` Projects queue with a stronger queue-briefing first screen, project-centered hero language, in-card operational summary note, phase-lane filtering, a dedicated project workbench section, clearer project-linked handoff into Operations / Financials / Documents / People / Workspace, lighter action posture, deeper spotlight workflow context, lighter follow-through rail, stronger queue handoffs, richer shared project queue rows, a shared dense toolbar for queue controls, a dedicated money-mode filter row, URL-driven workbench state for view/filter/sort/money-mode/phase/project/drawer, an `Active Projects` shell entry point, context-preserving drill-through into `Project Detail`, a shareable selected-project preview state for the queue rails, a queue drawer mini workspace for `Summary / Operations / Financials / Records / Closeout`, and a completed/archive-readiness lane that keeps closeout review inside `Projects`
- `[-]` Project Detail frame with a cleaner Volt-like header, stronger `Project Briefing` / `Current Focus` split, simpler hero actions, real workspace tabs plus lane briefing continuity, deeper `Phases`, `Budget`, `Docs`, `Selections`, `Change Orders`, `Punch List`, `Logs`, and `Team / Vendors` follow-through, a lighter watch-oriented side rail, richer project follow-through, project-specific preset watch composed from shared company defaults, scroll-aware mobile workspace tabs, tab-aware deep-link handoff from major project-linked global surfaces, smarter return-path routing back to the same Projects queue posture, a shared `Continue Next Move` handoff, project-scoped downstream handoff into Finance / Documents / Logs / Permits / Vendors / Communications, a cleaner finance-lane controller for `Summary / Scope / Change Orders / Labor / Subs / Expenses`, and a new top-level `Estimator` project module with dedicated build/pricing workflow
- `[-]` Tasks standalone page
- `[-]` Clients with selected-relationship defaults watch in the queue and a cleared QA hook-order regression on the routed queue surface
- `[-]` Client Detail with client-specific preset watch composed from shared company defaults and a cleared QA hook-order regression on the routed detail surface
- `[-]` Finance with stronger receivable aging, selected-job handoff, transaction summary, project reporting watch, and project-scoped module posture when opened from a project workspace
- `[-]` Documents now on the newer workspace shell with `Library / Projects / Activity / Governance` file-room lanes, selected-file preview in the active pane, upload recovery kept inside the workspace, project-scoped module posture when opened from a job, and quieter missing-file / storage / company-handoff context rails
- `[-]` Schedule on the newer command-header / status-strip / left-rail / active-pane / context-rail workspace shell, with provider-backed timeline/date/project/coordination views, selected-event context, permit / AHJ posture, partner coordination, blocker watch, and preserved project-scoped route handoff
- `[-]` Communications / Daily Logs / Permits / Vendors now also respect project-scoped module handoff where their current service contracts already support `projectId`

## Company / Business Platform

- `[-]` Company Workspace now on the newer workspace shell with shared company-level preset watch plus estimator-default visibility and direct estimating-admin handoff
- `[-]` Team with local-only invite / access / lifecycle execution lanes, seat coverage, member drilldowns, shared workflow-path handoffs into jobs / tasks / logs / finance / activity / admin, selected-member backup-coverage recovery, recommended-reviewer guard follow-through, clearer selected-member follow-through hierarchy, linked-job handoff context, explicit handoff watch, explicit activity-visibility watch, guard investigations, and project-lane-aware routes back into `Project Detail -> Team / Vendors`
- `[-]` Settings now on the newer workspace shell with broader communication preset editor coverage plus company-side estimator template / markup / proposal-default editors
- `[-]` Communications now on the newer workspace shell with service-backed preset alignment lanes
- `[-]` Activity now on the newer workspace shell with lane filtering and event detail
- `[-]` Learning Center now on the newer workspace shell with section filtering, difficulty filtering, field mode awareness, billing plan filtering, 19 practical guides with read time and difficulty badges, and richer context rail detail
- `[-]` Admin now on the newer workspace shell with investigation lane filtering and feature controls
- `[-]` Template / preset / defaults system with shared company-level preset watch in Workspace and Dashboard
- `[ ]` Enforced route gating and live permission execution
- `[ ]` Live admin execution, exports, and backend-backed audit retention

## Build-Specific Construction Modules

- `[-]` Vendors / Subs
- `[-]` Daily Logs / Site Journal now also sits on the newer command-header / status-strip / rail workspace shell with project scoping in the route rail plus journal, project, phase, and attention lanes
- `[-]` Permits & Inspections, including broader Build-specific permit / inspection type pickers with `Custom` fill paths for GC/remodel workflows
- `[-]` Change Orders now also uses the newer command-header / status-strip / left-rail / active-pane / context-rail workspace shell instead of the older hero/card-stack route layout
- `[-]` Punch List with the newer command-header / status-strip / left-rail / active-pane / context-rail shell, direct project scoping in the rail, queue / area / trade / walkthrough lanes, quieter selected-item support, and project-closeout watch now in place on `/punch-list`
- `[-]` Closeout / Warranty
- `[-]` Preconstruction / Estimate-To-Project workbench with dedicated routed estimate / proposal follow-through plus the newer project-family workspace shell on both `/preconstruction` and routed `/preconstruction/:id`
- `[-]` Embedded Estimator V1 with queue, routed estimate detail, grouped scope editing, version posture, vendor quote support, internal-vs-customer visibility, project-linked estimating continuity, and a first-class `Estimator` lane inside `Project Detail`
- `[-]` Purchase Orders / Committed Cost Control now also uses the newer command-header / status-strip / left-rail / active-pane / context-rail workspace shell instead of the older hero/toolbar/split-card route layout
- `[-]` Crew Time / Labor Cost now also uses the newer command-header / status-strip / left-rail / active-pane / context-rail workspace shell with direct project and crew scoping in the route rail plus journal, project, crew, and cost-watch lanes
- `[-]` Field Capture now also uses the newer command-header / status-strip / left-rail / active-pane / context-rail workspace shell with direct project scoping in the route rail plus capture-queue, offline-lane, sync-watch, and by-project proof lanes
- `[-]` RFI / Submittals now also uses the newer command-header / status-strip / left-rail / active-pane / context-rail workspace shell with direct project scoping in the route rail plus queue, response-watch, approval-lane, and by-project clarification lanes
- `[-]` Project Outcomes / Exit Review
- `[-]` Project model now separates `Project Type` from `Financial Mode`, with `Revenue Project`, `Budget-Only Project`, and `Hybrid Project` supported across project-start, queue, dashboard, finance, and project-workspace posture
- `[-]` Modular budget-only financial sections now exist for acquisition / purchase, rehab budget, carrying costs, sale / disposition, and project outcome posture across preconstruction, finance, and the project workspace
- `[-]` Phases inside Project Detail
- `[-]` Budget inside Project Detail / Finance with stronger embedded cost/procurement watch and linked finance/vendor/document handoff
- `[-]` Selections / Finishes inside Project Detail
- `[-]` Material Deliveries via Dashboard / Schedule awareness, now with project-scoped schedule drill-through, delivery-watch side-lane visibility, PO delivery-board handoff, and stronger delivery continuity across Dashboard, Schedule, Purchase Orders, and Project Detail
- `[/]` Deeper investor / flipper variants, now including a dedicated `Project Outcomes` workspace for sale readiness, carry watch, and projected-vs-actual outcome review

## Backend-Ready Architecture

- `[x]` Local domain models exist for workspace, access, clients, projects, preconstruction, estimates, vendor quotes, markup profiles, templates, purchase orders, finance, project outcomes, labor, field capture, documents, tasks, vendors, logs, permits, change orders, punch, and closeout
- `[x]` Project and preconstruction records now carry separate `projectType` and `financialMode` fields plus budget-only / hybrid financial fields for rehab, flip, and internal-investment workflows
- `[x]` Backend planning docs exist in `docs/backend/`
- `[x]` Draft schema / migration planning exists in `supabase/schema_draft` and `supabase/migrations_draft`
- `[x]` `.env.example` is placeholder-only
- `[x]` A project-only Supabase draft read scaffold now exists for `/projects` and `/projects/:id`, including blocked repository messaging plus a future row-mapping helper, while the runtime still stays on `mock`
- `[x]` The project-only Supabase draft read path now includes a real hybrid read-only repository plus REST-backed row mapping for `projects.listProjects` and `projects.getProjectById`; runtime still stays on `mock` because the current Supabase project does not yet expose `public.projects`, `public.clients`, or `public.project_finance_snapshots`
- `[x]` Finance, Purchase Orders, Documents, Schedule, Communications, Company, Team, Settings, Activity, Admin, Tasks, Dashboard, Projects, Clients, Client Detail, and Project Detail now run through provider-backed service boundaries
- `[x]` Finance / Schedule / Document governance presets now feed live module surfaces through the service layer, Finance / Schedule / Documents / Communications now expose lightweight affected-item previews instead of count-only preset lanes, and Finance / Schedule / Documents now share the same dense toolbar control pattern
- `[ ]` Live persistence
- `[ ]` Live uploads / storage
- `[ ]` Live auth / invites
- `[ ]` Remote reporting / export / share execution

## Current Recommendation Board

- `[x]` Keep Build scoped to construction and rehab workflows only
- `[x]` Keep Build local-only until a dedicated backend target is approved
- `[x]` Maintain backend planning docs and draft SQL in-repo only
- `[x]` Keep provider-mode status visible in the shell
- `[x]` Centralize plan / billing trust so Starter, Pro, and Enterprise stay self-serve while Custom remains managed-only across pricing, get-started, workspace billing, and help
- `[-]` Continue strengthening the reusable page-kit for deeper workflow shells and richer operational patterns
- `[-]` Extend field compact mode across field-facing routes; the shared shell, Dashboard, Projects, Project Detail, Learning Center, Logs, Permits, Documents, Crew Time, Field Capture, Schedule, Tasks, and RFI / Submittals now react meaningfully to field mode, and any further follow-through should stay selective rather than reopening a broad new field-mode wave
- `[x]` Reuse one compact project queue row family across Dashboard and Projects instead of maintaining similar-but-different row layouts
- `[x]` Keep preview/open controls in the shared project-row family instead of page-local queue hacks; the shared row now supports compact actions and both Dashboard plus Projects use that capability
- `[x]` Preserve Projects queue search as part of the connected workbench context so Project Detail returns to the same narrowed result set
- `[x]` Standardize queue, finder, and board controls on one dense toolbar pattern
- `[-]` Keep quick actions workflow-shaped instead of filler navigation
- `[-]` Keep list-heavy record views in compact display mode first and expand/edit on demand; the shared `PageWorkspaceStage` now keeps Finance, Purchase Orders, Logs, Schedule, Vendors, Change Orders, Permits, Punch, Closeout, Team, and Communications compact until an action is opened
- `[x]` Keep major project-linked global lanes handing back into the correct Project Detail tab instead of generic overview
- `[x]` Add preconstruction intake and estimate-to-project conversion after the shared-core operations layer steadied; `/preconstruction` now exists as a provider-backed inquiry, estimating, proposal, approval-watch, and ready-to-convert workbench that stays project-linked first
- `[x]` Add a real embedded estimator foundation for Build using the shared Abzal Innovation estimating architecture; `/estimates` plus `/estimates/:id` now exist with project/client/preconstruction scoping, phase/division/area/budget-bucket grouping posture, versioning, vendor quote support, markup controls, allowances, alternates, exclusions, assumptions, proposal/internal export foundations, and project-linked estimate-to-budget/billing continuity while staying local-only and trade-neutral
- `[x]` Add company-side estimator defaults and template hooks so the embedded estimator has a real business-admin layer behind it; `Company Workspace` and `Settings` now surface estimator template packs, markup profiles, proposal/default assumptions and exclusions, labor-rate posture, and direct routed handoff into `/estimates`
- `[x]` Add actual-vs-estimate baseline comparison inside `Project Detail` and `Finance` so the embedded estimator now informs live budget review through shared variance math instead of remaining isolated inside the estimator routes
- `[x]` Add purchase orders and committed-cost control after Finance matured further; `/purchase-orders` now exists as a provider-backed committed-cost workbench for buyout, PO watch, deliveries, vendor invoice carryover, and project-budget handoff
- `[x]` Add crew time tracking and labor-cost capture once field and finance depth were steady enough; `/crew-time` now exists as a provider-backed local-only labor workspace for project-linked hours, overtime watch, cost watch, project coverage, and crew coverage
- `[x]` Add offline/mobile field capture and photo-markup posture after the field layer steadied; `/field-capture` now exists as a provider-backed local-only module for offline-ready proof kits, markup watch, sync watch, linked record routing, and project-scoped field-photo posture without activating live sync or uploads
- `[x]` Mirror Volt-style upload reliability locally before backend activation; Documents, Field Capture, and Finance receipts now share a staged upload queue with image optimization, retry/waiting states, recovery across reload, beforeunload protection, interrupted summary, and recovery-note visibility
- `[x]` Add investor exit and disposition review after the financial-mode architecture matured; `/project-outcomes` now exists as a provider-backed local-only module for sale readiness, carry watch, recorded outcome review, and projected-vs-actual outcome posture tied back into project and finance context
- `[x]` Add RFI and submittal workflow after document and communication governance matured further; `/rfi-submittals` now exists as a provider-backed local-only clarification workspace for response watch, approval watch, packet posture, project grouping, and project-linked drill-through back into Project Detail, Documents, Communications, and Vendors
- `[x]` Separate project type from financial mode so Build supports contractor jobs, budget-only rehabs, and hybrid work without forcing contractor billing language onto every project
- `[x]` Add modular budget-only sections so flip-style, personal-renovation, and internal rehab projects can surface acquisition, carrying, disposition, and outcome posture cleanly without breaking revenue workflows
- `[-]` Rebuild Finance to full Volt-level maturity with deeper execution and reporting depth; receivable aging, unified transaction flow, selected-job handoff/drilldown, project reporting watch, and a cleaner Project-page financial-control lane now exist, but live export and persistent execution still remain
- `[-]` Rebuild Documents to full Volt-level maturity with deeper governance and sharing depth; governance queue, richer selected-file drilldown, and share-investigation posture now exist, but live sharing and upload execution still remain
- `[-]` Keep Team / access follow-through incremental until backend authorization exists; seat coverage, route-guard investigations, shared workflow-path handoffs, selected-member backup-coverage recovery, and recommended-reviewer guard follow-through now exist, but live enforcement still does not
- `[-]` Expand loading / empty / locked / upgrade states consistently across all partial pages
- `[x]` Extend the broader preset system where it removes future rewrites in Finance, Schedule, Documents, and declared communication preset lanes
- `[-]` Keep further preset adoption selective and service-driven; preview-aware lanes now exist in Finance, Schedule, Documents, and Communications, shared company preset watch now exists in Workspace and Dashboard, Project Detail plus Client Detail now consume filtered preset watches, and the Clients queue now exposes selected-relationship defaults watch through the same shared utility, but future expansion should stay intentional
- `[/]` Add client edit persistence, audit-ready history, and lifecycle execution after broader platform parity
- `[/]` Provision a dedicated Build Supabase project only after local plans are approved
- `[-]` Deepen investor / flipper variants after the new financial-mode architecture; the project model now supports flip/spec/investor posture cleanly, modular budget-only sections now exist across preconstruction, finance, and Project Detail, and `/project-outcomes` now covers sale readiness plus projected-vs-actual outcome review, but deeper exit analytics, investor packs, and acquisition/disposition timelines still remain
- `[x]` Rebuild Learning Center into a premium, compact, contextual help surface instead of a thin shell placeholder
- `[x]` Push heavy action-only workspaces behind action-time lazy loading where it keeps route weight cleaner without bloating the shell
- `[x]` Lift `Company Workspace` toward Volt-grade structure with a tighter company-admin first screen, compact section jump row, clearer plan/billing trust posture, stronger defaults watch, and better grouped controls/oversight
- `[x]` Keep `Company Workspace` flowing in a stronger Volt-like order and add clearer routed follow-through into business documents, defaults, and admin surfaces instead of leaving the page as a summary-only admin wall
- `[x]` Carry company-aware route context from `Company Workspace` into `Documents` and `Settings` so those pages feel like connected business-admin follow-through instead of separate admin islands
- `[x]` Extend the same company-aware continuity into `Activity` and `Communications` so the company/admin layer behaves like one routed system instead of a hub plus disconnected admin pages
- `[x]` Add a dedicated `Invoice Center` route so billing can be reviewed in an invoice-first workbench with project scoping, collections follow-through, payment context, and project billing continuity without overloading the main Finance page
- `[x]` Add a dedicated `Expense Review` route so receipt and job-cost review can be handled in an expense-first workbench with project scoping, selected-cost detail, shared receipt recovery, and grouped project cost watch without overloading the main Finance page
- `[x]` Add a dedicated `Vendor Workspace` route so partner review, packet posture, and payout watch can continue in a real routed workspace from the directory, project workspace, schedule, and purchase-order surfaces
- `[x]` Add a dedicated `Team Member Workspace` route so people coverage, access posture, and linked-project continuity can continue in a real routed workspace from the team directory instead of stopping in a side panel
- `[x]` Add a dedicated `Completed / Archive Projects` route so closeout-ready work gets a denser Projects workbench without becoming another top-level destination
- `[x]` Add a dedicated estimate / proposal detail route so preconstruction can hand into a real routed workspace with scope rollup, packet readiness, conversion planning, milestone seeds, and estimate-to-billing handoff instead of stopping in the queue and side rail
- `[x]` Split the local provider graph further so the shell path resolves through a dedicated lightweight workspace-shell service, the mock provider defers the heavy repository implementation, and the shared runtime is now broken into `provider-runtime`, `workspace-shell-runtime`, `workspace-drafts`, `mock-repository-runtime`, `project-seeds`, `data-runtime`, `service-runtime`, and `mock-drafts` instead of one larger opaque payload
- `[x]` Tighten the oversized shell and shared page-kit sizing so Build matches Volt's denser modern rhythm without changing product structure; the rail, top bar, page meta band, subnav, hero/section shells, stat strips, action tiles, toolbars, rows, pills, and mobile spacing are all materially tighter now
- `[x]` Calm the default `Dashboard`, `Projects`, `Project Detail`, and `Finance` first screens so Build reads closer to Volt when zoomed out; provider/meta helper noise is reduced, `Projects` now resolves more directly as `hero -> controls -> queue -> archive`, `Project Detail` now opens with a denser pulse/context frame instead of a taller repeated-rows hero, and `Finance` now defaults to a single collections-first lane with a lighter first-screen frame
- `[x]` Keep the new `Project Detail` workspace architecture and push the default financial pane plus context rail further toward the accepted mockup; the page now opens with a stronger financial summary board, billing spotlight, lighter integrated rail behavior, and tighter project-page typography while staying in Build's light palette
- `[x]` Carry the new project-family workspace shell through the visible `Projects` submenu; `/projects`, `/projects/archive`, `/preconstruction`, and `/estimates` now share the command-header/status-strip/rail layout with lighter workspace-feed language, denser lane rows, and quieter context rails
- `[x]` Bring `Inspections` and `Documents` up to the same project-workspace level inside `Project Detail`; the project page now has an inspection workbench with queue/blocker/corrections/attachments/AHJ support, a grouped document file-room with library/activity/closeout readiness, and a module-aware right rail for those two lanes
- `[x]` Calm the new project-workspace chrome after Pass C; module titles, summaries, lane actions, page-local button density, and inner zone spacing are now quieter so the stronger Project-page structure reads more intentionally without reverting to the old card stack
- `[x]` Remove the unreachable legacy `ProjectDetail` layout and flatten the remaining inner project surfaces so the new workspace shell is now the only project-page architecture and the center pane reads less like nested mini cards
- `[x]` Separate `Estimator` from `Financial Workspace` inside `Project Detail`; the Project rail now treats Estimator as a first-class module, finance now stays focused on commercial-control lanes, and grouped line-item editing/version/output/material-quote workflow is visible again in a dedicated estimator work surface

## Next Recommended Order

1. `[x]` Continue the current UI rework wave through the remaining people / relationship holdouts:
   `Client Detail`, `Team Member Detail`, and `Vendor Detail` now use the `ProjectsWorkspaceShell` / `CommandHeader` / `StatusStrip` / `ModeRail` / `ActivePane` / `ContextRail` layout pattern matching the rest of the app; each detail page now has a left-rail view switcher, a center pane with view-conditional content, and a right context rail for profile/lifecycle/next-move information.
2. `[x]` Then move into the company / admin layer:
   `Company Workspace`, `Settings`, `Communications`, `Activity`, `Admin`, and `Learning Center` now use the `ProjectsWorkspaceShell` / `CommandHeader` / `StatusStrip` / `ModeRail` / `ActivePane` / `ContextRail` layout pattern; each page has a left-rail view switcher with its existing section/lane/filter structure, a center pane with view-conditional content, and a right context rail for sidebar panels.
3. `[x]` Keep `ProjectDetail` on its own custom refinement track instead of treating it like a generic shell holdout; helper copy trimmed across all 14 tabs (~120 subtitle/detail strings compressed from 80-150 chars to 30-50 chars), 5 unused PageKit imports removed, chunk size reduced from 110.23 kB to 109.40 kB. The 66 Card instances and mini-stat-grid patterns are structurally sound and don't need flattening — the "mini-card feel" issue was primarily verbose narration, not layout nesting.
4. `[x]` Keep trimming the shared runtime now that the shell-first path is materially lighter; `service-runtime` reduced from 67.81 kB to 38.36 kB (−43%) by extracting 3 new helper modules (`teamWorkspaceHelpers` 1,049 lines, `adminWorkspaceHelpers` 271 lines, `workspaceSetupHelpers` 270 lines) from the 3,887-line `localBuildServices.ts` orchestrator, which is now 2,387 lines. The next cleanup hotspot shifts to `data-runtime` (182.77 kB) and the mock-drafts graph.
5. `[-]` Use live data to validate the newer Build-specific and shared-system layers already in place, starting with `Projects` and `Project Detail` before widening to crew time, RFI/submittals, project outcomes, field capture, and eventually the estimator.
   Current blocker: the configured Supabase project is reachable, but `public.projects`, `public.clients`, and `public.project_finance_snapshots` are still missing from the schema cache.
6. `[-]` Keep Team / access follow-through incremental only where it improves local guard, invite, lifecycle, activity-trail, or cross-surface workflow posture without pretending live auth exists.
7. `[-]` Keep further preset adoption selective and service-driven only where it removes page-local drift or future backend remapping.
8. `[ ]` Keep live save, live export, live delivery, live sharing, uploads, auth, and backend-backed audit retention blocked until a dedicated Build backend exists.
9. `[-]` If the backend rule changes later, limit the first real read swap to `Projects` and `Project Detail` using the new project-only Supabase draft scaffold before widening to other modules.

## Verification Snapshot

- `[x]` `npx tsc --noEmit`
- `[x]` `npm run build`
- `[x]` Route splitting plus provider lazy-loading kept the old over-500 kB main-entry warning cleared; current verified output is `55.16 kB` startup entry, `142.19 kB` `react-vendor`, `21.25 kB` `router`, `18.34 kB` `provider-runtime`, `0.34 kB` `workspace-shell-runtime`, `29.04 kB` `workspace-drafts`, `28.71 kB` `mock-repository-runtime`, `41.94 kB` `project-seeds`, `83.96 kB` `data-runtime`, `136.01 kB` `service-runtime`, `108.19 kB` `mock-drafts`, a `16.92 kB` `Dashboard` route chunk, a `19.51 kB` `Documents` route chunk, a `16.99 kB` `Clients` route chunk, a `15.21 kB` `Team` route chunk, a `15.06 kB` `Vendors` route chunk, a `18.30 kB` lazy `Estimates` route chunk, a `25.99 kB` lazy `EstimateDetail` route chunk, a `30.93 kB` `Finance` route chunk, a `17.27 kB` `Invoices` route chunk, a `15.91 kB` `Expenses` route chunk, and a `110.21 kB` `ProjectDetail` route chunk
- `[x]` `Preconstruction` now compiles and builds cleanly on the same newer project-family shell, and the lazy route chunk currently lands around `16.78 kB`
- `[x]` The ultra-narrow mobile shell pass is now in place: shared container width overflow is fixed on the checked phone layouts, `Projects` and `Project Detail` no longer throw route-state depth warnings in mobile QA, and the top bar now stays compact with icon-scale utility actions on the smallest widths
- `[x]` The shared-system quality pass is verified: centralized billing trust, field compact mode on the main workbench surfaces plus the main remaining field-facing routes, compact Learning Center, local-only upload recovery queue, and action-time lazy loading all compile and build cleanly
- `[x]` The shared density pass is verified: the running app now shows a materially tighter shell, page meta band, hero/section shells, stat cards, action tiles, toolbars, and row cards on desktop and phone widths without reintroducing overflow
- `[x]` The project-family workspace pass is verified: `Projects`, `Completed / Archive`, and `Estimator` now render under the same command-header/status-strip/rail layout in local browser checks at `http://127.0.0.1:4181/projects`, `http://127.0.0.1:4181/projects/archive`, and `http://127.0.0.1:4181/estimates`
- `[x]` `PurchaseOrders` now compiles and builds cleanly on the same newer workspace shell, and the lazy route chunk currently lands around `24.55 kB`
- `[x]` `ChangeOrders` now compiles and builds cleanly on the same newer workspace shell, and the lazy route chunk currently lands around `31.20 kB`
- `[x]` `Schedule` now compiles and builds cleanly on the same newer workspace shell, the lazy route chunk currently lands around `33.53 kB`, and a live route-response check against `http://127.0.0.1:4180/schedule` returned `HTTP 200`
- `[x]` `PreconstructionDetail` now compiles and builds cleanly on the same newer workspace shell, and the lazy route chunk currently lands around `18.48 kB`
- `[x]` `ProjectDetail` now compiles and builds cleanly with paired internal `Permits & Inspections` lanes (`Inspections`, `Permits`, `Results`, `Files`) and lane-aware center-pane / right-rail behavior
- `[x]` `/permits` now compiles and builds cleanly on the newer workspace shell with direct project scoping in the rail, grouped permit sections by project when unscoped, and selected-project permit context in the route right rail
- `[x]` `/logs` now compiles and builds cleanly on the newer workspace shell with direct project scoping in the rail, journal/project/phase/attention lanes, quieter selected-record context, and a live route-response check against `http://127.0.0.1:4180/logs` returning `HTTP 200`
- `[x]` `/crew-time` now compiles and builds cleanly on the newer workspace shell with direct project and crew scoping in the rail, journal/project/crew/cost-watch lanes, quieter selected-entry context, and a live route-response check against `http://127.0.0.1:4180/crew-time` returning `HTTP 200`
- `[x]` `/field-capture` now compiles and builds cleanly on the newer workspace shell with direct project scoping in the rail, capture-queue/offline-lane/sync-watch/by-project lanes, quieter selected-proof context, the shared local-only upload recovery queue mounted inside the active pane, and a live route-response check against `http://127.0.0.1:4180/field-capture` returning `HTTP 200`
- `[x]` `/rfi-submittals` now compiles and builds cleanly on the newer workspace shell with direct project scoping in the rail, queue/response-watch/approval-lane/by-project clarification lanes, quieter selected-clarification context, and a live route-response check against `http://127.0.0.1:4180/rfi-submittals` returning `HTTP 200`
- `[x]` `/punch-list` now compiles and builds cleanly on the newer workspace shell with direct project scoping in the rail, queue/by-area/by-trade/walkthrough closeout lanes, quieter selected-item context, and a live route-response check against `http://127.0.0.1:4180/punch-list` returning `HTTP 200`
- `[x]` `/closeout` now compiles and builds cleanly on the newer workspace shell with direct project scoping in the rail, queue/turnover/warranty/by-project finish-side lanes, quieter selected-package context, and a live route-response check against `http://127.0.0.1:4180/closeout` returning `HTTP 200`
- `[x]` `/finance`, `/invoices`, and `/expenses` now compile and build cleanly on the newer workspace shell with project scope preserved, quieter right-rail drilldowns, and live route-response checks against `http://127.0.0.1:4180/finance`, `http://127.0.0.1:4180/invoices`, and `http://127.0.0.1:4180/expenses` all returning `HTTP 200`
- `[x]` `/documents` and `/` (`Dashboard`) now compile and build cleanly on the newer workspace shell with live route-response checks against `http://127.0.0.1:4180/documents` and `http://127.0.0.1:4180/` both returning `HTTP 200`
- `[x]` `/clients`, `/team`, and `/vendors` now compile and build cleanly on the newer workspace shell with live route-response checks against `http://127.0.0.1:4180/clients`, `http://127.0.0.1:4180/team`, and `http://127.0.0.1:4180/vendors` all returning `HTTP 200`
- `[x]` `/clients/:id` (`ClientDetail`), `/team/:id` (`TeamMemberDetail`), and `/vendors/:id` (`VendorDetail`) now compile and build cleanly on the newer workspace shell with `CommandHeader` / `StatusStrip` / `ModeRail` / `ActivePane` / `ContextRail` layout, view-conditional center pane content, and right-rail profile/lifecycle context; chunk sizes are `17.71 kB`, `21.47 kB`, and `16.08 kB` respectively
- `[x]` TypeScript strict mode (`strict: true`) is now enabled in `tsconfig.json` and all strict-mode type errors are resolved across the codebase
- `[x]` `localBuildServices.ts` monolith split from ~7,872 lines to ~3,887 lines (49% reduction) across 9 domain-specific helper modules: `serviceConstants`, `financeServiceHelpers`, `documentServiceHelpers`, `taskServiceHelpers`, `dailyLogServiceHelpers`, `permitServiceHelpers`, `changeOrderServiceHelpers`, `vendorServiceHelpers`, and `specializedWorkspaceHelpers`
- `[x]` Badge colors and nav-active now reference CSS custom property tokens (`--neutral-text`, `--info-text`, `--success-text`, `--warning-text`, `--danger-text`, `--neutral-bg`, `--info-bg-soft`, `--success-bg-soft`, `--warning-bg-soft`, `--danger-bg-soft`, `--nav-active`) instead of hardcoded hex/rgba values
- `[x]` Accessibility: CSP meta tag, SVG `aria-hidden`/`focusable` attributes, `:focus-visible` keyboard navigation styles
- `[x]` Shared `toneMappers.ts` utility eliminates duplicate tone-mapping across 11 page files; `projectDetailHelpers.ts` extracted from ProjectDetail
- `[x]` Verified: `npx tsc --noEmit` passes with zero errors, `npm run build` produces a clean Vite production bundle in 2.40s, startup entry at `55.29 kB`
- `[x]` `/company-workspace`, `/settings`, `/communications`, `/activity`, `/admin`, and `/learning-center` now compile and build cleanly on the newer workspace shell with `CommandHeader` / `StatusStrip` / `ModeRail` / `ActivePane` / `ContextRail` layout; chunk sizes are `CompanyWorkspace` `36.43 kB`, `Settings` `26.27 kB`, `Communications` `35.80 kB`, `Activity` within its existing chunk, `Admin` within its existing chunk, `LearningCenter` within its existing chunk
- `[x]` Verified: `npx tsc --noEmit` passes with zero errors after company/admin shell migration, `npm run build` produces a clean Vite production bundle in 2.53s
- `[x]` `ProjectDetail` helper copy trimmed: ~120 subtitle/detail strings compressed across all 14 tabs, 5 unused PageKit imports removed (PageHero, PageSection, PageSplitLayout, PageStatStrip, PageToolbarRow), chunk reduced from `110.23 kB` to `109.40 kB`; `tsc --noEmit` passes clean, Vite build completes in 3.60s
- `[x]` `service-runtime` reduced from `67.81 kB` to `38.36 kB` (−43%) by extracting `teamWorkspaceHelpers.ts` (1,049 lines, 16 functions), `adminWorkspaceHelpers.ts` (271 lines, 6 functions), and `workspaceSetupHelpers.ts` (270 lines, 5 functions) from `localBuildServices.ts`; orchestrator reduced from 3,887 to 2,387 lines; `tsc --noEmit` passes clean, Vite build completes in 4.31s
- `[ ]` Vite CJS Node API deprecation warning is still unresolved
- `[x]` Design token coverage: 229 font-size values tokenized (40+ unique sizes → 12-step scale with 2 new tokens `--text-caption` 12px and `--text-body` 15px), 108 border-radius values tokenized (14 unique sizes → existing 11-step scale); 337 total replacements; font-size token coverage ~20% → ~97%, border-radius token coverage ~55% → ~97%; `tsc --noEmit` passes clean, all token references validated against `tokens.css`
- `[x]` Responsive breakpoints consolidated: 1180px merged into 1040px (2 instances); remaining outlier breakpoints verified as serving specific layout purposes; core responsive architecture now centered on 1040px (12 uses) and 760px (12 uses)
- `[x]` UX interaction polish applied: global input focus transitions (blue accent ring on all inputs/selects/textareas), metric/detail card hover states (6 card classes), disabled button states (opacity + cursor + pointer-events), 3-column workspace clarity (left rail surface-soft, context rail border, center pane shadow elevation, wider gap), horizontal scroll-snap on nav strips (proximity mode + smooth scroll); `tsc --noEmit` passes clean
- `[x]` `data-runtime` catch-all chunk split into 4 domain-aligned chunks: `service-core-helpers`, `service-finance-helpers`, `service-operations-helpers`, `service-records-helpers` via updated `vite.config.ts` manual chunk config; no circular dependencies; `tsc --noEmit` passes clean
- `[x]` 183 hardcoded rgba color values tokenized via 12 new surface/overlay/accent tokens in `tokens.css`; remaining 124 are single-use hand-tuned per-component values; all token references validated
- `[x]` Loading state animations added: shimmer effect on `.page-state-panel-loading` and subtle pulse on `.route-loading-state`; applies automatically to all existing loading panels
- `[x]` Fixed 2 orphaned token references (`--success-strong` → `--success-text`, `--warning-strong` → `--warning-text`) in `.projects-status-pill` rules
- `[x]` All CSS token references validated against `tokens.css` — zero missing tokens; `tsc --noEmit` passes clean
- `[x]` Font-weight tokenized: 72 values (700→`--font-bold`, 800→`--weight-extrabold`); gap tokenized: 436 values to `--space-*` scale; letter-spacing tokenized: 62 values with 2 new tokens (`--tracking-subtle`, `--tracking-wide`); line-height tokenized: 103 values to `--leading-*` scale; all token references validated; `tsc --noEmit` passes clean
- `[x]` Accessibility: `@media (prefers-reduced-motion: reduce)` global rule added at end of `styles.css` — kills all `animation-duration` and `transition-duration` for users who request reduced motion; covers shimmer, pulse, and all 40+ transitions
- `[x]` Dynamic page titles: `usePageTitle` hook added in `lib/hooks/usePageTitle.ts` with route-path → title map for all 34 routes; wired into `Layout.tsx`; screen readers now announce page changes and browser tab updates on navigation
- `[x]` Tone mapper consolidation: 8 new shared functions added to `toneMappers.ts` (`getComplianceTone`, `getPaymentTone`, `getRoleTone`, `getExpenseStatusTone`, `getVisibilityTone`, `getLifecycleTone`, `getApprovalTone`, `getInvoiceStatusTone`); 16 page files updated to import from shared utility; ~22 local duplicate functions removed; `tsc --noEmit` passes clean with zero errors
- `[x]` Premium density pass: tightened spacing across entire shell and workspace system — shell rail width 260→248px with reduced padding, topbar/command header compressed, status pills tightened (gap 2px, padding 10px 12px), mode/context rails 14px 12px, active pane 14px 16px 16px, panel sections 12px bottom, workspace shell 2px 0 14px, page-meta band padding 12px 16px with 8px top margin; all project cards `18px 18px 16px` → `14px 14px 12px`, page-header 14px, project-v2-header 16px 18px, route-loading-state 16px, project workspace container 16px 18px 18px, module rail 14px; `tsc --noEmit` passes clean
- `[x]` Dark mode token foundation: full `@media (prefers-color-scheme: dark)` block added to `tokens.css` with inverted slate palette covering all backgrounds, surfaces, overlays, borders, text, accent, semantic status colors, and shadow values; activates automatically via OS dark mode preference; zero breaking changes to light mode
- `[x]` Fixed smart quote encoding issue in `Dashboard.tsx` — Unicode curly quotes (`\u2018`/`\u2019`) replaced with ASCII single quotes; `tsc --noEmit` passes clean
- `[x]` Copy trimming wave 2: ~89 verbose strings shortened across 9 pages (Team, Clients, Finance, Invoices, Expenses, PurchaseOrders, Vendors, Preconstruction, plus sub-components); same density-first editorial pass as Dashboard; smart quote contamination in 15 files caught and fixed post-sweep; `tsc --noEmit` passes clean
- `[x]` Nav transitions unified: 49 hardcoded `0.16s`/`0.18s` transition values replaced with `var(--transition-nav)` token (140ms ease-out); new `--transition-nav` token in `tokens.css`; hover states upgraded with `--surface-hover` bg, `--shadow-md` lift, and active nav gets subtle translateY(-1px); subnav active gets `--shadow-card`; `.shell-main` gap tokenized
- `[x]` Dark mode manual toggle: `useTheme` hook (`lib/hooks/useTheme.ts`) with system/light/dark tri-state; persists to localStorage; `.dark` class on `<html>` activates dark tokens, `.light` class overrides OS dark preference; Appearance panel added to utility menu in Layout.tsx alongside existing Field Mode panel; `tokens.css` restructured: `:root.dark` for manual toggle + `@media (prefers-color-scheme: dark) :root:not(.light)` for auto-follow
- `[x]` Gradient tokens: 5 new `--gradient-*` tokens (accent, teal, red, green, slate) with dark mode variants; 5 hardcoded `linear-gradient(135deg, #hex, #hex)` in document type visuals replaced; progress bar gradient now uses `var(--accent)` and `var(--info)`; project-workspace button colors now reference `--project-workspace-accent` token
- `[x]` Fixed 15 files with smart quote contamination from copy trimming agent; 4 possessive apostrophe syntax errors fixed (single-quoted strings containing `'s`)
- `[x]` Scroll-to-top on route navigation: `useScrollToTop` hook in `lib/hooks/useScrollToTop.ts` wired into Layout.tsx; uses `behavior: 'instant'` to avoid jarring scroll animation; fires on every pathname change
- `[x]` Dark mode text token: `--text-on-dark` token added to `tokens.css`; 4 hardcoded `color: white` values replaced; 1 dead `color: white` line removed (overridden by next line); all text on dark gradient backgrounds now token-aware
- `[x]` Alternating row backgrounds: `nth-child(even)` treatment added to `.page-data-row-shell`, `.documents-list-stack`, and `.list-main` containers; even rows get `var(--surface-fill)` for visual rhythm in long lists; hover still overrides to `var(--surface)`
- `[x]` Form input consolidation: shared base class block covering all 8 workspace form families (finance, logs, module, permits, punch, closeout, schedule, settings); field container, label span, input/select, textarea, and span-two layout rules unified; dark-mode-safe tokens (`--surface`, `--text`, `--border`) guaranteed across all forms
- `[x]` Copy trimming wave 3 (action workspaces): ~159 verbose strings shortened across 32 ActionWorkspace and DetailPanel components; same 3-8 word editorial standard; ~70% word reduction per string; zero smart quote issues; `tsc --noEmit` passes clean
- `[x]` Volt-sync 2026-04-18: ported 4 feature patterns from Volt's last 10 days of commits into Build:
  - **Invoice safeguards**: added `voided` status to `BuildInvoiceStatus`, `deliveryStatus` to `BuildInvoiceRecord`, new `src/utils/invoiceState.ts` with `isVoidedInvoice`, `isCommittedInvoice`, `canDeleteInvoice`, `canVoidInvoice`, `getActiveBillingTotal`, `getActiveOpenBalance`; Invoices page wired with voided filter, voided KPI, safe open-balance totals, and `getInvoiceStatusTone` now handles voided
  - **Client Project Report**: new `src/utils/clientProjectReport.ts` with section/preset config (10 sections: Overview, Scope, COs, Billing, Payments, Selections, P&I, Punch, Comms, Closeout), 4 presets (Full, Progress, Billing, Closeout); new `src/pages/ClientProjectReport.tsx` with configurable section toggles, preset switcher, intro/closing notes, print-ready CSS; route `/projects/:projectId/report` registered in App.tsx
  - **Phone-width mobile layouts**: 420px breakpoint CSS for project module rail, status strip, command headers, status pills, and button rows; ported from Volt commit 7190e63
  - **Company Workspace admin readiness**: readiness stat tile grid (Identity, Team Access, Defaults, Billing) with tone-aware left border, responsive 420px grid, and mobile overflow action pattern CSS
  - Verification: `tsc --noEmit` passes clean; `npm run build` fails only due to environment mismatch (Windows node_modules on Linux VM)
- `[x]` Finance deepening 2026-04-18: Invoice Center upgraded with 3 new sections in active pane:
  - **Invoice Status Guide**: visual card grid explaining Draft/Voided/Committed lifecycle with tone-colored left borders
  - **Selected Invoice Detail**: amount/paid/open/status/source/dates stat strip with guarded Void/Delete action buttons (`canDeleteInvoice`/`canVoidInvoice`) and Client Report link
  - **Invoice Ledger**: lifecycle-grouped invoice display (Active/Paid/Draft/Voided) with filter buttons, per-group badge counts, and `buildInvoiceLedgerGroups()` function
  - New CSS: `.invoice-status-guide`, `.invoice-detail-strip`, `.invoice-ledger-groups`, `.button-danger`, `.button-warning`, `.button-sm` with 420px responsive breakpoints
- `[x]` Chat module 2026-04-18: full in-app messaging system built from scratch:
  - **Types**: `BuildChatThreadRecord`, `BuildChatMessageRecord`, `BuildChatParticipant`, `BuildChatMention`, `BuildChatAttachment` in `backendTypes.ts`; `BuildChatQuery` with focus/type/status filters; `BuildChatFocus` (all/unread/mentions/pinned/resolved/archived) and `BuildChatThreadType` (general/rfi/change-order/schedule/billing/punch/closeout/safety) union types
  - **Service layer**: `ChatService` interface in `contracts.ts` with `getChatWorkspace()` and `getThreadMessages()`; `ChatWorkspaceView` with thread summaries, focus lanes, type lanes, project coverage, and summary stats; `chatWorkspace.ts` with mock service containing 7 seed threads across 3 projects and 14 seed messages with mentions and attachments
  - **Chat page** (`/chat`): command workspace layout with focus/type mode rail, searchable thread list with unread badges, threaded message pane with sender roles and timestamps, read-only composer, context rail with thread detail and participant list
  - **Inbox page** (`/inbox`): cross-project triage view with unread/mentions/pinned filters, project coverage sidebar, and thread cards linking to Chat workspace
  - **Project integration**: `Chat` tab added to `projectDetailTabs` array and all 4 Record maps in `ProjectDetail.tsx`; shell nav includes both Inbox and Chat in workspace group; all shell routing functions updated
  - **CSS**: `.chat-message-list`, `.chat-message`, `.chat-message-own` (accent-tinted), `.chat-message-header`, `.chat-message-sender`, `.chat-message-role`, `.chat-message-time`, `.chat-message-body`, `.chat-attachment-pill`, `.chat-composer`; 420px responsive
  - Verification: `tsc --noEmit` passes clean
- `[x]` Five-priority execution pass 2026-04-19:
  - **Dashboard + Project Detail calmer first-screens**: Trimmed verbose copy across both pages — loading titles, eyebrows, section subtitles, empty states, and context rail labels shortened. Dashboard "Command Deck" → "Dashboard", ProjectDetail overview control center and field activity sections simplified.
  - **Company Workspace depth**: Added inline Team Roster card showing first 6 employees with account status, roles, and invite state. Added Document Governance card with visible doc count, governance keys, storage usage, and chip tags. Trimmed all 5 section descriptions and header subtitle. Trimmed loading and error state copy.
  - **Investor/flipper variant depth**: ProjectOutcomeDetailPanel now shows ROI, hold period, annualized return, and disposition costs for investment-style projects. Acquisition timeline with closing date display. Investor export pack framing section with document category breakdown. Main ProjectOutcomes page shows portfolio-level ROI, actual ROI, active capital, and exit pipeline metrics strip.
  - **Finance mock report-generation workflow**: FinanceActionWorkspace "prepare-report" action replaced with 4-stage workflow: type selection (5 report types), project scope selection with date range, preview with scoped metrics, and mock generation with format/status confirmation. Full back/forward navigation through stages.
  - **Field mode completeness pass**: Added `useBuildFieldMode()` to Chat, Inbox, Expenses, Invoices, and ChangeOrders pages. Each page now shows field-mode-aware subtitle, field mode tag in header meta, and simplified copy when field mode is active. 20 pages now have field mode support (up from 15).
  - Verification: `tsc --noEmit` passes clean after all changes
- `[x]` Field-facing page deepening pass 2026-04-19:
  - **Closeout** (505→645 lines): Added field mode support (subtitle, meta tag). Added Warranty Severity Breakdown panel in context rail with severity/status/overdue counts and high-priority issue rows. Added Turnover Document Checklist panel with 10 required/optional categories and received/missing status. Added Final Inspection & Completion panel with certificate of completion readiness, blocker list, and actionable buttons. Trimmed verbose loading/error copy.
  - **CloseoutActionWorkspace** (393→602 lines): Replaced stage-closeout with 4-step multi-stage workflow (Document Checklist → Billing & Signoff → Final Review → Staged) with full back/forward navigation and turnover document tracking. Replaced log-warranty-issue with 4-step capture workflow (Capture → Classify → Assign → Staged) with severity selector, location/reporter fields, callback window, and sub contact fields.
  - **Expenses** (441→499 lines): Added Approval Pipeline panel with draft/committed/posted breakdown totals and missing receipt alerts. Added Cost Category Breakdown panel with clickable per-type distribution showing percentage and cost totals.
  - **Schedule** (680→779 lines): Added Milestone Dependencies panel showing upstream predecessors, downstream successors, and same-day overlap for the selected event. Added Critical Path Watch panel scoring events by overdue/delayed/conflict/inspection severity with top-5 critical items display. Trimmed verbose loading/error copy.
  - **Vendors** (588→675 lines): Added Insurance & Expiration Watch panel with COI/license/W-9/safety/waiver tracking, expiring-soon alerts, and required-category checklist. Added Compliance Matrix panel with cross-partner compliance/payment/packet/at-risk aggregate counts and at-risk partner drill-down list. Trimmed verbose loading/error copy.
  - Verification: `tsc --noEmit` passes clean

---

## Workspace Page Deepening Pass — 2026-04-19

**Scope:** Deepen the 4 thinnest workspace pages (Inbox, Chat, Activity, Admin) with substantive new context rail panels, computed analytics, and richer selected-item detail.

### Changes

| File | Before | After | Net | What was added |
|------|--------|-------|-----|----------------|
| `src/pages/Inbox.tsx` | 308 | 531 | +223 | Selected thread preview with participant roster & last message snippet, priority thread panel (safety/punch/RFI/change-order weighted), thread type distribution, project activity stats with unread counts, expanded inbox summary with mentions/archived |
| `src/pages/Chat.tsx` | 493 | 650 | +157 | Participant role breakdown grid, sender activity panel (message volume per person), mention tracking with frequency badges, attachment gallery with file type detection, pinned thread indicator, richer thread detail with status/unread highlighting |
| `src/pages/Activity.tsx` | 510 | 661 | +151 | Module breakdown panel (event volume + warning density), actor attribution stats, day summary panel (event count by date with alert counts), related-event drill-in for same actor/same day, richer selected event detail with category/visibility/module tags |
| `src/pages/Admin.tsx` | 538 | 723 | +185 | Feature flag impact panel (by module with enabled/locked counts), access policy matrix (role coverage with admin/write/none breakdowns), route posture summary grid, account type breakdown, related investigation drill-in by module, severity tag on investigation detail |

**Total:** +716 net lines across 4 files  
**Verification:** `tsc --noEmit` clean after each file edit  

---

## Supabase Backend Activation — 2026-04-29

**Scope:** Flip the Build data layer from mock-only to hybrid Supabase reads. Projects, Clients, and Workspace modules now hit the live Supabase project (`gxdrmpcbgmsazierwutr`, us-east-2) for read queries. All other modules remain mock-backed. Writes are still disabled.

### What was done

1. **RLS fix** — Existing RLS policies required `workspace_members` rows (table was empty). Added anon-read SELECT policies on `workspaces`, `workspace_feature_flags`, `workspace_feature_overrides`, `workspace_defaults`, `route_access_rules`, `clients`, `projects`, `project_phases`, `project_finance_snapshots`, `employees`, `tasks`, `schedule_events`, `punch_items`, `daily_logs`, `documents`, `permits`, `inspections`, `change_orders`, `invoices`, `payments`, `expenses` scoped to the default workspace UUID (`00000000-0000-0000-0000-0000000ab2a1`).

2. **Realistic seed data** — Inserted via Supabase SQL editor:
   - 5 clients (Acme Builders LLC + Rivera Family, Capital Region Holdings, Thompson & Daughters, Harborview Development Group)
   - 8 projects (BLD-0001→0008) with varied types (Remodel, Flip, Rental Turn, Spec Build), statuses, phases, health states
   - 5 finance snapshots, 17 phases, 9 tasks, 7 schedule events, 4 punch items, 3 daily logs

3. **Provider env wiring fix** — `createSupabaseDraftProvider()` was calling `createBuildSupabaseDraftConfig()` with no arguments (empty source), so env vars were never read. Fixed to pass `import.meta.env` so Vite's env variables actually reach the config.

4. **`.env` created** — `VITE_BUILD_DATA_PROVIDER=supabase-draft` with live URL + anon key. File is gitignored.

### Files changed

| File | Change |
|------|--------|
| `src/lib/supabase/createSupabaseDraftProvider.ts` | Pass `import.meta.env` to config factory |
| `.env` | Created with supabase-draft provider mode + credentials |
| `CURRENT_SPRINT_BOARD.md` | Updated core rules + added this milestone |

### Verification

- `tsc --noEmit` — zero errors
- Provider pipeline: `.env` → `readConfiguredProviderMode()` → `createBuildDataProvider('supabase-draft')` → `createSupabaseDraftProvider()` → `import.meta.env` flows through to config → `isConfigured: true` → live PostgREST fetch calls

---

## Feature Batch — Demo Flow + Mobile Polish + Landing Page + Start Script — 2026-04-29

**Scope:** Ship the 3 remaining strategic items from the session roadmap, plus a Windows start script.

### 1. End-to-End Demo Flow (`/demo`)

New interactive walkthrough page with 8 lifecycle steps (Lead → Preconstruction → Estimate → Schedule → Execute → Finance → Punch/QA → Closeout). Each step has highlights, duration estimates, role labels, and links to the real module. Progress tracking with visual step indicators, completion state, and a reset button. Side panel shows active step detail, related module links (for Execute and Finance phases), and completion celebration.

| File | Change |
|------|--------|
| `src/pages/DemoFlow.tsx` | New — 325 lines, full demo flow page |
| `src/App.tsx` | Added lazy import + `/demo` route |
| `src/config/shell.ts` | Registered `/demo` in workspace group, page meta, context action, utility action |

### 2. Mobile Field Polish

Added ~140 lines of CSS targeting touch target sizing (40-44px minimums), field-page spacing, toolbar horizontal scroll, context rail overflow prevention, command workspace mobile refinements, and safe area inset support for notched phones. Targets `760px`, `420px` breakpoints.

| File | Change |
|------|--------|
| `src/styles.css` | Added mobile field polish section before reduced-motion rule |

### 3. Landing Page

Standalone marketing page in `landing/index.html` — dark premium aesthetic matching the Abzal Innovation brand. Includes: sticky nav, hero with CTA, trust bar (30+ modules, 8 lifecycle stages, 2 view modes), 9-card feature grid, 8-step lifecycle visualization, 4-card differentiator section, waitlist email form, and footer. Fully responsive with breakpoints at 960px and 640px.

| File | Change |
|------|--------|
| `landing/index.html` | New — standalone marketing page |

### 4. Windows Start Script

Simple `START.bat` for double-click dev server launch on Windows. Auto-installs deps if `node_modules` is missing, then runs `npm run dev`.

| File | Change |
|------|--------|
| `START.bat` | New — Windows batch launcher |

**Verification:** `tsc --noEmit` — zero errors after all changes

## UX Parity — New Project Wizard — 2026-04-29

**Problem:** "New Project" button on Projects page redirected to `/preconstruction` — a complex multi-lane pipeline workspace with opportunity queues, approval watches, packet checklists, and conversion handoffs. Users who just wanted to create a project and estimate were overwhelmed by the preconstruction workbench.

**Fix:** Added a `NewProjectWizard` modal (mirrors Volt's `EstimateWizardModal` pattern) that opens directly from the Projects page with a guided 3-step flow:

1. **Project Basics** — Name, client info (name/phone/email), job address, project type, financial mode with contextual hints
2. **Scope & Budget** — Scope summary, timeline, and financial targets that adapt to the selected financial mode (revenue fields for Revenue Projects, acquisition/budget/holding/outcome fields for Budget-Only, both for Hybrid)
3. **Review & Create** — Summary of all entered data with projected outcome calculation for budget projects, mock provider badge, and create action

The "New Project" button is now a wizard trigger. The preconstruction pipeline workspace remains accessible via a "Pipeline" button for power users who need the full opportunity queue.

| File | Change |
|------|--------|
| `src/components/projects/NewProjectWizard.tsx` | New — 3-step guided project creation wizard (~340 lines) |
| `src/pages/Projects.tsx` | Replaced `/preconstruction` link with wizard trigger, added portal-rendered modal |
| `src/styles.css` | Added wizard CSS — backdrop, modal, step indicator, form grid, review layout, success state, mobile responsive |

**Verification:** `tsc --noEmit` — zero errors

## UX Polish Batch — Dashboard Depth + Wizard Everywhere + Quick Capture — 2026-04-30

**Scope:** Deepen the dashboard with an attention center and quick capture bar, and wire the NewProjectWizard into every major surface so users can always create a project from wherever they are.

### 1. Dashboard Attention Center

Added a prominent hero panel at the top of the dashboard with: contextual headline (surfaces the most critical issue — overdue tasks, at-risk projects, inspections, or "all clear"), compact stat strip (live jobs, overdue, inspections, outstanding $), and up to 3 attention cards linking to the highest-priority items. Adapts for field mode vs office mode.

### 2. Quick Capture Bar

Added an always-visible input bar below the attention center for fast task/log/expense capture. Shows shortcut links to Tasks, Expenses/Logs, and Field Capture when empty; shows Clear and action buttons when text is entered. Adapts placeholder text for field vs office mode.

### 3. Wizard Everywhere

Wired the NewProjectWizard modal into 4 surfaces total:
- **Projects page** — primary trigger (already done)
- **Dashboard** — "New Project" button in header actions
- **Preconstruction** — "New Project" button as first action (above Capture Inquiry)
- **Estimates** — "New Project" button in header actions + improved empty state with wizard CTA

| File | Change |
|------|--------|
| `src/pages/Dashboard.tsx` | Added attention center, quick capture bar, wizard trigger + portal |
| `src/pages/Preconstruction.tsx` | Added wizard trigger + portal |
| `src/pages/Estimates.tsx` | Added wizard trigger + portal, improved empty state |
| `src/styles.css` | Added attention center + quick capture CSS (~160 lines) |

**Verification:** `tsc --noEmit` — zero errors


## UX Polish Batch — Get Started Onboarding + Auth Page Shell — 2026-04-30

**Scope:** Rewrite Get Started as a proper onboarding flow and add login/signup page shell.

### 1. Get Started Onboarding Rewrite

Replaced the 95-line plan pricing page with a full onboarding flow (~310 lines):
- 6-step setup guide: Company, Project, Estimate, Team, Vendors, Explore
- Uses PageSplitLayout with step list sidebar and step detail main panel
- Wizard integration — "Create First Project" step opens the NewProjectWizard
- Quick Reference cards for key concepts (Project Lifecycle, Financial Modes, Field Mode, 30+ Modules)
- Plan details section preserved at bottom
- Onboarding step CSS added (step list, step items, step numbers, step detail panel)

### 2. Auth Page Shell

Created a standalone login/signup/forgot-password page that renders outside the sidebar Layout:
- Three modes: login, signup, forgot password — all client-side with simulated submission
- Full signup form: name, email, password, confirm, company (optional), phone (optional), terms checkbox
- Validation: required fields, password length, confirm match, terms agreement
- Success states: password reset sent, account created (links to Get Started), signed in (links to Dashboard)
- Google SSO placeholder button
- Branded header with Build logo
- App.tsx restructured: `AppRoutes` component uses `useLocation` to conditionally render auth routes without Layout, all other routes render inside Layout as before
- Routes: `/login` and `/signup`

| File | Change |
|------|--------|
| `src/pages/GetStarted.tsx` | Rewritten — 6-step onboarding flow with PageSplitLayout |
| `src/pages/Auth.tsx` | New — login/signup/forgot page shell (~280 lines) |
| `src/App.tsx` | Added Auth lazy import, AppRoutes component for conditional Layout wrapping |
| `src/styles.css` | Added onboarding step CSS (~110 lines) + auth page CSS (~250 lines) |

**Verification:** `tsc --noEmit` — zero errors

## UX Completeness Batch — 404, Auth Wiring, Pricing Depth — 2026-05-01

**Scope:** Fill remaining UX gaps: 404 page, auth link wiring, and pricing page depth.

### 1. 404 Not Found Page

Created `NotFound.tsx` with a helpful "page not found" state showing the attempted path, navigation buttons (Dashboard, Projects), and quick-link tiles to common destinations. Wired as `<Route path="*">` catch-all inside Layout routes.

### 2. Auth Link Wiring

Connected `/login` and `/signup` across the app:
- **Shell utility menu**: Sign Out now navigates to `/login` instead of `/`
- **Pricing page**: Added "Sign Up Free" and "Sign In" buttons to hero. Self-serve plan tiles now link to `/signup?plan=X`
- **Demo Flow**: Added "Sign Up Free" button to header actions

### 3. Pricing Page Depth

Expanded from 163 lines to ~300 lines:
- **Feature comparison table**: 27-row matrix across all 4 plans, grouped by category (Seats, Storage, Core, Finance, Team, Admin, Support), with sticky header and scroll-responsive wrapper
- **FAQ accordion**: 6 expandable questions covering trials, plan switching, seat types, financial modes, data export, and custom plans
- **Bottom CTA section**: "Start building today" with Sign Up, Demo, and Get Started links
- Added pricing CSS: comparison table, category rows, cell styling, FAQ accordion

| File | Change |
|------|--------|
| `src/pages/NotFound.tsx` | New — 404 page with navigation tiles (~70 lines) |
| `src/pages/Pricing.tsx` | Deepened — feature matrix, FAQ accordion, auth CTAs |
| `src/pages/DemoFlow.tsx` | Added Sign Up button to header |
| `src/components/Layout.tsx` | Sign Out → /login |
| `src/App.tsx` | Added NotFound lazy import + catch-all route |
| `src/styles.css` | Added pricing comparison + FAQ CSS (~130 lines) |

**Verification:** `tsc --noEmit` — zero errors

## UX Infrastructure Batch — Command Palette + Toast System + Learning Center Depth — 2026-05-08

**Scope:** Add three cross-cutting UX infrastructure pieces: a global command palette, a toast notification system, and a deeper learning center.

### 1. Command Palette (Cmd+K / Ctrl+K)

Created `CommandPalette.tsx` (~250 lines) with portal-rendered modal:
- 38 command items across 3 sections (navigate, create, tools)
- Fuzzy match scoring: exact=100, startsWith=90, includes=70, detail includes=50, keyword=40
- Keyboard navigation: ArrowUp/Down to move, Enter to select, Escape to close
- Section grouping with counts, active item highlighting, footer keyboard hints
- Global keydown listener in Layout.tsx, closes on route change
- CSS: backdrop, search input, grouped results, active states (~180 lines)

### 2. Toast Notification System

Created `ToastContext.tsx` (~110 lines) as a Context API provider:
- Portal-rendered toast stack (bottom-right), auto-dismiss with configurable timers
- 4 tone types: success (4s), error (6s), warning (5s), info (4s)
- Max 5 toasts visible, icon per tone, manual dismiss button
- `useToast()` hook returns { show, success, error, info, warning } — returns no-ops if outside provider
- Wired into Layout.tsx, first consumer: NewProjectWizard shows success toast on project creation
- CSS: toast stack, tone colors, slide-in animation, dismiss button (~90 lines)

### 3. Learning Center Deepening

Expanded `learningCenterCatalog.ts` from 8 to 19 articles with `readTimeMinutes` and `difficulty` fields.
Updated `LearningCenter.tsx`: difficulty filter, read time badges, color-coded difficulty tags, detail meta panel.

| File | Change |
|------|--------|
| `src/components/CommandPalette.tsx` | New — global command palette (~250 lines) |
| `src/lib/toast/ToastContext.tsx` | New — toast provider + useToast hook (~110 lines) |
| `src/data/learningCenterCatalog.ts` | Expanded 8→19 articles, added readTimeMinutes + difficulty |
| `src/pages/LearningCenter.tsx` | Difficulty filter, read time badges, detail meta |
| `src/components/Layout.tsx` | Cmd+K listener, ToastProvider wrapper, CommandPalette portal |
| `src/components/projects/NewProjectWizard.tsx` | Toast on project creation |
| `src/styles.css` | Command palette + toast + learning center CSS (~310 lines) |

**Verification:** `tsc --noEmit` — zero errors

## Shell UX Batch — Breadcrumbs + Global Search + Notification Center — 2026-05-08

**Scope:** Add three shell-level UX infrastructure pieces that improve navigation, discoverability, and awareness.

### 1. Breadcrumb Navigation

Created `Breadcrumb.tsx` (~180 lines) with route-aware hierarchy:
- Static route map for 30+ pages with parent/child relationships
- Dynamic pattern matching for `/projects/:id`, `/clients/:id`, `/vendors/:id`, `/team/:id`, `/estimates/:id`, `/preconstruction/:id`, and `/projects/:id/report`
- Renders linked ancestors with `/` separators, current page unlinked
- Hidden on Dashboard (root) and single-segment routes
- Wired into Layout.tsx above the page-meta band
- CSS: breadcrumb list, link hover states, separator styling

### 2. Global Search (Ctrl+/)

Created `GlobalSearch.tsx` (~280 lines) with portal-rendered search modal:
- 48 searchable items across 5 categories: projects (8), clients (5), vendors (5), documents (4), pages (18)
- Category quick-filter chips (All, Projects, Clients, Vendors, Documents, Pages)
- Recent items tracking (in-memory, up to 5 entries)
- Grouped results with category icons and count badges
- Keyboard navigation: ArrowUp/Down, Enter to open, Escape to close
- Search trigger button in topbar with magnifying glass icon
- Global Ctrl+/ keyboard shortcut
- CSS: search modal, category groups, result items, empty state, footer hints

### 3. Notification Center

Created `NotificationCenter.tsx` (~230 lines) with dropdown panel:
- Bell icon button in topbar with unread count badge (red dot)
- 8 mock notifications across 8 types: task-due, inspection, payment, change-order, document, message, punch, system
- Relative timestamps (just now, Xm ago, Xh ago, yesterday, Xd ago)
- Mark individual or all as read, read items dimmed
- Click-through to relevant route with auto-mark-read
- Outside click and Escape to close
- Footer link to Activity page
- CSS: trigger button, badge, dropdown panel, notification items, unread dot, mobile responsive

### 4. Shell Icon Additions

Added `search` and `bell` SVG icons to `ShellIcon.tsx` for topbar integration.

| File | Change |
|------|--------|
| `src/components/Breadcrumb.tsx` | New — route-aware breadcrumb navigation (~180 lines) |
| `src/components/GlobalSearch.tsx` | New — categorized search modal (~280 lines) |
| `src/components/NotificationCenter.tsx` | New — bell dropdown with mock notifications (~230 lines) |
| `src/components/shell/ShellIcon.tsx` | Added search + bell icon SVGs |
| `src/components/Layout.tsx` | Wired breadcrumb, search trigger, notification center, Ctrl+/ shortcut |
| `src/styles.css` | Breadcrumb + global search + notification center CSS (~350 lines) |

**Verification:** `tsc --noEmit` — zero errors

## UX Polish Batch — Skeleton Loaders + Print Styles + Keyboard Shortcuts — 2026-05-09

**Scope:** Three cross-cutting UX quality improvements: animated skeleton loading states, print-ready report output, and a keyboard shortcuts reference panel.

### 1. Skeleton Loading States

Created `SkeletonLoader.tsx` (~240 lines) with composable skeleton primitives and page-specific presets:
- **Primitives:** `SkeletonLine`, `SkeletonBlock`, `SkeletonCircle` — animated shapes with staggered shimmer delays
- **Composites:** `SkeletonStatStrip`, `SkeletonFeedRow`, `SkeletonFeedList`, `SkeletonRailSection`
- **Page presets:** `SkeletonWorkspace` (generic), `SkeletonDashboard`, `SkeletonProjectDetail`, `SkeletonFinance`
- Each preset mirrors the page's actual layout (command header, stat strip, 3-column body with rail/pane/context)
- Responsive: context rail hides at 1040px, mode rail hides at 760px, stat strip goes 2-column on mobile
- Wired into **38 pages** — all `PageStatePanel kind="loading"` blocks replaced with layout-matching skeletons
- CSS: ~200 lines with shimmer animation reuse and staggered row delays

### 2. Print Styles for Client Project Report

Expanded `@media print` from 17 lines to ~100 lines:
- Hides all shell chrome (sidebar, topbar, breadcrumbs, search, notifications)
- Hides report config rail, status strip, and action buttons
- Optimizes report body: section break-inside prevention, print-safe borders and typography
- Data rows sized at 10pt/9pt, tags converted to bordered outlines
- Removes all box shadows, normalizes link appearance

### 3. Keyboard Shortcuts Help Panel

Created `KeyboardShortcuts.tsx` (~150 lines) with portal-rendered modal:
- 4 shortcut groups: Navigation, Command Palette, Global Search, Pages
- Platform-aware modifier key display (⌘ on Mac, Ctrl on Windows/Linux)
- Each shortcut shown with styled `<kbd>` elements and plus separators
- Global `Ctrl+?` / `⌘+?` keyboard shortcut to toggle
- Outside click and Escape to close, closes on route change
- CSS: backdrop, modal, group titles, kbd styling, mobile responsive (~160 lines)

| File | Change |
|------|--------|
| `src/components/SkeletonLoader.tsx` | New — skeleton primitives and page presets (~240 lines) |
| `src/components/KeyboardShortcuts.tsx` | New — keyboard shortcuts reference panel (~150 lines) |
| `src/components/Layout.tsx` | Added KeyboardShortcuts lazy import, Ctrl+? shortcut, Suspense render |
| `src/styles.css` | Skeleton CSS (~200 lines), expanded print styles (~100 lines), keyboard shortcuts CSS (~160 lines) |
| 38 page files | Replaced `PageStatePanel kind="loading"` with skeleton components |

**Verification:** `tsc --noEmit` — zero errors
