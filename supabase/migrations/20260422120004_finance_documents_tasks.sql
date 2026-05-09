-- Abzal Build — finance / documents / tasks
-- Promotes supabase/migrations_draft/0004_finance_documents_tasks.sql.

create table if not exists project_finance_snapshots (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  contract_value numeric(12,2) not null default 0,
  approved_change_order_value numeric(12,2) not null default 0,
  pending_change_order_value numeric(12,2) not null default 0,
  billed_to_date numeric(12,2) not null default 0,
  received_to_date numeric(12,2) not null default 0,
  outstanding_receivables numeric(12,2) not null default 0,
  estimated_cost numeric(12,2) not null default 0,
  actual_cost numeric(12,2) not null default 0,
  committed_cost numeric(12,2) not null default 0,
  projected_gross_profit numeric(12,2) not null default 0,
  reviewed_at timestamptz
);

create table if not exists invoices (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  client_id uuid not null references clients(id),
  invoice_number text not null,
  status text not null,
  amount numeric(12,2) not null default 0,
  issued_at timestamptz,
  due_at timestamptz,
  unique (workspace_id, invoice_number)
);

create table if not exists payments (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  client_id uuid not null references clients(id),
  payment_reference text,
  amount numeric(12,2) not null default 0,
  received_at timestamptz,
  payment_method text
);

create table if not exists expenses (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  client_id uuid not null references clients(id),
  category text not null,
  cost_type text not null,
  vendor_or_payee text not null,
  status text not null default 'draft',
  source text not null,
  amount numeric(12,2) not null default 0,
  incurred_at timestamptz,
  print_ready boolean not null default false,
  note text
);

create table if not exists finance_collection_followups (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  invoice_id uuid not null references invoices(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  client_id uuid not null references clients(id),
  follow_up_owner text not null,
  channel text not null,
  status text not null default 'queued',
  next_action_at timestamptz not null,
  last_touch_at timestamptz,
  packet_ready boolean not null default false,
  audit_ready boolean not null default false,
  note text
);

create table if not exists finance_report_packs (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  title text not null,
  detail text,
  audience text not null,
  cadence text not null,
  status text not null default 'draft',
  print_ready boolean not null default false,
  export_ready boolean not null default false,
  audit_ready boolean not null default false,
  linked_project_ids uuid[] not null default '{}',
  sections text[] not null default '{}',
  updated_at timestamptz not null default now()
);

create table if not exists finance_report_runs (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  report_pack_id uuid not null references finance_report_packs(id) on delete cascade,
  mode text not null,
  status text not null default 'ready',
  actor_name text not null,
  ran_at timestamptz not null default now(),
  note text
);

create table if not exists documents (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  client_id uuid references clients(id),
  project_id uuid references projects(id),
  category text not null,
  name text not null,
  source_type text not null,
  source_record_id text not null,
  source_label text not null,
  file_type text not null default 'document',
  uploaded_by text,
  uploaded_at timestamptz not null,
  project_level_visible boolean not null default false,
  visibility_draft text not null default 'workspace',
  criticality text not null default 'reference',
  readiness_status text not null default 'ready',
  signed_flag boolean not null default false,
  finance_sensitive boolean not null default false,
  permit_sensitive boolean not null default false,
  storage_bucket_key text not null,
  storage_path text not null,
  attachment_status text not null default 'draft'
);

create table if not exists document_links (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  linked_record_type text not null,
  linked_record_id text not null,
  link_type text not null,
  note text,
  created_at timestamptz not null default now()
);

create table if not exists document_access_events (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  document_id uuid not null references documents(id) on delete cascade,
  visibility text not null default 'workspace',
  event_type text not null,
  actor_name text not null,
  event_at timestamptz not null default now(),
  note text
);

create table if not exists tasks (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  phase_name text,
  title text not null,
  assignee_name text,
  due_date date,
  priority text,
  status text not null,
  dependency_note text,
  blocked boolean not null default false
);
