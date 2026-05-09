import type { ProjectFinancialMode, ProjectRecord } from '../data/types'
import type {
  EstimateWorkspaceItem,
  FinanceProjectDrilldownView,
} from '../lib/services/contracts'
import { supportsRevenueTracking } from './projectFinancialMode'

type EstimateVarianceBucketId =
  | 'labor'
  | 'materials'
  | 'subcontractors'
  | 'equipment'
  | 'permits-fees'
  | 'allowances'
  | 'other'

type EstimateVarianceTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

interface CostCategorySource {
  label: string
  actual: number
  committed: number
}

interface EstimateBucketTotals {
  labor: number
  materials: number
  subcontractors: number
  equipment: number
  'permits-fees': number
  allowances: number
  other: number
}

export interface EstimateVarianceBucketView {
  id: EstimateVarianceBucketId
  label: string
  estimated: number
  actual: number
  committed: number
  current: number
  varianceToActual: number
  varianceToCurrent: number
  status: 'healthy' | 'watch' | 'over' | 'unplanned'
  tone: EstimateVarianceTone
}

export interface EstimateVarianceView {
  baseline: EstimateWorkspaceItem
  estimateTitle: string
  versionLabel: string
  statusLabel: string
  comparisonLabel: string
  internalBudgetMode: boolean
  estimatedInternalCost: number
  estimatedSellTotal: number
  currentActualCost: number
  currentCommittedCost: number
  currentCost: number
  varianceToActual: number
  varianceToCurrent: number
  planningLabel: string
  planningBaselineValue: number
  estimatePlanningValue: number
  planningVariance: number
  planningTone: EstimateVarianceTone
  watchBucketCount: number
  overBucketCount: number
  bucketRows: EstimateVarianceBucketView[]
  summaryTone: EstimateVarianceTone
}

const BUCKET_LABELS: Record<EstimateVarianceBucketId, string> = {
  labor: 'Labor',
  materials: 'Materials',
  subcontractors: 'Subcontractors',
  equipment: 'Equipment',
  'permits-fees': 'Permits / Fees',
  allowances: 'Allowances',
  other: 'Other',
}

const BUCKET_ORDER: EstimateVarianceBucketId[] = [
  'labor',
  'materials',
  'subcontractors',
  'equipment',
  'permits-fees',
  'allowances',
  'other',
]

const PERMIT_FEE_PATTERN =
  /\b(permit|permits|fee|fees|inspection|title|closing|attorney|legal|lender)\b/i

function createZeroTotals(): EstimateBucketTotals {
  return {
    labor: 0,
    materials: 0,
    subcontractors: 0,
    equipment: 0,
    'permits-fees': 0,
    allowances: 0,
    other: 0,
  }
}

function getEstimateStatusScore(item: EstimateWorkspaceItem) {
  let score = 0

  if (item.estimate.status === 'approved') {
    score += 300
  }

  if (item.estimate.estimateStage === 'budget_baseline') {
    score += 200
  }

  if (item.budgetReady) {
    score += 120
  }

  if (item.estimate.status === 'sent') {
    score += 80
  }

  if (item.activeVersion.isActiveVersion) {
    score += 20
  }

  return score
}

function getEstimatePricingTimestamp(item: EstimateWorkspaceItem) {
  return Date.parse(item.activeVersion.pricingDate || item.estimate.updatedAt || item.estimate.createdAt || '') || 0
}

function getVarianceTone(
  estimated: number,
  current: number,
): EstimateVarianceTone {
  if (estimated <= 0 && current <= 0) {
    return 'neutral'
  }

  if (estimated <= 0 && current > 0) {
    return 'danger'
  }

  const variance = estimated - current

  if (variance < 0) {
    return 'danger'
  }

  if (variance <= estimated * 0.1) {
    return 'warning'
  }

  return 'success'
}

function getVarianceStatus(
  estimated: number,
  current: number,
): EstimateVarianceBucketView['status'] {
  if (estimated <= 0 && current <= 0) {
    return 'healthy'
  }

  if (estimated <= 0 && current > 0) {
    return 'unplanned'
  }

  const variance = estimated - current

  if (variance < 0) {
    return 'over'
  }

  if (variance <= estimated * 0.1) {
    return 'watch'
  }

  return 'healthy'
}

function mapCategoryLabelToBucket(label: string): EstimateVarianceBucketId {
  const normalized = label.trim().toLowerCase()

  if (normalized === 'labor') {
    return 'labor'
  }

  if (normalized === 'materials') {
    return 'materials'
  }

  if (normalized === 'subcontractors') {
    return 'subcontractors'
  }

  if (normalized === 'equipment rental') {
    return 'equipment'
  }

  if (normalized === 'permits / fees') {
    return 'permits-fees'
  }

  if (normalized === 'allowances') {
    return 'allowances'
  }

  return 'other'
}

function buildEstimateBucketTotals(item: EstimateWorkspaceItem): EstimateBucketTotals {
  const totals = createZeroTotals()

  item.activeVersion.scopeGroups.forEach((group) => {
    group.lineItems.forEach((line) => {
      if (line.itemType === 'allowance') {
        totals.allowances += line.internalTotal
        return
      }

      totals.labor += line.laborCost
      totals.materials += line.materialCost
      totals.subcontractors += line.subcontractCost
      totals.equipment += line.equipmentCost

      const otherBucket = PERMIT_FEE_PATTERN.test(
        `${line.name} ${line.description} ${line.notes}`.trim(),
      )
        ? 'permits-fees'
        : 'other'

      totals[otherBucket] += line.otherCost
    })
  })

  totals.allowances += item.activeVersion.allowances.reduce(
    (total, allowance) => total + allowance.amount,
    0,
  )

  return totals
}

function buildCurrentBucketTotals(categories: CostCategorySource[]): EstimateBucketTotals {
  const totals = createZeroTotals()

  categories.forEach((category) => {
    const bucket = mapCategoryLabelToBucket(category.label)
    const current = Math.max(category.actual, category.committed)
    totals[bucket] += current
  })

  return totals
}

function buildEstimateVariance(
  financialMode: ProjectFinancialMode,
  estimateItems: EstimateWorkspaceItem[],
  categories: CostCategorySource[],
  actualCost: number,
  committedCost: number,
  planningBaselineValue: number,
  planningLabel: string,
): EstimateVarianceView | null {
  const baseline = [...estimateItems]
    .sort((left, right) => {
      const scoreDifference = getEstimateStatusScore(right) - getEstimateStatusScore(left)

      if (scoreDifference !== 0) {
        return scoreDifference
      }

      return getEstimatePricingTimestamp(right) - getEstimatePricingTimestamp(left)
    })[0]

  if (!baseline) {
    return null
  }

  const estimateBuckets = buildEstimateBucketTotals(baseline)
  const currentBuckets = buildCurrentBucketTotals(categories)
  const currentCost = Math.max(actualCost, committedCost)
  const estimatePlanningValue = supportsRevenueTracking(financialMode)
    ? baseline.sellTotal
    : baseline.internalCostTotal
  const planningVariance = planningBaselineValue - estimatePlanningValue
  const planningTone = getVarianceTone(estimatePlanningValue, planningBaselineValue)
  const bucketRows = BUCKET_ORDER.map((id) => {
    const estimated = estimateBuckets[id]
    const current = currentBuckets[id]
    const matchingCategory = categories.filter(
      (category) => mapCategoryLabelToBucket(category.label) === id,
    )
    const actual = matchingCategory.reduce((total, category) => total + category.actual, 0)
    const committed = matchingCategory.reduce(
      (total, category) => total + category.committed,
      0,
    )

    return {
      id,
      label: BUCKET_LABELS[id],
      estimated,
      actual,
      committed,
      current,
      varianceToActual: estimated - actual,
      varianceToCurrent: estimated - current,
      status: getVarianceStatus(estimated, current),
      tone: getVarianceTone(estimated, current),
    }
  })
    .filter((row) => row.estimated > 0 || row.actual > 0 || row.committed > 0)
    .sort(
      (left, right) =>
        Math.abs(right.varianceToCurrent) - Math.abs(left.varianceToCurrent),
    )

  const overBucketCount = bucketRows.filter((row) => row.status === 'over' || row.status === 'unplanned').length
  const watchBucketCount = bucketRows.filter((row) => row.status === 'watch').length
  const summaryTone =
    overBucketCount > 0
      ? 'danger'
      : watchBucketCount > 0
        ? 'warning'
        : 'success'

  return {
    baseline,
    estimateTitle: baseline.estimate.title,
    versionLabel: `V${baseline.activeVersion.versionNumber} · ${baseline.activeVersion.name}`,
    statusLabel: baseline.estimate.status,
    comparisonLabel: 'Estimate baseline vs live project cost',
    internalBudgetMode: baseline.internalBudgetMode,
    estimatedInternalCost: baseline.internalCostTotal,
    estimatedSellTotal: baseline.sellTotal,
    currentActualCost: actualCost,
    currentCommittedCost: committedCost,
    currentCost,
    varianceToActual: baseline.internalCostTotal - actualCost,
    varianceToCurrent: baseline.internalCostTotal - currentCost,
    planningLabel,
    planningBaselineValue,
    estimatePlanningValue,
    planningVariance,
    planningTone,
    watchBucketCount,
    overBucketCount,
    bucketRows,
    summaryTone,
  }
}

export function getProjectEstimateVariance(
  project: ProjectRecord,
  items: EstimateWorkspaceItem[],
): EstimateVarianceView | null {
  const projectItems = items.filter(
    (item) => item.estimate.projectId === project.id || item.linkedProject?.id === project.id,
  )
  const planningBaselineValue = supportsRevenueTracking(project.financialMode)
    ? project.finance.contractValue + project.finance.approvedChangeOrderValue
    : project.finance.projectBudget

  return buildEstimateVariance(
    project.financialMode,
    projectItems,
    project.finance.categories,
    project.finance.actualCost,
    project.finance.committedCost,
    planningBaselineValue,
    supportsRevenueTracking(project.financialMode)
      ? 'Project pricing target'
      : 'Project budget baseline',
  )
}

export function getFinanceProjectEstimateVariance(
  project: FinanceProjectDrilldownView,
  items: EstimateWorkspaceItem[],
): EstimateVarianceView | null {
  const projectItems = items.filter(
    (item) => item.estimate.projectId === project.projectId || item.linkedProject?.id === project.projectId,
  )
  const planningBaselineValue = supportsRevenueTracking(project.financialMode)
    ? project.contractValue + project.approvedChangeOrders
    : project.projectBudget

  return buildEstimateVariance(
    project.financialMode,
    projectItems,
    project.costBreakdown,
    project.actualCost,
    project.committedCost,
    planningBaselineValue,
    supportsRevenueTracking(project.financialMode)
      ? 'Project pricing target'
      : 'Project budget baseline',
  )
}
