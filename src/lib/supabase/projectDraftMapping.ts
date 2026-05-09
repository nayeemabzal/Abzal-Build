import type { BuildProjectAggregate } from '../data/backendTypes'
import type {
  CloseoutPackage,
  Phase,
  ProjectAlert,
  ProjectFinance,
  ProjectFinancialMode,
  ProjectType,
  TeamContact,
} from '../../data/types'

export interface BuildSupabaseDraftProjectClientRow {
  id: string
  name: string
}

export interface BuildSupabaseDraftBudgetLineItemRow {
  id?: string
  project_id?: string | null
  category_label: string
  estimated_amount?: number | null
  committed_amount?: number | null
  actual_amount?: number | null
}

export interface BuildSupabaseDraftProjectFinanceSnapshotRow {
  id?: string
  project_id?: string | null
  project_budget?: number | null
  budget_target?: number | null
  contract_value?: number | null
  approved_change_order_value?: number | null
  pending_change_order_value?: number | null
  billed_to_date?: number | null
  received_to_date?: number | null
  outstanding_receivables?: number | null
  estimated_cost?: number | null
  actual_cost?: number | null
  committed_cost?: number | null
  remaining_budget?: number | null
  total_invested?: number | null
  purchase_price?: number | null
  holding_cost_budget?: number | null
  holding_cost_actual?: number | null
  estimated_sale_price?: number | null
  projected_net_profit?: number | null
  projected_gross_profit?: number | null
}

export interface BuildSupabaseDraftProjectPhaseRow {
  id?: string
  project_id?: string | null
  phase_name: string
  status?: string | null
  start_date?: string | null
  target_date?: string | null
  completed_date?: string | null
  notes?: string | null
  upload_count?: number | null
  task_count?: number | null
}

export interface BuildSupabaseDraftProjectTeamAssignmentRow {
  id?: string
  project_id?: string | null
  contact_name: string
  role_label: string
  company_name?: string | null
  phone?: string | null
  assignment_type?: 'internal' | 'vendor' | null
  vendor_id?: string | null
}

export interface BuildSupabaseDraftProjectRow {
  id: string
  workspace_id: string
  client_id: string
  project_number?: string | null
  name: string
  address?: string | null
  project_type?: string | null
  project_type_detail?: string | null
  financial_mode?: string | null
  owner_type?: BuildProjectAggregate['ownerType'] | null
  status?: string | null
  current_phase?: string | null
  percent_complete?: number | null
  budget_used_percent?: number | null
  next_milestone?: string | null
  next_milestone_date?: string | null
  next_inspection?: string | null
  next_inspection_date?: string | null
  permit_status?: string | null
  health?: BuildProjectAggregate['health'] | null
  site_lead?: string | null
  description?: string | null
  property_summary?: string | null
  start_date?: string | null
  target_completion_date?: string | null
  clients?: BuildSupabaseDraftProjectClientRow | null
  project_finance_snapshots?: BuildSupabaseDraftProjectFinanceSnapshotRow[] | null
  budget_line_items?: BuildSupabaseDraftBudgetLineItemRow[] | null
  project_phases?: BuildSupabaseDraftProjectPhaseRow[] | null
  project_team_assignments?: BuildSupabaseDraftProjectTeamAssignmentRow[] | null
}

export type BuildSupabaseDraftProjectDetailRow = BuildSupabaseDraftProjectRow

function toNumber(value: number | null | undefined) {
  return typeof value === 'number' ? value : 0
}

function normalizeProjectType(value?: string | null): ProjectType {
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

function normalizeFinancialMode(value?: string | null): ProjectFinancialMode {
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
  value?: BuildProjectAggregate['ownerType'] | null,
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

function normalizeHealth(
  value?: BuildProjectAggregate['health'] | null,
): BuildProjectAggregate['health'] {
  if (value === 'Healthy' || value === 'Watch' || value === 'At Risk') {
    return value
  }

  return 'Healthy'
}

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

function mapBudgetCategories(
  rows: BuildSupabaseDraftBudgetLineItemRow[] | null | undefined,
) {
  return (rows ?? []).map((row) => ({
    label: row.category_label,
    estimated: toNumber(row.estimated_amount),
    committed: toNumber(row.committed_amount),
    actual: toNumber(row.actual_amount),
  }))
}

function mapProjectFinance(
  snapshot: BuildSupabaseDraftProjectFinanceSnapshotRow | undefined,
  budgetLineItems: BuildSupabaseDraftBudgetLineItemRow[] | null | undefined,
): ProjectFinance {
  const categories = mapBudgetCategories(budgetLineItems)
  const projectBudget = toNumber(snapshot?.project_budget)
  const budgetTarget =
    toNumber(snapshot?.budget_target) || projectBudget
  const actualCost = toNumber(snapshot?.actual_cost)
  const committedCost = toNumber(snapshot?.committed_cost)
  const remainingBudget =
    typeof snapshot?.remaining_budget === 'number'
      ? snapshot.remaining_budget
      : budgetTarget - Math.max(actualCost, committedCost)

  return {
    ...createEmptyFinance(),
    projectBudget,
    budgetTarget,
    contractValue: toNumber(snapshot?.contract_value),
    approvedChangeOrderValue: toNumber(snapshot?.approved_change_order_value),
    pendingChangeOrderValue: toNumber(snapshot?.pending_change_order_value),
    billedToDate: toNumber(snapshot?.billed_to_date),
    receivedToDate: toNumber(snapshot?.received_to_date),
    outstandingReceivables: toNumber(snapshot?.outstanding_receivables),
    estimatedCost: toNumber(snapshot?.estimated_cost),
    actualCost,
    committedCost,
    remainingBudget,
    totalInvested:
      toNumber(snapshot?.total_invested) || actualCost,
    purchasePrice:
      typeof snapshot?.purchase_price === 'number'
        ? snapshot.purchase_price
        : undefined,
    holdingCostBudget:
      typeof snapshot?.holding_cost_budget === 'number'
        ? snapshot.holding_cost_budget
        : undefined,
    holdingCostActual:
      typeof snapshot?.holding_cost_actual === 'number'
        ? snapshot.holding_cost_actual
        : undefined,
    estimatedSalePrice:
      typeof snapshot?.estimated_sale_price === 'number'
        ? snapshot.estimated_sale_price
        : undefined,
    projectedNetProfit:
      typeof snapshot?.projected_net_profit === 'number'
        ? snapshot.projected_net_profit
        : undefined,
    projectedGrossProfit: toNumber(snapshot?.projected_gross_profit),
    categories,
  }
}

function mapProjectPhases(
  rows: BuildSupabaseDraftProjectPhaseRow[] | null | undefined,
): Phase[] {
  return (rows ?? []).map((row) => ({
    name: row.phase_name,
    status: row.status ?? 'Planned',
    startDate: row.start_date ?? '',
    targetDate: row.target_date ?? '',
    completedDate: row.completed_date ?? undefined,
    notes: row.notes ?? '',
    uploadCount: toNumber(row.upload_count),
    taskCount: toNumber(row.task_count),
  }))
}

function mapProjectTeam(
  rows: BuildSupabaseDraftProjectTeamAssignmentRow[] | null | undefined,
) {
  const assignments = rows ?? []
  const team: TeamContact[] = assignments.map((row) => ({
    name: row.contact_name,
    role: row.role_label,
    company: row.company_name ?? 'Abzal Build',
    phone: row.phone ?? '',
  }))
  const assignedVendorIds = assignments
    .filter((row) => row.assignment_type === 'vendor' && Boolean(row.vendor_id))
    .map((row) => row.vendor_id as string)

  return {
    team,
    assignedVendorIds,
  }
}

function buildProjectAlerts(
  row: BuildSupabaseDraftProjectRow,
  finance: ProjectFinance,
): ProjectAlert[] {
  const alerts: ProjectAlert[] = []

  if (row.permit_status === 'Inspection pending') {
    alerts.push({ label: 'Inspection due', tone: 'warning' })
  }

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

export function mapSupabaseDraftProjectRowToAggregate(
  row: BuildSupabaseDraftProjectDetailRow,
): BuildProjectAggregate {
  const financialMode = normalizeFinancialMode(row.financial_mode)
  const finance = mapProjectFinance(
    row.project_finance_snapshots?.[0],
    row.budget_line_items,
  )
  const { team, assignedVendorIds } = mapProjectTeam(row.project_team_assignments)
  const projectType = normalizeProjectType(row.project_type)
  const projectedRoi =
    finance.totalInvested > 0 && typeof finance.projectedNetProfit === 'number'
      ? finance.projectedNetProfit / finance.totalInvested
      : 0

  return {
    id: row.id,
    workspaceId: row.workspace_id,
    projectNumber:
      row.project_number ?? `BLD-${row.id.slice(0, 6).toUpperCase()}`,
    ownerType: normalizeOwnerType(row.owner_type),
    name: row.name,
    clientId: row.client_id,
    clientName: row.clients?.name ?? 'Unlinked owner',
    clientPhone: undefined,
    clientEmail: undefined,
    clientPreferredContactMethod: undefined,
    address: row.address ?? '',
    projectType,
    projectTypeDetail: row.project_type_detail ?? projectType,
    financialMode,
    status: row.status ?? 'Planning',
    currentPhase: row.current_phase ?? 'Project setup',
    percentComplete: toNumber(row.percent_complete),
    budgetUsedPercent: toNumber(row.budget_used_percent),
    nextMilestone: row.next_milestone ?? 'Milestone pending live sync',
    nextMilestoneDate: row.next_milestone_date ?? '',
    nextInspection: row.next_inspection ?? 'Inspection watch not staged',
    nextInspectionDate: row.next_inspection_date ?? '',
    permitStatus: row.permit_status ?? 'Permit watch pending',
    health: normalizeHealth(row.health),
    alerts: buildProjectAlerts(row, finance),
    siteLead: row.site_lead ?? 'Unassigned',
    description: row.description ?? '',
    propertySummary: row.property_summary ?? row.address ?? '',
    startDate: row.start_date ?? '',
    targetCompletionDate: row.target_completion_date ?? '',
    phases: mapProjectPhases(row.project_phases),
    tasks: [],
    finance,
    schedule: [],
    permits: [],
    changeOrders: [],
    punchItems: [],
    logs: [],
    documents: [],
    invoiceCount: 0,
    latestInvoiceNumber: null,
    latestInvoiceStatus: null,
    selections: [],
    closeout: createDefaultCloseout(),
    team,
    assignedVendorIds,
    flipperMode:
      financialMode === 'Budget-Only Project' || projectType === 'Flip'
        ? {
            acquisitionCost: finance.purchasePrice ?? 0,
            rehabBudget: finance.budgetTarget,
            carryingCost: finance.holdingCostBudget ?? 0,
            totalInvested: finance.totalInvested,
            resaleTarget: finance.estimatedSalePrice ?? 0,
            projectedRoi,
          }
        : undefined,
  }
}
