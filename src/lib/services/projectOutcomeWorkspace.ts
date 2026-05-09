import type {
  BuildProjectAggregate,
  BuildProjectOutcomeFocus,
} from '../data/backendTypes'
import type {
  ProjectOutcomeWorkspaceItem,
  ProjectOutcomeWorkspaceView,
} from './contracts'
import {
  getProjectActualOutcomeValue,
  getProjectDispositionTarget,
  supportsBudgetTracking,
} from '../../utils/projectFinancialMode'

function isCloseoutPhase(project: BuildProjectAggregate) {
  return (
    project.status === 'Closeout' ||
    project.currentPhase.toLowerCase().includes('closeout') ||
    project.currentPhase.toLowerCase().includes('punch')
  )
}

export function matchesProjectOutcomeSearch(
  project: BuildProjectAggregate,
  search?: string,
) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return [
    project.name,
    project.clientName,
    project.projectType,
    project.projectTypeDetail,
    project.financialMode,
    project.currentPhase,
    project.siteLead,
    project.description,
    project.propertySummary,
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function matchesProjectOutcomeFocus(
  project: BuildProjectAggregate,
  focus: BuildProjectOutcomeFocus | undefined,
) {
  if (!focus || focus === 'all') {
    return supportsBudgetTracking(project.financialMode)
  }

  if (!supportsBudgetTracking(project.financialMode)) {
    return false
  }

  if (focus === 'budget-only') {
    return project.financialMode === 'Budget-Only Project'
  }

  if (focus === 'hybrid') {
    return project.financialMode === 'Hybrid Project'
  }

  if (focus === 'ready-for-sale') {
    return (
      isCloseoutPhase(project) &&
      getProjectDispositionTarget(project.finance) > 0 &&
      getProjectActualOutcomeValue(project.finance) <= 0
    )
  }

  if (focus === 'sale-watch') {
    return (
      getProjectDispositionTarget(project.finance) > 0 &&
      getProjectActualOutcomeValue(project.finance) <= 0
    )
  }

  if (focus === 'closeout') {
    return isCloseoutPhase(project)
  }

  return getProjectActualOutcomeValue(project.finance) > 0
}

export function getProjectOutcomeAttentionTone(
  item: ProjectOutcomeWorkspaceItem,
): ProjectOutcomeWorkspaceItem['attentionTone'] {
  if (item.saleWatch || item.carryWatch) {
    return 'danger'
  }

  if (item.readyForSale || item.outcomeWatch) {
    return 'warning'
  }

  if (item.recordedSale) {
    return 'success'
  }

  return 'info'
}

export function getProjectOutcomeAttentionNote(item: ProjectOutcomeWorkspaceItem) {
  if (item.saleWatch) {
    return 'Disposition assumptions are visible, but closing fees, sale target, or closeout packet coverage still need review.'
  }

  if (item.carryWatch) {
    return 'Carrying costs are close to or over the staged carry target and need tighter exit timing or spend control.'
  }

  if (item.readyForSale) {
    return 'The project is in closeout posture and can move into disposition prep without forcing contractor billing language.'
  }

  if (item.recordedSale) {
    return 'Recorded sale and actual outcome are visible, so this project can be reviewed as a finished investment result.'
  }

  return 'Outcome posture is staged, but the project is still carrying live rehab execution before a final exit result exists.'
}

export function buildProjectOutcomeFocusSummary(
  items: ProjectOutcomeWorkspaceItem[],
): ProjectOutcomeWorkspaceView['focusSummary'] {
  const definitions: Array<{
    id: BuildProjectOutcomeFocus
    label: string
    detail: string
    matches: (item: ProjectOutcomeWorkspaceItem) => boolean
  }> = [
    {
      id: 'all',
      label: 'All Outcome Jobs',
      detail: 'Every visible project carrying budget-only or hybrid outcome posture.',
      matches: () => true,
    },
    {
      id: 'budget-only',
      label: 'Budget-Only',
      detail: 'Projects using the pure rehab/investment money model.',
      matches: (item) => item.project.financialMode === 'Budget-Only Project',
    },
    {
      id: 'hybrid',
      label: 'Hybrid',
      detail: 'Projects mixing revenue and budget/outcome posture.',
      matches: (item) => item.project.financialMode === 'Hybrid Project',
    },
    {
      id: 'ready-for-sale',
      label: 'Ready For Sale',
      detail: 'Jobs near closeout where disposition prep should be visible.',
      matches: (item) => item.readyForSale,
    },
    {
      id: 'sale-watch',
      label: 'Sale Watch',
      detail: 'Projects where sale/disposition assumptions still need more follow-through.',
      matches: (item) => item.saleWatch,
    },
    {
      id: 'closeout',
      label: 'Closeout',
      detail: 'Jobs already sitting in the punch / closeout phase.',
      matches: (item) => isCloseoutPhase(item.project),
    },
    {
      id: 'recorded',
      label: 'Recorded Outcome',
      detail: 'Projects already carrying an actual exit result.',
      matches: (item) => item.recordedSale,
    },
  ]

  return definitions.map((definition) => ({
    id: definition.id,
    label: definition.label,
    count: items.filter(definition.matches).length,
    detail: definition.detail,
  }))
}

