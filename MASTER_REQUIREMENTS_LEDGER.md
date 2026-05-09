# Abzal Build Master Requirements Ledger

Version: Chat Recovery Ledger v1  
Status: Governing product / implementation baseline  
Working repo: `C:\Users\gtbad\Apps\Abzal_Build`  
Reference app: `C:\Users\gtbad\Apps\SparkTrack_Pro`  
Reference app status: read-only  
Backend status: no authorized Build backend yet

## 1. Non-Negotiable Rules

### 1.1 Writable target

All implementation work must happen only inside:

- `C:\Users\gtbad\Apps\Abzal_Build`

### 1.2 Read-only source protection

SparkTrack Pro / Abzal Volt under:

- `C:\Users\gtbad\Apps\SparkTrack_Pro`

is read-only reference material.

Do not:

- modify SparkTrack Pro
- refactor SparkTrack Pro
- rename files in SparkTrack Pro
- move files out of SparkTrack Pro
- delete files in SparkTrack Pro
- treat SparkTrack Pro as the build target

Use SparkTrack Pro only for:

- UI / layout / style reference
- shared-core architecture reference
- feature parity reference
- workflow depth reference
- page structure reference

### 1.3 Backend isolation

Abzal Build is not authorized to use a live backend yet.

Do not:

- connect Build to Supabase
- reuse Volt env vars
- reuse Volt anon / service keys
- reuse Volt project URLs
- reuse Volt migrations
- reuse Volt RLS policies
- reuse Volt storage config
- reuse Volt seed data
- run migrations
- seed data
- upload storage files
- wire live auth
- test remote writes

Allowed for now:

- local UI work
- local mock data
- local types / models
- local planning / spec files
- local architecture preparation

## 2. Product Truth

Abzal Build is not a lightweight tracker.

Abzal Build must be a full sibling platform to Abzal Volt / SparkTrack Pro, using the same mature shared-core foundation, but tailored for:

- general contractors
- handymen
- remodelers
- renovators
- owner-builders
- flippers
- project owners tied to active construction / rehab work

Construction-only scope guardrails:

- Abzal Build is not a property management app and not generic project-management software.
- Do not add tenant, lease, rent, maintenance-ticket, or rental-operations logic.
- Client and owner records should stay focused on homeowner clients, investors / flippers, owner-builders, repeat renovation clients, and commercial / project owners.
- Property or site lists are allowed only when they support active construction jobs, rehab work, or flip holdings.

Correct strategy:

- copy the mature core patterns from Volt
- do not alter Volt
- adapt the copied / recreated core for Build
- achieve shared-core parity first
- add deeper Build-specific construction modules after parity

## 3. Current Truth Buckets

### 3.1 Confirmed implemented in repo reality

- shared shell / grouped navigation / page-kit foundation
- Dashboard V2 partial rebuild
- Projects queue partial rebuild
- Project Detail V2 frame partial rebuild
- Schedule V2 parity pass
- Clients V2 partial rebuild
- Finance V2 partial rebuild
- Documents V2 partial rebuild
- Company Workspace / Team / Settings / Activity / Admin parity surfaces partial build
- Templates / communication workflow surface partial build
- Tasks V2 standalone page / route
- Vendors / Subs V2 first standalone module pass
- Daily Logs / Site Journal V2 standalone module pass
- Permits & Inspections V2 standalone module pass
- Change Orders V2 standalone module pass
- Punch List V2 standalone module pass
- Closeout / Warranty V2 standalone module pass

### 3.2 Confirmed audit / planning files created

- `AUDIT_CURRENT_STATE.md`
- `VOLT_PARITY_MATRIX.md`
- `UI_STYLE_GAP_REPORT.md`
- `BUILD_CATCHUP_PLAN.md`
- `BUILD_BACKEND_ISOLATION_NOTE.md`

### 3.3 Designed / spec'd in detail, but still not confirmed fully built to parity

- Schedule V2
- Change Orders V2
- Punch List V2
- Permits & Inspections V2
- Closeout / Warranty V2
- deeper reporting / templates / communication / audit maturity on existing shared-core surfaces

### 3.4 Important warning

- A page being discussed or specified does not mean it is implemented.
- A page existing in the repo does not mean it meets Volt parity.

## 4. Confirmed Tasks V2 Implementation Memory

Tasks V2 was previously reported as implemented with:

- `/tasks` route
- workload summary strip
- filters
- list view
- board view
- grouped by project / phase / assignee views
- blocker visibility
- linked-record awareness
- right-side insight rail
- task detail panel
- richer task data model
- recent completions support
- updates to Dashboard and Project Detail task handling

Reported files from chat memory:

Created:

- `src/pages/Tasks.tsx`

Modified:

- `src/App.tsx`
- `src/components/Layout.tsx`
- `src/data/types.ts`
- `src/data/index.ts`
- `src/pages/Dashboard.tsx`
- `src/pages/ProjectDetail.tsx`
- `src/styles.css`

## 5. Shared-Core Parity Requirements With Volt

Abzal Build must match Volt-level maturity in the shared-core platform layer.

### 5.1 Shell / layout / design system parity

Must match Volt in:

- shell quality
- grouped navigation
- spacing rhythm
- card density
- page hierarchy
- section structure
- quick-action patterns
- row / list density
- premium operational appearance
- polished empty / loading / locked / upgrade states

### 5.2 Shared platform surfaces required

Build must reach Volt-level maturity in:

- Dashboard
- Projects queue / list
- Project Detail frame
- Company Workspace / Settings page architecture
- users / employees / labor structure
- role / access readiness
- clients module maturity
- finance / reporting maturity
- documents organizer / finder / viewer maturity
- templates / presets
- communication workflow readiness
- audit / activity visibility
- admin / feature-control readiness

## 6. Volt-Upgrade Requirements That Build Must Account For

Build must account for the newer Volt expectations, including:

- page-based settings / workspace architecture instead of weak popup-only settings
- admin ability to manage company-level feature access
- plan / feature override readiness for testing
- timed preview readiness for higher-tier features
- employee / user structure that supports labor and activity visibility
- quick-glance workforce visibility such as where staff were this week
- quick recent activity of what they worked on today
- stronger company / user audit trail
- stronger client edit / delete / inactive lifecycle handling
- stronger finance / reporting / print readiness
- stronger enterprise-grade document organization and finder behavior

## 7. Build-Specific Modules Required

After shared-core parity, Build must support:

- phase-based project tracking
- daily logs / site journal
- vendors / subcontractors
- permits & inspections
- punch list
- selections / finishes
- material deliveries
- closeout / warranty
- room / area organization
- renovator / flipper / owner-builder workflows

## 8. Page-by-Page Spec Memory

### 8.1 Dashboard V2

Purpose:

- construction operations command center

Expected major modules:

- top action strip
- Today On Site
- Upcoming Inspections
- Open Tasks
- Open Change Orders
- Active Projects
- Projects At Risk
- Budget Watch
- Pending Payments
- Phase Progress
- Material Deliveries
- Punch Items Due
- Selections Pending
- Revenue Snapshot
- Cost Snapshot
- Change Order Value
- Projected Profit
- Recent Activity
- Recent Site Logs
- Recent Uploads
- Vendor / Sub schedule
- permit status snapshot
- closeout tracker

### 8.2 Projects page / queue

Purpose:

- main job index matching Volt queue maturity and density

Expected:

- project rows / cards with strong glanceable info
- status, phase, percent complete, budget snapshot, permit / inspection status, next milestone
- strong filters
- Volt-level density and utility controls

### 8.3 Project Detail V2

Purpose:

- primary project command center

Expected tabs / sections:

- Overview
- Phases
- Tasks
- Budget
- Schedule
- Docs
- Permits
- Change Orders
- Punch List
- Logs
- Team / Vendors
- Selections
- Closeout

Expected patterns:

- header row
- health summary strip
- right-side rail
- parent-child upload logic
- mobile-friendly detail compression

### 8.4 Finance V2

Purpose:

- construction financial control center

Expected:

- financial summary strip
- contract value
- spent to date
- committed cost
- receivables
- payments received
- projected gross profit
- budget vs actual
- invoice status
- change order financial impact
- risk watch
- category breakdown
- project financial list
- expenses / invoices / payments / committed costs / profitability / reporting views

### 8.5 Clients V2

Purpose:

- relationship and owner / project-site control center

Expected:

- summary strip
- client directory
- edit / delete / inactivate lifecycle support
- linked projects
- finance snapshot
- approvals
- notes / history
- active jobsite list / rehab holdings
- documents
- recent activity

### 8.6 Documents V2

Purpose:

- project intelligence archive with parent-child audit logic

Expected:

- summary strip
- search / filter bar
- category navigator
- recent uploads
- project docs hub
- linked-record context
- preview / detail drawer
- required docs / missing docs health
- photo handling
- permit / inspection docs
- receipts / cost docs
- closeout docs

### 8.7 Schedule V2

Purpose:

- construction coordination board

Expected:

- summary strip
- calendar / timeline / list / grouped views
- inspections scheduling
- vendor / sub coordination
- deliveries
- milestone tracking
- overdue / conflict panel
- event detail drawer

### 8.8 Tasks V2

Purpose:

- execution engine across projects

Status in memory:

- confirmed built in chat

### 8.9 Change Orders V2

Purpose:

- scope-control center

Expected:

- summary strip
- CO list
- filters / views
- detail drawer
- approval workflow
- financial impact
- schedule impact
- project integration
- documents / proof
- risk panel
- revision history

### 8.10 Punch List V2

Purpose:

- closeout quality-control center

Expected:

- summary strip
- punch item list
- filters / views
- room / area grouping
- trade responsibility
- walkthrough mode
- verification workflow
- photo handling
- due-date awareness
- closeout readiness
- task linkage

### 8.11 Vendors / Subs V2

Purpose:

- trade partner and supplier control center

Expected:

- summary strip
- partner directory
- vendor vs subcontractor distinction
- assignments
- docs / compliance
- payment status
- schedule coordination
- notes / performance

### 8.12 Daily Logs / Site Journal V2

Purpose:

- field operations history page

Expected:

- summary strip
- quick log entry
- recent logs feed
- blockers
- deliveries
- inspection notes
- full log detail
- photo / doc linkage
- dashboard / project integration

### 8.13 Permits & Inspections V2

Purpose:

- compliance control center

Expected:

- summary strip
- permit list
- inspection list
- filters / views
- permit detail
- inspection detail
- correction item workflow
- schedule integration
- document handling
- closeout readiness
- final approval tracking

### 8.14 Closeout / Warranty V2

Purpose:

- professional job completion and post-completion record system

Expected:

- closeout checklist
- final invoice visibility
- final approvals
- final photos
- manuals
- warranties
- signed completion docs
- closeout readiness
- warranty issue tracking

### 8.15 Workspace / Settings / Team / Admin parity surfaces

Purpose:

- Volt-level company management and platform-control layer

Expected:

- company workspace page
- settings architecture by page / section, not weak popup-only patterns
- team / users / employees surface
- role / access readiness
- feature-control / admin readiness
- future plan / tier override readiness
- templates / presets / defaults
- audit / activity / admin visibility

## 9. Repeated V2 UI Patterns Required Across Pages

Required recurring patterns:

- compact summary strips
- filter / search bars
- grouped views
- view toggles
- right-side insight rails
- detail drawers / detail panels
- quick action bars
- denser spacing
- stronger hierarchy
- compact operational cards
- premium / professional Volt-like layout quality
- mobile-friendly compression of desktop patterns

Important:

- These patterns are confirmed built on Tasks V2 in chat memory.
- They are not yet globally confirmed across the rest of Build.

## 10. Audit Findings That Must Remain In Memory

Major parity failures previously identified:

- no Volt-level shell / navigation / page meta structure
- no shared page-kit system
- no Company Workspace surface
- no Team / users / employees / roles / access surface
- no mature document hub / finder / preview / visibility model
- no mature finance dashboard / collections / reporting / detail-table maturity
- no real client lifecycle management
- no audit / activity-admin surface
- no permissions / assigned-work / route-gating model
- no billing / plan / feature-control / admin-readiness layer

Major UI / style failures previously identified:

- shell feels starter-level
- spacing too loose
- too many same-weight cards
- quick actions too placeholder-like
- generic list / row patterns
- Project Detail breadth without Volt-level control structure
- Projects page lacks Volt queue density
- Documents / Finance / Clients / Settings below Volt quality
- navigation too flat
- missing polished loading / locked / upgrade / edge-state treatments

## 11. Implementation Priority Order

### Tier 1: Shared-core parity and UI / layout / style recovery

1. shared shell rebuild
2. grouped navigation
3. page-kit system
4. tighter spacing / card density / hierarchy
5. real quick actions
6. Dashboard rebuild
7. Projects queue rebuild
8. Project Detail frame rebuild

### Tier 2: Shared business-platform parity

9. Clients rebuild
10. Finance rebuild
11. Documents hub rebuild
12. Company Workspace surface
13. Team / access / Settings surfaces

### Tier 3: Maturity layer

14. audit / activity / admin surfaces
15. locked / upgrade / loading / empty states
16. templates / presets / reporting / admin readiness

### Tier 4: Build-specific construction modules

17. Vendors / Subs
18. Daily Logs
19. Permits & Inspections
20. Change Orders
21. Punch List
22. Selections / Finishes
23. Material Deliveries
24. Closeout / Warranty
25. deeper renovator / flipper workflows

## 12. Required Judgment Rules For Codex

- Do not assume a page is complete because it exists.
- Do not assume a discussed feature is implemented.
- Treat Volt as the shared-core maturity benchmark.
- Match Volt quality first, then deepen Build-specific workflows.
- Favor exactness over optimism.
- Call out anything that is flatter, looser, more generic, or less operational than Volt.
- Do not perform backend work.
- Do not touch SparkTrack Pro.

## 13. Required Reporting Format For Future Sprints

For every sprint / update, report:

- momentum / milestone reached
- files created
- files modified
- components added
- routes / pages changed
- style system changes
- current build status
- what remains next

Also distinguish clearly between:

- fully built
- partially built
- scaffold only
- planned / spec'd only
- missing

## 14. Immediate Next Task

Before major new feature expansion:

- verify the repo page by page
- separate what is confirmed implemented, partially implemented, scaffolded only, and missing entirely
- then execute parity recovery in the priority order above
