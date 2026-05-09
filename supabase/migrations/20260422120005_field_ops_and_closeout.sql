-- Abzal Build — field workflows, compliance, vendors, and closeout readiness
-- Promotes supabase/migrations_draft/0005_field_ops_and_closeout.sql.

create table if not exists vendors (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  company_name text not null,
  vendor_kind text not null,
  trade_name text not null,
  contact_name text,
  phone text,
  email text,
  engagement_status text not null default 'active',
  compliance_status text not null default 'current',
  agreement_status text not null default 'signed',
  payment_status text,
  payment_watch_status text not null default 'clear',
  packet_ready boolean not null default false,
  preferred_partner boolean not null default false,
  current_balance numeric(12,2) not null default 0,
  insurance_expires_on date,
  agreement_updated_on date,
  coordination_owner text,
  last_activity_at date,
  last_activity_detail text,
  notes text
);

create table if not exists vendor_assignments (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  vendor_id uuid not null references vendors(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  phase_name text,
  scheduled_date date,
  scheduled_window text,
  assignment_status text not null,
  coordination_owner text,
  linked_record_type text,
  linked_record_label text,
  next_action text,
  notes text
);

create table if not exists vendor_documents (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  vendor_id uuid not null references vendors(id) on delete cascade,
  project_id uuid references projects(id) on delete set null,
  category text not null,
  label text not null,
  document_status text not null,
  bucket_key text not null default 'vendor-files',
  visibility_draft text not null default 'private',
  storage_path text,
  expires_on date,
  notes text
);

create table if not exists schedule_events (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  event_title text not null,
  event_type text not null,
  event_date date not null,
  scheduled_window text,
  event_status text not null,
  responsible_party text,
  event_source text not null,
  notes text
);

create table if not exists schedule_event_links (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  schedule_event_id uuid not null references schedule_events(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  linked_record_type text not null,
  linked_record_id uuid,
  linked_record_label text,
  notes text
);

create table if not exists daily_logs (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  log_date date not null,
  weather text,
  crew_on_site text,
  hours_worked numeric(8,2),
  work_completed text,
  blockers text,
  deliveries text,
  inspection_activity text,
  client_conversations text,
  safety_note text,
  photo_count integer not null default 0,
  linked_phase text,
  linked_task text
);

create table if not exists daily_log_attachments (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  daily_log_id uuid not null references daily_logs(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  document_id uuid references documents(id) on delete set null,
  bucket_key text not null default 'field-photos',
  visibility_draft text not null default 'workspace',
  storage_path text,
  attachment_kind text not null,
  label text not null,
  notes text
);

create table if not exists permits (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  permit_type text not null,
  permit_number text,
  issued_by text,
  submission_date date,
  approval_date date,
  expiration_date date,
  status text not null
);

create table if not exists inspections (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  permit_id uuid not null references permits(id) on delete cascade,
  inspection_type text not null,
  requested_date date,
  scheduled_date date,
  result text,
  inspector_notes text
);

create table if not exists inspection_corrections (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  permit_id uuid not null references permits(id) on delete cascade,
  inspection_id uuid not null references inspections(id) on delete cascade,
  correction_text text not null,
  correction_status text not null default 'open',
  responsible_party text,
  target_resolution_date date,
  resolved_at date,
  linked_document_id uuid references documents(id) on delete set null,
  notes text
);

create table if not exists change_orders (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  description text,
  requested_by text,
  approval_status text not null,
  added_cost numeric(12,2) not null default 0,
  credit_amount numeric(12,2) not null default 0,
  time_extension_days integer not null default 0
);

create table if not exists change_order_documents (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  change_order_id uuid not null references change_orders(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  document_id uuid references documents(id) on delete set null,
  document_role text not null,
  bucket_key text not null default 'project-files',
  visibility_draft text not null default 'workspace',
  storage_path text,
  uploaded_at date,
  notes text
);

create table if not exists punch_items (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  title text not null,
  area text,
  responsible_trade text,
  due_date date,
  status text not null,
  priority text,
  notes text
);

create table if not exists punch_attachments (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  punch_item_id uuid not null references punch_items(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  document_id uuid references documents(id) on delete set null,
  bucket_key text not null default 'field-photos',
  visibility_draft text not null default 'workspace',
  storage_path text,
  attachment_kind text not null,
  label text not null,
  notes text
);

create table if not exists closeout_packages (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  final_invoice_status text,
  final_photos_status text,
  signed_completion_status text,
  warranty_docs_status text,
  manuals_status text,
  inspection_approvals_status text,
  lien_waivers_status text,
  punch_list_complete_status text
);

create table if not exists warranty_items (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  closeout_package_id uuid not null references closeout_packages(id) on delete cascade,
  item_covered text not null,
  vendor_name text,
  issue_date date,
  expiration_date date,
  notes text
);

create table if not exists warranty_issues (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  closeout_package_id uuid not null references closeout_packages(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  warranty_item_id uuid references warranty_items(id) on delete set null,
  linked_document_id uuid references documents(id) on delete set null,
  issue_source text not null,
  item_covered text not null,
  severity text not null default 'medium',
  issue_status text not null default 'open',
  owner_name text,
  reported_date date not null,
  target_resolution_date date,
  bucket_key text not null default 'closeout-files',
  visibility_draft text not null default 'workspace',
  notes text
);
