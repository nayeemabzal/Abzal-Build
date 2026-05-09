# Build Schema Plan

Status:

- draft only
- not executed
- for a future dedicated Build backend only

## Planning Principles

- design for Abzal Build only
- do not reuse Volt schema or migrations
- keep shared-core platform entities separate from Build-specific field workflows
- preserve workspace boundaries from day one
- support a mock provider now and a Supabase provider later

## Core Table Groups

| Domain | Draft tables | Why they exist |
| --- | --- | --- |
| Workspace / company | `workspaces`, `workspace_feature_flags`, `workspace_feature_overrides`, `workspace_defaults`, `route_access_rules`, `activity_events` | Company identity, feature posture, defaults, route readiness, and audit-ready company visibility |
| Users / employees / access | `employees`, `user_accounts`, `access_policies`, `user_access_assignments` | Team model, roles, route readiness, labor visibility, account posture, and future auth linkage |
| Communications | `communication_templates`, `communication_workflows` | Reusable owner/internal messaging, approval packets, billing follow-up posture, and outbound workflow readiness |
| Clients / owners | `clients`, `client_notes`, `client_approvals`, `client_documents` | Homeowner/investor/project-owner control and lifecycle readiness |
| Projects | `projects`, `project_phases`, `project_team_assignments` | Core project workspace and ownership structure |
| Schedule / coordination | `schedule_events`, `schedule_event_links` | Shared coordination board for milestones, inspections, deliveries, trade visits, and conflict-aware timing |
| Finance | `project_finance_snapshots`, `invoices`, `payments`, `expenses`, `finance_collection_followups`, `finance_report_packs`, `finance_report_runs`, `budget_line_items` | Contract value, billing, collections posture, follow-up execution framing, report-pack readiness, export/print history posture, and job-cost detail |
| Documents / attachments | `documents`, `document_attachments`, `document_links`, `document_access_events` | Metadata, linked-record context, source-record audit linkage, project-hub rollups, visibility posture, and storage paths |
| Tasks | `tasks`, `task_links` | Standalone execution layer with blocker visibility, linked-record context, grouped task views, and recent completion support |
| Vendors / subs | `vendors`, `vendor_assignments`, `vendor_documents` | Trade partner model, site-assignment coordination, compliance packets, agreement posture, and payout-watch linkage |
| Daily logs | `daily_logs`, `daily_log_attachments` | Field-history record system for weather, crew, blockers, deliveries, inspection notes, owner follow-up, and photo/doc linkage |
| Permits / inspections | `permits`, `inspections`, `inspection_corrections` | Compliance queue, inspection scheduling, correction watch, final approval readiness, and document-link posture |
| Change orders | `change_orders`, `change_order_documents` | Scope control, approval watch, signed packet posture, billing linkage, and schedule impact |
| Punch | `punch_items`, `punch_attachments` | Closeout quality control with walkthrough posture, trade responsibility, due pressure, and photo-proof linkage |
| Closeout / warranty | `closeout_packages`, `warranty_items`, `warranty_issues` | Turnover readiness, owner packet posture, and warranty visibility |

## Relation Direction

High-level relationship plan:

- one `workspace` owns everything
- one `employee` can optionally link to one `user_account`
- one `workspace` owns many `feature_overrides`, `route_access_rules`, and `activity_events`
- one `workspace` owns many `communication_templates` and `communication_workflows`
- one `activity_event` can optionally link back to an actor account plus a module-specific target record
- one `client` can link to many `projects`
- one `project` belongs to one primary `client`
- one `project` owns phases, tasks, finance snapshots, invoices, payments, expenses, finance follow-ups, finance report packs, documents, logs, log attachments, permits, change orders, punch items, and closeout records
- one `communication_workflow` can optionally link to client, project, invoice, permit, change-order, or closeout context without duplicating the underlying source record
- one `project` can own many `schedule_events`
- one `finance_report_pack` can own many `finance_report_runs`
- one `permit` owns many `inspections`
- one `schedule_event` can own many `schedule_event_links`
- one `inspection` can own many `inspection_corrections`
- one `document` can own many `document_access_events`
- one `change_order` can own many `change_order_documents`
- one `punch_item` can own many `punch_attachments`
- one `closeout_package` can own many `warranty_items` and `warranty_issues`
- many `employees` can be assigned to a project
- many `vendors` can be assigned to a project
- one `vendor` can own many assignment rows and compliance / agreement / waiver document rows
- many `documents` can link back to client, project, phase, permit, inspection, change order, punch, selection, or closeout context

## Migration Draft Order

Planned draft file sequence:

1. `supabase/migrations_draft/0001_workspace_core.sql`
2. `supabase/migrations_draft/0002_people_access.sql`
3. `supabase/migrations_draft/0003_clients_projects_core.sql`
4. `supabase/migrations_draft/0004_finance_documents_tasks.sql`
5. `supabase/migrations_draft/0005_field_ops_and_closeout.sql`

## Schema Decisions Already Assumed

- workspace isolation is mandatory
- client lifecycle needs `active`, `watch`, `inactive`, and archive-ready handling
- project records need strong linkage to finance, docs, schedule, and field workflows
- document rows should be metadata-first and storage-path aware
- document rows should preserve source-record identity first, then support project-rollup visibility through link metadata instead of binary duplication
- task rows should preserve project ownership first, then expose linked-record context through `task_links` instead of page-only inference
- schedule rows should preserve project ownership first, then expose permit, vendor-assignment, selection, delivery, or closeout context through `schedule_event_links` instead of page-only page inference
- user account and employee records should stay separate so local people readiness does not force auth design too early
- route-access and feature-override posture should be modeled explicitly so the UI can switch providers later without reshaping company controls
- activity rows should be metadata-first and audit-ready before any remote event ingestion exists
- communication templates should stay company-owned and metadata-first before any real delivery provider exists
- communication workflows should stay linked-record-first so approval packets, billing reminders, schedule notices, and closeout messages reuse source-record context instead of duplicating documents
- finance follow-up rows and finance report-pack rows should stay metadata-first and audit-ready before any export or remote execution exists
- finance report-run rows should stay metadata-first and audit-ready before any live print/export execution exists
- vendor rows should preserve company-level partner identity first, then link site assignments, compliance packet rows, and project coverage without flattening everything into project-only fields
- daily log rows should preserve day-level field history first, then link tasks, inspections, deliveries, and attachments without flattening the record into generic project notes
- document access-event rows should preserve visibility posture and share-history intent without becoming a second source of truth for the underlying file object
- field workflows should stay modular so Build-specific expansion does not force shared-core rewrites

## What Still Waits On A Real Build Backend

- final table names
- final enum names
- final auth/user linkage strategy
- final retention/index strategy for activity and audit events
- final storage metadata columns
- final RLS policy implementation
- actual migration execution order validation

## Use Rule

Treat this schema plan as a draft map only.

Do not run it against any live Supabase project until Build gets its own dedicated backend target.
