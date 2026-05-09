-- Abzal Build — idempotent seed: one default workspace + feature flags
-- Safe to re-run. No data is overwritten; existing rows are preserved.
--
-- Intent: give the app something to hydrate against on first connect.
-- This migration is intentionally seed-light — no projects, clients, or
-- finance data. Those must come from real workspace use, not fabrication.

do $$
declare
  ws_id constant uuid := '00000000-0000-0000-0000-0000000ab2a1';
  module_keys text[] := array[
    'dashboard',
    'projects',
    'estimates',
    'labor',
    'field-capture',
    'rfis-submittals',
    'schedule',
    'documents',
    'finance',
    'project-outcomes',
    'communications',
    'chat',
    'clients',
    'vendors',
    'tasks',
    'daily-logs',
    'permits',
    'change-orders',
    'punch',
    'closeout',
    'workspace',
    'team',
    'settings',
    'activity',
    'admin'
  ];
  starter_modules constant text[] := array[
    'dashboard',
    'projects',
    'clients',
    'schedule',
    'documents',
    'finance',
    'tasks',
    'daily-logs',
    'permits',
    'punch',
    'closeout',
    'workspace',
    'team',
    'settings',
    'activity'
  ];
  mk text;
  flag_enabled boolean;
  flag_locked boolean;
  flag_note text;
begin
  -- Default workspace — idempotent insert.
  insert into workspaces (
    id, slug, display_name, legal_name, trade, status, timezone, currency_code
  )
  values (
    ws_id,
    'abzal-build',
    'Abzal Build',
    'Abzal Build (default)',
    'general-contractor',
    'implementation',
    'America/New_York',
    'USD'
  )
  on conflict (id) do nothing;

  -- Default workspace_defaults row.
  insert into workspace_defaults (
    id, workspace_id, phase_template_set,
    budget_category_set, document_category_set, schedule_views,
    client_tags, communication_preset_keys
  )
  values (
    '00000000-0000-0000-0000-0000000def01',
    ws_id,
    'general-contractor-default',
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb,
    '[]'::jsonb
  )
  on conflict (id) do nothing;

  -- Feature flags: enable the Starter-tier module set; leave the rest as
  -- enabled=false + locked=true so the FeatureGatePanel can surface an
  -- upgrade path. (These values are seed defaults; Admin can adjust.)
  foreach mk in array module_keys loop
    if mk = any (starter_modules) then
      flag_enabled := true;
      flag_locked := false;
      flag_note := 'Enabled on Starter tier by default seed.';
    else
      flag_enabled := false;
      flag_locked := true;
      flag_note := 'Locked by default seed — upgrade tier to unlock.';
    end if;

    insert into workspace_feature_flags (
      id, workspace_id, module_key, enabled, locked, source, note
    )
    values (
      gen_random_uuid(),
      ws_id,
      mk,
      flag_enabled,
      flag_locked,
      'workspace-default',
      flag_note
    )
    on conflict (workspace_id, module_key) do nothing;
  end loop;
end
$$;
