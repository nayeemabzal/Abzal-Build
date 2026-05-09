import type {
  BuildBillingSnapshot,
  BuildFeatureFlagRecord,
  BuildFeatureOverrideDraft,
  BuildRouteAccessDraft,
  BuildWorkspaceRecord,
  WorkspaceDefaultsRecord,
  BuildActivityEventRecord,
} from '../data/backendTypes'
import type { WorkspaceRepository } from '../repositories/contracts'
import type { BuildSupabaseDraftConfig } from './config'

// ------------------------------------------------------------------
// Scope
// ------------------------------------------------------------------
// This repository hits the live Build Supabase project (`gxdrmpcbgmsazierwutr`)
// for the small, read-only subset needed to hydrate the workspace shell
// (identity, feature flags, feature overrides, route access). It exists
// so `useFeatureGate(...)` can read the 25 seeded feature flags instead
// of the mock workspace defaults.
//
// Intentional simplifications:
//   * Uses bare `fetch` against the PostgREST REST API with the anon key,
//     matching the style of `projectDraftRepository.ts`. No extra deps.
//   * RLS is active on every table, so the anon user sees rows only if
//     their auth.uid() is in `workspace_members`. Until the first-user
//     bootstrap happens (see `supabase/migrations/README.md`), most
//     methods will return empty arrays. That's expected — the goal here
//     is readiness, not end-user functionality.
//   * Billing snapshot has no table in the applied schema, so
//     `getBillingSnapshot()` returns a hard-coded Starter/self-serve
//     default. Add a `billing_snapshots` table + migration when billing
//     state needs to be real.
//   * `workspace_defaults` is missing several fields the app's type
//     expects (estimate-related keys, finance presets, etc.). We fetch
//     the columns that exist and fill the rest with empty/default
//     values so callers still get a well-typed object.
//
// What this repository does NOT cover:
//   * Authentication — no sign-in flow wired here. Pair with a Supabase
//     auth client when that lands.
//   * Write operations — this is read-only by design.
//   * Projects, clients, finance, etc. — those stay on the mock
//     repositories until their own Supabase repos are written.

interface SupabaseRestError {
  code?: string
  details?: string | null
  hint?: string | null
  message?: string
}

// Default workspace ID matches the seed in migration 0009.
const DEFAULT_WORKSPACE_ID = '00000000-0000-0000-0000-0000000ab2a1'

// ------------------------------------------------------------------
// Row shapes (what PostgREST returns) — intentionally minimal, only the
// columns we need.
// ------------------------------------------------------------------

interface WorkspacesRow {
  id: string
  slug: string
  display_name: string
  legal_name: string
  trade: string
  status: string
  timezone: string
  currency_code: string
  created_at?: string
  updated_at?: string
}

interface WorkspaceDefaultsRow {
  id: string
  workspace_id: string
  phase_template_set: string
  budget_category_set: string[] | null
  document_category_set: string[] | null
  schedule_views: string[] | null
  client_tags: string[] | null
  communication_preset_keys: string[] | null
}

interface FeatureFlagRow {
  id: string
  workspace_id: string
  module_key: string
  enabled: boolean
  locked: boolean
  source: string
  note: string | null
}

interface FeatureOverrideRow {
  id: string
  workspace_id: string
  module_key: string
  label: string
  state: string
  audience: string
  preview_window: string | null
  note: string | null
  created_at?: string
  updated_at?: string
  created_by?: string | null
  updated_by?: string | null
}

interface RouteAccessRow {
  id: string
  workspace_id: string
  route: string
  module_key: string
  label: string
  minimum_role: string
  state: string
  note: string | null
  created_at?: string
  updated_at?: string
  created_by?: string | null
  updated_by?: string | null
}

interface ActivityEventRow {
  id: string
  workspace_id: string
  actor_user_account_id: string | null
  actor_name: string
  actor_role: string
  module_key: string
  category: string
  target_label: string
  summary: string
  detail: string
  severity: string
  visibility: string
  event_date: string
  created_at?: string
  updated_at?: string
}

// ------------------------------------------------------------------
// REST helpers
// ------------------------------------------------------------------

function createHeaders(config: BuildSupabaseDraftConfig): HeadersInit {
  return {
    apikey: config.env.anonKey ?? '',
    Authorization: `Bearer ${config.env.anonKey ?? ''}`,
    'Accept-Profile': config.env.schema,
  }
}

async function parseError(response: Response): Promise<SupabaseRestError> {
  try {
    return (await response.json()) as SupabaseRestError
  } catch {
    return { message: `${response.status} ${response.statusText}` }
  }
}

async function fetchRows<T>(
  config: BuildSupabaseDraftConfig,
  table: string,
  query: Record<string, string>,
): Promise<T[]> {
  if (!config.validation.isConfigured || !config.env.url) {
    throw new Error(
      `Supabase workspace draft reads are not configured: ${config.validation.missingKeys.join(', ') || 'env missing'}`,
    )
  }

  const url = new URL(`/rest/v1/${table}`, config.env.url)
  Object.entries(query).forEach(([key, value]) => url.searchParams.set(key, value))

  const response = await fetch(url.toString(), {
    headers: createHeaders(config),
    method: 'GET',
  })

  if (!response.ok) {
    const error = await parseError(response)
    throw new Error(
      `Supabase ${table} read failed (${response.status}): ${error.message ?? 'unknown error'}${
        error.code ? ` [${error.code}]` : ''
      }`,
    )
  }

  return (await response.json()) as T[]
}

// ------------------------------------------------------------------
// Row → typed record mappers
// ------------------------------------------------------------------

function mapWorkspace(row: WorkspacesRow): BuildWorkspaceRecord {
  return {
    id: row.id,
    slug: row.slug,
    displayName: row.display_name,
    legalName: row.legal_name,
    trade: (row.trade as BuildWorkspaceRecord['trade']) ?? 'general-contractor',
    status:
      row.status === 'local-draft' ||
      row.status === 'implementation' ||
      row.status === 'ready-for-backend'
        ? row.status
        : 'implementation',
    timezone: row.timezone,
    currency: 'USD', // schema stores currency_code; app only supports USD today
    activeProviderMode: 'supabase-draft', // we're reading from Supabase right now
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
    createdBy: null,
    updatedBy: null,
  }
}

function mapWorkspaceDefaults(row: WorkspaceDefaultsRow): WorkspaceDefaultsRecord {
  // The applied schema covers only a subset of the fields the app's type
  // expects. Fill missing fields with sensible empty defaults so callers
  // still get a well-typed record. Extend the schema (and this mapper)
  // when those fields become real.
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    phaseTemplateSet: row.phase_template_set,
    budgetCategorySet: row.budget_category_set ?? [],
    documentCategorySet: row.document_category_set ?? [],
    scheduleViews: row.schedule_views ?? [],
    clientTags: row.client_tags ?? [],
    communicationPresetKeys: row.communication_preset_keys ?? [],
    // Not present in the applied schema — default empty until extended.
    estimateTemplateSet: '',
    estimateMarkupProfileKeys: [],
    estimateDefaultAssumptions: [],
    estimateDefaultExclusions: [],
    estimateProposalTermKeys: [],
    estimateLaborRateDefaults: [],
    estimateGroupingModes: [],
    financePresetKeys: [],
    schedulePresetKeys: [],
    documentGovernanceKeys: [],
  }
}

function mapFeatureFlag(row: FeatureFlagRow): BuildFeatureFlagRecord {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    moduleKey: row.module_key as BuildFeatureFlagRecord['moduleKey'],
    enabled: row.enabled,
    locked: row.locked,
    source: row.source as BuildFeatureFlagRecord['source'],
    note: row.note ?? '',
  }
}

function mapFeatureOverride(row: FeatureOverrideRow): BuildFeatureOverrideDraft {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    moduleKey: row.module_key as BuildFeatureOverrideDraft['moduleKey'],
    label: row.label,
    state: row.state as BuildFeatureOverrideDraft['state'],
    audience: row.audience as BuildFeatureOverrideDraft['audience'],
    previewWindow: row.preview_window ?? undefined,
    note: row.note ?? '',
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
    createdBy: row.created_by ?? null,
    updatedBy: row.updated_by ?? null,
  }
}

function mapRouteAccess(row: RouteAccessRow): BuildRouteAccessDraft {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    route: row.route,
    moduleKey: row.module_key as BuildRouteAccessDraft['moduleKey'],
    label: row.label,
    minimumRole: row.minimum_role as BuildRouteAccessDraft['minimumRole'],
    state: row.state as BuildRouteAccessDraft['state'],
    note: row.note ?? '',
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
    createdBy: row.created_by ?? null,
    updatedBy: row.updated_by ?? null,
  }
}

function mapActivityEvent(row: ActivityEventRow): BuildActivityEventRecord {
  return {
    id: row.id,
    workspaceId: row.workspace_id,
    actorId: row.actor_user_account_id ?? null,
    actorName: row.actor_name,
    actorRole: row.actor_role as BuildActivityEventRecord['actorRole'],
    moduleKey: row.module_key as BuildActivityEventRecord['moduleKey'],
    category: row.category as BuildActivityEventRecord['category'],
    targetLabel: row.target_label,
    summary: row.summary,
    detail: row.detail,
    severity: row.severity as BuildActivityEventRecord['severity'],
    visibility: row.visibility as BuildActivityEventRecord['visibility'],
    eventDate: row.event_date,
    createdAt: row.created_at ?? new Date().toISOString(),
    updatedAt: row.updated_at ?? row.created_at ?? new Date().toISOString(),
  }
}

function defaultBillingSnapshot(workspaceId: string): BuildBillingSnapshot {
  const now = new Date().toISOString()
  return {
    id: '00000000-0000-0000-0000-0000000b111c',
    workspaceId,
    activePlanId: 'starter',
    status: 'active',
    interval: 'monthly',
    contactModel: 'self-serve',
    billableSeatCount: 0,
    seatAllowance: 3,
    storageUsedGb: 0,
    storageAllowanceGb: 25,
    nextInvoiceDate: undefined,
    trialEndsAt: undefined,
    selfServePlanChangeReady: true,
    portalReady: false,
    note: 'Default snapshot — no billing_snapshots table yet in the applied schema.',
    createdAt: now,
    updatedAt: now,
    createdBy: null,
    updatedBy: null,
  }
}

// ------------------------------------------------------------------
// Workspace repository (Supabase-backed)
// ------------------------------------------------------------------

export function createSupabaseDraftWorkspaceRepository(
  config: BuildSupabaseDraftConfig,
): WorkspaceRepository {
  return {
    async getWorkspace() {
      const rows = await fetchRows<WorkspacesRow>(config, 'workspaces', {
        select: 'id,slug,display_name,legal_name,trade,status,timezone,currency_code,created_at,updated_at',
        id: `eq.${DEFAULT_WORKSPACE_ID}`,
      })

      if (rows[0]) {
        return mapWorkspace(rows[0])
      }

      // RLS filtered us out (or the seed didn't land). Return a minimal
      // shell so the UI can still render a "locked" state instead of
      // erroring. The caller will see `supabase-draft` mode and can
      // surface a helpful message.
      const now = new Date().toISOString()
      return {
        id: DEFAULT_WORKSPACE_ID,
        slug: 'abzal-build',
        displayName: 'Abzal Build',
        legalName: 'Abzal Build',
        trade: 'general-contractor',
        status: 'implementation',
        timezone: 'America/New_York',
        currency: 'USD',
        activeProviderMode: 'supabase-draft',
        createdAt: now,
        updatedAt: now,
        createdBy: null,
        updatedBy: null,
      }
    },

    async getBillingSnapshot() {
      // No billing_snapshots table in the applied schema. See module
      // header — add a migration + real fetch when billing goes live.
      return defaultBillingSnapshot(DEFAULT_WORKSPACE_ID)
    },

    async getWorkspaceDefaults() {
      const rows = await fetchRows<WorkspaceDefaultsRow>(config, 'workspace_defaults', {
        select:
          'id,workspace_id,phase_template_set,budget_category_set,document_category_set,schedule_views,client_tags,communication_preset_keys',
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
      })

      if (rows[0]) {
        return mapWorkspaceDefaults(rows[0])
      }

      // Same fallback posture as `getWorkspace()`.
      return mapWorkspaceDefaults({
        id: '00000000-0000-0000-0000-0000000def01',
        workspace_id: DEFAULT_WORKSPACE_ID,
        phase_template_set: 'general-contractor-default',
        budget_category_set: [],
        document_category_set: [],
        schedule_views: [],
        client_tags: [],
        communication_preset_keys: [],
      })
    },

    async listFeatureFlags() {
      const rows = await fetchRows<FeatureFlagRow>(config, 'workspace_feature_flags', {
        select: 'id,workspace_id,module_key,enabled,locked,source,note',
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
      })
      return rows.map(mapFeatureFlag)
    },

    async listFeatureOverrides() {
      const rows = await fetchRows<FeatureOverrideRow>(config, 'workspace_feature_overrides', {
        select:
          'id,workspace_id,module_key,label,state,audience,preview_window,note,created_at,updated_at',
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
      })
      return rows.map(mapFeatureOverride)
    },

    async listRouteAccessDrafts() {
      const rows = await fetchRows<RouteAccessRow>(config, 'route_access_rules', {
        select:
          'id,workspace_id,route,module_key,label,minimum_role,state,note,created_at,updated_at',
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
      })
      return rows.map(mapRouteAccess)
    },

    async listActivityEvents() {
      const rows = await fetchRows<ActivityEventRow>(config, 'activity_events', {
        select:
          'id,workspace_id,actor_user_account_id,actor_name,actor_role,module_key,category,target_label,summary,detail,severity,visibility,event_date,created_at,updated_at',
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
        order: 'event_date.desc.nullslast',
      })
      return rows.map(mapActivityEvent)
    },
  }
}
