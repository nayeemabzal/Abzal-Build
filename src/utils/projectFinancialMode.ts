import type {
  ProjectFinance,
  ProjectFinancialMode,
  ProjectRecord,
  ProjectType,
} from '../data/types'
import type { BuildPreconstructionRecord } from '../lib/data/backendTypes'

export const projectTypeOptions: ProjectType[] = [
  'Flip',
  'Remodel',
  'Handyman',
  'Spec Build',
  'Rental Turn',
  'Maintenance / Punch List',
  'Other',
]

export const financialModeOptions: ProjectFinancialMode[] = [
  'Revenue Project',
  'Budget-Only Project',
  'Hybrid Project',
]

type ProjectFinancialInput = Pick<
  ProjectRecord,
  'financialMode' | 'projectType' | 'projectTypeDetail' | 'finance'
>

export type ProjectFinancialModuleId =
  | 'acquisition'
  | 'rehab-budget'
  | 'actual-spend'
  | 'carrying-costs'
  | 'sale-disposition'
  | 'project-outcome'

export interface ProjectFinancialModuleView {
  id: ProjectFinancialModuleId
  title: string
  detail: string
  metricLabel: string
  metricValue: number
  status: 'ready' | 'watch' | 'blocked'
}

const investmentStyleProjectTypes = new Set<ProjectType>(['Flip', 'Spec Build', 'Rental Turn'])

export function supportsRevenueTracking(mode: ProjectFinancialMode) {
  return mode === 'Revenue Project' || mode === 'Hybrid Project'
}

export function supportsBudgetTracking(mode: ProjectFinancialMode) {
  return mode === 'Budget-Only Project' || mode === 'Hybrid Project'
}

export function isBudgetOnlyFinancialMode(mode: ProjectFinancialMode) {
  return mode === 'Budget-Only Project'
}

export function getProjectDisplayType(project: Pick<ProjectRecord, 'projectType' | 'projectTypeDetail'>) {
  return project.projectTypeDetail || project.projectType
}

export function getProjectRevenueTarget(finance: ProjectFinance) {
  return finance.contractValue + finance.approvedChangeOrderValue
}

export function getProjectBudgetTarget(finance: ProjectFinance) {
  return finance.projectBudget || finance.budgetTarget || finance.estimatedCost
}

export function getProjectAcquisitionTotal(finance: ProjectFinance) {
  return (
    (finance.purchasePrice ?? 0) +
    (finance.acquisition?.acquisitionFees ?? 0) +
    (finance.acquisition?.titleFees ?? 0) +
    (finance.acquisition?.attorneyFees ?? 0) +
    (finance.acquisition?.dueDiligenceCosts ?? 0) +
    (finance.acquisition?.lenderFees ?? 0)
  )
}

export function getProjectCarryingCostBudget(finance: ProjectFinance) {
  return (
    finance.holdingCostBudget ??
    (finance.carryingCosts?.loanInterestBudget ?? 0) +
      (finance.carryingCosts?.insuranceBudget ?? 0) +
      (finance.carryingCosts?.utilitiesBudget ?? 0) +
      (finance.carryingCosts?.taxesBudget ?? 0) +
      (finance.carryingCosts?.maintenanceBudget ?? 0) +
      (finance.carryingCosts?.stagingStorageBudget ?? 0)
  )
}

export function getProjectCarryingCostActual(finance: ProjectFinance) {
  return finance.holdingCostActual ?? finance.carryingCosts?.actualTotal ?? 0
}

export function getProjectDispositionTarget(finance: ProjectFinance) {
  return finance.disposition?.targetSalePrice ?? finance.estimatedSalePrice ?? 0
}

export function getProjectDispositionCosts(finance: ProjectFinance) {
  return (
    (finance.disposition?.realtorFees ?? 0) +
    (finance.disposition?.attorneyFees ?? 0) +
    (finance.disposition?.titleClosingFees ?? 0) +
    (finance.disposition?.transferCosts ?? 0) +
    (finance.disposition?.sellerConcessions ?? 0)
  )
}

export function getProjectOutcomeValue(finance: ProjectFinance) {
  return (
    finance.outcome?.projectedNetOutcome ??
    finance.projectedNetProfit ??
    finance.projectedGrossProfit
  )
}

export function getProjectActualOutcomeValue(finance: ProjectFinance) {
  return finance.outcome?.actualNetOutcome ?? 0
}

export function isInvestmentStyleProject(project: ProjectFinancialInput) {
  return (
    supportsBudgetTracking(project.financialMode) &&
    (investmentStyleProjectTypes.has(project.projectType) ||
      getProjectAcquisitionTotal(project.finance) > 0 ||
      getProjectDispositionTarget(project.finance) > 0)
  )
}

export function hasProjectAcquisitionModule(project: ProjectFinancialInput) {
  return (
    supportsBudgetTracking(project.financialMode) &&
    (investmentStyleProjectTypes.has(project.projectType) ||
      getProjectAcquisitionTotal(project.finance) > 0 ||
      Boolean(project.finance.acquisition?.closingDate))
  )
}

export function hasProjectCarryingCostModule(project: ProjectFinancialInput) {
  return (
    supportsBudgetTracking(project.financialMode) &&
    (getProjectCarryingCostBudget(project.finance) > 0 ||
      getProjectCarryingCostActual(project.finance) > 0 ||
      investmentStyleProjectTypes.has(project.projectType))
  )
}

export function hasProjectDispositionModule(project: ProjectFinancialInput) {
  return (
    supportsBudgetTracking(project.financialMode) &&
    (getProjectDispositionTarget(project.finance) > 0 ||
      getProjectDispositionCosts(project.finance) > 0 ||
      investmentStyleProjectTypes.has(project.projectType))
  )
}

export function getProjectProfitLabel(mode: ProjectFinancialMode) {
  return isBudgetOnlyFinancialMode(mode) ? 'Projected Profit' : 'Projected Gross Profit'
}

export function getProjectProfitValue(project: ProjectFinancialInput) {
  if (isBudgetOnlyFinancialMode(project.financialMode)) {
    return project.finance.projectedNetProfit ?? project.finance.projectedGrossProfit
  }

  return project.finance.projectedGrossProfit
}

export function getProjectPrimaryMetric(project: ProjectFinancialInput) {
  if (project.financialMode === 'Budget-Only Project') {
    return {
      label: 'Project Budget',
      value: getProjectBudgetTarget(project.finance),
    }
  }

  if (project.financialMode === 'Hybrid Project') {
    return {
      label: 'Revenue Target',
      value: getProjectRevenueTarget(project.finance),
    }
  }

  return {
    label: 'Contract Value',
    value: getProjectRevenueTarget(project.finance),
  }
}

export function getProjectSecondaryMetric(project: ProjectFinancialInput) {
  if (project.financialMode === 'Budget-Only Project') {
    return {
      label: 'Total Invested',
      value: project.finance.totalInvested,
    }
  }

  if (project.financialMode === 'Hybrid Project') {
    return {
      label: 'Project Budget',
      value: getProjectBudgetTarget(project.finance),
    }
  }

  return {
    label: 'Actual Cost',
    value: project.finance.actualCost,
  }
}

export function getProjectWatchMetric(project: ProjectFinancialInput) {
  if (project.financialMode === 'Budget-Only Project') {
    return {
      label: 'Remaining Budget',
      value: project.finance.remainingBudget,
      tone:
        project.finance.remainingBudget <= getProjectBudgetTarget(project.finance) * 0.15
          ? ('warning' as const)
          : ('success' as const),
      detail: `${project.finance.actualCost} actual spend and ${project.finance.committedCost} committed against the rehab budget.`,
    }
  }

  if (project.financialMode === 'Hybrid Project' && project.finance.outstandingReceivables <= 0) {
    return {
      label: 'Remaining Budget',
      value: project.finance.remainingBudget,
      tone:
        project.finance.remainingBudget <= getProjectBudgetTarget(project.finance) * 0.15
          ? ('warning' as const)
          : ('info' as const),
      detail: `${project.finance.actualCost} actual spend is still moving beside the budget target.`,
    }
  }

  return {
    label: 'Receivables',
    value: project.finance.outstandingReceivables,
    tone: project.finance.outstandingReceivables > 0 ? ('warning' as const) : ('success' as const),
    detail: `${project.finance.billedToDate} billed and ${project.finance.receivedToDate} received so far.`,
  }
}

export function getProjectMoneyAction(project: ProjectFinancialInput) {
  if (project.financialMode === 'Budget-Only Project') {
    if (project.finance.remainingBudget <= getProjectBudgetTarget(project.finance) * 0.15) {
      return 'protect remaining budget and keep spend approvals tight'
    }

    return 'keep actual spend, buyout, and rehab budget aligned'
  }

  if (project.financialMode === 'Hybrid Project' && project.finance.outstandingReceivables <= 0) {
    return 'keep budget, committed cost, and reimbursement posture aligned'
  }

  return 'keep billing, owner follow-up, and cash posture moving'
}

export function getProjectFinancialModeNote(project: ProjectFinancialInput) {
  if (project.financialMode === 'Budget-Only Project') {
    return 'Budget-only rehab posture'
  }

  if (project.financialMode === 'Hybrid Project') {
    return 'Hybrid revenue + budget posture'
  }

  return 'Revenue job posture'
}

export function getProjectFinancialModules(
  project: ProjectFinancialInput,
): ProjectFinancialModuleView[] {
  if (!supportsBudgetTracking(project.financialMode)) {
    return []
  }

  const budgetTarget = getProjectBudgetTarget(project.finance)
  const acquisitionTotal = getProjectAcquisitionTotal(project.finance)
  const carryingBudget = getProjectCarryingCostBudget(project.finance)
  const carryingActual = getProjectCarryingCostActual(project.finance)
  const dispositionTarget = getProjectDispositionTarget(project.finance)
  const dispositionCosts = getProjectDispositionCosts(project.finance)
  const projectedOutcome = getProjectOutcomeValue(project.finance)

  const modules: ProjectFinancialModuleView[] = [
    {
      id: 'rehab-budget',
      title: 'Rehab Budget',
      detail: 'Track the working construction budget by category, contingency, and remaining room.',
      metricLabel: 'Budget Target',
      metricValue: budgetTarget,
      status:
        project.finance.remainingBudget <= budgetTarget * 0.15
          ? 'watch'
          : 'ready',
    },
    {
      id: 'actual-spend',
      title: 'Actual Spend',
      detail: 'Keep actual cost, committed cost, vendor bills, and receipts tied to the project budget.',
      metricLabel: 'Total Invested',
      metricValue:
        project.financialMode === 'Budget-Only Project'
          ? project.finance.totalInvested
          : project.finance.actualCost,
      status:
        project.finance.actualCost > budgetTarget
          ? 'blocked'
          : project.finance.actualCost >= budgetTarget * 0.85
            ? 'watch'
            : 'ready',
    },
  ]

  if (hasProjectAcquisitionModule(project)) {
    modules.unshift({
      id: 'acquisition',
      title: 'Acquisition / Purchase',
      detail: 'Capture purchase price, close timing, and upfront acquisition costs when the job starts from owned or purchased property.',
      metricLabel: 'Acquisition Total',
      metricValue: acquisitionTotal,
      status: acquisitionTotal > 0 ? 'ready' : 'watch',
    })
  }

  if (hasProjectCarryingCostModule(project)) {
    modules.push({
      id: 'carrying-costs',
      title: 'Carrying Costs',
      detail: 'Track holding costs like interest, insurance, utilities, taxes, and staging while the project is in motion.',
      metricLabel: 'Carry Budget',
      metricValue: carryingBudget,
      status:
        carryingActual > carryingBudget && carryingBudget > 0
          ? 'blocked'
          : carryingActual > 0 || carryingBudget > 0
            ? 'watch'
            : 'ready',
    })
  }

  if (hasProjectDispositionModule(project)) {
    modules.push({
      id: 'sale-disposition',
      title: 'Sale / Disposition',
      detail: 'Prepare resale, disposition, and closing-fee tracking without forcing revenue-job billing language.',
      metricLabel: 'Sale Target',
      metricValue: dispositionTarget,
      status: dispositionTarget > 0 ? 'ready' : 'watch',
    })
  }

  modules.push({
    id: 'project-outcome',
    title: 'Project Outcome',
    detail: 'Compare total invested, carrying costs, sale assumptions, and net result once the job reaches closeout.',
    metricLabel: 'Projected Outcome',
    metricValue: projectedOutcome,
    status:
      projectedOutcome > 0
        ? 'ready'
        : dispositionCosts > 0 || dispositionTarget > 0
          ? 'watch'
          : 'ready',
  })

  return modules
}

type PreconstructionFinancialInput = Pick<
  BuildPreconstructionRecord,
  | 'financialMode'
  | 'expectedContractValue'
  | 'projectBudgetTarget'
  | 'depositTarget'
  | 'purchasePrice'
  | 'holdingCostBudget'
  | 'estimatedSalePrice'
  | 'projectedProfitTarget'
>

export function getPreconstructionPrimaryMetric(record: PreconstructionFinancialInput) {
  if (record.financialMode === 'Budget-Only Project') {
    return {
      label: 'Budget Target',
      value: record.projectBudgetTarget,
    }
  }

  if (record.financialMode === 'Hybrid Project') {
    return {
      label: 'Revenue Target',
      value: record.expectedContractValue,
    }
  }

  return {
    label: 'Expected Revenue',
    value: record.expectedContractValue,
  }
}

export function getPreconstructionSecondaryMetric(record: PreconstructionFinancialInput) {
  if (record.financialMode === 'Budget-Only Project') {
    return {
      label: 'Projected Profit',
      value: record.projectedProfitTarget ?? 0,
    }
  }

  if (record.financialMode === 'Hybrid Project') {
    return {
      label: 'Budget Target',
      value: record.projectBudgetTarget,
    }
  }

  return {
    label: 'Deposit Target',
    value: record.depositTarget,
  }
}

export function getPreconstructionTertiaryMetric(record: PreconstructionFinancialInput) {
  if (record.financialMode === 'Budget-Only Project') {
    return {
      label: 'Purchase Price',
      value: record.purchasePrice ?? 0,
    }
  }

  if (record.financialMode === 'Hybrid Project') {
    return {
      label: 'Deposit Target',
      value: record.depositTarget,
    }
  }

  return {
    label: 'Projected Gross Profit',
    value: record.projectedProfitTarget ?? 0,
  }
}

export function getPreconstructionFinancialModeNote(
  record: Pick<BuildPreconstructionRecord, 'financialMode'>,
) {
  if (record.financialMode === 'Budget-Only Project') {
    return 'Budget-only investor / rehab posture'
  }

  if (record.financialMode === 'Hybrid Project') {
    return 'Hybrid revenue + budget posture'
  }

  return 'Revenue job posture'
}
