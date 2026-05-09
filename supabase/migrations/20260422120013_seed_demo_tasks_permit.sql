-- Abzal Build — demo tasks + permit for the seeded project
-- Idempotent. Adds 3 tasks (one per phase) and 1 active permit to the
-- Maple Street Remodel demo project so the Project Detail tasks lane
-- and permits lane show visible data under supabase-draft mode.

do $$
declare
  ws_id constant uuid := '00000000-0000-0000-0000-0000000ab2a1';
  project_id constant uuid := '00000000-0000-0000-0000-0000000001d1';
  task_rough constant uuid := '00000000-0000-0000-0000-000000000b01';
  task_frame constant uuid := '00000000-0000-0000-0000-000000000b02';
  task_trim constant uuid := '00000000-0000-0000-0000-000000000b03';
  permit_building constant uuid := '00000000-0000-0000-0000-000000000c01';
begin
  insert into tasks (
    id, workspace_id, project_id, phase_name, title, assignee_name,
    due_date, priority, status, dependency_note, blocked
  )
  values
    (
      task_rough,
      ws_id,
      project_id,
      'Framing',
      'Schedule rough-in inspection with town inspector',
      'Pat Morales',
      (now() + interval '7 days')::date,
      'High',
      'In Progress',
      'Needs permit window confirmation',
      false
    ),
    (
      task_frame,
      ws_id,
      project_id,
      'Framing',
      'Order roof trusses + sheathing for delivery',
      'Crew Lead',
      (now() + interval '3 days')::date,
      'High',
      'Open',
      null,
      false
    ),
    (
      task_trim,
      ws_id,
      project_id,
      'Finish',
      'Confirm owner selections for trim + paint colors',
      'Office',
      (now() + interval '20 days')::date,
      'Medium',
      'Open',
      'Blocked on owner approval',
      true
    )
  on conflict (id) do nothing;

  insert into permits (
    id, workspace_id, project_id, permit_type, permit_number,
    issued_by, submission_date, approval_date, expiration_date, status
  )
  values (
    permit_building,
    ws_id,
    project_id,
    'Building Permit',
    'SCH-2026-0142',
    'Town of Schenectady',
    (now() - interval '22 days')::date,
    (now() - interval '17 days')::date,
    (now() + interval '180 days')::date,
    'Active'
  )
  on conflict (id) do nothing;
end
$$;
