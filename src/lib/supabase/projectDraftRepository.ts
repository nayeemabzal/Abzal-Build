import type {
  BuildListQuery,
  BuildPaginatedResult,
  BuildProjectAggregate,
} from '../data/backendTypes'
import type { ProjectRepository } from '../repositories/contracts'
import type {
  ChangeOrder,
  CloseoutPackage,
  DailyLog,
  DocumentRecord,
  Inspection,
  Phase,
  PermitRecord,
  ProjectAlert,
  ProjectFinance,
  ProjectFinancialMode,
  ProjectTask,
  ProjectType,
  PunchItem,
  ScheduleItem,
} from '../../data/types'
import type { BuildSupabaseDraftConfig } from './config'

// ------------------------------------------------------------------
// Scope
// ------------------------------------------------------------------
// Rewritten Supabase-backed `ProjectRepository`. The previous version of
// this file targeted a planned schema that never existed — columns like
// `projects.name`, `project_type_detail`, `financial_mode`,
// `percent_complete`, `permit_status`, and tables like
// `budget_line_items`, `project_team_assignments` were all assumed but
// were never created in the actual applied schema (see
// `supabase/migrations/20260422120003_clients_projects_core.sql` and
// `20260422120004_finance_documents_tasks.sql`).
//
// This version maps against what actually exists:
//   projects(id, workspace_id, client_id, project_number, display_name,
//            address, owner_type, project_type, status, current_phase,
//            health, start_date, target_completion_date,
//            next_milestone, next_milestone_date, created_at, updated_at)
//   clients(id, display_name) — for `clientName`
//   project_finance_snapshots(project_id, contract_value,
//            approved_change_order_value, pending_change_order_value,
//            billed_to_date, received_to_date, outstanding_receivables,
//            estimated_cost, actual_cost, committed_cost,
//            projected_gross_profit, reviewed_at)
//   project_phases(id, project_id, phase_name, status, start_date,
//                  target_date, completed_date, notes)
//
// Many fields that the app's `ProjectRecord` / `BuildProjectAggregate`
// types expect are not in the applied schema. Those get sensible empty
// or zero defaults so the type is satisfied. As the schema is extended,
// the mappers below can be enriched field-by-field.
//
// Read-only, anon-only via PostgREST. Same caveats as the workspace and
// clients repos: RLS blocks anon users who aren't in `workspace_members`.

interface SupabaseRestError {
  code?: string
  details?: string | null
  hint?: string | null
  message?: string
}

const DEFAULT_WORKSPACE_ID = '00000000-0000-0000-0000-0000000ab2a1'

interface ProjectsRow {
  id: string
  workspace_id: string
  client_id: string
  project_number: string
  display_name: string
  address: string
  owner_type: string | null
  project_type: string
  status: string
  current_phase: string | null
  health: string | null
  start_date: string | null
  target_completion_date: string | null
  next_milestone: string | null
  next_milestone_date: string | null
  created_at?: string
  updated_at?: string
}

interface ClientsMiniRow {
  id: string
  display_name: string
}

interface FinanceSnapshotRow {
  id: string
  workspace_id: string
  project_id: string
  contract_value: string | number | null
  approved_change_order_value: string | number | null
  pending_change_order_value: string | number | null
  billed_to_date: string | number | null
  received_to_date: string | number | null
  outstanding_receivables: string | number | null
  estimated_cost: string | number | null
  actual_cost: string | number | null
  committed_cost: string | number | null
  projected_gross_profit: string | number | null
  reviewed_at: string | null
}

interface ProjectPhaseRow {
  id: string
  workspace_id: string
  project_id: string
  phase_name: string
  status: string
  start_date: string | null
  target_date: string | null
  completed_date: string | null
  notes: string | null
}

interface TaskRow {
  id: string
  workspace_id: string
  project_id: string
  phase_name: string | null
  title: string
  assignee_name: string | null
  due_date: string | null
  priority: string | null
  status: string
  dependency_note: string | null
  blocked: boolean
}

interface PermitRow {
  id: string
  workspace_id: string
  project_id: string
  permit_type: string
  permit_number: string | null
  issued_by: string | null
  submission_date: string | null
  approval_date: string | null
  expiration_date: string | null
  status: string
}

interface InspectionRow {
  id: string
  workspace_id: string
  permit_id: string
  inspection_type: string
  requested_date: string | null
  scheduled_date: string | null
  result: string | null
  inspector_notes: string | null
}

interface ChangeOrderRow {
  id: string
  workspace_id: string
  project_id: string
  title: string
  description: string | null
  requested_by: string | null
  approval_status: string
  added_cost: string | number | null
  credit_amount: string | number | null
  time_extension_days: number | null
}

interface PunchItemRow {
  id: string
  workspace_id: string
  project_id: string
  title: string
  area: string | null
  responsible_trade: string | null
  due_date: string | null
  status: string
  priority: string | null
  notes: string | null
}

interface DailyLogRow {
  id: string
  workspace_id: string
  project_id: string
  log_date: string
  weather: string | null
  crew_on_site: string | null
  hours_worked: string | number | null
  work_completed: string | null
  blockers: string | null
  deliveries: string | null
  inspection_activity: string | null
  client_conversations: string | null
  safety_note: string | null
  photo_count: number | null
  linked_phase: string | null
  linked_task: string | null
}

interface DocumentRow {
  id: string
  workspace_id: string
  client_id: string | null
  project_id: string | null
  category: string
  name: string
  source_type: string
  source_label: string
  uploaded_by: string | null
  uploaded_at: string
  project_level_visible: boolean
}

interface ScheduleEventRow {
  id: string
  workspace_id: string
  project_id: string
  event_title: string
  event_type: string
  event_date: string
  scheduled_window: string | null
  event_status: string
  responsible_party: string | null
  notes: string | null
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
      `Supabase project draft reads are not configured: ${
        config.validation.missingKeys.join(', ') || 'env missing'
      }`,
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

async function fetchOptionalRows<T>(
  config: BuildSupabaseDraftConfig,
  table: string,
  query: Record<string, string>,
): Promise<T[]> {
  // If a related table is missing from the schema cache (e.g. during
  // early rollout), return [] instead of surfacing the error. Keeps
  // the projects listing usable even when aggregate tables are still
  // in motion.
  try {
    return await fetchRows<T>(config, table, query)
  } catch (error) {
    const message = error instanceof Error ? error.message : ''
    if (
      message.includes('PGRST205') ||
      message.includes('schema cache') ||
      message.includes('does not exist')
    ) {
      return []
    }
    throw error
  }
}

// ------------------------------------------------------------------
// Normalizers
// ------------------------------------------------------------------

function toNumber(value: string | number | null | undefined): number {
  if (typeof value === 'number') return value
  if (typeof value === 'string') {
    const parsed = Number(value)
    return Number.isFinite(parsed) ? parsed : 0
  }
  return 0
}

function normalizeProjectType(value: string | null | undefined): ProjectType {
  if (
    value === 'Flip' ||
    value === 'Remodel' ||
    value === 'Handyman' ||
    value === 'Spec Build' ||
    value === 'Rental Turn' ||
    value === 'Maintenance / Punch List' ||
    value === 'Other'
  ) {
    return value
  }
  return 'Other'
}

function normalizeFinancialMode(value: string | null | undefined): ProjectFinancialMode {
  if (
    value === 'Revenue Project' ||
    value === 'Budget-Only Project' ||
    value === 'Hybrid Project'
  ) {
    return value
  }
  return 'Revenue Project'
}

function normalizeOwnerType(
  value: string | null | undefined,
): BuildProjectAggregate['ownerType'] {
  if (
    value === 'homeowner' ||
    value === 'investor' ||
    value === 'owner-builder' ||
    value === 'commercial-owner'
  ) {
    return value
  }
  return 'homeowner'
}

function normalizeHealth(value: string | null | undefined): BuildProjectAggregate['health'] {
  if (value === 'Healthy' || value === 'Watch' || value === 'At Risk') {
    return value
  }
  return 'Healthy'
}

function normalizeTaskPriority(value: string | null | undefined): ProjectTask['priority'] {
  if (value === 'Low' || value === 'Medium' || value === 'High') {
    return value
  }
  return 'Medium'
}

function normalizeTaskStatus(value: string | null | undefined): ProjectTask['status'] {
  if (value === 'Open' || value === 'In Progress' || value === 'Blocked' || value === 'Done') {
    return value
  }
  return 'Open'
}

function mapTask(row: TaskRow): ProjectTask {
  return {
    id: row.id,
    title: row.title,
    phase: row.phase_name ?? '',
    assignee: row.assignee_name ?? '',
    dueDate: row.due_date ?? '',
    priority: normalizeTaskPriority(row.priority),
    status: normalizeTaskStatus(row.status),
    dependency: row.dependency_note ?? undefined,
    blocked: row.blocked,
  }
}

function mapInspection(row: InspectionRow): Inspection {
  return {
    id: row.id,
    inspectionType: row.inspection_type,
    requestedDate: row.requested_date ?? '',
    scheduledDate: row.scheduled_date ?? '',
    result: row.result ?? '',
    inspectorNotes: row.inspector_notes ?? '',
    // `inspection_corrections` + attachment tables exist but aren't
    // joined yet — empty defaults until those aggregates are wired.
    corrections: [],
    reinspectionDate: undefined,
    linkedUploads: [],
  }
}

function mapPermit(row: PermitRow, inspections: InspectionRow[]): PermitRecord {
  return {
    id: row.id,
    permitType: row.permit_type,
    permitNumber: row.permit_number ?? '',
    issuedBy: row.issued_by ?? '',
    submissionDate: row.submission_date ?? '',
    approvalDate: row.approval_date ?? undefined,
    expirationDate: row.expiration_date ?? '',
    status: row.status,
    inspections: inspections.map(mapInspection),
  }
}

function mapChangeOrder(row: ChangeOrderRow): ChangeOrder {
  return {
    id: row.id,
    requestedBy: row.requested_by ?? '',
    title: row.title,
    description: row.description ?? '',
    originalScopeReference: '', // not in applied schema
    addedCost: toNumber(row.added_cost),
    creditAmount: toNumber(row.credit_amount),
    timeExtensionDays: typeof row.time_extension_days === 'number' ? row.time_extension_days : 0,
    approvalStatus: row.approval_status,
    signedDoc: '', // not in applied schema; document join would fill this
    invoiceImpact: '', // not in applied schema
  }
}

function mapPunchItem(row: PunchItemRow): PunchItem {
  return {
    id: row.id,
    title: row.title,
    area: row.area ?? '',
    responsibleTrade: row.responsible_trade ?? '',
    dueDate: row.due_date ?? '',
    status: row.status,
    priority: row.priority ?? 'Medium',
    notes: row.notes ?? '',
    photo: '', // not in applied schema — document/attachment join needed
  }
}

function mapDailyLog(row: DailyLogRow): DailyLog {
  return {
    id: row.id,
    date: row.log_date,
    weather: row.weather ?? '',
    crewOnSite: row.crew_on_site ?? '',
    hoursWorked: toNumber(row.hours_worked),
    workCompleted: row.work_completed ?? '',
    blockers: row.blockers ?? '',
    inspectionActivity: row.inspection_activity ?? '',
    deliveries: row.deliveries ?? '',
    clientConversations: row.client_conversations ?? '',
    safetyNote: row.safety_note ?? '',
    photos: typeof row.photo_count === 'number' ? row.photo_count : 0,
    linkedPhase: row.linked_phase ?? '',
    linkedTask: row.linked_task ?? '',
  }
}

function normalizeDocumentSourceType(value: string): DocumentRecord['sourceType'] {
  if (
    value === 'Project' ||
    value === 'Phase' ||
    value === 'Inspection' ||
    value === 'Change Order' ||
    value === 'Punch Item' ||
    value === 'Selection' ||
    value === 'Closeout' ||
    value === 'Daily Log'
  ) {
    return value
  }
  return 'Project'
}

function mapDocument(row: DocumentRow): DocumentRecord {
  return {
    id: row.id,
    name: row.name,
    category: row.category,
    uploadedOn: row.uploaded_at,
    uploadedBy: row.uploaded_by ?? '',
    sourceType: normalizeDocumentSourceType(row.source_type),
    sourceLabel: row.source_label,
    projectLevelVisible: row.project_level_visible,
  }
}

function normalizeScheduleType(value: string): ScheduleItem['type'] {
  if (
    value === 'Milestone' ||
    value === 'Inspection' ||
    value === 'Delivery' ||
    value === 'Sub Visit' ||
    value === 'Deadline'
  ) {
    return value
  }
  return 'Milestone'
}

function mapScheduleEvent(row: ScheduleEventRow): ScheduleItem {
  return {
    id: row.id,
    title: row.event_title,
    type: normalizeScheduleType(row.event_type),
    date: row.event_date,
    window: row.scheduled_window ?? '',
    status: row.event_status,
    responsible: row.responsible_party ?? '',
    notes: row.notes ?? '',
  }
}

// ------------------------------------------------------------------
// Finance + phases + closeout mappers
// ------------------------------------------------------------------

function createEmptyFinance(): ProjectFinance {
  return {
    projectBudget: 0,
    budgetTarget: 0,
    contractValue: 0,
    approvedChangeOrderValue: 0,
    pendingChangeOrderValue: 0,
    billedToDate: 0,
    receivedToDate: 0,
    outstandingReceivables: 0,
    estimatedCost: 0,
    actualCost: 0,
    committedCost: 0,
    remainingBudget: 0,
    totalInvested: 0,
    projectedGrossProfit: 0,
    categories: [],
  }
}

function mapFinance(snapshot: FinanceSnapshotRow | undefined): ProjectFinance {
  if (!snapshot) return createEmptyFinance()
  const contractValue = toNumber(snapshot.contract_value)
  const actualCost = toNumber(snapshot.actual_cost)
  const committedCost = toNumber(snapshot.committed_cost)
  // Applied schema doesn't carry project_budget / budget_target /
  // remaining_budget / total_invested. Derive reasonable values from
  // what we have so downstream KPIs don't divide by zero.
  const budgetTarget = toNumber(snapshot.estimated_cost) || contractValue
  return {
    ...createEmptyFinance(),
    projectBudget: budgetTarget,
    budgetTarget,
    contractValue,
    approvedChangeOrderValue: toNumber(snapshot.approved_change_order_value),
    pendingChangeOrderValue: toNumber(snapshot.pending_change_order_value),
    billedToDate: toNumber(snapshot.billed_to_date),
    receivedToDate: toNumber(snapshot.received_to_date),
    outstandingReceivables: toNumber(snapshot.outstanding_receivables),
    estimatedCost: toNumber(snapshot.estimated_cost),
    actualCost,
    committedCost,
    remainingBudget: budgetTarget - Math.max(actualCost, committedCost),
    totalInvested: actualCost,
    projectedGrossProfit: toNumber(snapshot.projected_gross_profit),
    // categories stays [] — the `budget_line_items` table is not in
    // the applied schema yet.
  }
}

function mapPhase(row: ProjectPhaseRow): Phase {
  return {
    name: row.phase_name,
    status: row.status ?? 'Planned',
    startDate: row.start_date ?? '',
    targetDate: row.target_date ?? '',
    completedDate: row.completed_date ?? undefined,
    notes: row.notes ?? '',
    uploadCount: 0, // `project_phases` schema has no upload_count
    taskCount: 0, // nor task_count — defaulted until those columns exist
  }
}

function createDefaultCloseout(): CloseoutPackage {
  return {
    finalInvoice: 'Not started',
    finalPhotos: 'Not started',
    signedCompletion: 'Not started',
    warrantyDocs: 'Not started',
    manuals: 'Not started',
    productRegistrations: 'Not started',
    inspectionApprovals: 'Not started',
    lienWaivers: 'Not started',
    punchListComplete: 'Not started',
    warrantyItems: [],
  }
}

function buildAlerts(row: ProjectsRow, finance: ProjectFinance): ProjectAlert[] {
  const alerts: ProjectAlert[] = []
  if (finance.outstandingReceivables > 0) {
    alerts.push({ label: 'Receivable watch', tone: 'warning' })
  }
  if (finance.remainingBudget < 0) {
    alerts.push({ label: 'Over budget', tone: 'danger' })
  }
  if (normalizeHealth(row.health) === 'At Risk') {
    alerts.push({ label: 'At risk', tone: 'danger' })
  }
  return alerts
}

// ------------------------------------------------------------------
// Full aggregate mapper
// ------------------------------------------------------------------

function mapRowToAggregate(
  row: ProjectsRow,
  options: {
    clientName: string
    financeSnapshot?: FinanceSnapshotRow
    phases: ProjectPhaseRow[]
    tasks: TaskRow[]
    permits: PermitRow[]
    inspectionsByPermit: Map<string, InspectionRow[]>
    changeOrders: ChangeOrderRow[]
    punchItems: PunchItemRow[]
    logs: DailyLogRow[]
    documents: DocumentRow[]
    schedule: ScheduleEventRow[]
  },
): BuildProjectAggregate {
  const finance = mapFinance(options.financeSnapshot)
  const projectType = normalizeProjectType(row.project_type)
  return {
    // ProjectRecord fields
    id: row.id,
    name: row.display_name,
    clientId: row.client_id,
    clientName: options.clientName || 'Unlinked owner',
    address: row.address ?? '',
    projectType,
    projectTypeDetail: projectType, // schema has no detail column — mirror the type
    financialMode: normalizeFinancialMode(null), // schema has no financial_mode
    status: row.status ?? 'Planning',
    currentPhase: row.current_phase ?? 'Project setup',
    percentComplete: 0, // not in schema
    budgetUsedPercent: finance.budgetTarget
      ? Math.round((Math.max(finance.actualCost, finance.committedCost) / finance.budgetTarget) * 100)
      : 0,
    nextMilestone: row.next_milestone ?? 'Milestone pending',
    nextMilestoneDate: row.next_milestone_date ?? '',
    nextInspection: 'Inspection watch not staged', // not in schema
    nextInspectionDate: '', // not in schema
    permitStatus: 'Permit watch pending', // not in schema; permits live in a separate table
    health: normalizeHealth(row.health),
    alerts: buildAlerts(row, finance),
    siteLead: '', // not in schema
    description: '', // not in schema
    propertySummary: row.address ?? '', // fallback to address
    startDate: row.start_date ?? '',
    targetCompletionDate: row.target_completion_date ?? '',
    phases: options.phases.map(mapPhase),
    tasks: options.tasks.map(mapTask),
    finance,
    schedule: options.schedule.map(mapScheduleEvent),
    permits: options.permits.map((permit) =>
      mapPermit(permit, options.inspectionsByPermit.get(permit.id) ?? []),
    ),
    changeOrders: options.changeOrders.map(mapChangeOrder),
    punchItems: options.punchItems.map(mapPunchItem),
    logs: options.logs.map(mapDailyLog),
    documents: options.documents.map(mapDocument),
    selections: [],
    closeout: createDefaultCloseout(),
    team: [],
    assignedVendorIds: [],
    // BuildProjectAggregate extensions
    workspaceId: row.workspace_id,
    projectNumber: row.project_number,
    ownerType: normalizeOwnerType(row.owner_type),
    invoiceCount: 0,
    latestInvoiceNumber: null,
    latestInvoiceStatus: null,
  }
}

// ------------------------------------------------------------------
// Query helpers
// ------------------------------------------------------------------

const PROJECT_COLUMNS = [
  'id',
  'workspace_id',
  'client_id',
  'project_number',
  'display_name',
  'address',
  'owner_type',
  'project_type',
  'status',
  'current_phase',
  'health',
  'start_date',
  'target_completion_date',
  'next_milestone',
  'next_milestone_date',
  'created_at',
  'updated_at',
].join(',')

const FINANCE_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'contract_value',
  'approved_change_order_value',
  'pending_change_order_value',
  'billed_to_date',
  'received_to_date',
  'outstanding_receivables',
  'estimated_cost',
  'actual_cost',
  'committed_cost',
  'projected_gross_profit',
  'reviewed_at',
].join(',')

const PHASE_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'phase_name',
  'status',
  'start_date',
  'target_date',
  'completed_date',
  'notes',
].join(',')

const TASK_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'phase_name',
  'title',
  'assignee_name',
  'due_date',
  'priority',
  'status',
  'dependency_note',
  'blocked',
].join(',')

const PERMIT_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'permit_type',
  'permit_number',
  'issued_by',
  'submission_date',
  'approval_date',
  'expiration_date',
  'status',
].join(',')

const INSPECTION_COLUMNS = [
  'id',
  'workspace_id',
  'permit_id',
  'inspection_type',
  'requested_date',
  'scheduled_date',
  'result',
  'inspector_notes',
].join(',')

const CHANGE_ORDER_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'title',
  'description',
  'requested_by',
  'approval_status',
  'added_cost',
  'credit_amount',
  'time_extension_days',
].join(',')

const PUNCH_ITEM_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'title',
  'area',
  'responsible_trade',
  'due_date',
  'status',
  'priority',
  'notes',
].join(',')

const DAILY_LOG_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'log_date',
  'weather',
  'crew_on_site',
  'hours_worked',
  'work_completed',
  'blockers',
  'deliveries',
  'inspection_activity',
  'client_conversations',
  'safety_note',
  'photo_count',
  'linked_phase',
  'linked_task',
].join(',')

const DOCUMENT_COLUMNS = [
  'id',
  'workspace_id',
  'client_id',
  'project_id',
  'category',
  'name',
  'source_type',
  'source_label',
  'uploaded_by',
  'uploaded_at',
  'project_level_visible',
].join(',')

const SCHEDULE_EVENT_COLUMNS = [
  'id',
  'workspace_id',
  'project_id',
  'event_title',
  'event_type',
  'event_date',
  'scheduled_window',
  'event_status',
  'responsible_party',
  'notes',
].join(',')

async function hydrateProjects(
  config: BuildSupabaseDraftConfig,
  rows: ProjectsRow[],
): Promise<BuildProjectAggregate[]> {
  if (!rows.length) return []
  const projectIds = rows.map((row) => row.id)
  const clientIds = [...new Set(rows.map((row) => row.client_id).filter(Boolean))]

  const [
    financeSnapshots,
    phases,
    tasks,
    permits,
    changeOrders,
    punchItems,
    dailyLogs,
    documents,
    scheduleEvents,
    clientRows,
  ] = await Promise.all([
    fetchOptionalRows<FinanceSnapshotRow>(config, 'project_finance_snapshots', {
      select: FINANCE_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
    }),
    fetchOptionalRows<ProjectPhaseRow>(config, 'project_phases', {
      select: PHASE_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'target_date.asc.nullslast',
    }),
    fetchOptionalRows<TaskRow>(config, 'tasks', {
      select: TASK_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'due_date.asc.nullslast',
    }),
    fetchOptionalRows<PermitRow>(config, 'permits', {
      select: PERMIT_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'submission_date.asc.nullslast',
    }),
    fetchOptionalRows<ChangeOrderRow>(config, 'change_orders', {
      select: CHANGE_ORDER_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
    }),
    fetchOptionalRows<PunchItemRow>(config, 'punch_items', {
      select: PUNCH_ITEM_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'due_date.asc.nullslast',
    }),
    fetchOptionalRows<DailyLogRow>(config, 'daily_logs', {
      select: DAILY_LOG_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'log_date.desc.nullslast',
    }),
    fetchOptionalRows<DocumentRow>(config, 'documents', {
      select: DOCUMENT_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'uploaded_at.desc.nullslast',
    }),
    fetchOptionalRows<ScheduleEventRow>(config, 'schedule_events', {
      select: SCHEDULE_EVENT_COLUMNS,
      project_id: `in.(${projectIds.join(',')})`,
      order: 'event_date.asc.nullslast',
    }),
    clientIds.length
      ? fetchOptionalRows<ClientsMiniRow>(config, 'clients', {
          select: 'id,display_name',
          id: `in.(${clientIds.join(',')})`,
        })
      : Promise.resolve<ClientsMiniRow[]>([]),
  ])

  // Inspections are scoped by permit_id, not project_id. Fetch after the
  // permit list is known so we can filter by the real permit IDs.
  const permitIds = permits.map((permit) => permit.id)
  const inspections = permitIds.length
    ? await fetchOptionalRows<InspectionRow>(config, 'inspections', {
        select: INSPECTION_COLUMNS,
        permit_id: `in.(${permitIds.join(',')})`,
        order: 'scheduled_date.asc.nullslast',
      })
    : []

  const snapshotByProject = new Map<string, FinanceSnapshotRow>()
  financeSnapshots.forEach((snapshot) => {
    snapshotByProject.set(snapshot.project_id, snapshot)
  })

  const phasesByProject = new Map<string, ProjectPhaseRow[]>()
  phases.forEach((phase) => {
    const bucket = phasesByProject.get(phase.project_id) ?? []
    bucket.push(phase)
    phasesByProject.set(phase.project_id, bucket)
  })

  const tasksByProject = new Map<string, TaskRow[]>()
  tasks.forEach((task) => {
    const bucket = tasksByProject.get(task.project_id) ?? []
    bucket.push(task)
    tasksByProject.set(task.project_id, bucket)
  })

  const permitsByProject = new Map<string, PermitRow[]>()
  permits.forEach((permit) => {
    const bucket = permitsByProject.get(permit.project_id) ?? []
    bucket.push(permit)
    permitsByProject.set(permit.project_id, bucket)
  })

  const inspectionsByPermit = new Map<string, InspectionRow[]>()
  inspections.forEach((inspection) => {
    const bucket = inspectionsByPermit.get(inspection.permit_id) ?? []
    bucket.push(inspection)
    inspectionsByPermit.set(inspection.permit_id, bucket)
  })

  const changeOrdersByProject = new Map<string, ChangeOrderRow[]>()
  changeOrders.forEach((changeOrder) => {
    const bucket = changeOrdersByProject.get(changeOrder.project_id) ?? []
    bucket.push(changeOrder)
    changeOrdersByProject.set(changeOrder.project_id, bucket)
  })

  const punchByProject = new Map<string, PunchItemRow[]>()
  punchItems.forEach((item) => {
    const bucket = punchByProject.get(item.project_id) ?? []
    bucket.push(item)
    punchByProject.set(item.project_id, bucket)
  })

  const logsByProject = new Map<string, DailyLogRow[]>()
  dailyLogs.forEach((log) => {
    const bucket = logsByProject.get(log.project_id) ?? []
    bucket.push(log)
    logsByProject.set(log.project_id, bucket)
  })

  const documentsByProject = new Map<string, DocumentRow[]>()
  documents.forEach((doc) => {
    if (!doc.project_id) return
    const bucket = documentsByProject.get(doc.project_id) ?? []
    bucket.push(doc)
    documentsByProject.set(doc.project_id, bucket)
  })

  const scheduleByProject = new Map<string, ScheduleEventRow[]>()
  scheduleEvents.forEach((event) => {
    const bucket = scheduleByProject.get(event.project_id) ?? []
    bucket.push(event)
    scheduleByProject.set(event.project_id, bucket)
  })

  const clientNameById = new Map<string, string>()
  clientRows.forEach((client) => clientNameById.set(client.id, client.display_name))

  return rows.map((row) =>
    mapRowToAggregate(row, {
      clientName: clientNameById.get(row.client_id) ?? '',
      financeSnapshot: snapshotByProject.get(row.id),
      phases: phasesByProject.get(row.id) ?? [],
      tasks: tasksByProject.get(row.id) ?? [],
      permits: permitsByProject.get(row.id) ?? [],
      inspectionsByPermit,
      changeOrders: changeOrdersByProject.get(row.id) ?? [],
      punchItems: punchByProject.get(row.id) ?? [],
      logs: logsByProject.get(row.id) ?? [],
      documents: documentsByProject.get(row.id) ?? [],
      schedule: scheduleByProject.get(row.id) ?? [],
    }),
  )
}

function buildSearchValue(project: BuildProjectAggregate): string {
  return [
    project.name,
    project.clientName,
    project.address,
    project.currentPhase,
    project.projectType,
    project.projectNumber,
    project.status,
  ]
    .join(' ')
    .toLowerCase()
}

function matchesQuery(project: BuildProjectAggregate, query?: BuildListQuery): boolean {
  if (query?.projectId && project.id !== query.projectId) return false
  if (query?.clientId && project.clientId !== query.clientId) return false
  if (query?.statuses?.length && !query.statuses.includes(project.status)) return false
  const search = query?.search?.trim().toLowerCase()
  if (search && !buildSearchValue(project).includes(search)) return false
  return true
}

function paginate<T>(items: T[], limit?: number): BuildPaginatedResult<T> {
  const scoped = typeof limit === 'number' ? items.slice(0, limit) : items
  return {
    items: scoped,
    total: items.length,
    nextCursor: typeof limit === 'number' && items.length > limit ? String(limit) : null,
  }
}

// ------------------------------------------------------------------
// Projects repository (Supabase-backed)
// ------------------------------------------------------------------

export function createSupabaseDraftProjectRepository(
  config: BuildSupabaseDraftConfig,
): ProjectRepository {
  return {
    async listProjects(query?: BuildListQuery) {
      const params: Record<string, string> = {
        select: PROJECT_COLUMNS,
        workspace_id: `eq.${DEFAULT_WORKSPACE_ID}`,
        order: 'target_completion_date.asc.nullslast,display_name.asc',
      }
      if (query?.projectId) params.id = `eq.${query.projectId}`
      if (query?.clientId) params.client_id = `eq.${query.clientId}`

      const rows = await fetchRows<ProjectsRow>(config, 'projects', params)
      const aggregates = await hydrateProjects(config, rows)
      const filtered = aggregates.filter((project) => matchesQuery(project, query))
      return paginate(filtered, query?.limit)
    },

    async getProjectById(projectId: string) {
      const rows = await fetchRows<ProjectsRow>(config, 'projects', {
        select: PROJECT_COLUMNS,
        id: `eq.${projectId}`,
      })
      const [aggregate] = await hydrateProjects(config, rows)
      return aggregate ?? null
    },

    async createProject() {
      throw new Error(
        'Project creation is not supported in supabase-draft mode. Switch to the local mock provider to stage new project drafts.',
      )
    },
  }
}
