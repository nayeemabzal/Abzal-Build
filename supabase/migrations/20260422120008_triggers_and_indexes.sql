-- Abzal Build — updated_at trigger + workspace_id indexes
-- Keeps updated_at current automatically and indexes every workspace_id
-- foreign key so per-workspace reads don't full-scan.

-- --------------------------------------------------------------------
-- Shared updated_at trigger function
-- --------------------------------------------------------------------
create or replace function public.set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

comment on function public.set_updated_at() is
  'Trigger function: sets updated_at = now() on UPDATE. Attached to tables '
  'that declare an updated_at column.';

-- --------------------------------------------------------------------
-- Attach the trigger to every table that has an updated_at column
-- --------------------------------------------------------------------
do $$
declare
  target_table text;
  trigger_name text;
  tables_with_updated_at text[] := array[
    'workspaces',
    'workspace_feature_overrides',
    'route_access_rules',
    'activity_events',
    'employees',
    'user_accounts',
    'communication_templates',
    'communication_workflows',
    'clients',
    'projects',
    'finance_report_packs',
    'workspace_members'
  ];
begin
  foreach target_table in array tables_with_updated_at loop
    trigger_name := target_table || '_set_updated_at';
    execute format('drop trigger if exists %I on %I', trigger_name, target_table);
    execute format(
      'create trigger %I before update on %I for each row execute function public.set_updated_at()',
      trigger_name, target_table);
  end loop;
end
$$;

-- --------------------------------------------------------------------
-- Indexes on every workspace_id column + common project_id / client_id FKs
-- --------------------------------------------------------------------
do $$
declare
  target_table text;
  workspace_tables text[] := array[
    'workspace_feature_flags',
    'workspace_feature_overrides',
    'workspace_defaults',
    'route_access_rules',
    'activity_events',
    'employees',
    'user_accounts',
    'user_access_assignments',
    'access_policies',
    'communication_templates',
    'communication_workflows',
    'clients',
    'client_notes',
    'client_approvals',
    'projects',
    'project_phases',
    'project_finance_snapshots',
    'invoices',
    'payments',
    'expenses',
    'finance_collection_followups',
    'finance_report_packs',
    'finance_report_runs',
    'documents',
    'document_links',
    'document_access_events',
    'tasks',
    'vendors',
    'vendor_assignments',
    'vendor_documents',
    'schedule_events',
    'schedule_event_links',
    'daily_logs',
    'daily_log_attachments',
    'permits',
    'inspections',
    'inspection_corrections',
    'change_orders',
    'change_order_documents',
    'punch_items',
    'punch_attachments',
    'closeout_packages',
    'warranty_items',
    'warranty_issues',
    'workspace_members'
  ];
begin
  foreach target_table in array workspace_tables loop
    execute format(
      'create index if not exists %I on %I (workspace_id)',
      target_table || '_workspace_id_idx', target_table);
  end loop;
end
$$;

-- Project-scoped tables: index project_id for per-project views.
create index if not exists project_phases_project_id_idx on project_phases (project_id);
create index if not exists project_finance_snapshots_project_id_idx on project_finance_snapshots (project_id);
create index if not exists invoices_project_id_idx on invoices (project_id);
create index if not exists payments_project_id_idx on payments (project_id);
create index if not exists expenses_project_id_idx on expenses (project_id);
create index if not exists tasks_project_id_idx on tasks (project_id);
create index if not exists documents_project_id_idx on documents (project_id);
create index if not exists schedule_events_project_id_idx on schedule_events (project_id);
create index if not exists daily_logs_project_id_idx on daily_logs (project_id);
create index if not exists permits_project_id_idx on permits (project_id);
create index if not exists change_orders_project_id_idx on change_orders (project_id);
create index if not exists punch_items_project_id_idx on punch_items (project_id);
create index if not exists vendor_assignments_project_id_idx on vendor_assignments (project_id);

-- Client-scoped tables: index client_id for per-client views.
create index if not exists projects_client_id_idx on projects (client_id);
create index if not exists invoices_client_id_idx on invoices (client_id);
create index if not exists payments_client_id_idx on payments (client_id);
create index if not exists expenses_client_id_idx on expenses (client_id);
create index if not exists client_notes_client_id_idx on client_notes (client_id);
create index if not exists client_approvals_client_id_idx on client_approvals (client_id);

-- Membership lookup path
create index if not exists workspace_members_auth_user_id_idx on workspace_members (auth_user_id);
