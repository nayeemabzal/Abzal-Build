-- Abzal Build — clients / owners / projects core
-- Promotes supabase/migrations_draft/0003_clients_projects_core.sql.

create table if not exists clients (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  display_name text not null,
  client_type text not null,
  status text not null default 'active',
  lifecycle_stage text not null default 'active-build',
  relationship_owner_employee_id uuid references employees(id),
  billing_contact text,
  email text,
  phone text,
  preferred_contact_method text,
  communication_notes text,
  last_touch_at timestamptz,
  next_follow_up_at timestamptz,
  inactive_reason text,
  tags jsonb not null default '[]'::jsonb,
  jobsite_list jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists client_notes (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  title text not null,
  detail text not null,
  tone text,
  noted_at timestamptz not null,
  created_by uuid references employees(id)
);

create table if not exists client_approvals (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  client_id uuid not null references clients(id) on delete cascade,
  project_id uuid,
  title text not null,
  detail text not null,
  status text not null,
  due_at timestamptz
);

create table if not exists projects (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  client_id uuid not null references clients(id),
  project_number text not null,
  display_name text not null,
  address text not null,
  owner_type text not null,
  project_type text not null,
  status text not null,
  current_phase text,
  health text,
  start_date date,
  target_completion_date date,
  next_milestone text,
  next_milestone_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, project_number)
);

create table if not exists project_phases (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  project_id uuid not null references projects(id) on delete cascade,
  phase_name text not null,
  status text not null,
  start_date date,
  target_date date,
  completed_date date,
  notes text
);
