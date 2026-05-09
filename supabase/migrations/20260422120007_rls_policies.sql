-- Abzal Build — Row Level Security
-- Enables RLS on every workspace-scoped table and attaches a policy that
-- restricts all CRUD to rows whose workspace_id the current auth user is a
-- member of. The service_role key bypasses RLS by default, so server-side
-- jobs (migrations, seed, admin scripts) continue to work.

-- --------------------------------------------------------------------
-- workspaces (self-referential: members of a workspace can see it)
-- --------------------------------------------------------------------
alter table workspaces enable row level security;

drop policy if exists workspaces_member_select on workspaces;
create policy workspaces_member_select on workspaces
  for select
  using (public.auth_user_can_access_workspace(id));

drop policy if exists workspaces_member_update on workspaces;
create policy workspaces_member_update on workspaces
  for update
  using (public.auth_user_can_access_workspace(id))
  with check (public.auth_user_can_access_workspace(id));

-- Workspace creation is done via service_role for now; no insert policy
-- here means the anon key cannot create arbitrary workspaces.
-- Workspace deletion is also service_role-only by the same logic.

-- --------------------------------------------------------------------
-- workspace_members (self-managed: user can see their own memberships)
-- --------------------------------------------------------------------
alter table workspace_members enable row level security;

drop policy if exists workspace_members_self_select on workspace_members;
create policy workspace_members_self_select on workspace_members
  for select
  using (auth_user_id = auth.uid() or public.auth_user_can_access_workspace(workspace_id));

-- Inserts/updates/deletes for members are service_role only in this pass;
-- app-level invite flow will be added when the invite path is ready.

-- --------------------------------------------------------------------
-- Shared helper: apply a standard workspace_id policy to a table
-- --------------------------------------------------------------------
-- The DO blocks below wire the same four-policy pattern onto every
-- workspace-scoped table. Keeping it declarative here beats hand-writing
-- 30+ near-identical policy blocks.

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
    'warranty_issues'
  ];
begin
  foreach target_table in array workspace_tables loop
    execute format('alter table %I enable row level security', target_table);

    execute format('drop policy if exists %I on %I',
      target_table || '_member_select', target_table);
    execute format(
      'create policy %I on %I for select using (public.auth_user_can_access_workspace(workspace_id))',
      target_table || '_member_select', target_table);

    execute format('drop policy if exists %I on %I',
      target_table || '_member_insert', target_table);
    execute format(
      'create policy %I on %I for insert with check (public.auth_user_can_access_workspace(workspace_id))',
      target_table || '_member_insert', target_table);

    execute format('drop policy if exists %I on %I',
      target_table || '_member_update', target_table);
    execute format(
      'create policy %I on %I for update using (public.auth_user_can_access_workspace(workspace_id)) with check (public.auth_user_can_access_workspace(workspace_id))',
      target_table || '_member_update', target_table);

    execute format('drop policy if exists %I on %I',
      target_table || '_member_delete', target_table);
    execute format(
      'create policy %I on %I for delete using (public.auth_user_can_access_workspace(workspace_id))',
      target_table || '_member_delete', target_table);
  end loop;
end
$$;
