import type {
  BuildClientAggregate,
  BuildListQuery,
  BuildPaginatedResult,
} from '../data/backendTypes'
import type { ClientRepository } from '../repositories/contracts'
import type { BuildSupabaseDraftConfig } from './config'

// ------------------------------------------------------------------
// Scope
// ------------------------------------------------------------------
// Read-only Supabase `clients` repository for the Build draft provider.
// Hits the live Build project (`gxdrmpcbgmsazierwutr`) via bare fetch,
// same style as `workspaceDraftRepository.ts` and
// `projectDraftRepository.ts`. No new runtime dependency.
//
// What this pass covers (identity fields, directly mapped from the
// `clients` table):
//   id, workspaceId, name (← display_name), type (← client_type),
//   status, lifecycleStage, relationshipOwner (← ID placeholder),
//   email, phone, billingContact, preferredContactMethod,
//   propertyList (← jobsite_list), tags, communicationNotes,
//   lastTouchDate (← last_touch_at), nextFollowUpDate (← next_follow_up_at),
//   inactiveReason, archiveStatus (derived from status),
//   relationshipOwnerId (← relationship_owner_employee_id).
//
// What this pass DOES NOT cover (aggregate fields that need joins into
// other tables — returned as empty defaults so the type is satisfied):
//   projectIds         → needs `projects` filter on client_id
//   openApprovalCount  → needs `client_approvals` filter
//   notes              → needs `client_notes` table
//   approvals          → needs `client_approvals` table
//   documents          → needs `documents` filtered to client_id
//   recentActivity     → needs `activity_events` filter
//   lastTouchSummary, files, changeOrderApprovals, invoiceHistory → not
//                        in applied schema at all
//
// Callers see correct identity + empty aggregate lists. The UI will show
// "0 linked projects / 0 pending approvals" for every client until the
// aggregate queries are added. That's expected for a draft activation —
// next passes can enrich one field family at a time.
//
// RLS note: the applied schema enables RLS on `clients` with
// workspace-member gating. Until a user is in `workspace_members`, anon
// queries return empty arrays. Same caveat as the workspace repo.

interface SupabaseRestError {
  code?: string
  details?: string | null
  hint?: string | null
  message?: string
}

const DEFAULT_WORKSPACE_ID = '00000000-0000-0000-0000-0000000ab2a1'

interface ClientsRow {
  id: string
  workspace_id: string
  display_name: string
  client_type: string
  status: string
  lifecycle_stage: string
  relationship_owner_employee_id: string | null
  billing_contact: string | null
  email: string | null
  phone: string | null
  preferred_contact_method: string | null
  communication_notes: string | null
  last_touch_at: string | null
  next_follow_up_at: string | null
  inactive_reason: string | null
  tags: string[] | null
  jobsite_list: string[] | null
}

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
      `Supabase clients draft reads are not configured: ${config.validation.missingKeys.join(', ') || 'env missing'}`,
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
// Row → typed record mapping
// ------------------------------------------------------------------

function normalizeStatus(value: string): BuildClientAggregate['status'] {
  if (value === 'Active' || value === 'Watch' || value === 'Inactive') {
    return value
  }
  // Treat any other value as Active to avoid breaking filters.
  return 'Active'
}

function normalizeLifecycleStage(value: string): BuildClientAggregate['lifecycleStage'] {
  if (
    value === 'Active Build' ||
    value === 'Repeat Client' ||
    value === 'Investor Watch' ||
    value === 'Closeout Follow-Up' ||
    value === 'Inactive'
  ) {
    return value
  }
  return 'Active Build'
}

function normalizeContactMethod(
  value: string | null,
): BuildClientAggregate['preferredContactMethod'] {
  if (value === 'Email' || value === 'Phone' || value === 'Text') {
    return value
  }
  return 'Email'
}

function deriveArchiveStatus(status: string): BuildClientAggregate['archiveStatus'] {
  if (status === 'Inactive') {
    return 'inactive'
  }
  if (status === 'Watch') {
    return 'active'
  }
  return status === 'Active' ? 'active' : 'archived'
}

function mapRowToAggregate(row: ClientsRow): BuildClientAggregate {
  const status = normalizeStatus(row.status)
  return {
    // ClientRecord fields
    id: row.id,
    name: row.display_name,
    type: row.client_type,
    status,
    lifecycleStage: normalizeLifecycleStage(row.lifecycle_stage),
    relationshipOwner: row.relationship_owner_employee_id ?? '',
    email: row.email ?? '',
    phone: row.phone ?? '',
    billingContact: row.billing_contact ?? '',
    preferredContactMethod: normalizeContactMethod(row.preferred_contact_method),
    propertyList: row.jobsite_list ?? [],
    projectIds: [], // needs join into `projects` — draft default
    communicationNotes: row.communication_notes ?? '',
    lastTouchDate: row.last_touch_at ?? '',
    lastTouchSummary: '', // not in schema
    nextFollowUpDate: row.next_follow_up_at ?? undefined,
    inactiveReason: row.inactive_reason ?? undefined,
    openApprovalCount: 0, // needs join into `client_approvals`
    recentActivity: '', // needs join into `activity_events`
    tags: row.tags ?? [],
    notes: [], // needs join into `client_notes`
    approvals: [], // needs join into `client_approvals`
    documents: [], // needs join into `documents`
    files: [], // not in schema
    changeOrderApprovals: '', // not in schema
    invoiceHistory: '', // not in schema
    // BuildClientAggregate extension fields
    workspaceId: row.workspace_id,
    archiveStatus: deriveArchiveStatus(row.status),
    relationshipOwnerId: row.relationship_owner_employee_id,
  }
}

function buildSearchValue(client: BuildClientAggregate): string {
  return [
    client.name,
    client.type,
    client.email,
    client.phone,
    client.billingContact,
    client.communicationNotes,
    ...client.tags,
  ]
    .join(' ')
    .toLowerCase()
}

function matchesQuery(client: BuildClientAggregate, query?: BuildListQuery): boolean {
  if (query?.clientId && client.id !== query.clientId) {
    return false
  }
  if (query?.statuses?.length && !query.statuses.includes(client.status)) {
    return false
  }
  const search = query?.search?.trim().toLowerCase()
  if (search && !buildSearchValue(client).includes(search)) {
    return false
  }
  return true
}

function paginate<T>(items: T[], limit?: number): BuildPaginatedResult<T> {
  const scoped = typeof limit === 'number' ? items.slice(0, limit) : items
  return {
    items: scoped,
    total: items.length,
    nextCursor:
      typeof limit === 'number' && items.length > limit ? String(limit) : null,
  }
}

const BASE_COLUMNS = [
  'id',
  'workspace_id',
  'display_name',
  'client_type',
  'status',
  'lifecycle_stage',
  'relationship_owner_employee_id',
  'billing_contact',
  'email',
  'phone',
  'preferred_contact_method',
  'communication_notes',
  'last_touch_at',
  'next_follow_up_at',
  'inactive_reason',
  'tags',
  'jobsite_list',
].join(',')

// ------------------------------------------------------------------
// Clients repository (Supabase-backed)
// ------------------------------------------------------------------

export function createSupabaseDraftClientsRepository(
  config: BuildSupabaseDraftConfig,
): ClientRepository {
  return {
    async listClients(query?: BuildListQuery) {
      const params: Record<string, string> = {
        select: BASE_COLUMNS,
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
        order: 'display_name.asc',
      }
      if (query?.clientId) {
        params.id = `eq.${query.clientId}`
      }
      const rows = await fetchRows<ClientsRow>(config, 'clients', params)
      const items = rows.map(mapRowToAggregate).filter((client) => matchesQuery(client, query))
      return paginate(items, query?.limit)
    },

    async getClientById(clientId: string) {
      const rows = await fetchRows<ClientsRow>(config, 'clients', {
        select: BASE_COLUMNS,
        id: `eq.${clientId}`,
      })
      const row = rows[0]
      return row ? mapRowToAggregate(row) : null
    },
  }
}
