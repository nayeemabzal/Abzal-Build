import type {
  CrewTimeWorkspaceItem,
  CrewTimeWorkflowPathItem,
  FieldCaptureLinkedRecordView,
  FieldCaptureWorkflowPathItem,
  FieldCaptureWorkspaceItem,
  FieldCaptureWorkspaceView,
  PresetCoverageLaneView,
  ProjectOutcomeWorkspaceItem,
  ProjectOutcomeWorkflowPathItem,
  ProjectOutcomeWorkspaceView,
  RfiSubmittalLinkedRecordView,
  RfiSubmittalWorkflowPathItem,
  RfiSubmittalWorkspaceItem,
  ScheduleWorkspaceView,
} from './contracts'
import type {
  BuildChangeOrderAggregate,
  BuildCloseoutAggregate,
  BuildCommunicationWorkflowDraft,
  BuildDailyLogAggregate,
  BuildDocumentAggregate,
  BuildEmployeeRecord,
  BuildExpenseRecord,
  BuildFieldCaptureRecord,
  BuildFinanceAggregate,
  BuildLaborTimeEntryRecord,
  BuildPermitAggregate,
  BuildProjectAggregate,
  BuildPunchAggregate,
  BuildRfiSubmittalRecord,
  BuildTaskAggregate,
  BuildVendorAggregate,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'
import { TODAY, getDateDistanceInDays, buildPresetCoverageStatus, buildPresetPreviewItems } from './serviceConstants'
import {
  isCrewTimeThisWeek,
  getCrewTimeAttentionTone,
  getCrewTimeAttentionNote,
} from './crewTimeWorkspace'
import {
  getFieldCaptureAttentionTone,
  getFieldCaptureAttentionNote,
} from './fieldCaptureWorkspace'
import {
  getRfiSubmittalAttentionTone,
  getRfiSubmittalAttentionNote,
} from './rfiSubmittalWorkspace'
import {
  getProjectOutcomeAttentionTone,
  getProjectOutcomeAttentionNote,
} from './projectOutcomeWorkspace'
import { getChangeOrderNetValue } from './changeOrderServiceHelpers'
import { formatCurrency } from '../../utils/format'
import { getProjectDetailPath, getProjectScopedModulePath } from '../../utils/projectDetailRouting'
import {
  getProjectCarryingCostBudget,
  getProjectCarryingCostActual,
  getProjectDispositionTarget,
  getProjectOutcomeValue,
  getProjectActualOutcomeValue,
  hasProjectDispositionModule,
  isInvestmentStyleProject,
  supportsBudgetTracking,
} from '../../utils/projectFinancialMode'

export function buildSchedulePresetLanes(
  defaults: WorkspaceDefaultsRecord,
  items: ScheduleWorkspaceView['items'],
): ScheduleWorkspaceView['presetLanes'] {
  const inspectionWatchItems = items.filter(
    (item) =>
      item.event.eventType === 'Inspection' &&
      (item.needsConfirmation || item.conflictWatch || item.overdue),
  )
  const deliveryWatchItems = items.filter(
    (item) =>
      item.event.eventType === 'Delivery' &&
      (item.delayed || item.needsConfirmation || item.conflictWatch),
  )
  const accessWatchItems = items.filter(
    (item) =>
      (item.event.eventType === 'Sub Visit' ||
        item.event.eventType === 'Deadline' ||
        item.event.eventType === 'Milestone') &&
      (item.conflictWatch || item.overdue || item.needsConfirmation),
  )
  const inspectionWatchCount = inspectionWatchItems.length
  const deliveryWatchCount = deliveryWatchItems.length
  const accessWatchCount = accessWatchItems.length

  return [
    {
      id: 'inspection-notice',
      title: 'Inspection notice preset',
      detail:
        'Frames pre-inspection notice timing and responsibility so permit and approval windows can mature later without changing the schedule page.',
      metricLabel: 'Inspection watches',
      metricValue: inspectionWatchCount,
      status: buildPresetCoverageStatus(
        defaults.schedulePresetKeys,
        'inspection-notice',
        inspectionWatchCount,
      ),
      previewItems: buildPresetPreviewItems(
        inspectionWatchItems.map(
          (item) => `${item.event.projectName} · ${item.event.title} · ${item.event.eventDate}`,
        ),
      ),
      route: '/settings?editor=schedule-preset',
    },
    {
      id: 'delivery-window',
      title: 'Delivery-window preset',
      detail:
        'Keeps delivery timing, unload windows, and confirmation posture aligned with the future coordination workflow.',
      metricLabel: 'Delivery watches',
      metricValue: deliveryWatchCount,
      status: buildPresetCoverageStatus(
        defaults.schedulePresetKeys,
        'delivery-window',
        deliveryWatchCount,
      ),
      previewItems: buildPresetPreviewItems(
        deliveryWatchItems.map(
          (item) => `${item.event.projectName} · ${item.event.title} · ${item.event.eventDate}`,
        ),
      ),
      route: '/settings?editor=schedule-preset',
    },
    {
      id: 'site-access-window',
      title: 'Site-access preset',
      detail:
        'Holds trade access, milestone handoff, and deadline posture in one reusable lane instead of forcing page-local coordination rules later.',
      metricLabel: 'Trade / access watches',
      metricValue: accessWatchCount,
      status: buildPresetCoverageStatus(
        defaults.schedulePresetKeys,
        'site-access-window',
        accessWatchCount,
      ),
      previewItems: buildPresetPreviewItems(
        accessWatchItems.map(
          (item) => `${item.event.projectName} · ${item.event.title} · ${item.event.eventDate}`,
        ),
      ),
      route: '/settings?editor=schedule-preset',
    },
  ]
}

export function buildCrewTimeLinkedRecords(
  entry: BuildLaborTimeEntryRecord,
  project: BuildProjectAggregate | null,
  linkedLog: BuildDailyLogAggregate | null,
  linkedTask: BuildTaskAggregate | null,
  linkedExpense: BuildExpenseRecord | null,
): CrewTimeWorkspaceItem['linkedRecords'] {
  const records: CrewTimeWorkspaceItem['linkedRecords'] = []

  if (project) {
    records.push({
      id: project.id,
      linkedRecordType: 'project',
      label: project.name,
      detail: `${project.currentPhase} · ${project.financialMode}`,
      route: getProjectDetailPath(project.id, 'Tasks'),
    })
  }

  if (linkedLog && project) {
    records.push({
      id: linkedLog.id,
      linkedRecordType: 'daily-log',
      label: linkedLog.date,
      detail: `${linkedLog.linkedPhase} · ${linkedLog.workCompleted}`,
      route: getProjectDetailPath(project.id, 'Logs'),
    })
  }

  if (linkedTask && project) {
    records.push({
      id: linkedTask.id,
      linkedRecordType: 'task',
      label: linkedTask.title,
      detail: `${linkedTask.status} · ${linkedTask.phase} · ${linkedTask.assignee}`,
      route: getProjectDetailPath(project.id, 'Tasks'),
    })
  }

  if (linkedExpense && project) {
    records.push({
      id: linkedExpense.id,
      linkedRecordType: 'expense',
      label: linkedExpense.vendorOrPayee,
      detail: `${linkedExpense.category} · ${formatCurrency(linkedExpense.amount)} · ${linkedExpense.incurredDate}`,
      route: getProjectScopedModulePath('/finance', project.id),
    })
  }

  return records.slice(0, 4)
}

export function buildCrewTimeWorkflowPaths(
  item: Omit<CrewTimeWorkspaceItem, 'workflowPaths'>,
): CrewTimeWorkflowPathItem[] {
  const projectRoute =
    item.uncosted || item.budgetWatch
      ? getProjectDetailPath(item.entry.projectId, 'Budget')
      : item.linkedLog
        ? getProjectDetailPath(item.entry.projectId, 'Logs')
        : getProjectDetailPath(item.entry.projectId, 'Tasks')

  return [
    {
      id: `${item.entry.id}-project`,
      label: 'Open Project Lane',
      detail:
        item.uncosted || item.budgetWatch
          ? 'Carry labor-cost watch back into the project money lane.'
          : item.linkedLog
            ? 'Return to the linked project journal with labor context still visible.'
            : 'Carry the next labor move back into the project task lane.',
      route: projectRoute,
      status: item.uncosted || item.budgetWatch ? 'watch' : 'ready',
    },
    {
      id: `${item.entry.id}-finance`,
      label: 'Review Finance',
      detail: 'Compare labor cost against job-cost and project budget posture.',
      route: getProjectScopedModulePath('/finance', item.entry.projectId),
      status: item.uncosted || item.budgetWatch ? 'watch' : 'ready',
    },
    {
      id: `${item.entry.id}-team`,
      label: 'Review Team',
      detail: 'Check crew coverage, labor class posture, and assignment follow-through.',
      route: '/team',
      status: item.entry.overtimeHours > 0 ? 'watch' : 'ready',
    },
  ]
}

export function buildCrewTimeWorkspaceItems(
  entries: BuildLaborTimeEntryRecord[],
  projects: BuildProjectAggregate[],
  employees: BuildEmployeeRecord[],
  logs: BuildDailyLogAggregate[],
  tasks: BuildTaskAggregate[],
  expenses: BuildExpenseRecord[],
): CrewTimeWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const employeeMap = new Map(employees.map((employee) => [employee.id, employee]))
  const logMap = new Map(logs.map((log) => [log.id, log]))
  const taskMap = new Map(tasks.map((task) => [task.id, task]))

  return entries
    .map((entry) => {
      const linkedProject = projectMap.get(entry.projectId) ?? null
      const linkedEmployee = employeeMap.get(entry.employeeId) ?? null
      const linkedLog =
        (entry.linkedLogId ? logMap.get(entry.linkedLogId) : undefined) ??
        logs.find(
          (log) =>
            log.projectId === entry.projectId &&
            (log.linkedPhase === entry.phase ||
              getDateDistanceInDays(log.date, entry.workDate) <= 2),
        ) ??
        null
      const linkedTask =
        (entry.linkedTaskId ? taskMap.get(entry.linkedTaskId) : undefined) ??
        tasks.find(
          (task) =>
            task.projectId === entry.projectId &&
            (task.phase === entry.phase || task.assignee === entry.employeeName),
        ) ??
        null
      const linkedExpense =
        expenses
          .filter(
            (expense) =>
              expense.projectId === entry.projectId && expense.costType === 'labor',
          )
          .sort(
            (left, right) =>
              getDateDistanceInDays(left.incurredDate, entry.workDate) -
              getDateDistanceInDays(right.incurredDate, entry.workDate),
          )[0] ?? null

      const baseItem: Omit<CrewTimeWorkspaceItem, 'workflowPaths'> = {
        entry,
        linkedProject,
        linkedEmployee,
        linkedLog,
        linkedTask,
        linkedExpense,
        thisWeek: isCrewTimeThisWeek(entry.workDate),
        overtime: entry.overtimeHours > 0,
        uncosted: entry.costStatus !== 'costed',
        budgetWatch: entry.budgetStatus !== 'healthy',
        attentionTone: getCrewTimeAttentionTone(entry),
        attentionNote: getCrewTimeAttentionNote(entry),
        linkedRecords: buildCrewTimeLinkedRecords(
          entry,
          linkedProject,
          linkedLog,
          linkedTask,
          linkedExpense,
        ),
      }

      return {
        ...baseItem,
        workflowPaths: buildCrewTimeWorkflowPaths(baseItem),
      }
    })
    .sort((left, right) => {
      const toneWeight = {
        danger: 5,
        warning: 4,
        info: 3,
        success: 2,
        neutral: 1,
      }

      if (toneWeight[left.attentionTone] !== toneWeight[right.attentionTone]) {
        return toneWeight[right.attentionTone] - toneWeight[left.attentionTone]
      }

      return right.entry.workDate.localeCompare(left.entry.workDate)
    })
}

export function buildRfiSubmittalLinkedRecords(
  record: BuildRfiSubmittalRecord,
  linkedProject: BuildProjectAggregate | null,
  linkedVendor: BuildVendorAggregate | null,
  linkedDocuments: BuildDocumentAggregate[],
  linkedCommunications: BuildCommunicationWorkflowDraft[],
  linkedChangeOrders: BuildChangeOrderAggregate[],
): RfiSubmittalLinkedRecordView[] {
  const records: RfiSubmittalLinkedRecordView[] = []

  if (linkedProject) {
    records.push({
      id: linkedProject.id,
      linkedRecordType: 'project',
      label: linkedProject.name,
      detail: `${linkedProject.currentPhase} · ${linkedProject.financialMode}`,
      route: getProjectDetailPath(
        linkedProject.id,
        record.kind === 'submittal' ? 'Docs' : 'Logs',
      ),
    })
  }

  linkedDocuments.slice(0, 2).forEach((document) => {
    records.push({
      id: document.id,
      linkedRecordType: 'document',
      label: document.name,
      detail: `${document.category} · ${document.sourceLabel}`,
      route: getProjectScopedModulePath('/documents', record.projectId),
    })
  })

  const linkedCommunication = linkedCommunications[0]

  if (linkedCommunication) {
    records.push({
      id: linkedCommunication.id,
      linkedRecordType: 'communication',
      label: linkedCommunication.title,
      detail: `${linkedCommunication.category} · ${linkedCommunication.status}`,
      route: getProjectScopedModulePath('/communications', record.projectId),
    })
  }

  if (linkedVendor) {
    records.push({
      id: linkedVendor.id,
      linkedRecordType: 'vendor',
      label: linkedVendor.company,
      detail: `${linkedVendor.vendorKind} · ${linkedVendor.engagementStatus}`,
      route: getProjectScopedModulePath('/vendors', record.projectId),
    })
  }

  const linkedChangeOrder = linkedChangeOrders[0]

  if (linkedChangeOrder) {
    records.push({
      id: linkedChangeOrder.id,
      linkedRecordType: 'change-order',
      label: linkedChangeOrder.title,
      detail: `${linkedChangeOrder.approvalStatus} · ${formatCurrency(getChangeOrderNetValue(linkedChangeOrder))}`,
      route: getProjectDetailPath(record.projectId, 'Change Orders'),
    })
  }

  return records.slice(0, 5)
}

export function buildRfiSubmittalWorkflowPaths(
  item: Omit<RfiSubmittalWorkspaceItem, 'workflowPaths'>,
): RfiSubmittalWorkflowPathItem[] {
  const primaryProjectTab =
    item.costImpactWatch || item.linkedChangeOrders.length
      ? 'Change Orders'
      : !item.packetReady || item.record.kind === 'submittal'
        ? 'Docs'
        : item.scheduleImpactWatch || item.overdueResponse
          ? 'Permits'
          : 'Logs'

  const paths: RfiSubmittalWorkflowPathItem[] = [
    {
      id: `${item.record.id}-project`,
      label: 'Open Project Lane',
      detail:
        primaryProjectTab === 'Change Orders'
          ? 'Carry clarification impact back into project scope and cost control.'
          : primaryProjectTab === 'Docs'
            ? 'Keep the packet and record story connected inside the project workspace.'
            : primaryProjectTab === 'Permits'
              ? 'Return to project compliance timing with the clarification still visible.'
              : 'Push the next clarification move back into the field-memory lane.',
      route: getProjectDetailPath(item.record.projectId, primaryProjectTab),
      status:
        item.overdueResponse || !item.packetReady
          ? 'blocked'
          : item.costImpactWatch || item.scheduleImpactWatch || item.approvalWatch
            ? 'watch'
            : 'ready',
    },
    {
      id: `${item.record.id}-docs`,
      label: 'Review Docs',
      detail: 'Open project-scoped records and supporting packet context.',
      route: getProjectScopedModulePath('/documents', item.record.projectId),
      status: item.packetReady ? 'ready' : 'watch',
    },
    {
      id: `${item.record.id}-communications`,
      label: 'Review Comms',
      detail: 'Keep owner, vendor, and internal follow-through tied to the same job context.',
      route: getProjectScopedModulePath('/communications', item.record.projectId),
      status: item.awaitingResponse || item.returnedWithComments ? 'watch' : 'ready',
    },
  ]

  if (item.linkedVendor) {
    paths.push({
      id: `${item.record.id}-vendor`,
      label: 'Review Vendor Packet',
      detail: 'Check trade context, packet posture, and partner-side follow-through.',
      route: getProjectScopedModulePath('/vendors', item.record.projectId),
      status: item.packetReady ? 'ready' : 'watch',
    })
  }

  if (item.costImpactWatch || item.linkedChangeOrders.length) {
    paths.push({
      id: `${item.record.id}-change-orders`,
      label: 'Review Scope / Cost Watch',
      detail: 'Carry cost-impact clarifications into the project scope-control lane.',
      route: getProjectDetailPath(item.record.projectId, 'Change Orders'),
      status: item.costImpactWatch ? 'watch' : 'ready',
    })
  }

  return paths.slice(0, 5)
}

export function buildRfiSubmittalWorkspaceItems(
  records: BuildRfiSubmittalRecord[],
  projects: BuildProjectAggregate[],
  vendors: BuildVendorAggregate[],
  documents: BuildDocumentAggregate[],
  communications: BuildCommunicationWorkflowDraft[],
  changeOrders: BuildChangeOrderAggregate[],
): RfiSubmittalWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const vendorMap = new Map(vendors.map((vendor) => [vendor.id, vendor]))

  return records
    .map((record) => {
      const linkedProject = projectMap.get(record.projectId) ?? null
      const linkedVendor =
        (record.vendorId ? vendorMap.get(record.vendorId) : undefined) ??
        vendors.find((vendor) => vendor.company === record.vendorName) ??
        null
      const linkedDocuments = documents.filter((document) => {
        if (document.projectId !== record.projectId) {
          return false
        }

        if (!record.linkedDocumentLabels.length) {
          return false
        }

        const haystack = `${document.name} ${document.sourceLabel} ${document.category}`.toLowerCase()

        return record.linkedDocumentLabels.some((label) =>
          haystack.includes(label.toLowerCase()),
        )
      })
      const linkedCommunications = communications
        .filter((workflow) => workflow.projectId === record.projectId)
        .filter((workflow) =>
          record.linkedCommunicationTitle
            ? workflow.title === record.linkedCommunicationTitle ||
              workflow.linkedRecordLabel === record.linkedCommunicationTitle
            : true,
        )
        .slice(0, 3)
      const linkedChangeOrders = changeOrders
        .filter((changeOrder) => changeOrder.projectId === record.projectId)
        .filter((changeOrder) =>
          record.linkedChangeOrderTitle
            ? changeOrder.title === record.linkedChangeOrderTitle
            : record.costImpact !== 'none',
        )
        .slice(0, 3)

      const awaitingResponse =
        record.status === 'submitted' || record.status === 'awaiting-response'
      const returnedWithComments = record.status === 'returned-with-comments'
      const approvalWatch =
        record.kind === 'submittal' &&
        (awaitingResponse || returnedWithComments)
      const costImpactWatch = record.costImpact !== 'none'
      const scheduleImpactWatch = record.scheduleImpact !== 'none'
      const overdueResponse =
        Boolean(record.targetResponseDate) &&
        record.targetResponseDate! < TODAY &&
        record.status !== 'approved' &&
        record.status !== 'closed'
      const packetReady = record.packetStatus === 'ready'

      const baseItem: Omit<RfiSubmittalWorkspaceItem, 'workflowPaths'> = {
        record,
        linkedProject,
        linkedVendor,
        linkedDocuments,
        linkedCommunications,
        linkedChangeOrders,
        awaitingResponse,
        returnedWithComments,
        approvalWatch,
        costImpactWatch,
        scheduleImpactWatch,
        overdueResponse,
        packetReady,
        attentionTone: getRfiSubmittalAttentionTone(record),
        attentionNote: getRfiSubmittalAttentionNote(record),
        linkedRecords: buildRfiSubmittalLinkedRecords(
          record,
          linkedProject,
          linkedVendor,
          linkedDocuments,
          linkedCommunications,
          linkedChangeOrders,
        ),
      }

      return {
        ...baseItem,
        workflowPaths: buildRfiSubmittalWorkflowPaths(baseItem),
      }
    })
    .sort((left, right) => {
      const toneWeight = {
        danger: 5,
        warning: 4,
        info: 3,
        success: 2,
        neutral: 1,
      }

      if (toneWeight[left.attentionTone] !== toneWeight[right.attentionTone]) {
        return toneWeight[right.attentionTone] - toneWeight[left.attentionTone]
      }

      return left.record.nextActionDate.localeCompare(right.record.nextActionDate)
    })
}

export function buildProjectOutcomeWorkflowPaths(
  project: BuildProjectAggregate,
  linkedCloseout: BuildCloseoutAggregate | null,
): ProjectOutcomeWorkflowPathItem[] {
  return [
    {
      id: `${project.id}-project`,
      label: 'Open Project Workspace',
      detail: 'Return to the project budget and closeout lanes with the investment / rehab money posture still visible.',
      route: getProjectDetailPath(project.id, 'Budget'),
      status: 'ready',
    },
    {
      id: `${project.id}-finance`,
      label: 'Review Finance Lane',
      detail: 'Stay in the project-linked financial view for spend, carry, and outcome follow-through.',
      route: getProjectScopedModulePath('/finance', project.id),
      status: 'ready',
    },
    {
      id: `${project.id}-closeout`,
      label: 'Review Closeout Packet',
      detail: linkedCloseout
        ? 'The closeout packet already exists locally and can carry sale/disposition prep next.'
        : 'Closeout prep still needs a stronger packet posture before the outcome story is fully settled.',
      route: getProjectDetailPath(project.id, 'Closeout'),
      status: linkedCloseout ? 'watch' : 'blocked',
    },
    {
      id: `${project.id}-documents`,
      label: 'Review Supporting Records',
      detail: 'Keep before/after records, permit docs, and disposition backup tied to the same project.',
      route: getProjectScopedModulePath('/documents', project.id),
      status: 'ready',
    },
  ]
}

export function buildProjectOutcomeWorkspaceItems(
  projects: BuildProjectAggregate[],
  financeRows: BuildFinanceAggregate[],
  documentRows: BuildDocumentAggregate[],
  closeoutRows: BuildCloseoutAggregate[],
): ProjectOutcomeWorkspaceItem[] {
  const financeMap = new Map(financeRows.map((entry) => [entry.projectId, entry]))
  const closeoutMap = new Map(closeoutRows.map((entry) => [entry.projectId, entry]))

  return projects
    .filter((project) => supportsBudgetTracking(project.financialMode))
    .map((project) => {
      const linkedFinance = financeMap.get(project.id) ?? null
      const linkedCloseout = closeoutMap.get(project.id) ?? null
      const linkedDocuments = documentRows.filter((document) => document.projectId === project.id)
      const carryBudget = getProjectCarryingCostBudget(project.finance)
      const carryActual = getProjectCarryingCostActual(project.finance)
      const saleTarget = getProjectDispositionTarget(project.finance)
      const actualOutcome = getProjectActualOutcomeValue(project.finance)
      const hasDisposition =
        hasProjectDispositionModule(project) || isInvestmentStyleProject(project)
      const recordedSale =
        (project.finance.disposition?.actualSalePrice ?? 0) > 0 || actualOutcome !== 0
      const readyForSale =
        hasDisposition &&
        !recordedSale &&
        (project.status === 'Closeout' ||
          project.percentComplete >= 85 ||
          project.currentPhase.toLowerCase().includes('closeout') ||
          project.currentPhase.toLowerCase().includes('punch'))
      const carryWatch =
        carryBudget > 0 && (carryActual > carryBudget || carryActual >= carryBudget * 0.85)
      const saleWatch =
        hasDisposition &&
        !recordedSale &&
        (saleTarget <= 0 ||
          linkedDocuments.filter(
            (document) =>
              document.category.toLowerCase().includes('closeout') ||
              document.category.toLowerCase().includes('photo') ||
              document.isPermitDocument,
          ).length < 2)
      const outcomeWatch = !recordedSale && hasDisposition

      const item: ProjectOutcomeWorkspaceItem = {
        project,
        linkedFinance,
        linkedCloseout,
        linkedDocuments,
        readyForSale,
        saleWatch,
        carryWatch,
        recordedSale,
        outcomeWatch,
        attentionTone: 'neutral',
        attentionNote: '',
        workflowPaths: buildProjectOutcomeWorkflowPaths(project, linkedCloseout),
      }

      item.attentionTone = getProjectOutcomeAttentionTone(item)
      item.attentionNote = getProjectOutcomeAttentionNote(item)

      return item
    })
    .sort((left, right) => {
      const toneRank = { danger: 4, warning: 3, info: 2, success: 1, neutral: 0 }
      const toneDelta = toneRank[right.attentionTone] - toneRank[left.attentionTone]

      if (toneDelta !== 0) {
        return toneDelta
      }

      return (
        getProjectDispositionTarget(right.project.finance) -
        getProjectDispositionTarget(left.project.finance)
      )
    })
}

export function buildProjectOutcomeProjectCoverage(
  items: ProjectOutcomeWorkspaceItem[],
): ProjectOutcomeWorkspaceView['projectCoverage'] {
  return items.map((item) => ({
    projectId: item.project.id,
    projectName: item.project.name,
    clientName: item.project.clientName,
    projectType: item.project.projectType,
    financialMode: item.project.financialMode,
    currentPhase: item.project.currentPhase,
    saleTarget: getProjectDispositionTarget(item.project.finance),
    projectedOutcome: getProjectOutcomeValue(item.project.finance),
    actualOutcome: getProjectActualOutcomeValue(item.project.finance),
    carryWatch: item.carryWatch,
    readyForSale: item.readyForSale,
    recordedSale: item.recordedSale,
  }))
}

export function buildFieldCaptureLinkedRecords(
  capture: BuildFieldCaptureRecord,
  linkedProject: BuildProjectAggregate | null,
  linkedLog: BuildDailyLogAggregate | null,
  linkedPermit: BuildPermitAggregate | null,
  linkedPunch: BuildPunchAggregate | null,
  linkedDocuments: BuildDocumentAggregate[],
): FieldCaptureLinkedRecordView[] {
  const rows: FieldCaptureLinkedRecordView[] = []

  if (linkedProject) {
    rows.push({
      id: linkedProject.id,
      linkedRecordType: 'project',
      label: linkedProject.name,
      detail: `${linkedProject.currentPhase} · ${linkedProject.clientName}`,
      route: getProjectDetailPath(linkedProject.id, 'Logs'),
    })
  }

  if (linkedLog) {
    rows.push({
      id: linkedLog.id,
      linkedRecordType: 'daily-log',
      label: linkedLog.date,
      detail: linkedLog.workCompleted,
      route: getProjectDetailPath(linkedLog.projectId, 'Logs'),
    })
  }

  if (linkedPermit) {
    rows.push({
      id: linkedPermit.id,
      linkedRecordType: 'permit',
      label: linkedPermit.permitType,
      detail: `${linkedPermit.status} · ${linkedPermit.permitNumber}`,
      route: getProjectDetailPath(linkedPermit.projectId, 'Permits'),
    })
  }

  if (linkedPunch) {
    rows.push({
      id: linkedPunch.id,
      linkedRecordType: 'punch-item',
      label: linkedPunch.title,
      detail: `${linkedPunch.area} · ${linkedPunch.status}`,
      route: getProjectDetailPath(linkedPunch.projectId, 'Punch List'),
    })
  }

  linkedDocuments.slice(0, 3).forEach((document) => {
    rows.push({
      id: document.id,
      linkedRecordType: 'document',
      label: document.name,
      detail: `${document.category} · ${document.readiness}`,
      route: getProjectScopedModulePath('/documents', document.projectId),
    })
  })

  return rows
}

export function buildFieldCaptureWorkflowPaths(
  capture: BuildFieldCaptureRecord,
): FieldCaptureWorkflowPathItem[] {
  return [
    {
      id: `${capture.id}-project`,
      label: 'Open Project Workspace',
      detail: 'Return to the project lane that should own the field record next.',
      route: getProjectDetailPath(
        capture.projectId,
        capture.captureType === 'punch-proof' ? 'Punch List' : 'Logs',
      ),
      status: 'ready',
    },
    {
      id: `${capture.id}-records`,
      label: 'Review Document Hub',
      detail: 'Keep field capture packets, photo sets, and proof docs tied to the project document hub.',
      route: getProjectScopedModulePath('/documents', capture.projectId),
      status: capture.documentCoverageCount > 0 ? 'watch' : 'blocked',
    },
    {
      id: `${capture.id}-logs`,
      label: 'Review Daily Logs',
      detail: 'Anchor the offline capture back to the field-history lane instead of leaving it as a detached photo set.',
      route: getProjectScopedModulePath('/logs', capture.projectId),
      status: capture.linkedLogId ? 'ready' : 'watch',
    },
  ]
}

export function buildFieldCaptureWorkspaceItems(
  captures: BuildFieldCaptureRecord[],
  projects: BuildProjectAggregate[],
  logs: BuildDailyLogAggregate[],
  permits: BuildPermitAggregate[],
  punchItems: BuildPunchAggregate[],
  documents: BuildDocumentAggregate[],
): FieldCaptureWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const logMap = new Map(logs.map((entry) => [entry.id, entry]))
  const permitMap = new Map(permits.map((entry) => [entry.id, entry]))
  const punchMap = new Map(punchItems.map((entry) => [entry.id, entry]))
  const documentMap = new Map(documents.map((entry) => [entry.id, entry]))

  return captures
    .map((capture) => {
      const linkedProject = projectMap.get(capture.projectId) ?? null
      const linkedLog = capture.linkedLogId ? logMap.get(capture.linkedLogId) ?? null : null
      const linkedPermit = capture.linkedPermitId
        ? permitMap.get(capture.linkedPermitId) ?? null
        : null
      const linkedPunch = capture.linkedPunchId
        ? punchMap.get(capture.linkedPunchId) ?? null
        : null
      const linkedDocuments = capture.linkedDocumentIds
        .map((documentId) => documentMap.get(documentId))
        .filter((document): document is BuildDocumentAggregate => Boolean(document))

      const item: FieldCaptureWorkspaceItem = {
        capture,
        linkedProject,
        linkedLog,
        linkedPermit,
        linkedPunch,
        linkedDocuments,
        readyOffline: capture.offlineReady,
        markupWatch:
          capture.status === 'markup-watch' ||
          capture.markupStatus === 'in-progress' ||
          capture.markupStatus === 'needs-review',
        syncWatch: capture.status === 'sync-watch' || capture.syncBlocked,
        inspectionProof: capture.captureType === 'inspection-proof',
        deliveryProof: capture.captureType === 'delivery-proof',
        punchProof: capture.captureType === 'punch-proof',
        attentionTone: 'neutral',
        attentionNote: '',
        linkedRecords: buildFieldCaptureLinkedRecords(
          capture,
          linkedProject,
          linkedLog,
          linkedPermit,
          linkedPunch,
          linkedDocuments,
        ),
        workflowPaths: buildFieldCaptureWorkflowPaths(capture),
      }

      item.attentionTone = getFieldCaptureAttentionTone(capture)
      item.attentionNote = getFieldCaptureAttentionNote(capture)

      return item
    })
    .sort((left, right) => {
      const toneRank = { danger: 4, warning: 3, info: 2, success: 1, neutral: 0 }
      const toneDelta = toneRank[right.attentionTone] - toneRank[left.attentionTone]

      if (toneDelta !== 0) {
        return toneDelta
      }

      return right.capture.photoCount - left.capture.photoCount
    })
}

export function buildFieldCaptureProjectCoverage(
  items: FieldCaptureWorkspaceItem[],
): FieldCaptureWorkspaceView['projectCoverage'] {
  const projectMap = new Map<string, FieldCaptureWorkspaceView['projectCoverage'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.capture.projectId) ?? {
      projectId: item.capture.projectId,
      projectName: item.capture.projectName,
      clientName: item.capture.clientName,
      currentPhase: item.linkedProject?.currentPhase ?? item.capture.phase,
      readyOfflineCount: 0,
      markupWatchCount: 0,
      syncWatchCount: 0,
      photoCount: 0,
    }

    current.readyOfflineCount += item.readyOffline ? 1 : 0
    current.markupWatchCount += item.markupWatch ? 1 : 0
    current.syncWatchCount += item.syncWatch ? 1 : 0
    current.photoCount += item.capture.photoCount
    projectMap.set(item.capture.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore =
      left.syncWatchCount * 5 +
      left.markupWatchCount * 3 +
      left.readyOfflineCount * 2 +
      left.photoCount
    const rightScore =
      right.syncWatchCount * 5 +
      right.markupWatchCount * 3 +
      right.readyOfflineCount * 2 +
      right.photoCount

    return rightScore - leftScore
  })
}
