-- Abzal Build — workspace membership + auth bridge
-- Links Supabase auth.users to workspaces so RLS has a basis for "can this
-- user see this workspace's rows?" without relying on app-level claims.

create table if not exists workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  auth_user_id uuid not null,
  role text not null default 'member',
  status text not null default 'active',
  invited_by uuid,
  invited_at timestamptz not null default now(),
  accepted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (workspace_id, auth_user_id)
);

-- Cache auth.uid() → workspace_id lookups inside SECURITY DEFINER functions
-- so RLS policies don't recurse through RLS on workspace_members itself.
create or replace function public.current_auth_user_workspace_ids()
returns setof uuid
language sql
stable
security definer
set search_path = public
as $$
  select workspace_id
  from workspace_members
  where auth_user_id = auth.uid()
    and status = 'active';
$$;

comment on function public.current_auth_user_workspace_ids() is
  'Returns the set of workspace ids the current auth.uid() is an active '
  'member of. Used by RLS policies to gate cross-workspace isolation.';

-- Convenience: check membership for a specific workspace.
create or replace function public.auth_user_can_access_workspace(ws_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from workspace_members
    where workspace_id = ws_id
      and auth_user_id = auth.uid()
      and status = 'active'
  );
$$;

comment on function public.auth_user_can_access_workspace(uuid) is
  'Membership gate for RLS policies. Returns true when the current '
  'auth.uid() is an active member of the given workspace.';
