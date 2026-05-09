-- Abzal Build — demo inspections + change orders for the seed project
-- Idempotent. Adds 2 inspections on the Building Permit (one completed,
-- one scheduled) and 2 change orders (one approved, one pending) on the
-- Maple Street Remodel demo project.

do $$
declare
  ws_id constant uuid := '00000000-0000-0000-0000-0000000ab2a1';
  project_id constant uuid := '00000000-0000-0000-0000-0000000001d1';
  permit_building constant uuid := '00000000-0000-0000-0000-000000000c01';
  inspection_footing constant uuid := '00000000-0000-0000-0000-000000000d01';
  inspection_rough_in constant uuid := '00000000-0000-0000-0000-000000000d02';
  co_window_upgrade constant uuid := '00000000-0000-0000-0000-000000000e01';
  co_basement_scope constant uuid := '00000000-0000-0000-0000-000000000e02';
begin
  insert into inspections (
    id, workspace_id, permit_id, inspection_type,
    requested_date, scheduled_date, result, inspector_notes
  )
  values
    (
      inspection_footing,
      ws_id,
      permit_building,
      'Footing Inspection',
      (now() - interval '19 days')::date,
      (now() - interval '18 days')::date,
      'Approved',
      'Passed on first visit. Rebar spacing OK; epoxy tie-in clean.'
    ),
    (
      inspection_rough_in,
      ws_id,
      permit_building,
      'Rough-in Inspection',
      (now() - interval '2 days')::date,
      (now() + interval '7 days')::date,
      'Scheduled',
      'Framing + electrical rough-in review booked for 09:00.'
    )
  on conflict (id) do nothing;

  insert into change_orders (
    id, workspace_id, project_id, title, description, requested_by,
    approval_status, added_cost, credit_amount, time_extension_days
  )
  values
    (
      co_window_upgrade,
      ws_id,
      project_id,
      'Upgrade living room windows to triple-pane',
      'Owner elected triple-pane upgrade after the initial selections review.',
      'Owner',
      'Approved',
      6500.00,
      0.00,
      2
    ),
    (
      co_basement_scope,
      ws_id,
      project_id,
      'Add basement framing + egress window',
      'Owner asking to add finished basement scope with an egress window to be reviewed this week.',
      'Owner',
      'Pending',
      2200.00,
      0.00,
      0
    )
  on conflict (id) do nothing;
end
$$;
