import type { ProjectRecord } from '../data/types'
import type {
  TaskWorkspaceItem,
  CompanyWorkspaceView,
  PresetCoverageLaneView,
} from '../lib/services/contracts'
import type { BuildVendorAggregate } from '../lib/data/backendTypes'
import { formatCurrency, formatCompactDate } from './format'
import { getFilteredPresetWatchRows } from './presetWatch'

export const TODAY = '2026-03-23'

export type InspectionEntry = ReturnType<typeof getInspectionEntries>[number]

export function getInspectionEntries(project: ProjectRecord) {
  return project.permits.flatMap((permit) =>
    permit.inspections.map((inspection) => ({
      ...inspection,
      permitType: permit.permitType,
      permitStatus: permit.status,
    })),
  )
}

export function getRecentActivity(project: ProjectRecord) {
  return [
    ...project.logs.map((log) => ({
      id: `log-${log.id}`,
      date: log.date,
      title: 'Daily log updated',
      detail: `${log.weather} · ${log.crewOnSite} · ${log.workCompleted}`,
      tone: 'info' as const,
    })),
    ...project.documents.map((document) => ({
      id: `doc-${document.id}`,
      date: document.uploadedOn,
      title: 'Document uploaded',
      detail: `${document.name} linked to ${document.sourceType} · ${document.sourceLabel}`,
      tone: 'neutral' as const,
    })),
    ...project.changeOrders.map((changeOrder) => ({
      id: `co-${changeOrder.id}`,
      date: project.nextMilestoneDate,
      title:
        changeOrder.approvalStatus === 'Approved'
          ? 'Change order approved'
          : 'Change order awaiting action',
      detail: `${changeOrder.title} · ${changeOrder.approvalStatus}`,
      tone:
        changeOrder.approvalStatus === 'Approved'
          ? ('success' as const)
          : ('warning' as const),
    })),
  ].sort((left, right) => right.date.localeCompare(left.date))
}

export function getNextActions(project: ProjectRecord, taskRows: TaskWorkspaceItem[]) {
  const inspections = getInspectionEntries(project)
  const blockedTask = taskRows.find((entry) => entry.task.blocked)
  const pendingSelection = project.selections.find(
    (selection) => !['Approved', 'Installed', 'Delivered'].includes(selection.approvalStatus),
  )
  const pendingChangeOrder = project.changeOrders.find(
    (changeOrder) => changeOrder.approvalStatus !== 'Approved',
  )
  const upcomingDelivery = project.schedule.find(
    (item) => item.type === 'Delivery' && item.date >= TODAY,
  )

  return [
    blockedTask
      ? {
          id: blockedTask.task.id,
          title: blockedTask.task.title,
          detail: blockedTask.blockerDetail,
          tone: 'danger' as const,
        }
      : null,
    pendingChangeOrder
      ? {
          id: pendingChangeOrder.id,
          title: `Advance ${pendingChangeOrder.title}`,
          detail: `${pendingChangeOrder.approvalStatus} · ${formatCurrency(
            pendingChangeOrder.addedCost - pendingChangeOrder.creditAmount,
          )}`,
          tone: 'warning' as const,
        }
      : null,
    pendingSelection
      ? {
          id: pendingSelection.id,
          title: `Finalize ${pendingSelection.category}`,
          detail: `${pendingSelection.selectedItem} · ${pendingSelection.approvalStatus}`,
          tone: 'info' as const,
        }
      : null,
    inspections[0]
      ? {
          id: inspections[0].id,
          title: inspections[0].inspectionType,
          detail: `${inspections[0].result} · ${formatCompactDate(inspections[0].scheduledDate)}`,
          tone:
            inspections[0].result === 'Scheduled'
              ? ('warning' as const)
              : ('info' as const),
        }
      : null,
    upcomingDelivery
      ? {
          id: upcomingDelivery.id,
          title: upcomingDelivery.title,
          detail: `${upcomingDelivery.status} · ${formatCompactDate(upcomingDelivery.date)}`,
          tone:
            upcomingDelivery.status === 'Delayed'
              ? ('danger' as const)
              : ('info' as const),
        }
      : null,
  ].filter(Boolean)
}

export function getBudgetRiskCategories(project: ProjectRecord) {
  return [...project.finance.categories]
    .map((category) => ({
      ...category,
      remaining: category.estimated - Math.max(category.actual, category.committed),
    }))
    .sort((left, right) => left.remaining - right.remaining)
    .slice(0, 3)
}

export function getStatusTone(value?: string) {
  if (!value) {
    return 'neutral' as const
  }

  const normalized = value.toLowerCase()

  if (
    normalized.includes('blocked') ||
    normalized.includes('delayed') ||
    normalized.includes('missing') ||
    normalized.includes('expired') ||
    normalized.includes('overdue')
  ) {
    return 'danger' as const
  }

  if (
    normalized.includes('pending') ||
    normalized.includes('await') ||
    normalized.includes('not started') ||
    normalized.includes('needs') ||
    normalized.includes('requested') ||
    normalized.includes('open') ||
    normalized.includes('review') ||
    normalized.includes('watch')
  ) {
    return 'warning' as const
  }

  if (
    normalized.includes('scheduled') ||
    normalized.includes('confirmed') ||
    normalized.includes('planned') ||
    normalized.includes('draft')
  ) {
    return 'info' as const
  }

  if (
    normalized.includes('approved') ||
    normalized.includes('complete') ||
    normalized.includes('installed') ||
    normalized.includes('delivered') ||
    normalized.includes('uploaded') ||
    normalized.includes('ready') ||
    normalized.includes('registered') ||
    normalized.includes('collected') ||
    normalized.includes('passed')
  ) {
    return 'success' as const
  }

  return 'neutral' as const
}

export function getDocumentWatchRows(
  project: ProjectRecord,
  inspections: ReturnType<typeof getInspectionEntries>,
  pendingChangeOrders: ProjectRecord['changeOrders'],
  pendingSelections: ProjectRecord['selections'],
) {
  const hasInspectionDocs = project.documents.some((document) => document.sourceType === 'Inspection')
  const hasChangeOrderDocs = project.documents.some(
    (document) => document.sourceType === 'Change Order',
  )
  const hasSelectionDocs = project.documents.some((document) => document.sourceType === 'Selection')
  const hasCloseoutDocs = project.documents.some((document) => document.sourceType === 'Closeout')
  const projectVisibleCount = project.documents.filter((document) => document.projectLevelVisible).length

  return [
    inspections.length && !hasInspectionDocs
      ? {
          id: 'inspection-doc-gap',
          title: 'Inspection packet coverage needs a project-visible file',
          detail: `${inspections.length} inspection record${inspections.length === 1 ? '' : 's'} exist, but the broader project hub is not yet carrying an inspection-linked upload for the current mix.`,
          tone: 'warning' as const,
        }
      : null,
    pendingChangeOrders.length && !hasChangeOrderDocs
      ? {
          id: 'change-order-doc-gap',
          title: 'Pending scope changes still need packet visibility',
          detail: `${pendingChangeOrders.length} change order${pendingChangeOrders.length === 1 ? '' : 's'} remain open, but no change-order-linked document is currently visible from the project hub.`,
          tone: 'warning' as const,
        }
      : null,
    pendingSelections.length && !hasSelectionDocs
      ? {
          id: 'selection-doc-gap',
          title: 'Selection approvals are still light on supporting records',
          detail: `${pendingSelections.length} pending selection${pendingSelections.length === 1 ? '' : 's'} remain visible, but the project hub is not yet carrying a linked selection spec or cut sheet for this job.`,
          tone: 'warning' as const,
        }
      : null,
    (project.status === 'Closeout' || project.closeout.warrantyItems.length > 0) && !hasCloseoutDocs
      ? {
          id: 'closeout-doc-gap',
          title: 'Turnover packet still needs closeout-linked visibility',
          detail: 'Closeout and warranty posture are now visible from the project frame, but the project hub is not yet surfacing a closeout-linked packet item for this job.',
          tone: 'info' as const,
        }
      : null,
    project.documents.length > 0 && projectVisibleCount === 0
      ? {
          id: 'project-hub-visibility-gap',
          title: 'Files exist, but none are marked project-visible',
          detail: 'Record-level ownership is present, but the broader project hub will remain hard to brief from until at least one linked file is visible at the project layer.',
          tone: 'danger' as const,
        }
      : null,
  ].filter(Boolean)
}

export function getCloseoutReadinessRows(project: ProjectRecord) {
  return [
    {
      id: 'final-invoice',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Final cost summary' : 'Final invoice',
      value: project.closeout.finalInvoice,
    },
    {
      id: 'final-photos',
      label: 'Final photos',
      value: project.closeout.finalPhotos,
    },
    {
      id: 'signed-completion',
      label: 'Signed completion',
      value: project.closeout.signedCompletion,
    },
    {
      id: 'warranty-docs',
      label: 'Warranty docs',
      value: project.closeout.warrantyDocs,
    },
    {
      id: 'manuals',
      label: 'Manuals',
      value: project.closeout.manuals,
    },
    {
      id: 'inspection-approvals',
      label: 'Inspection approvals',
      value: project.closeout.inspectionApprovals,
    },
    {
      id: 'product-registrations',
      label: 'Product registrations',
      value: project.closeout.productRegistrations,
    },
    {
      id: 'lien-waivers',
      label: 'Lien waivers',
      value: project.closeout.lienWaivers,
    },
    {
      id: 'punch-complete',
      label: 'Punch posture',
      value: project.closeout.punchListComplete,
    },
  ]
}

export function getProjectPresetWatchRows(
  project: ProjectRecord,
  companyWorkspace: CompanyWorkspaceView,
): PresetCoverageLaneView[] {
  return getFilteredPresetWatchRows(
    [project.name, project.clientName, project.currentPhase],
    companyWorkspace,
  )
}
