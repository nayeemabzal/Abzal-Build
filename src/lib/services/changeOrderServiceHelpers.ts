import { getElapsedDaysFrom, getDaysUntil } from './serviceConstants'
import type {
  ChangeOrderWorkspaceItem,
  ChangeOrderWorkspaceView,
} from './contracts'
import type {
  BuildChangeOrderAggregate,
  BuildChangeOrderQuery,
  BuildDocumentAggregate,
  BuildProjectAggregate,
  BuildTaskAggregate,
  BuildDailyLogAggregate,
} from '../data/backendTypes'

export function isChangeOrderApproved(approvalStatus: string) {
  return approvalStatus.toLowerCase() === 'approved'
}

export function getChangeOrderNetValue(changeOrder: BuildChangeOrderAggregate) {
  return changeOrder.addedCost - changeOrder.creditAmount
}

export function getChangeOrderKeywordTerms(changeOrder: BuildChangeOrderAggregate) {
  return Array.from(
    new Set(
      `${changeOrder.title} ${changeOrder.originalScopeReference} ${changeOrder.requestedBy}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((value) => value.length >= 4),
    ),
  )
}

export function matchesChangeOrderDocument(
  document: BuildDocumentAggregate,
  changeOrder: BuildChangeOrderAggregate,
) {
  if (document.projectId !== changeOrder.projectId) {
    return false
  }

  const documentText = `${document.name} ${document.category} ${document.sourceLabel}`.toLowerCase()
  const coTitle = changeOrder.title.toLowerCase()
  const signedDoc = changeOrder.signedDoc.toLowerCase()

  return (
    document.sourceType === 'Change Order' ||
    document.sourceLabel.toLowerCase() === coTitle ||
    documentText.includes(coTitle) ||
    (signedDoc.includes('.pdf') && documentText.includes(signedDoc.replace('.pdf', ''))) ||
    getChangeOrderKeywordTerms(changeOrder).some((term) => documentText.includes(term))
  )
}

export function matchesChangeOrderTask(task: BuildTaskAggregate, changeOrder: BuildChangeOrderAggregate) {
  if (task.projectId !== changeOrder.projectId) {
    return false
  }

  const taskText = `${task.title} ${task.phase} ${task.assignee} ${task.dependency ?? ''}`.toLowerCase()
  const changeOrderTerms = getChangeOrderKeywordTerms(changeOrder)

  return (
    changeOrderTerms.some((term) => taskText.includes(term)) ||
    taskText.includes('approval') ||
    taskText.includes('change order') ||
    taskText.includes('alternate') ||
    taskText.includes('scope')
  )
}

export function matchesChangeOrderLog(log: BuildDailyLogAggregate, changeOrder: BuildChangeOrderAggregate) {
  if (log.projectId !== changeOrder.projectId) {
    return false
  }

  const logText =
    `${log.workCompleted} ${log.blockers} ${log.clientConversations} ${log.deliveries}`.toLowerCase()
  const changeOrderTerms = getChangeOrderKeywordTerms(changeOrder)

  return (
    changeOrderTerms.some((term) => logText.includes(term)) ||
    logText.includes('change order') ||
    logText.includes('approval') ||
    logText.includes('alternate')
  )
}

export function buildChangeOrderWorkspaceItems(
  changeOrders: BuildChangeOrderAggregate[],
  projects: BuildProjectAggregate[],
  documents: BuildDocumentAggregate[],
  tasks: BuildTaskAggregate[],
  logs: BuildDailyLogAggregate[],
): ChangeOrderWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))

  return changeOrders
    .map((changeOrder) => {
      const project = projectMap.get(changeOrder.projectId)

      if (!project) {
        return null
      }

      const linkedDocuments = documents
        .filter((document) => matchesChangeOrderDocument(document, changeOrder))
        .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
      const linkedTasks = tasks
        .filter((task) => matchesChangeOrderTask(task, changeOrder))
        .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
        .slice(0, 5)
      const linkedLogs = logs
        .filter((log) => matchesChangeOrderLog(log, changeOrder))
        .sort((left, right) => right.date.localeCompare(left.date))
        .slice(0, 4)

      const latestReferenceDate =
        linkedDocuments[0]?.uploadedOn ??
        linkedLogs[0]?.date ??
        project.nextMilestoneDate ??
        project.startDate
      const netValue = getChangeOrderNetValue(changeOrder)
      const packetReady =
        linkedDocuments.length > 0 ||
        changeOrder.signedDoc.toLowerCase().includes('.pdf') ||
        changeOrder.signedDoc.toLowerCase().includes('signed')
      const invoicingReady =
        isChangeOrderApproved(changeOrder.approvalStatus) &&
        !changeOrder.invoiceImpact.toLowerCase().includes('pending')
      const marginRisk =
        netValue >= 4000 || project.budgetUsedPercent >= 70 || project.health !== 'Healthy'
      const scheduleRisk = changeOrder.timeExtensionDays > 0
      const approvalAgingDays = getElapsedDaysFrom(latestReferenceDate)

      const attentionTone =
        !isChangeOrderApproved(changeOrder.approvalStatus)
          ? ('warning' as const)
          : scheduleRisk || marginRisk
            ? ('danger' as const)
            : invoicingReady
              ? ('success' as const)
              : ('info' as const)

      return {
        changeOrder,
        clientName: project.clientName,
        currentPhase: project.currentPhase,
        netValue,
        linkedDocuments,
        linkedTasks,
        linkedLogs,
        approvalAgingDays,
        packetReady,
        invoicingReady,
        marginRisk,
        scheduleRisk,
        attentionTone,
      }
    })
    .filter(Boolean)
    .sort((left, right) => {
      const leftItem = left as ChangeOrderWorkspaceItem
      const rightItem = right as ChangeOrderWorkspaceItem
      const leftScore =
        (!isChangeOrderApproved(leftItem.changeOrder.approvalStatus) ? 280 : 0) +
        (leftItem.marginRisk ? 160 : 0) +
        (leftItem.scheduleRisk ? 120 : 0) +
        (!leftItem.packetReady ? 90 : 0) +
        Math.min(leftItem.approvalAgingDays, 30)
      const rightScore =
        (!isChangeOrderApproved(rightItem.changeOrder.approvalStatus) ? 280 : 0) +
        (rightItem.marginRisk ? 160 : 0) +
        (rightItem.scheduleRisk ? 120 : 0) +
        (!rightItem.packetReady ? 90 : 0) +
        Math.min(rightItem.approvalAgingDays, 30)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return rightItem.netValue - leftItem.netValue
    }) as ChangeOrderWorkspaceItem[]
}

export function matchesChangeOrderFocus(
  item: ChangeOrderWorkspaceItem,
  focus: BuildChangeOrderQuery['focus'],
) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'awaiting-approval') {
    return !isChangeOrderApproved(item.changeOrder.approvalStatus)
  }

  if (focus === 'approved') {
    return isChangeOrderApproved(item.changeOrder.approvalStatus)
  }

  if (focus === 'time-impact') {
    return item.scheduleRisk
  }

  if (focus === 'cost-watch') {
    return item.marginRisk
  }

  return !item.packetReady
}

export function matchesChangeOrderSearch(item: ChangeOrderWorkspaceItem, search?: string) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return [
    item.changeOrder.projectName,
    item.clientName,
    item.currentPhase,
    item.changeOrder.title,
    item.changeOrder.description,
    item.changeOrder.originalScopeReference,
    item.changeOrder.requestedBy,
    item.changeOrder.approvalStatus,
    item.changeOrder.signedDoc,
    item.changeOrder.invoiceImpact,
    ...item.linkedDocuments.map(
      (document) =>
        `${document.name} ${document.category} ${document.sourceLabel} ${document.uploadedBy}`,
    ),
    ...item.linkedTasks.map(
      (task) => `${task.title} ${task.assignee} ${task.phase} ${task.dependency ?? ''}`,
    ),
    ...item.linkedLogs.map(
      (log) => `${log.date} ${log.workCompleted} ${log.clientConversations} ${log.blockers}`,
    ),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function buildChangeOrderProjectSnapshots(
  items: ChangeOrderWorkspaceItem[],
): ChangeOrderWorkspaceView['projectSnapshots'] {
  const projectMap = new Map<string, ChangeOrderWorkspaceView['projectSnapshots'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.changeOrder.projectId) ?? {
      projectId: item.changeOrder.projectId,
      projectName: item.changeOrder.projectName,
      clientName: item.clientName,
      currentPhase: item.currentPhase,
      openChangeOrders: 0,
      pendingValue: 0,
      approvedValue: 0,
      timeImpactDays: 0,
    }

    current.openChangeOrders += isChangeOrderApproved(item.changeOrder.approvalStatus) ? 0 : 1
    current.pendingValue += isChangeOrderApproved(item.changeOrder.approvalStatus) ? 0 : item.netValue
    current.approvedValue += isChangeOrderApproved(item.changeOrder.approvalStatus) ? item.netValue : 0
    current.timeImpactDays += item.changeOrder.timeExtensionDays
    projectMap.set(item.changeOrder.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore = left.pendingValue + left.timeImpactDays * 500
    const rightScore = right.pendingValue + right.timeImpactDays * 500

    if (leftScore !== rightScore) {
      return rightScore - leftScore
    }

    return left.projectName.localeCompare(right.projectName)
  })
}
