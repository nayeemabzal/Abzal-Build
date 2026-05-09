# Abzal Build — Supabase Migrations

First live Build backend project. Do **not** reuse Volt / SparkTrack keys,
service accounts, or buckets. Build gets its own project.

## Target project

- Name: **Abzal Build**
- Project URL: `https://gxdrmpcbgmsazierwutr.supabase.co`
- Region: East US (Ohio) · `us-east-2`
- Tier: Pro (`t4g.micro`)
- Branch: `main` (production)

> **Do not apply these migrations to any other Supabase project.** They
> assume a fresh, Build-only database. Applying them to the Volt /
> SparkTrack project would create duplicate tables under the same names
> and collide with Volt's schema. Always verify the project header reads
> "Abzal Build" and the URL ref is `gxdrmpcbgmsazierwutr` before running
> anything.

## Migration ordering

Apply in filename order. Each filename is a Supabase-style ordered
timestamp, so the CLI (`supabase db push`) will run them sequentially.

| # | File | What it does |
|---|------|--------------|
| 1 | `20260422120001_workspace_core.sql` | Core workspace + feature flags + defaults + route access + activity events |
| 2 | `20260422120002_people_access.sql` | Employees, user accounts, access assignments, policies, comms templates/workflows |
| 3 | `20260422120003_clients_projects_core.sql` | Clients (+notes, approvals), projects, project phases |
| 4 | `20260422120004_finance_documents_tasks.sql` | Finance snapshots, invoices, payments, expenses, documents, tasks, report packs |
| 5 | `20260422120005_field_ops_and_closeout.sql` | Vendors, schedule, daily logs, permits/inspections, change orders, punch, closeout, warranty |
| 6 | `20260422120006_workspace_membership.sql` | `workspace_members` + `auth_user_can_access_workspace(ws_id)` helper |
| 7 | `20260422120007_rls_policies.sql` | Enable RLS + per-table member policies across all 40+ tables |
| 8 | `20260422120008_triggers_and_indexes.sql` | `updated_at` trigger + `workspace_id` / project / client indexes |
| 9 | `20260422120009_seed_default_workspace.sql` | Idempotent default workspace `abzal-build` + feature flag seed |
| 10 | `20260422120010_storage_buckets.sql` | Provisions 4 private storage buckets + workspace-gated RLS policies |
| 11 | *(advisor fixes migration — applied earlier via MCP)* | `fix_set_updated_at_search_path` + `advisor_fixes_initplan_and_fk_indexes` |
| 12 | `20260422120012_seed_demo_project.sql` | Idempotent demo seed: 1 client + 1 project + 1 finance snapshot + 3 phases. Lets `supabase-draft` provider mode show visible data. |
| 13 | `20260422120013_seed_demo_tasks_permit.sql` | Idempotent demo extension: 3 tasks on the demo project + 1 active building permit, so Tasks and Permits lanes show visible data. |
| 14 | `20260422120014_seed_demo_inspections_cos.sql` | Idempotent demo extension: 2 inspections on the building permit (1 approved footing, 1 scheduled rough-in) + 2 change orders (approved window upgrade, pending basement scope). |
| 15 | `20260422120015_seed_demo_punch_logs_docs.sql` | Idempotent demo extension: 2 punch items + 2 daily logs (76.5 hrs, 30 photos) + 3 documents (permit, signed selections, rough-in progress photo pack). |
| 16 | `20260422120016_seed_demo_schedule.sql` | Idempotent demo extension: 3 schedule events (rough-in inspection, triple-pane window delivery, framing-complete milestone). |

## Apply options

### Option A — Supabase CLI (recommended)

Requires the CLI and a local link to the project.

```bash
# 1. Install (if needed). macOS: brew install supabase/tap/supabase
supabase --version

# 2. Login once
supabase login

# 3. From the repo root (/Apps/Abzal_Build)
supabase link --project-ref gxdrmpcbgmsazierwutr
# Supabase will prompt for the DB password; you can set it in the dashboard
# under Project Settings → Database → "Database password".

# 4. Push migrations
supabase db push
```

The CLI runs any `supabase/migrations/*.sql` not yet tracked in the
`supabase_migrations.schema_migrations` table on the remote DB.

### Option B — Dashboard SQL Editor (no CLI needed)

Open the project dashboard → SQL Editor → New Query. Paste each file, in
order, and run. Order is load-bearing — policies reference the helper
function defined in `..._006_...`, so that file must be run before `..._007_...`.

### Option C — Via Supabase MCP (when connector is live)

If the Supabase MCP connector is connected and enabled in chat, I can run
each migration through the `apply_migration` tool and track the state.
Right now the connector reports `connected: false`; if you re-enable it,
just say "apply migrations via MCP" and I'll run them in order.

## Post-apply verification

After `supabase db push` finishes cleanly, run this in the SQL Editor to
confirm the default workspace landed:

```sql
select slug, display_name, status from workspaces;
-- expect: abzal-build · Abzal Build · implementation

select module_key, enabled, locked
from workspace_feature_flags
order by module_key;
-- expect 25 rows; Starter-tier modules enabled, rest locked
```

## First user → first admin

RLS is active. On a fresh project, every table is empty from the anon
user's perspective, because no one is a member of any workspace yet. To
give your own auth user access (once you've signed up through the app or
the dashboard):

> **Boundary check before you run this.** Confirm the project header in
> the dashboard reads **Abzal Build** and the URL ends in
> `gxdrmpcbgmsazierwutr.supabase.co`. Do **not** run this against the
> Volt / SparkTrack project. The `auth.users.id` you paste in must come
> from the Abzal Build project's auth system, not Volt's.

```sql
-- Replace with your real auth user id from the Abzal Build project's auth.users
insert into workspace_members (workspace_id, auth_user_id, role, status, accepted_at)
values (
  '00000000-0000-0000-0000-0000000ab2a1',
  '<your auth.users.id here>',
  'owner',
  'active',
  now()
)
on conflict (workspace_id, auth_user_id) do nothing;
```

Do that in the SQL Editor (which runs as `service_role`, bypassing RLS) or
through an admin script. Once that row exists, your user can read/write
every Build table for the default workspace.

## Draft retirement

`supabase/migrations_draft/` stays in the repo as historical reference.
It will **not** be executed — Supabase CLI ignores any folder that isn't
`supabase/migrations/`. Leave it until the real migrations are confirmed
running on the live project, then delete the `migrations_draft/` folder
in a follow-up cleanup pass.

## What this does NOT do

- No auth configuration — sign-in flows, email templates, and provider
  hookups are separate concerns. Configure those in the dashboard.
- No edge functions.
- No seed data beyond the default workspace and feature flags. Projects,
  clients, and finance records must come from real workspace use.
- No cross-workspace admin surface. `service_role` remains the back-door
  for maintenance until a real admin identity flow is designed.
