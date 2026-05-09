import type { BuildProjectAggregate } from '../lib/data/backendTypes'
import { formatCompactDate } from './format'
import {
  getProjectMoneyAction,
  getProjectWatchMetric,
  supportsRevenueTracking,
} from './projectFinancialMode'
import type { ProjectDetailTabKey } from './projectDetailRouting'

export interface ProjectWorkbenchNextAction {
  tab: ProjectDetailTabKey
  label: string
  detail: string
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface ProjectArchiveReadinessSummary {
  readyCount: number
  pendingCount: number
  status: 'ready' | 'watch'
  detail: string
}

export interface ProjectArchiveCandidate {
  project: BuildProjectAggregate
  readiness: ProjectArchiveReadinessSummary
}

function isReadyStatus(value?: string) {
  if (!value) {
    return false
  }

  const normalized = value.toLowerCase()

  return (
    normalized.includes('approved') ||
    normalized.includes('uploaded') ||
    normalized.includes('signed') ||
    normalized.includes('complete') ||
    normalized.includes('collected') ||
    normalized.includes('registered') ||
    normalized.includes('ready')
  )
}

export function getProjectOpenTask(project: BuildProjectAggregate) {
  return [...project.tasks]
    .filter((task) => task.status !== 'Done')
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0]
}

export function getProjectPendingChangeOrder(project: BuildProjectAggregate) {
  return project.changeOrders.find((changeOrder) => changeOrder.approvalStatus !== 'Approved')
}

export function getProjectWorkbenchNextAction(
  project: BuildProjectAggregate,
  today: string,
): ProjectWorkbenchNextAction {
  const nextTask = getProjectOpenTask(project)
  const pendingChangeOrder = getProjectPendingChangeOrder(project)
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed').length
  const watchMetric = getProjectWatchMetric(project)

  if (nextTask) {
    return {
      tab: 'Tasks',
      label: nextTask.title,
      detail: `${nextTask.phase} · ${formatCompactDate(nextTask.dueDate)} · ${nextTask.assignee}`,
      tone: nextTask.dueDate <= today ? 'danger' : 'info',
    }
  }

  if (pendingChangeOrder) {
    return {
      tab: 'Change Orders',
      label: pendingChangeOrder.title,
      detail: `${pendingChangeOrder.approvalStatus} · move scope, price, and timing forward`,
      tone: 'warning',
    }
  }

  if (project.permitStatus === 'Inspection pending') {
    return {
      tab: 'Permits',
      label: project.nextInspection,
      detail: `Protect ${project.nextMilestone} and keep the inspection window on pace`,
      tone: 'warning',
    }
  }

  if (
    (supportsRevenueTracking(project.financialMode) && project.finance.outstandingReceivables > 0) ||
    (!supportsRevenueTracking(project.financialMode) && project.budgetUsedPercent >= 65)
  ) {
    return {
      tab: 'Budget',
      label: watchMetric.label,
      detail: `${formatCompactDate(project.nextMilestoneDate)} · ${getProjectMoneyAction(project)}`,
      tone: 'warning',
    }
  }

  if (openPunchItems > 0) {
    return {
      tab: 'Punch List',
      label: `${openPunchItems} punch item${openPunchItems === 1 ? '' : 's'}`,
      detail: 'Clear turnover issues before the project is treated as archive-ready',
      tone: 'info',
    }
  }

  return {
    tab: 'Schedule',
    label: project.nextMilestone,
    detail: formatCompactDate(project.nextMilestoneDate),
    tone: 'success',
  }
}

export function getProjectArchiveReadiness(project: BuildProjectAggregate): ProjectArchiveReadinessSummary {
  const readinessFields = [
    project.closeout.finalPhotos,
    project.closeout.signedCompletion,
    project.closeout.warrantyDocs,
    project.closeout.manuals,
    project.closeout.productRegistrations,
    project.closeout.inspectionApprovals,
    project.closeout.lienWaivers,
    project.closeout.punchListComplete,
  ]

  const readyCount = readinessFields.filter((value) => isReadyStatus(value)).length
  const pendingCount = readinessFields.length - readyCount
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed').length
  const outstandingReceivables = supportsRevenueTracking(project.financialMode)
    ? project.finance.outstandingReceivables
    : 0

  return {
    readyCount,
    pendingCount,
    status:
      pendingCount === 0 && openPunchItems === 0 && outstandingReceivables === 0 ? 'ready' : 'watch',
    detail: `${readyCount}/${readinessFields.length} closeout items ready · ${openPunchItems} punch open${outstandingReceivables ? ` · ${outstandingReceivables.toLocaleString('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 })} open` : ''}`,
  }
}

export function getProjectArchiveCandidates(projects: BuildProjectAggregate[]): ProjectArchiveCandidate[] {
  return projects
    .filter((project) => project.status === 'Closeout' || project.percentComplete >= 85)
    .map((project) => ({
      project,
      readiness: getProjectArchiveReadiness(project),
    }))
    .sort((left, right) => {
      if (left.readiness.status !== right.readiness.status) {
        return left.readiness.status === 'watch' ? -1 : 1
      }

      return right.project.percentComplete - left.project.percentComplete
    })
}
