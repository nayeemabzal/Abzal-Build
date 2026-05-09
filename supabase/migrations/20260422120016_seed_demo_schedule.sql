-- Abzal Build — demo schedule events for the seed project
-- Idempotent. 3 events covering the next few weeks.

do $$
declare
  ws_id constant uuid := '00000000-0000-0000-0000-0000000ab2a1';
  project_id constant uuid := '00000000-0000-0000-0000-0000000001d1';
  event_inspection constant uuid := '00000000-0000-0000-0000-0000000e1001';
  event_delivery constant uuid := '00000000-0000-0000-0000-0000000e1002';
  event_milestone constant uuid := '00000000-0000-0000-0000-0000000e1003';
begin
  insert into schedule_events (
    id, workspace_id, project_id, event_title, event_type,
    event_date, scheduled_window, event_status, responsible_party,
    event_source, notes
  )
  values
    (
      event_inspection,
      ws_id,
      project_id,
      'Rough-in inspection with Town of Schenectady',
      'Inspection',
      (now() + interval '7 days')::date,
      '9:00 AM',
      'Scheduled',
      'Lead',
      'system',
      'Covers framing + electrical rough-in.'
    ),
    (
      event_delivery,
      ws_id,
      project_id,
      'Window package delivery (triple-pane upgrade)',
      'Delivery',
      (now() + interval '11 days')::date,
      '7:00 AM – 11:00 AM',
      'Scheduled',
      'Office',
      'system',
      'Supplier confirmed 10-window order plus two CO upgrades.'
    ),
    (
      event_milestone,
      ws_id,
      project_id,
      'Framing + rough-in complete milestone',
      'Milestone',
      (now() + interval '14 days')::date,
      'EOD',
      'On Track',
      'Lead',
      'system',
      'Unlocks drywall + MEP finish kickoff.'
    )
  on conflict (id) do nothing;
end
$$;
