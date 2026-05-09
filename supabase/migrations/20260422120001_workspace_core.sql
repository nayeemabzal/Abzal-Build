-- Abzal Build — workspace / company foundation
-- Promotes supabase/migrations_draft/0001_workspace_core.sql for the live
-- Build backend. Additive only. No Volt data, no shared keys.

create extension if not exists pgcrypto;

create table if not exists workspaces (
  id uuid primary key,
  slug text not null unique,
  display_name text not null,
  legal_name text not null,
  trade text not null default 'general-contractor',
  status text not null default 'implementation',
  timezone text not null default 'America/New_York',
  currency_code text not null default 'USD',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists workspace_feature_flags (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  module_key text not null,
  enabled boolean not null default false,
  locked boolean not null default false,
  source text not null default 'workspace-default',
  note text,
  unique (workspace_id, module_key)
);

create table if not exists workspace_feature_overrides (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  module_key text not null,
  label text not null,
  state text not null default 'workspace-default',
  audience text not null default 'workspace',
  preview_window text,
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists workspace_defaults (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  phase_template_set text not null,
  budget_category_set jsonb not null default '[]'::jsonb,
  document_category_set jsonb not null default '[]'::jsonb,
  schedule_views jsonb not null default '[]'::jsonb,
  client_tags jsonb not null default '[]'::jsonb,
  communication_preset_keys jsonb not null default '[]'::jsonb
);

create table if not exists route_access_rules (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  route text not null,
  module_key text not null,
  label text not null,
  minimum_role text not null,
  state text not null default 'visible',
  note text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists activity_events (
  id uuid primary key,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  actor_user_account_id uuid,
  actor_name text not null,
  actor_role text not null,
  module_key text not null,
  category text not null,
  target_label text not null,
  summary text not null,
  detail text not null,
  severity text not null default 'neutral',
  visibility text not null default 'workspace',
  event_date timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
