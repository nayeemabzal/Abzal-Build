-- Abzal Build — people / employees / access readiness
-- Promotes supabase/migrations_draft/0002_people_access.sql.

create table if not exists employees (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  auth_user_id uuid,
  display_name text not null,
  email text not null,
  phone text,
  role_key text not null,
  labor_class text,
  status text not null default 'invited',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_accounts (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  employee_id uuid references employees(id) on delete set null,
  auth_user_id uuid,
  display_name text not null,
  email text not null,
  account_type text not null,
  role_key text not null,
  status text not null default 'invited',
  last_seen_at timestamptz,
  activity_visibility_ready boolean not null default false,
  feature_scope jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists user_access_assignments (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  employee_id uuid not null references employees(id) on delete cascade,
  module_key text not null,
  access_level text not null,
  assigned_at timestamptz not null default now()
);

create table if not exists access_policies (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  role_key text not null,
  module_key text not null,
  access_level text not null,
  note text
);

create table if not exists communication_templates (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  template_key text not null,
  title text not null,
  category text not null,
  audience text not null,
  channel text not null,
  status text not null default 'ready',
  cadence_label text not null,
  body_preview text not null,
  placeholder_keys jsonb not null default '[]'::jsonb,
  linked_modules jsonb not null default '[]'::jsonb,
  locked_reason text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists communication_workflows (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  template_id uuid not null references communication_templates(id) on delete cascade,
  project_id uuid,
  client_id uuid,
  responsible_user_id uuid references user_accounts(id) on delete set null,
  title text not null,
  category text not null,
  audience text not null,
  channel text not null,
  status text not null default 'draft',
  linked_record_type text not null,
  linked_record_id text not null,
  linked_record_label text not null,
  due_date timestamptz,
  scheduled_for timestamptz,
  last_sent_at timestamptz,
  recipient_count integer not null default 0,
  linked_document_count integer not null default 0,
  pending_approval_count integer not null default 0,
  packet_ready boolean not null default false,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
