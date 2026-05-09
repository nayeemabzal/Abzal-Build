# Volt → Build port audit — 2026-04-23

Nayeem asked to "bring Build up to speed with the new improvements that
was made to Volt in the past 24 hours." Volt shipped two commits in that
window:

| SHA | Date | Title | Files | Δ |
|---|---|---|---|---|
| `254a902` | Apr 22 | Add workspace lifecycle welcome emails | 8 | +1,245 |
| `81cc5927` | Apr 23 | Tighten Volt workflows and admin recovery | 38 | +7,070 / −1,144 |

Total: **~8,300 lines added / 1,100 removed across 46 files**.

## File-by-file triage

Each file is classified as one of:
- **PORT** — concept + code both applicable to Build; port or adapt
- **ADAPT** — concept applies but Build's architecture differs; no
  direct code port, rebuild the pattern
- **N/A** — Volt-only infrastructure Build has no scaffold for
- **DONE** — equivalent already shipped in Build

### N/A — Volt-only backend / auth / admin (no scaffold in Build)

Build has no Supabase, no auth, no email infra, no admin subsystem.
These files port to zero lines of Build code.

- `supabase/functions/_shared/workspaceSeeder.ts`
- `supabase/functions/_shared/workspaceLifecycleEmails.ts`
- `supabase/functions/platform-admin-delete-user/index.ts`
- `supabase/functions/send-workspace-lifecycle-email/index.ts`
- `ui/src/components/AuthProvider.tsx`
- `ui/src/email/config/templateExamples.ts`
- `ui/src/email/config/templateRegistry.ts`
- `ui/src/email/templates/site/newCompanyCreatedNotification.tsx`
- `ui/src/email/templates/volt/workspaceUserWelcome.tsx`
- `ui/src/email/templates/volt/workspaceWelcome.tsx`
- `ui/src/utils/superAdmin.ts`
- `ui/src/utils/workspaceLifecycleEmail.ts`
- `ui/src/utils/workspaceSeeding.ts`
- `ui/src/components/admin/AdminEnvFallbackPage.tsx`
- `ui/src/components/admin/AdminShellLayout.tsx`
- `ui/src/components/admin/AdminWorkspaceSeedPanel.tsx`
- `ui/src/pages/admin/AdminAccessPage.tsx`
- `ui/src/pages/admin/AdminDashboardPage.tsx`
- `ui/src/pages/admin/AdminDiagnosticsPage.tsx`
- `ui/src/pages/admin/AdminFeaturesPage.tsx`
- `ui/src/pages/admin/AdminGrowthPage.tsx`
- `ui/src/pages/admin/AdminHistoryPage.tsx`
- `ui/src/pages/admin/AdminInvestigationPage.tsx`
- `ui/src/pages/admin/AdminOverridesPage.tsx`
- `ui/src/pages/admin/AdminReportingPage.tsx`
- `ui/src/pages/admin/AdminTestingPage.tsx`
- `ui/src/pages/admin/AdminUsersPage.tsx`
- `ui/src/pages/admin/AdminWorkspaceDetailPage.tsx`
- `ui/src/pages/admin/AdminWorkspaceSeedPage.tsx`
- `ui/src/pages/admin/AdminWorkspaceSupportPage.tsx`
- `ui/src/pages/admin/AdminWorkspacesPage.tsx`
- `supabase/migrations/*platform_admin*` (4 migrations)
- SQL migrations (already a Build concern — different schema)

~30 of the 46 files are in this bucket.

### DONE — canonical pattern already applied in Build

Per Build's CHANGELOG + the current-session summary, these Volt-side
improvements already have a Build-side counterpart shipped:

- `ui/src/pages/CompanyWorkspacePage.tsx` → `src/pages/CompanyWorkspace.tsx`
  Build's Company page was restructured to the canonical pattern
  (5 Overview cards + 4 Defaults sub-tabs) in a prior Abzal session.
  Volt's Apr-23 pass keeps polishing the same shape; Build is already
  on that shape with its own primitives.
- `ui/src/pages/CompanyWorkspaceSummaryPanels.tsx` → rolled into Build's
  Company page directly (summary cards inline).
- Canonical pattern generally → already wired across Build's
  `Company`, `ProjectDetail`, and a few others via Build's own
  `ProjectModuleRail` / `ProjectDetailLanes` primitives.

### ADAPT — concept applicable, code not directly portable

Volt reaches for these primitives: `WorkspaceTabs`, `CompactTabButton`,
`CompactInput`, `AppPageKit`, `AppConfirmDialog`, `AppFormActions`.
Build does not have them. Porting would mean either (a) landing the
primitives as a kit in Build or (b) rebuilding with Build's existing
primitives (`ProjectsPanelSection`, `ProjectsModeRail`,
`ProjectsActivePane`, `Card`, `PageHeader`).

| Volt file | Concept to adapt | Build target |
|---|---|---|
| `ui/src/pages/DashboardPage.tsx` (Δ +356 / −122) | Lane tabs on lower stack (Active Board / Activity & Capture); inspection deep-linking via `openInspectionWorkflow(jobId, inspectionId, detail)`; reminder-target resolution `type ReminderItem['target']` including 'overview' \| 'tasks' \| 'schedule' \| 'inspections' \| 'permits'. | `src/pages/Dashboard.tsx` — already has a mode rail; could gain the finer deep-link target routing. |
| `ui/src/pages/FinancePage.tsx` (Δ +2,753 / −144) | Major new FinancePage content. Most is Volt-specific logic (invoices, payments, tax periods). Not a direct port. | `src/pages/Finance.tsx` — skip bulk port; if Finance gets new concepts they should be derived, not copied. |
| `ui/src/pages/JobEditorPage.tsx` (Δ +205 / −51) | JobEditor deep-link targets — inspection detail routing, tab-aware open. | `src/pages/ProjectDetail.tsx` — has inspection tab already; could adopt routable inspection detail. |
| `ui/src/pages/ProjectsPage.tsx` (Δ +40 / −15) | Small stage-filter refinements. | `src/pages/Projects.tsx` — cheap port if UX is a match. |
| `ui/src/components/app/AppPageKit.tsx` (Δ +10 / −2) | Mobile-responsive dialog pattern — `items-end` on mobile, paddings + radii breakpoint-aware, `max-h-[calc(100dvh-0.75rem)]`. | Build has no confirm-dialog primitive. Useful reference for any modal Build adds later. Not portable today. |
| `ui/src/components/company/CompanyWorkspaceSummaryPanels.tsx` (Δ +81 / −52) | Polish pass on the summary panel cards. | Build's Company page summary cards — minor visual tightening. Low priority. |
| `ui/src/components/project/ProjectOperationalWorkspaces.tsx` (Δ +72 / −26) | Project operations panels. | Build's ProjectDetail operations lanes — minor polish. Low priority. |
| `ui/src/components/widgets/types.ts` (Δ +1 / −1) | Widget type nudge. | Low priority — likely doesn't apply. |
| `ui/src/stores/jobStore.ts` (Δ +145 / −40) | Volt job store additions. | Build has a different data layer (mock provider / repository pattern). Not directly portable. |
| `ui/src/index.css` (Δ +395 / −86) | CSS utility expansions supporting the page-level primitives. | Build's `src/index.css` has its own utilities. A visual-parity audit could pull useful tokens. |

### Summary by priority

**High-value adaptations (recommend shipping in this session):**

1. **Dashboard deep-link target resolution** — port the reminder-target
   logic so Build's Dashboard reminder cards open the right
   ProjectDetail tab (inspections / tasks / permits / schedule /
   overview). Small, testable, no dependency on Volt's primitives.

2. **Project stage filter polish** — port the Apr-23 filter UX refinements
   from `ProjectsPage.tsx` to `src/pages/Projects.tsx` if it's a clean
   diff.

3. **Inspection deep-link via URL hash** — extend Build's project detail
   link pattern to carry an `inspectionId` + detail-view hint, matching
   Volt's new `openInspectionWorkflow` signature.

**Lower-priority polish:**

4. Mobile-responsive modal patterns — keep the Volt diff as a reference
   for any modal Build adds going forward (documented here for future
   reuse).

5. Summary panel polish — revisit when Build is doing its next Company
   page pass.

**Not porting:**

- Everything in the **N/A** bucket above. Build will acquire its own
  backend / admin / email infra in Phase 4+ per NEXT.md; Volt's
  scaffolds are worth referencing then but don't slot into today's
  mock-only architecture.

## Status update — end of 2026-04-23 working session

Three ports landed in this session (see CHANGELOG entries dated
2026-04-23):

1. **ProjectDetail hash-based deep-link routing** — `getModuleFromHash()`
   resolver in ProjectDetail.tsx. URL hash takes precedence over
   `?tab=` for module selection. Hash changes also trigger the sync
   effect so in-app hash navigations switch modules without reload.
2. **Canonical inspection type list** — `BuildInspectionCreationOption`
   + 11-value GC-appropriate enum in
   `src/lib/services/inspectionTypeOptions.ts`. Non-breaking: the
   contract field stays a free-text string; new helpers are opt-in.
3. **Hash-aware link generator + Dashboard adoption** —
   `getProjectDetailPath()` gained an optional `hash` arg;
   `projectDetailAnchors` tuple + predicate added. Dashboard's
   Inspection Pulse and Punch / Correction feed rows updated to use
   the new anchors.

Each pass closes with `npx tsc --noEmit` returning 0 errors across
the full Build repo.

## Remaining portable items — blocked on prerequisites

The unshipped items all require prerequisite work in Build before the
Volt pattern can land:

- **Dashboard reminder deep-link target resolution** — Volt has
  reminder cards that compute a `target` from card state. Build's
  Dashboard uses a different layout (`projects-mode-list`) without
  reminder-card surface. Prerequisite: design + add reminder cards
  to Build's Dashboard.
- **ProjectsPage interactive signal cards** — Volt's
  `projects-v2-signal-card` buttons that double as filter triggers.
  Build's Projects page uses different primitives entirely. No clean
  port without reshaping Projects.
- **AppPageKit mobile-responsive dialog** — Volt has a dialog kit
  (`AppConfirmDialog`, `AppFormActions`); Build does not. Useful as a
  reference for whenever Build adds a modal kit. Filed in
  `VOLT_PARITY_MATRIX.md` under the "shared page kit" Tier 1 row.
- **`openInspectionRecord(inspectionId)` expand-and-focus pattern** —
  uses `<details>` elements with stable DOM IDs. Build's
  ProjectDetail doesn't use `<details>` collapsibles; the pattern
  has no target.

These items map to larger Build modernization tracks already captured
in `VOLT_PARITY_MATRIX.md` (modal kit, page-kit shared core, Dashboard
operational redesign). Take them on per the parity matrix priority,
not as one-off "past-24h" ports.

## Honest assessment

Volt's last-24h changes are ~65% backend infrastructure that Build
doesn't have a scaffold for. Of the remaining ~35% UI / page work, a
good portion has already been applied to Build in prior sessions (the
canonical pattern work is visible in both Volt and Build's commit
histories). What's genuinely new-and-portable is concentrated in
Dashboard deep-link routing, inspection detail targeting, and minor
Projects-page filter refinements — modest but real. Those are the
three candidates above.

Where Build is behind:
- **No modal / dialog kit.** Volt's `AppPageKit` family (Confirm,
  FormActions, PageKit) is mature; Build has no equivalent. Worth a
  dedicated pass when Build starts needing modals.
- **No routable deep-links for project sub-views.** Volt's URL hash
  scheme (`/jobs/:id#job-inspections`) works; Build's ProjectDetail
  doesn't currently support hash-targeted tabs.
- **No real auth / admin / email.** Correctly deferred per NEXT.md
  Phase 4.
