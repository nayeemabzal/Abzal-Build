-- Abzal Build — storage buckets
-- Provisions the four buckets the app references by key. Idempotent: safe
-- to re-run. Policies mirror the table RLS pattern: authenticated members
-- of a workspace can read/write files whose path begins with that
-- workspace id. Anon gets nothing. service_role bypasses as usual.
--
-- Bucket-name convention: same as default env values in
-- `src/lib/supabase/env.ts`. Keep them in sync.
--
-- Path convention the app should use when uploading:
--   <bucket>/<workspace_id>/<rest-of-path>
-- RLS enforces the `<workspace_id>` prefix via storage.foldername().

-- --------------------------------------------------------------------
-- 1. Create (or confirm) the four buckets — private by default
-- --------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('client-files',   'client-files',   false),
  ('project-files',  'project-files',  false),
  ('field-photos',   'field-photos',   false),
  ('closeout-files', 'closeout-files', false)
on conflict (id) do nothing;

-- --------------------------------------------------------------------
-- 2. RLS policies on storage.objects for each bucket
--    Path shape: <workspace_id>/<anything>
--    storage.foldername(name) returns text[] split on '/';
--    index 1 is the first segment (workspace id).
-- --------------------------------------------------------------------
do $$
declare
  bucket_id text;
  bucket_ids text[] := array[
    'client-files',
    'project-files',
    'field-photos',
    'closeout-files'
  ];
  policy_prefix text;
begin
  foreach bucket_id in array bucket_ids loop
    policy_prefix := 'build_' || replace(bucket_id, '-', '_');

    -- SELECT: members of the workspace indicated by the first path segment
    execute format('drop policy if exists %I on storage.objects', policy_prefix || '_select');
    execute format($f$
      create policy %I on storage.objects
        for select
        using (
          bucket_id = %L
          and public.auth_user_can_access_workspace(
                (storage.foldername(name))[1]::uuid
              )
        )
    $f$, policy_prefix || '_select', bucket_id);

    -- INSERT
    execute format('drop policy if exists %I on storage.objects', policy_prefix || '_insert');
    execute format($f$
      create policy %I on storage.objects
        for insert
        with check (
          bucket_id = %L
          and public.auth_user_can_access_workspace(
                (storage.foldername(name))[1]::uuid
              )
        )
    $f$, policy_prefix || '_insert', bucket_id);

    -- UPDATE
    execute format('drop policy if exists %I on storage.objects', policy_prefix || '_update');
    execute format($f$
      create policy %I on storage.objects
        for update
        using (
          bucket_id = %L
          and public.auth_user_can_access_workspace(
                (storage.foldername(name))[1]::uuid
              )
        )
        with check (
          bucket_id = %L
          and public.auth_user_can_access_workspace(
                (storage.foldername(name))[1]::uuid
              )
        )
    $f$, policy_prefix || '_update', bucket_id, bucket_id);

    -- DELETE
    execute format('drop policy if exists %I on storage.objects', policy_prefix || '_delete');
    execute format($f$
      create policy %I on storage.objects
        for delete
        using (
          bucket_id = %L
          and public.auth_user_can_access_workspace(
                (storage.foldername(name))[1]::uuid
              )
        )
    $f$, policy_prefix || '_delete', bucket_id);
  end loop;
end
$$;
