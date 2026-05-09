-- Abzal Build — demo punch items + daily logs + documents
-- Idempotent. Rounds out the Maple Street Remodel demo project with
-- visible data on the punch list, daily log, and documents lanes.

do $$
declare
  ws_id constant uuid := '00000000-0000-0000-0000-0000000ab2a1';
  client_id constant uuid := '00000000-0000-0000-0000-00000000c101';
  project_id constant uuid := '00000000-0000-0000-0000-0000000001d1';
  punch_drywall constant uuid := '00000000-0000-0000-0000-000000000f01';
  punch_trim constant uuid := '00000000-0000-0000-0000-000000000f02';
  log_friday constant uuid := '00000000-0000-0000-0000-00000000a001';
  log_monday constant uuid := '00000000-0000-0000-0000-00000000a002';
  doc_permit constant uuid := '00000000-0000-0000-0000-00000000d301';
  doc_selections constant uuid := '00000000-0000-0000-0000-00000000d302';
  doc_rough_in_photos constant uuid := '00000000-0000-0000-0000-00000000d303';
begin
  insert into punch_items (
    id, workspace_id, project_id, title, area, responsible_trade,
    due_date, status, priority, notes
  )
  values
    (
      punch_drywall,
      ws_id,
      project_id,
      'Touch up drywall corner bead — living room',
      'Living Room',
      'Drywall',
      (now() + interval '18 days')::date,
      'Open',
      'Low',
      'Owner flagged a dent near the east corner during walk-through.'
    ),
    (
      punch_trim,
      ws_id,
      project_id,
      'Re-stain baseboard run where finish varies',
      'Hallway',
      'Finish Carpentry',
      (now() + interval '22 days')::date,
      'Open',
      'Medium',
      'Two boards appear lighter than the main run — match to sample 3B.'
    )
  on conflict (id) do nothing;

  insert into daily_logs (
    id, workspace_id, project_id, log_date, weather,
    crew_on_site, hours_worked, work_completed, blockers, deliveries,
    inspection_activity, client_conversations, safety_note,
    photo_count, linked_phase, linked_task
  )
  values
    (
      log_friday,
      ws_id,
      project_id,
      (now() - interval '3 days')::date,
      'Partly cloudy, 58°F',
      'Lead + 3 framers + 1 apprentice',
      36.0,
      'Exterior wall sheathing complete; started roof rafters.',
      '',
      'Window package delivered.',
      '',
      'Owner stopped by and reviewed window placement.',
      'Hard hats on site; harnesses in use on roof.',
      12,
      'Framing',
      'Schedule rough-in inspection with town inspector'
    ),
    (
      log_monday,
      ws_id,
      project_id,
      (now() - interval '1 days')::date,
      'Sunny, 62°F',
      'Lead + 4 framers',
      40.5,
      'Rafters set and sheathed. Roof paper dried in.',
      'Truss #4 was slightly bowed — lead swapped it before set.',
      '',
      '',
      'Confirmed paint-color sample C3 with owner.',
      'Clean site; no near-misses reported.',
      18,
      'Framing',
      'Order roof trusses + sheathing for delivery'
    )
  on conflict (id) do nothing;

  insert into documents (
    id, workspace_id, client_id, project_id, category, name,
    source_type, source_record_id, source_label,
    file_type, uploaded_by, uploaded_at,
    project_level_visible, visibility_draft, criticality,
    readiness_status, signed_flag, finance_sensitive, permit_sensitive,
    storage_bucket_key, storage_path, attachment_status
  )
  values
    (
      doc_permit,
      ws_id,
      client_id,
      project_id,
      'Permits',
      'Building permit SCH-2026-0142.pdf',
      'Permit',
      '00000000-0000-0000-0000-000000000c01',
      'Building Permit — Town of Schenectady',
      'document',
      'Office',
      (now() - interval '17 days'),
      true,
      'workspace',
      'critical',
      'ready',
      true,
      false,
      true,
      'project-files',
      'project-files/00000000-0000-0000-0000-0000000ab2a1/permits/building-permit-sch-2026-0142.pdf',
      'ready'
    ),
    (
      doc_selections,
      ws_id,
      client_id,
      project_id,
      'Selections',
      'Owner selections v3 — signed.pdf',
      'Selection',
      project_id::text,
      'Owner Selections v3',
      'document',
      'Office',
      (now() - interval '26 days'),
      true,
      'workspace',
      'reference',
      'ready',
      true,
      false,
      false,
      'client-files',
      'client-files/00000000-0000-0000-0000-0000000ab2a1/selections/owner-selections-v3-signed.pdf',
      'ready'
    ),
    (
      doc_rough_in_photos,
      ws_id,
      client_id,
      project_id,
      'Field Photos',
      'Framing — rough-in progress pack',
      'Daily Log',
      log_monday::text,
      'Framing Progress Pack',
      'photo',
      'Lead',
      (now() - interval '1 days'),
      false,
      'workspace',
      'reference',
      'ready',
      false,
      false,
      false,
      'field-photos',
      'field-photos/00000000-0000-0000-0000-0000000ab2a1/framing/rough-in-pack.zip',
      'ready'
    )
  on conflict (id) do nothing;
end
$$;
