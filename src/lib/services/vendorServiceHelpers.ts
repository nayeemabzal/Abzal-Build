import { TODAY, isWithinCurrentWindow } from './serviceConstants'
import type {
  VendorWorkspaceItem,
  VendorWorkspaceView,
  WorkspaceSignalItem,
} from './contracts'
import type {
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
  BuildVendorDocumentDraft,
  BuildProjectAggregate,
  BuildTaskAggregate,
  BuildVendorQuery,
} from '../data/backendTypes'

export function getVendorSearchTerms(vendor: BuildVendorAggregate) {
  return Array.from(
    new Set(
      `${vendor.company} ${vendor.trade} ${vendor.contact} ${vendor.notes} ${vendor.paymentStatus}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((value) => value.length >= 3),
    ),
  )
}

export function taskMatchesVendor(task: BuildTaskAggregate, vendor: BuildVendorAggregate) {
  const taskText = `${task.title} ${task.phase} ${task.assignee} ${task.dependency ?? ''}`.toLowerCase()
  return getVendorSearchTerms(vendor).some((term) => taskText.includes(term))
}

export function punchMatchesVendor(punchItem: { responsibleTrade: string; title: string; notes: string }, vendor: BuildVendorAggregate) {
  const punchText = `${punchItem.responsibleTrade} ${punchItem.title} ${punchItem.notes}`.toLowerCase()
  return getVendorSearchTerms(vendor).some((term) => punchText.includes(term))
}

export function buildVendorWorkspaceItems(
  vendors: BuildVendorAggregate[],
  assignments: BuildVendorAssignmentDraft[],
  documents: BuildVendorDocumentDraft[],
  projects: BuildProjectAggregate[],
  tasks: BuildTaskAggregate[],
  permits: Array<{ projectId: string; projectName: string; status: string; inspections: Array<{ scheduledDate: string; result: string }> }>,
  punchItems: Array<{ projectId: string; responsibleTrade: string; title: string; notes: string; status: string }>,
): VendorWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))

  return vendors
    .map((vendor) => {
      const linkedProjectIds = new Set(vendor.projectIds)
      const linkedProjects = vendor.projectIds
        .map((projectId) => projectMap.get(projectId))
        .filter((project): project is BuildProjectAggregate => Boolean(project))
      const vendorAssignments = assignments.filter((assignment) => assignment.vendorId === vendor.id)
      const vendorDocuments = documents.filter((document) => document.vendorId === vendor.id)
      const activeAssignments = vendorAssignments.filter((assignment) => assignment.status !== 'complete')
      const relatedTasks = tasks.filter(
        (task) =>
          linkedProjectIds.has(task.projectId) &&
          task.status !== 'Done' &&
          taskMatchesVendor(task, vendor),
      )
      const permitTouchCount = permits.filter((permit) => {
        if (!linkedProjectIds.has(permit.projectId)) {
          return false
        }

        return permit.status !== 'Closed' || permit.inspections.some((inspection) => inspection.scheduledDate >= TODAY)
      }).length
      const punchWatchCount = punchItems.filter(
        (item) =>
          linkedProjectIds.has(item.projectId) &&
          item.status !== 'Closed' &&
          punchMatchesVendor(item, vendor),
      ).length
      const scheduledThisWeekCount = activeAssignments.filter((assignment) =>
        isWithinCurrentWindow(assignment.scheduledDate),
      ).length
      const atRisk =
        vendor.engagementStatus === 'watch' ||
        vendor.complianceStatus !== 'current' ||
        vendor.paymentWatchStatus !== 'clear' ||
        vendor.agreementStatus !== 'signed' ||
        activeAssignments.some((assignment) => assignment.status === 'needs-confirmation')

      return {
        vendor,
        linkedProjects,
        assignments: vendorAssignments,
        documents: vendorDocuments,
        scheduledThisWeekCount,
        openCoordinationCount: activeAssignments.length + relatedTasks.length,
        permitTouchCount,
        punchWatchCount,
        atRisk,
      }
    })
    .sort((left, right) => {
      const leftScore =
        (left.atRisk ? 200 : 0) +
        left.scheduledThisWeekCount * 12 +
        left.openCoordinationCount * 6 +
        (left.vendor.preferredPartner ? 4 : 0)
      const rightScore =
        (right.atRisk ? 200 : 0) +
        right.scheduledThisWeekCount * 12 +
        right.openCoordinationCount * 6 +
        (right.vendor.preferredPartner ? 4 : 0)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return right.vendor.lastActivityDate.localeCompare(left.vendor.lastActivityDate)
    })
}

export function matchesVendorFocus(item: VendorWorkspaceItem, focus: BuildVendorQuery['focus']) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'subcontractors') {
    return item.vendor.vendorKind === 'subcontractor'
  }

  if (focus === 'suppliers') {
    return item.vendor.vendorKind === 'vendor'
  }

  if (focus === 'compliance-watch') {
    return item.vendor.complianceStatus !== 'current' || item.documents.some((document) => document.status !== 'current' && document.status !== 'ready')
  }

  if (focus === 'payment-watch') {
    return item.vendor.paymentWatchStatus !== 'clear' || item.vendor.currentBalance > 0
  }

  if (focus === 'scheduled-this-week') {
    return item.scheduledThisWeekCount > 0
  }

  if (focus === 'preferred') {
    return item.vendor.preferredPartner
  }

  return item.vendor.engagementStatus === 'inactive'
}

export function matchesVendorSearch(item: VendorWorkspaceItem, search?: string) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return [
    item.vendor.company,
    item.vendor.trade,
    item.vendor.contact,
    item.vendor.phone,
    item.vendor.email,
    item.vendor.notes,
    item.vendor.paymentStatus,
    item.vendor.lastActivityDetail,
    item.vendor.coordinationOwner,
    ...item.linkedProjects.map((project) => `${project.name} ${project.currentPhase} ${project.status}`),
    ...item.assignments.map(
      (assignment) =>
        `${assignment.projectName} ${assignment.phase} ${assignment.status} ${assignment.linkedRecordLabel} ${assignment.nextAction}`,
    ),
    ...item.documents.map(
      (document) =>
        `${document.label} ${document.category} ${document.status} ${document.note} ${document.linkedProjectName ?? ''}`,
    ),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function buildVendorTradeBreakdown(items: VendorWorkspaceItem[]): VendorWorkspaceView['tradeBreakdown'] {
  const tradeMap = new Map<string, VendorWorkspaceView['tradeBreakdown'][number]>()

  items.forEach((item) => {
    const current = tradeMap.get(item.vendor.trade) ?? {
      trade: item.vendor.trade,
      partnerCount: 0,
      scheduledThisWeekCount: 0,
      complianceWatchCount: 0,
      paymentWatchCount: 0,
    }

    current.partnerCount += 1
    current.scheduledThisWeekCount += item.scheduledThisWeekCount
    current.complianceWatchCount += item.vendor.complianceStatus !== 'current' ? 1 : 0
    current.paymentWatchCount += item.vendor.paymentWatchStatus !== 'clear' ? 1 : 0
    tradeMap.set(item.vendor.trade, current)
  })

  return [...tradeMap.values()].sort((left, right) => {
    if (left.scheduledThisWeekCount !== right.scheduledThisWeekCount) {
      return right.scheduledThisWeekCount - left.scheduledThisWeekCount
    }

    return right.partnerCount - left.partnerCount
  })
}

export function buildVendorProjectCoverage(items: VendorWorkspaceItem[]): VendorWorkspaceView['projectCoverage'] {
  const projectMap = new Map<string, VendorWorkspaceView['projectCoverage'][number]>()

  items.forEach((item) => {
    item.linkedProjects.forEach((project) => {
      const current = projectMap.get(project.id) ?? {
        projectId: project.id,
        projectName: project.name,
        projectStatus: project.status,
        partnerCount: 0,
        scheduledThisWeekCount: 0,
        paymentWatchCount: 0,
        complianceWatchCount: 0,
      }

      current.partnerCount += 1
      current.scheduledThisWeekCount += item.assignments.filter(
        (assignment) =>
          assignment.projectId === project.id && isWithinCurrentWindow(assignment.scheduledDate),
      ).length
      current.paymentWatchCount += item.vendor.paymentWatchStatus !== 'clear' ? 1 : 0
      current.complianceWatchCount += item.vendor.complianceStatus !== 'current' ? 1 : 0
      projectMap.set(project.id, current)
    })
  })

  return [...projectMap.values()].sort((left, right) => {
    if (left.scheduledThisWeekCount !== right.scheduledThisWeekCount) {
      return right.scheduledThisWeekCount - left.scheduledThisWeekCount
    }

    return right.partnerCount - left.partnerCount
  })
}

export function buildVendorSignals(items: VendorWorkspaceItem[]): WorkspaceSignalItem[] {
  const assignmentSignals = items.flatMap((item) =>
    item.assignments
      .filter((assignment) => assignment.status !== 'complete')
      .slice(0, 1)
      .map((assignment) => ({
        id: `vendor-assignment-${assignment.id}`,
        date: assignment.scheduledDate,
        title: `${item.vendor.company} scheduled`,
        detail: `${assignment.projectName} · ${assignment.phase} · ${assignment.nextAction}`,
        moduleLabel: 'Vendors',
        tone:
          assignment.status === 'needs-confirmation'
            ? ('warning' as const)
            : ('info' as const),
      })),
  )

  const complianceSignals = items.flatMap((item) =>
    item.documents
      .filter((document) => document.status === 'expiring-soon' || document.status === 'missing')
      .slice(0, 1)
      .map((document) => ({
        id: `vendor-document-${document.id}`,
        date: document.expiresOn ?? document.updatedAt,
        title: `${item.vendor.company} compliance watch`,
        detail: `${document.label} · ${document.status}`,
        moduleLabel: 'Compliance',
        tone: document.status === 'missing' ? ('danger' as const) : ('warning' as const),
      })),
  )

  const paymentSignals = items
    .filter((item) => item.vendor.paymentWatchStatus !== 'clear' || item.vendor.currentBalance > 0)
    .map((item) => ({
      id: `vendor-payment-${item.vendor.id}`,
      date: item.vendor.lastActivityDate,
      title: `${item.vendor.company} payment watch`,
      detail: `${item.vendor.paymentStatus} · ${item.vendor.currentBalance.toLocaleString('en-US', {
        style: 'currency',
        currency: 'USD',
        maximumFractionDigits: 0,
      })} open`,
      moduleLabel: 'Finance',
      tone:
        item.vendor.paymentWatchStatus === 'hold'
          ? ('danger' as const)
          : ('warning' as const),
    }))

  return [...assignmentSignals, ...complianceSignals, ...paymentSignals]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 8)
}
