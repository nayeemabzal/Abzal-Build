-- Abzal Build — idempotent demo-project seed
-- Safe to re-run. Gives the default `abzal-build` workspace one client
-- and one project with a finance snapshot and a handful of phases so
-- that flipping `VITE_BUILD_DATA_PROVIDER=supabase-draft` shows visible
-- data instead of an empty list.
--
-- All inserts use stable UUIDs + `on conflict do nothing` so the seed
-- is idempotent. If you want to iterate on demo content, update the
-- rows in place via the SQL editor rather than rewriting this migration.

do $$
declare
  ws_id constant uuid := '00000000-0000-0000-0000-0000000ab2a1';
  client_id constant uuid := '00000000-0000-0000-0000-00000000c101';
  project_id constant uuid := '00000000-0000-0000-0000-0000000001d1';
  finance_id constant uuid := '00000000-0000-0000-0000-0000000fe001';
  phase_precon constant uuid := '00000000-0000-0000-0000-000000000a01';
  phase_framing constant uuid := '00000000-0000-0000-0000-000000000a02';
  phase_finish constant uuid := '00000000-0000-0000-0000-000000000a03';
begin
  -- Demo client: a repeat residential remodel customer.
  insert into clients (
    id, workspace_id, display_name, client_type, status, lifecycle_stage,
    billing_contact, email, phone, preferred_contact_method,
    communication_notes, last_touch_at, next_follow_up_at, tags,
    jobsite_list
  )
  values (
    client_id,
    ws_id,
    'Acme Builders LLC',
    'Residential',
    'Active',
    'Active Build',
    'Pat Morales',
    'pat@acmebuilders.example',
    '+1-555-0142',
    'Email',
    'Repeat client — prefers email updates, copies spouse on billing.',
    now() - interval '4 days',
    now() + interval '3 days',
    '["repeat-client","residential","referral-source"]'::jsonb,
    '["214 Maple St","98 Cedar Ln"]'::jsonb
  )
  on conflict (id) do nothing;

  -- Demo project: a mid-sized residential remodel. Uses only columns
  -- that exist in the applied schema; extra app-type fields fall back
  -- to mapper defaults.
  insert into projects (
    id, workspace_id, client_id, project_number, display_name, address,
    owner_type, project_type, status, current_phase, health,
    start_date, target_completion_date, next_milestone, next_milestone_date
  )
  values (
    project_id,
    ws_id,
    client_id,
    'BLD-0001',
    'Maple Street Remodel',
    '214 Maple Street, Schenectady, NY 12309',
    'homeowner',
    'Remodel',
    'Active',
    'Framing',
    'Healthy',
    (now() - interval '28 days')::date,
    (now() + interval '62 days')::date,
    'Rough-in inspection',
    (now() + interval '9 days')::date
  )
  on conflict (id) do nothing;

  -- Finance snapshot: picks numbers that produce a plausible budget-used
  -- percent (~35%) and a slightly positive projected gross profit.
  insert into project_finance_snapshots (
    id, workspace_id, project_id,
    contract_value, approved_change_order_value, pending_change_order_value,
    billed_to_date, received_to_date, outstanding_receivables,
    estimated_cost, actual_cost, committed_cost,
    projected_gross_profit, reviewed_at
  )
  values (
    finance_id,
    ws_id,
    project_id,
    185000.00, 6500.00, 2200.00,
    62000.00, 58500.00, 3500.00,
    142000.00, 48750.00, 12300.00,
    43300.00,
    now() - interval '2 days'
  )
  on conflict (id) do nothing;

  -- Phases: three visible stages with representative dates + notes.
  insert into project_phases (
    id, workspace_id, project_id, phase_name, status,
    start_date, target_date, completed_date, notes
  )
  values
    (
      phase_precon,
      ws_id,
      project_id,
      'Pre-construction',
      'Completed',
      (now() - interval '35 days')::date,
      (now() - interval '25 days')::date,
      (now() - interval '24 days')::date,
      'Plans finalized, permit submitted, selections confirmed with owner.'
    ),
    (
      phase_framing,
      ws_id,
      project_id,
      'Framing',
      'In Progress',
      (now() - interval '20 days')::date,
      (now() + interval '6 days')::date,
      null,
      'Exterior walls up; roof rafters staged for next week.'
    ),
    (
      phase_finish,
      ws_id,
      project_id,
      'Finish',
      'Planned',
      (now() + interval '25 days')::date,
      (now() + interval '60 days')::date,
      null,
      'Trim + paint + fixtures scheduled once inspections clear.'
    )
  on conflict (id) do nothing;
end
$$;
