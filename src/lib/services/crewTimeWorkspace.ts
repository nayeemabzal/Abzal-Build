import type {
  BuildLaborFocus,
  BuildLaborTimeEntryRecord,
} from '../data/backendTypes'
import type {
  CrewTimeWorkspaceItem,
  CrewTimeWorkspaceView,
} from './contracts'

const WEEK_START = '2026-03-16'
const WEEK_END = '2026-03-22'

export function isCrewTimeThisWeek(workDate: string) {
  return workDate >= WEEK_START && workDate <= WEEK_END
}

export function matchesCrewTimeSearch(
  entry: BuildLaborTimeEntryRecord,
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
    entry.projectName,
    entry.clientName,
    entry.employeeName,
    entry.laborClass,
    entry.phase,
    entry.note,
    entry.entrySource,
    entry.costStatus,
    entry.budgetStatus,
    entry.laborType,
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function matchesCrewTimeFocus(
  entry: BuildLaborTimeEntryRecord,
  focus: BuildLaborFocus | undefined,
) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'this-week') {
    return isCrewTimeThisWeek(entry.workDate)
  }

  if (focus === 'overtime') {
    return entry.overtimeHours > 0
  }

  if (focus === 'uncosted') {
    return entry.costStatus !== 'costed'
  }

  if (focus === 'field-crew') {
    return entry.laborType === 'field'
  }

  if (focus === 'project-managers') {
    return entry.employeeRole === 'project-manager'
  }

  return entry.budgetStatus !== 'healthy'
}

export function getCrewTimeAttentionTone(
  entry: BuildLaborTimeEntryRecord,
): CrewTimeWorkspaceItem['attentionTone'] {
  if (entry.costStatus === 'missing-rate' || entry.budgetStatus === 'over') {
    return 'danger'
  }

  if (entry.overtimeHours > 0 || entry.costStatus === 'watch' || entry.budgetStatus === 'watch') {
    return 'warning'
  }

  if (entry.laborType === 'field') {
    return 'info'
  }

  return 'success'
}

export function getCrewTimeAttentionNote(entry: BuildLaborTimeEntryRecord) {
  if (entry.costStatus === 'missing-rate') {
    return 'Rate still needs cost review before this labor can carry into the job-cost ledger.'
  }

  if (entry.budgetStatus === 'over') {
    return 'Labor spend is over the current project labor target and needs budget review.'
  }

  if (entry.budgetStatus === 'watch') {
    return 'Labor spend is pushing the current project labor target and needs closer review.'
  }

  if (entry.overtimeHours > 0) {
    return 'Overtime is visible and should stay tied to the project next move and cost story.'
  }

  if (entry.laborType === 'field') {
    return 'Field labor is steady and linked back to current execution work.'
  }

  return 'Labor entry is costed and aligned to the current project posture.'
}

export function buildCrewTimeFocusSummary(
  items: CrewTimeWorkspaceItem[],
): CrewTimeWorkspaceView['focusSummary'] {
  const focusDefinitions: Array<{
    id: BuildLaborFocus
    label: string
    detail: string
    matches: (item: CrewTimeWorkspaceItem) => boolean
  }> = [
    {
      id: 'all',
      label: 'All Entries',
      detail: 'Every visible labor entry in the current scope.',
      matches: () => true,
    },
    {
      id: 'this-week',
      label: 'This Week',
      detail: 'Entries logged inside the current operating week.',
      matches: (item) => item.thisWeek,
    },
    {
      id: 'overtime',
      label: 'Overtime',
      detail: 'Entries carrying overtime pressure or extended field days.',
      matches: (item) => item.overtime,
    },
    {
      id: 'uncosted',
      label: 'Cost Watch',
      detail: 'Entries still missing clean labor-cost carryover.',
      matches: (item) => item.uncosted,
    },
    {
      id: 'field-crew',
      label: 'Field Crew',
      detail: 'Direct field-production entries anchored to project execution.',
      matches: (item) => item.entry.laborType === 'field',
    },
    {
      id: 'project-managers',
      label: 'Project Managers',
      detail: 'Management and coordination entries tied to live project control.',
      matches: (item) => item.entry.employeeRole === 'project-manager',
    },
    {
      id: 'budget-watch',
      label: 'Budget Watch',
      detail: 'Entries that are starting to push or overrun labor-budget posture.',
      matches: (item) => item.budgetWatch,
    },
  ]

  return focusDefinitions.map((definition) => ({
    id: definition.id,
    label: definition.label,
    count: items.filter(definition.matches).length,
    detail: definition.detail,
  }))
}

export function buildCrewTimeProjectCoverage(
  items: CrewTimeWorkspaceItem[],
): CrewTimeWorkspaceView['projectCoverage'] {
  const projectMap = new Map<string, CrewTimeWorkspaceView['projectCoverage'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.entry.projectId) ?? {
      projectId: item.entry.projectId,
      projectName: item.entry.projectName,
      clientName: item.entry.clientName,
      currentPhase: item.linkedProject?.currentPhase ?? item.entry.phase,
      weekHours: 0,
      weekLaborCost: 0,
      overtimeHours: 0,
      budgetWatchCount: 0,
      missingCostEntries: 0,
    }

    if (item.thisWeek) {
      current.weekHours += item.entry.hours
      current.weekLaborCost += item.entry.laborCost
    }

    current.overtimeHours += item.entry.overtimeHours
    current.budgetWatchCount += item.budgetWatch ? 1 : 0
    current.missingCostEntries += item.uncosted ? 1 : 0
    projectMap.set(item.entry.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore =
      left.budgetWatchCount * 4 +
      left.missingCostEntries * 4 +
      left.overtimeHours * 2 +
      left.weekHours
    const rightScore =
      right.budgetWatchCount * 4 +
      right.missingCostEntries * 4 +
      right.overtimeHours * 2 +
      right.weekHours

    return rightScore - leftScore
  })
}

export function buildCrewTimeCrewCoverage(
  items: CrewTimeWorkspaceItem[],
): CrewTimeWorkspaceView['crewCoverage'] {
  const crewMap = new Map<string, CrewTimeWorkspaceView['crewCoverage'][number]>()

  items.forEach((item) => {
    const current = crewMap.get(item.entry.employeeId) ?? {
      employeeId: item.entry.employeeId,
      displayName: item.entry.employeeName,
      laborClass: item.entry.laborClass,
      role: item.entry.employeeRole,
      laborType: item.entry.laborType,
      weekHours: 0,
      overtimeHours: 0,
      weekLaborCost: 0,
      activeProjects: 0,
      budgetWatchCount: 0,
    }

    if (item.thisWeek) {
      current.weekHours += item.entry.hours
      current.weekLaborCost += item.entry.laborCost
    }

    current.overtimeHours += item.entry.overtimeHours
    current.budgetWatchCount += item.budgetWatch ? 1 : 0
    current.activeProjects = Math.max(
      current.activeProjects,
      new Set(
        items
          .filter((entry) => entry.entry.employeeId === item.entry.employeeId)
          .map((entry) => entry.entry.projectId),
      ).size,
    )

    crewMap.set(item.entry.employeeId, current)
  })

  return [...crewMap.values()].sort((left, right) => {
    const leftScore = left.budgetWatchCount * 4 + left.overtimeHours * 2 + left.weekHours
    const rightScore = right.budgetWatchCount * 4 + right.overtimeHours * 2 + right.weekHours
    return rightScore - leftScore
  })
}
