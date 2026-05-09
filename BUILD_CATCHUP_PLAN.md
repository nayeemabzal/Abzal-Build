# Abzal Build Catch-Up Plan

Audit date: 2026-03-22

## Working Rule

Do not push deeper into Build-only construction modules until shared-core parity with Volt is reached at the platform and UI-system level.

## Carryover Framework

### Copy from Volt as-is

Use directly as reference patterns to recreate inside Build:

- shell hierarchy
- page hero / section / stat-strip composition
- dense utility-row patterns
- loading / locked / upgrade states
- workspace/admin information architecture

### Generalize from Volt

Carry over the structure, not the trade-specific wording or runtime wiring:

- dashboard organization
- project queue controls
- project detail page framework
- clients workflow layout
- finance dashboard structure
- document hub structure
- workspace team / audit / template patterns

### Replace with Build-specific versions

Keep the shared-core structure, but swap in GC-specific domain content:

- permits
- vendors / subcontractors
- punch
- closeout
- selections
- allowances
- flipper / investor views

### Add Build-only modules later

Only after parity:

- deeper GC specialty workflows
- contractor-specific vendor compliance systems
- advanced permit packet workflows
- niche investor / rehab analysis

## Tier 1: Shared-Core Parity Required Immediately

| Order | Workstream | Carryover type | What Build should get next | Why this is first |
| --- | --- | --- | --- | --- |
| 1 | Shared shell + page kit | Copy / generalize | Volt-style shell, grouped nav, page hero, section kit, stat strip, utility row kit | Every later page depends on this foundation |
| 2 | Dashboard rebuild | Generalize | Reframe Build dashboard into attention, planning, quick-capture, active-project, and recent-activity lanes | Current dashboard has breadth but not Volt-grade structure |
| 3 | Projects queue rebuild | Generalize | Saved views, denser filters, operational table/row patterns, better project hierarchy | Shared-core maturity needs a strong project queue |
| 4 | Project Detail frame rebuild | Generalize + adapt | Volt-level project workspace layout, stronger header/KPI/action discipline, tighter section organization | Build's strongest page should become the parity anchor |
| 5 | Clients module rebuild | Generalize | Client directory maturity, lifecycle controls, richer cards/rows, likely client detail route | Current client page is too shallow |
| 6 | Finance module rebuild | Generalize | Finance controls, collections pipeline, profitability framing, detail table, reporting layout | Current finance page is far behind Volt |
| 7 | Company Workspace surface | Copy / generalize | Local-only workspace page for branding, defaults, templates, workforce posture, and future billing placeholders | Major shared-core gap today |
| 8 | Team / access / settings surfaces | Copy / generalize | Local-only Team and Settings pages with users/employees/roles/access placeholders and tools | Needed for platform maturity and navigation balance |
| 9 | Documents hub rebuild | Generalize | Local-only company-wide document finder, filters, and preview shell | Current documents page is too thin for parity |

Tier 1 exit condition:

- Build no longer feels like a project mockup with a sidebar
- Build starts feeling like a shared-core product platform
- major shared surfaces exist even if still powered by local mock data

## Tier 2: UI / Style Polish And Workflow Maturity

| Order | Workstream | Carryover type | What Build should get next | Why it follows Tier 1 |
| --- | --- | --- | --- | --- |
| 1 | Audit and activity surfaces | Generalize | Local-only workspace audit page and team activity history patterns | Depends on workspace/team structure first |
| 2 | Locked-state / plan-state UX | Copy / generalize | Feature-locked states, upgrade prompts, status banners, non-functional billing posture placeholders | Important for maturity, but should not precede core pages |
| 3 | Loading / empty / feedback system | Copy | Consistent loading cards, empty states, inline warnings, success/error messaging | Raises perceived quality across all rebuilt pages |
| 4 | Print / export / report framing | Generalize | Local-only print/report route shells and report actions | Useful after core operations surfaces are stable |
| 5 | Templates and communication presets | Generalize + adapt | Job templates, checklist templates, invoice templates, communication preset UI structure | Requires Company Workspace scaffolding first |
| 6 | Onboarding / setup progress | Generalize | Workspace setup checklist and starter-data framing | Makes Build feel ready for real adoption |
| 7 | Permissions-ready information architecture | Generalize | Nav and section assumptions that future role-based access can plug into cleanly | Needed before backend work, but after UI shells exist |

Tier 2 exit condition:

- Build visually reads close to Volt
- Build has strong edge-state UX
- Build has workflow maturity, not just page presence

## Tier 3: Build-Only Modules After Parity Is Reached

| Order | Workstream | Carryover type | What Build should get next | Why it waits |
| --- | --- | --- | --- | --- |
| 1 | Vendors / subcontractors integration | Replace with Build-specific version | Fold current vendor page into a stronger workspace + project model | Should sit on top of team/workspace parity, not before it |
| 2 | Permit-heavy workflow depth | Replace with Build-specific version | Stronger permit tracking, AHJ workflow, inspection prep, permit packet structure | Shared project framework should exist first |
| 3 | Punch / closeout depth | Replace with Build-specific version | Better closeout control, punch workflows, turnover tracking, warranty pack handling | Depends on project workspace maturity |
| 4 | Selections / allowances maturity | Replace with Build-specific version | Better selection workflows, allowance tracking, approvals, document context | Can be layered after core project parity |
| 5 | Flipper / investor variants | Build-only later | Expand investor-specific reporting and ROI views | Specialized, not shared-core critical |
| 6 | Additional GC specialty modules | Build-only later | Any deeper construction-specific workflows not present in Volt | Must not block shared-core catch-up |

## Recommended Next Implementation Order

1. Shared shell and page-kit system
2. Dashboard
3. Projects queue
4. Project Detail frame
5. Clients
6. Finance
7. Company Workspace
8. Team / access / Settings
9. Documents hub
10. Audit / locked states / templates / reporting
11. Vendors / subs integration
12. Deeper GC-specific modules

## Notes For Execution

- Keep all Tier 1 and Tier 2 work local-only.
- Do not import Volt backend code directly into Build.
- If a Volt UI surface depends on runtime data, recreate only the UI pattern and back it with Build mock data for now.
- When copying structure from Volt, remove electrical-specific language and replace it with GC-neutral shared-core wording first, then Build-specific wording where needed.

## Catch-Up Goal

After Tier 1 and Tier 2, Abzal Build should match Volt much more closely in:

- shell quality
- page structure
- spacing discipline
- card density
- shared-core platform maturity

Only then should deeper Build-specific construction expansion resume.
