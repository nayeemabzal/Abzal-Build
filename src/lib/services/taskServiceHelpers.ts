import { TODAY, WEEK_START, WEEK_END } from './serviceConstants'
import type { TaskWorkspaceItem, TaskLinkedRecordView, TaskAssigneeLoadView } from './contracts'
import type { BuildTaskAggregate, BuildProjectAggregate } from '../data/backendTypes'

export function isTaskOverdue(task: BuildTaskAggregate) {
  return task.status !== 'Done' && task.dueDate < TODAY
}

export function isTaskDueThisWeek(task: BuildTaskAggregate) {
  return task.status !== 'Done' && task.dueDate <= WEEK_END
}

export function isRecentTaskCompletion(task: BuildTaskAggregate) {
  if (task.status !== 'Done') {
    return false
  }

  return (task.completedDate ?? task.dueDate) >= WEEK_START
}

export function getTaskStatusTone(
  task: BuildTaskAggregate,
): TaskWorkspaceItem['statusTone'] {
  if (task.status === 'Done') return 'success'
  if (task.blocked) return 'danger'
  if (isTaskOverdue(task)) return 'warning'
  if (task.status === 'In Progress') return 'info'
  return 'neutral'
}

export function getTaskPriorityTone(
  priority: BuildTaskAggregate['priority'],
): TaskWorkspaceItem['priorityTone'] {
  if (priority === 'High') return 'danger'
  if (priority === 'Medium') return 'warning'
  return 'info'
}

export function getTaskKeywordText(task: BuildTaskAggregate, clientName: string) {
  return `${task.title} ${task.phase} ${task.assignee} ${task.dependency ?? ''} ${clientName}`.toLowerCase()
}

export function buildTaskLinkedRecords(
  task: BuildTaskAggregate,
  project: BuildProjectAggregate,
): TaskLinkedRecordView[] {
  const keywordText = getTaskKeywordText(task, project.clientName)
  const links: TaskLinkedRecordView[] = [
    {
      id: `${project.id}-phase-${task.phase}`,
      linkedRecordType: 'phase',
      label: task.phase,
      detail: 'Primary phase context for this task.',
    },
  ]

  const matchingLog =
    [...project.logs]
      .sort((left, right) => right.date.localeCompare(left.date))
      .find((log) => log.linkedTask === task.title) ??
    [...project.logs]
      .sort((left, right) => right.date.localeCompare(left.date))
      .find((log) => log.linkedPhase === task.phase)

  if (matchingLog) {
    links.push({
      id: matchingLog.id,
      linkedRecordType: 'daily-log',
      label: matchingLog.date,
      detail: matchingLog.workCompleted,
    })
  }

  if (keywordText.includes('inspection') || keywordText.includes('permit')) {
    const permitWithInspection = project.permits.find((permit) => permit.inspections.length > 0)
    const inspection =
      permitWithInspection?.inspections.find((item) => item.result === 'Scheduled') ??
      permitWithInspection?.inspections[0]

    if (permitWithInspection && inspection) {
      links.push({
        id: inspection.id,
        linkedRecordType: 'inspection',
        label: inspection.inspectionType,
        detail: `${permitWithInspection.permitType} · ${inspection.result}`,
      })
    }
  }

  if (
    keywordText.includes('approval') ||
    keywordText.includes('scope') ||
    keywordText.includes('alternate') ||
    keywordText.includes('change order')
  ) {
    const changeOrder =
      project.changeOrders.find((entry) => entry.approvalStatus !== 'Approved') ??
      project.changeOrders[0]

    if (changeOrder) {
      links.push({
        id: changeOrder.id,
        linkedRecordType: 'change-order',
        label: changeOrder.title,
        detail: `${changeOrder.approvalStatus} · ${changeOrder.invoiceImpact}`,
      })
    }
  }

  const matchingDocument = project.documents.find((document) => {
    const documentText = `${document.name} ${document.category} ${document.sourceLabel}`.toLowerCase()

    return (
      document.sourceLabel.toLowerCase() === task.phase.toLowerCase() ||
      keywordText.includes(document.sourceLabel.toLowerCase()) ||
      keywordText.includes(document.category.toLowerCase()) ||
      (keywordText.includes('approval') && document.category.toLowerCase().includes('approval')) ||
      (keywordText.includes('fixture') && documentText.includes('fixture')) ||
      (keywordText.includes('photo') && documentText.includes('photo')) ||
      (keywordText.includes('supplier') && documentText.includes('delivery')) ||
      (keywordText.includes('warranty') && documentText.includes('warranty'))
    )
  })

  if (matchingDocument) {
    links.push({
      id: matchingDocument.id,
      linkedRecordType: 'document',
      label: matchingDocument.name,
      detail: `${matchingDocument.category} · ${matchingDocument.sourceLabel}`,
    })
  }

  return Array.from(
    new Map(links.map((entry) => [`${entry.linkedRecordType}-${entry.id}`, entry])).values(),
  ).slice(0, 4)
}

export function buildTaskBlockerDetail(task: BuildTaskAggregate, clientName: string) {
  if (task.blocked) {
    return task.dependency
      ? `Blocked by ${task.dependency}.`
      : 'This task is marked blocked in the local execution model.'
  }

  if (task.status === 'Done') {
    return task.completedDate
      ? `Completed on ${task.completedDate}.`
      : 'Completed in the current local execution model.'
  }

  if (task.assignee === clientName || getTaskKeywordText(task, clientName).includes('approval')) {
    return 'Waiting on owner, client, or investor-side action.'
  }

  if (isTaskOverdue(task)) {
    return 'Past due and still open.'
  }

  if (isTaskDueThisWeek(task)) {
    return 'Due in the current operating week.'
  }

  return 'Execution is currently moving without a blocker flag.'
}

export function buildTaskWorkspaceItems(
  tasks: BuildTaskAggregate[],
  projects: BuildProjectAggregate[],
): TaskWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))

  return tasks
    .map((task) => {
      const project = projectMap.get(task.projectId)
      const clientName = project?.clientName ?? 'Unlinked client'
      const linkedRecords = project ? buildTaskLinkedRecords(task, project) : []
      const keywordText = getTaskKeywordText(task, clientName)
      const externalDependency =
        task.assignee === clientName ||
        keywordText.includes('supplier') ||
        keywordText.includes('inspection') ||
        keywordText.includes('permit') ||
        keywordText.includes('investor') ||
        keywordText.includes('owner')
      const ownerResponseNeeded =
        task.assignee === clientName ||
        keywordText.includes('approval') ||
        keywordText.includes('investor') ||
        keywordText.includes('homeowner')

      return {
        task,
        clientName,
        overdue: isTaskOverdue(task),
        dueThisWeek: isTaskDueThisWeek(task),
        recentCompletion: isRecentTaskCompletion(task),
        priorityTone: getTaskPriorityTone(task.priority),
        statusTone: getTaskStatusTone(task),
        blockerDetail: buildTaskBlockerDetail(task, clientName),
        externalDependency,
        ownerResponseNeeded,
        linkedRecords,
      }
    })
    .sort((left, right) => {
      const leftScore =
        (left.task.blocked ? 400 : 0) +
        (left.overdue ? 200 : 0) +
        (left.task.priority === 'High' ? 100 : left.task.priority === 'Medium' ? 50 : 0) +
        (left.task.status === 'Done' ? -300 : 0)
      const rightScore =
        (right.task.blocked ? 400 : 0) +
        (right.overdue ? 200 : 0) +
        (right.task.priority === 'High' ? 100 : right.task.priority === 'Medium' ? 50 : 0) +
        (right.task.status === 'Done' ? -300 : 0)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      if (left.task.status === 'Done' || right.task.status === 'Done') {
        return (right.task.completedDate ?? right.task.dueDate).localeCompare(
          left.task.completedDate ?? left.task.dueDate,
        )
      }

      return left.task.dueDate.localeCompare(right.task.dueDate)
    })
}

export function buildTaskAssigneeLoad(tasks: TaskWorkspaceItem[]): TaskAssigneeLoadView[] {
  const openTasks = tasks.filter((entry) => entry.task.status !== 'Done')
  const assigneeMap = new Map<string, TaskAssigneeLoadView>()

  openTasks.forEach((entry) => {
    const current = assigneeMap.get(entry.task.assignee) ?? {
      assignee: entry.task.assignee,
      openTasks: 0,
      blockedTasks: 0,
      dueThisWeekTasks: 0,
      projectNames: [],
    }

    current.openTasks += 1
    current.blockedTasks += entry.task.blocked ? 1 : 0
    current.dueThisWeekTasks += entry.dueThisWeek ? 1 : 0
    current.projectNames = Array.from(new Set([...current.projectNames, entry.task.projectName]))

    assigneeMap.set(entry.task.assignee, current)
  })

  return [...assigneeMap.values()].sort((left, right) => {
    const leftScore = left.blockedTasks * 3 + left.dueThisWeekTasks * 2 + left.openTasks
    const rightScore = right.blockedTasks * 3 + right.dueThisWeekTasks * 2 + right.openTasks
    return rightScore - leftScore
  })
}
