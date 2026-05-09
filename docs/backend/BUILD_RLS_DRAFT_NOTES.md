# Build RLS Draft Notes

Status:

- planning only
- no policies created
- no auth wiring enabled

## Guiding Principle

Every future policy should be written for Abzal Build only.

Do not reuse Volt RLS policies.

## Workspace Boundary

All primary tables should eventually enforce:

- row belongs to exactly one workspace
- browser access only sees rows for the active workspace
- service-role operations stay internal and limited

## Draft Role Model

Initial planning roles:

- owner
- admin
- project-manager
- coordinator
- field-lead
- accounting
- viewer

These are planning roles only in the current pass.

## Draft Access Direction By Domain

### Workspace / team / accounts

- owner/admin: admin access
- project-manager/coordinator: read or write on company surfaces as assigned later
- accounting: limited company read where finance visibility requires it
- others: limited or none
- `employees` and `user_accounts` should stay separately controllable so people readiness does not automatically imply auth activation

### Clients

- owner/admin/project-manager/coordinator: read/write
- accounting: read
- field-lead: limited read when tied to linked projects
- viewer: read only

### Projects

- owner/admin/project-manager: write
- coordinator/field-lead: write on assigned project context
- accounting: read
- viewer: read only

### Finance

- owner/admin/accounting: write
- project-manager: limited write or note-level actions later
- others: restricted read or none
- `finance_collection_followups` should stay visible to owner/admin/accounting first, with project-manager visibility limited to assigned project context later
- `finance_report_packs` should stay tighter than general finance snapshots when marked export-ready or audit-ready
- `finance_report_runs` should inherit report-pack visibility and stay owner/admin/accounting first until Build has a dedicated export pipeline and audit retention

### Documents

- visibility should depend on workspace, role, and linked module
- owner-share docs will need their own controlled path later
- source-record access should remain authoritative even when a file rolls into the broader project hub
- finance-sensitive docs should stay more restricted than general project photos or plans
- permit and inspection docs should respect the originating compliance record first, then allow project-rollup visibility without bypassing source-record checks
- change-order docs should respect the originating scope record first, then allow project-rollup visibility without bypassing source-record checks
- project-rollup visibility should never bypass the source record's underlying workspace and role checks
- `document_access_events` should inherit the source document's visibility posture and never expose owner-share or admin-only activity to lower roles through the broader project hub

### Vendors / subs

- owner/admin/project-manager/coordinator should eventually manage partner profiles, assignments, and compliance posture
- accounting should have read access to payout-watch context and waiver posture without gaining full vendor-write access
- vendor compliance docs should stay more restricted than general project files because they can include insurance, license, and agreement records
- vendor assignment rows should still respect project visibility so users only see partner coordination on projects they can access

### Admin / activity

- owner/admin should control `feature_overrides`, `route_access_rules`, and future plan/preview toggles
- `activity_events` should respect both workspace membership and an explicit visibility level such as `workspace` or `admin`
- admin-visible activity should never leak to lower roles through broader project access
- route gating should be modeled at the page/control level, then enforced by runtime auth only after a real backend exists

### Communications

- owner/admin/coordinator/project-manager should eventually have write access to communication templates and outbound workflow rows as assigned later
- accounting should have limited write access to billing follow-up workflows without gaining unrelated company-control access
- communication workflows should inherit both workspace visibility and linked source-record visibility so billing, permit, closeout, or approval packets never bypass their originating access rules
- owner-share or packet-delivery behavior should stay blocked until auth, storage, and audit-backed outbound history exist

### Field workflows

- field-lead and project-manager should eventually have write access on assigned projects
- field-lead, project-manager, and coordinator should eventually have read/write access on assigned daily logs and linked field-history notes
- field-lead, project-manager, and coordinator should eventually have read/write access on assigned permit, inspection, and correction records
- project-manager and coordinator should eventually have read/write access on assigned change orders and linked approval-packet notes
- accounting should not write to field logs or permits
- daily-log attachments should inherit both project visibility and source-log visibility so project rollups never bypass the originating field record
- inspection corrections and permit-linked files should inherit both project visibility and source-record visibility so the compliance hub does not bypass the originating permit or inspection row
- change-order packet rows should inherit both project visibility and source-record visibility so project or finance rollups do not bypass the originating scope record
- punch attachments should inherit both project visibility and source-record visibility so project or closeout rollups do not bypass the originating punch row
- warranty issue rows and closeout packet docs should inherit both project visibility and source-record visibility so owner-packet rollups do not bypass the originating turnover record
- schedule rows and schedule-event links should inherit both project visibility and source-record visibility so the coordination board does not bypass permits, vendor assignments, or other originating records

## Storage Policy Direction

Draft storage posture:

- `client-files` private by default
- `project-files` workspace-scoped
- `field-photos` workspace-scoped
- `field-photos` tied to daily-log, punch, or field-progress source records should still respect the linked project and source-record access boundary
- `closeout-files` potentially owner-share later, but still private first
- `vendor-files` private by default and limited to roles that can manage partner compliance or finance posture

## What Waits On The Real Build Project

- real auth subject model
- how `user_accounts` map to auth users
- how `employees` map to memberships or invite flows
- workspace membership bootstrapping
- invite flows
- final SQL policy definitions
- storage object policy definitions
- service-role runtime rules

## Use Rule

These notes are for future implementation planning only.

Do not create or apply policies until a dedicated Build Supabase project exists.
