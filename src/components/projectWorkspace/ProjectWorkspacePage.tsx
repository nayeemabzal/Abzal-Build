import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import EstimateLineItemTable from '../estimates/EstimateLineItemTable'
import EstimateVersionSwitcher from '../estimates/EstimateVersionSwitcher'
import {
  ProjectActivePane,
  ProjectCommandHeader,
  ProjectContextRail,
  ProjectModuleRail,
  ProjectPanelSection,
  ProjectStatusStrip,
  ProjectWorkspaceShell,
  type ProjectModuleItem,
  type ProjectStatusItem,
} from './ProjectWorkspaceLayout'
import {
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { ProjectRecord } from '../../data/types'
import type {
  CommunicationWorkspaceView,
  CompanyWorkspaceView,
  EstimateWorkspaceView,
  FinanceOverviewView,
  TaskWorkspaceItem,
} from '../../lib/services/contracts'
import type { BuildVendorAggregate } from '../../lib/data/backendTypes'
import { formatCompactDate, formatCurrency, formatPercent } from '../../utils/format'
import {
  getEstimateDetailPath,
  getEstimateWorkspacePath,
  getProjectScopedModulePath,
} from '../../utils/projectDetailRouting'
import { getProjectEstimateVariance } from '../../utils/estimateVariance'
import {
  getProjectDisplayType,
  getProjectPrimaryMetric,
  getProjectProfitLabel,
  getProjectProfitValue,
  getProjectWatchMetric,
} from '../../utils/projectFinancialMode'

export type ProjectWorkspaceModuleId =
  | 'overview'
  | 'financials'
  | 'estimator'
  | 'inspections'
  | 'documents'
  | 'progress'

interface ProjectWorkspacePageProps {
  project: ProjectRecord
  vendors: BuildVendorAggregate[]
  taskRows: TaskWorkspaceItem[]
  recentCompletions: TaskWorkspaceItem[]
  estimateWorkspace: EstimateWorkspaceView
  financeOverview: FinanceOverviewView | null
  communicationWorkspace: CommunicationWorkspaceView
  companyWorkspace: CompanyWorkspaceView
  activeModule: ProjectWorkspaceModuleId
  onSelectModule: (moduleId: ProjectWorkspaceModuleId) => void
  returnToProjectsPath: string
  returnToProjectsLabel: string
  openingIntentLabel?: string | null
  onRefresh: () => void
}

function ProjectWorkspaceFeed({
  children,
  compact = false,
}: {
  children: React.ReactNode
  compact?: boolean
}) {
  return (
    <div className={`project-workspace-feed${compact ? ' compact' : ''}`}>{children}</div>
  )
}

function ProjectWorkspaceFeedRow({
  eyebrow,
  title,
  detail,
  meta,
  side,
  to,
}: {
  eyebrow?: React.ReactNode
  title: React.ReactNode
  detail?: React.ReactNode
  meta?: React.ReactNode
  side?: React.ReactNode
  to?: string
}) {
  const content = (
    <>
      <div className="project-workspace-feed-row-main">
        <div className="project-workspace-feed-row-copy">
          {eyebrow ? (
            <span className="project-workspace-feed-row-eyebrow">{eyebrow}</span>
          ) : null}
          <strong className="project-workspace-feed-row-title">{title}</strong>
          {detail ? (
            <p className="project-workspace-feed-row-detail">{detail}</p>
          ) : null}
        </div>
        {meta ? <div className="project-workspace-feed-row-meta">{meta}</div> : null}
      </div>
      {side ? <div className="project-workspace-feed-row-side">{side}</div> : null}
    </>
  )

  if (to) {
    return (
      <Link className="project-workspace-feed-row project-workspace-feed-row-link" to={to}>
        {content}
      </Link>
    )
  }

  return <div className="project-workspace-feed-row">{content}</div>
}

function ProjectWorkspaceStatusBand({
  children,
}: {
  children: React.ReactNode
}) {
  return <div className="project-workspace-status-band">{children}</div>
}

function ProjectWorkspaceStatusCell({
  label,
  value,
  detail,
  tone = 'neutral',
}: {
  label: React.ReactNode
  value: React.ReactNode
  detail?: React.ReactNode
  tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}) {
  return (
    <div className="project-workspace-status-cell" data-tone={tone}>
      <span>{label}</span>
      <strong>{value}</strong>
      {detail ? <small>{detail}</small> : null}
    </div>
  )
}

const TODAY = '2026-03-23'

const financialWorkspaceTabs = [
  { id: 'summary', label: 'Summary' },
  { id: 'scope', label: 'Scope' },
  { id: 'change-orders', label: 'Change Orders' },
  { id: 'labor', label: 'Labor' },
  { id: 'subs', label: 'Subs' },
  { id: 'expenses', label: 'Expenses' },
] as const

type FinancialWorkspaceTabId = (typeof financialWorkspaceTabs)[number]['id']

const estimatorWorkspaceTabs = [
  { id: 'lines', label: 'Line Items' },
  { id: 'groups', label: 'Scope / Groups' },
  { id: 'versions', label: 'Versions' },
  { id: 'outputs', label: 'Outputs' },
  { id: 'quotes', label: 'Material Quotes' },
] as const

type EstimatorWorkspaceTabId = (typeof estimatorWorkspaceTabs)[number]['id']
const inspectionWorkspaceTabs = [
  { id: 'inspections', label: 'Inspections' },
  { id: 'permits', label: 'Permits' },
  { id: 'results', label: 'Results' },
  { id: 'files', label: 'Files' },
] as const

type InspectionWorkspaceTabId = (typeof inspectionWorkspaceTabs)[number]['id']
type ProjectPaneAnchorItem = {
  href: string
  label: string
  count?: number
}

function getInspectionEntries(project: ProjectRecord) {
  return project.permits.flatMap((permit) =>
    permit.inspections.map((inspection) => ({
      ...inspection,
      permitType: permit.permitType,
      permitStatus: permit.status,
    })),
  )
}

function getRecentActivity(project: ProjectRecord) {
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
      detail: `${document.name} linked to ${document.sourceType}`,
      tone: 'neutral' as const,
    })),
    ...project.changeOrders.map((changeOrder) => ({
      id: `co-${changeOrder.id}`,
      date: project.nextMilestoneDate,
      title: changeOrder.approvalStatus === 'Approved' ? 'Change order approved' : 'Change order awaiting action',
      detail: `${changeOrder.title} · ${changeOrder.approvalStatus}`,
      tone: changeOrder.approvalStatus === 'Approved' ? ('success' as const) : ('warning' as const),
    })),
  ].sort((left, right) => right.date.localeCompare(left.date))
}

function getStatusTone(value?: string) {
  const normalized = value?.toLowerCase() ?? ''
  if (!normalized) return 'neutral' as const
  if (/(blocked|delayed|missing|expired|overdue|risk)/.test(normalized)) return 'danger' as const
  if (/(pending|await|needs|requested|open|review|watch)/.test(normalized)) return 'warning' as const
  if (/(scheduled|confirmed|planned|draft)/.test(normalized)) return 'info' as const
  if (/(approved|complete|installed|delivered|uploaded|ready|passed|healthy)/.test(normalized)) return 'success' as const
  return 'neutral' as const
}

function getInvoiceTone(status: string) {
  if (status === 'overdue') return 'danger' as const
  if (status === 'draft' || status === 'partially-paid') return 'warning' as const
  if (status === 'paid') return 'success' as const
  return 'info' as const
}

function getExpenseTone(status: string) {
  if (status === 'posted') return 'success' as const
  if (status === 'committed') return 'warning' as const
  return 'info' as const
}

function getFinanceWatchTone(status: 'healthy' | 'watch' | 'needs-billing' | 'over') {
  if (status === 'over') return 'danger' as const
  if (status === 'watch' || status === 'needs-billing') return 'warning' as const
  return 'success' as const
}

function hasReadyStatus(value?: string) {
  return /(approved|complete|ready|signed|delivered|current|clear|passed)/i.test(value ?? '')
}

export default function ProjectWorkspacePage({
  project,
  vendors,
  taskRows,
  recentCompletions,
  estimateWorkspace,
  financeOverview,
  communicationWorkspace,
  activeModule,
  onSelectModule,
  returnToProjectsPath,
  returnToProjectsLabel,
  openingIntentLabel,
  onRefresh,
}: ProjectWorkspacePageProps) {
  const inspections = getInspectionEntries(project)
  const [financialView, setFinancialView] = useState<FinancialWorkspaceTabId>('summary')
  const [estimatorView, setEstimatorView] = useState<EstimatorWorkspaceTabId>('lines')
  const [inspectionView, setInspectionView] = useState<InspectionWorkspaceTabId>('inspections')
  const [selectedEstimateVersionId, setSelectedEstimateVersionId] = useState<string | null>(null)
  const recentActivity = getRecentActivity(project)
  const nextInspection = inspections.find((inspection) => inspection.scheduledDate >= TODAY) ?? inspections[0]
  const latestUpload = [...project.documents].sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))[0]
  const nextDelivery =
    project.schedule.find((item) => item.type === 'Delivery' && item.date >= TODAY) ??
    project.schedule.find((item) => item.type === 'Delivery')
  const visibleDocumentCount = project.documents.filter(
    (document) => document.projectLevelVisible,
  ).length
  const recordOnlyDocumentCount = project.documents.length - visibleDocumentCount
  const permitWatchCount = project.permits.filter((permit) => permit.status !== 'Approved').length
  const upcomingInspectionCount = inspections.filter(
    (inspection) => inspection.scheduledDate >= TODAY,
  ).length
  const passedInspectionCount = inspections.filter((inspection) =>
    inspection.result.toLowerCase().includes('pass'),
  ).length
  const correctionRows = inspections.flatMap((inspection) =>
    inspection.corrections.map((correction) => ({
      id: `${inspection.id}-${correction}`,
      inspectionType: inspection.inspectionType,
      correction,
      reinspectionDate: inspection.reinspectionDate,
    })),
  )
  const blockedTasks = taskRows.filter((entry) => entry.task.blocked)
  const overdueTasks = taskRows.filter((entry) => entry.overdue && entry.task.status !== 'Done')
  const openTasks = taskRows.filter((entry) => entry.task.status !== 'Done')
  const pendingSelections = project.selections.filter(
    (selection) => !['Approved', 'Installed', 'Delivered'].includes(selection.approvalStatus),
  )
  const pendingChangeOrders = project.changeOrders.filter(
    (changeOrder) => changeOrder.approvalStatus !== 'Approved',
  )
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed')
  const completedPhaseCount = project.phases.filter((phase) =>
    /complete|closed|done/i.test(phase.status),
  ).length
  const nextPendingChangeOrder = pendingChangeOrders[0] ?? null
  const nextPendingSelection = pendingSelections[0] ?? null
  const primaryFinancialMetric = getProjectPrimaryMetric(project)
  const watchMetric = getProjectWatchMetric(project)
  const profitLabel = getProjectProfitLabel(project.financialMode)
  const profitValue = getProjectProfitValue(project)
  const estimateVariance = getProjectEstimateVariance(project, estimateWorkspace.items)
  const projectNextAction = {
    label:
      blockedTasks[0]?.task.title ??
      nextInspection?.inspectionType ??
      recentCompletions[0]?.task.title ??
      project.nextMilestone,
    tab: blockedTasks.length ? 'Tasks' : nextInspection ? 'Permits' : 'Overview',
    tone: blockedTasks.length ? ('danger' as const) : nextInspection ? ('warning' as const) : ('info' as const),
  }
  const projectNextActionPath = `/projects/${project.id}?tab=${projectNextAction.tab}`
  const healthTone = project.health === 'At Risk' ? 'danger' : project.health === 'Watch' ? 'warning' : 'success'
  const projectCommunicationCoverage = communicationWorkspace.projectCoverage[0]
  const revisedContractValue = project.finance.contractValue + project.finance.approvedChangeOrderValue
  const contactPhone = project.team[0]?.phone ?? null
  const ownerCallHref = contactPhone ? `tel:${contactPhone}` : null
  const ownerSmsHref = contactPhone ? `sms:${contactPhone}` : null
  const leadTradePartner = vendors[0]
  const financeModulePath = getProjectScopedModulePath('/finance', project.id)
  const invoicesModulePath = getProjectScopedModulePath('/invoices', project.id)
  const expensesModulePath = getProjectScopedModulePath('/expenses', project.id)
  const purchaseOrdersModulePath = getProjectScopedModulePath('/purchase-orders', project.id)
  const changeOrdersModulePath = getProjectScopedModulePath('/change-orders', project.id)
  const crewTimeModulePath = getProjectScopedModulePath('/crew-time', project.id)
  const vendorsModulePath = getProjectScopedModulePath('/vendors', project.id)
  const closeoutModulePath = getProjectScopedModulePath('/closeout', project.id)
  const documentsModulePath = getProjectScopedModulePath('/documents', project.id)
  const permitsModulePath = getProjectScopedModulePath('/permits', project.id)
  const communicationsModulePath = getProjectScopedModulePath('/communications', project.id)
  const scopedSchedulePath = getProjectScopedModulePath('/schedule', project.id)
  const estimatorPath = getEstimateWorkspacePath({ projectId: project.id })
  const financeDrilldown =
    financeOverview?.projectDrilldowns.find((entry) => entry.projectId === project.id) ?? null
  const projectInvoices =
    financeOverview?.invoices
      .filter((invoice) => invoice.projectId === project.id)
      .sort((left, right) => right.issueDate.localeCompare(left.issueDate)) ?? []
  const projectPayments =
    financeOverview?.payments
      .filter((payment) => payment.projectId === project.id)
      .sort((left, right) => right.receivedDate.localeCompare(left.receivedDate)) ?? []
  const projectExpenses =
    financeOverview?.expenses
      .filter((expense) => expense.projectId === project.id)
      .sort((left, right) => right.incurredDate.localeCompare(left.incurredDate)) ?? []
  const openInvoices = projectInvoices.filter((invoice) => invoice.status !== 'paid')
  const billingSpotlightInvoice =
    openInvoices.find((invoice) => invoice.status === 'overdue') ??
    openInvoices.find((invoice) => invoice.status === 'partially-paid') ??
    openInvoices[0] ??
    projectInvoices[0] ??
    null
  const latestPayment = projectPayments[0] ?? null
  const activeEstimateItem = estimateWorkspace.items[0] ?? null
  useEffect(() => {
    if (!activeEstimateItem) {
      return
    }

    if (
      !selectedEstimateVersionId ||
      !activeEstimateItem.estimate.versions.some(
        (version) => version.id === selectedEstimateVersionId,
      )
    ) {
      setSelectedEstimateVersionId(activeEstimateItem.activeVersion.id)
    }
  }, [activeEstimateItem, selectedEstimateVersionId])
  const activeEstimateVersion =
    activeEstimateItem?.estimate.versions.find(
      (version) => version.id === selectedEstimateVersionId,
    ) ??
    activeEstimateItem?.activeVersion ??
    null
  const estimatorDetailPath =
    activeEstimateItem != null
      ? getEstimateDetailPath(activeEstimateItem.estimate.id, {
          projectId: project.id,
          clientId: activeEstimateItem.estimate.clientId ?? undefined,
          preconstructionId:
            activeEstimateItem.estimate.linkedPreconstructionId ?? undefined,
        })
      : estimatorPath
  const estimatorGroupCount = activeEstimateVersion?.scopeGroups.length ?? 0
  const estimatorLineCount =
    activeEstimateVersion?.scopeGroups.reduce(
      (total, group) => total + group.lineItems.length,
      0,
    ) ?? 0
  const estimatorVisibleLineCount =
    activeEstimateVersion?.scopeGroups.reduce(
      (total, group) =>
        total + group.lineItems.filter((line) => line.customerVisible).length,
      0,
    ) ?? 0
  const estimatorVendorQuoteRefs =
    activeEstimateVersion?.scopeGroups.flatMap((group) =>
      group.lineItems
        .map((line) =>
          activeEstimateItem?.linkedVendorQuotes.find((quote) => quote.id === line.vendorQuoteId),
        )
        .filter((quote): quote is NonNullable<typeof quote> => Boolean(quote)),
    ) ?? []
  const openInvoiceValue = projectInvoices.reduce(
    (total, invoice) => total + Math.max(invoice.amount - invoice.paidAmount, 0),
    0,
  )
  const actualGrossProfit =
    project.financialMode === 'Budget-Only Project'
      ? project.finance.projectedNetProfit ?? project.finance.projectedGrossProfit
      : revisedContractValue - project.finance.actualCost
  const grossMargin =
    project.financialMode === 'Budget-Only Project'
      ? project.finance.projectBudget > 0
        ? (actualGrossProfit / project.finance.projectBudget) * 100
        : 0
      : revisedContractValue > 0
        ? (actualGrossProfit / revisedContractValue) * 100
        : 0
  const financialSummaryRows: Array<{
    id: string
    label: string
    value: string
    detail?: string
    tone?: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  }> = [
    {
      id: 'original-contract',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Budget baseline' : 'Original contract',
      value: formatCurrency(
        project.financialMode === 'Budget-Only Project'
          ? project.finance.projectBudget
          : project.finance.contractValue,
      ),
    },
    {
      id: 'approved-cos',
      label: 'Approved COs',
      value: formatCurrency(project.finance.approvedChangeOrderValue),
      detail: `${project.changeOrders.filter((entry) => entry.approvalStatus === 'Approved').length} approved`,
    },
    {
      id: 'revised-contract',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Revised budget' : 'Revised contract',
      value: formatCurrency(
        project.financialMode === 'Budget-Only Project'
          ? project.finance.budgetTarget
          : revisedContractValue,
      ),
    },
    {
      id: 'billed-to-date',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Committed to date' : 'Billed to date',
      value: formatCurrency(
        project.financialMode === 'Budget-Only Project'
          ? project.finance.committedCost
          : project.finance.billedToDate,
      ),
    },
    {
      id: 'paid-to-date',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Spent to date' : 'Paid to date',
      value: formatCurrency(
        project.financialMode === 'Budget-Only Project'
          ? project.finance.actualCost
          : project.finance.receivedToDate,
      ),
      tone:
        project.financialMode === 'Budget-Only Project'
          ? 'info'
          : project.finance.outstandingReceivables > 0
            ? 'warning'
            : 'success',
    },
    {
      id: 'open-balance',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Remaining budget' : 'Open receivables',
      value: formatCurrency(
        project.financialMode === 'Budget-Only Project'
          ? project.finance.remainingBudget
          : project.finance.outstandingReceivables,
      ),
      tone: watchMetric.tone,
    },
    {
      id: 'estimated-gross-profit',
      label:
        project.financialMode === 'Budget-Only Project'
          ? 'Projected net outcome'
          : 'Estimated gross profit',
      value: formatCurrency(project.finance.projectedGrossProfit),
    },
    {
      id: 'actual-gross-profit',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Current net outcome' : 'Actual gross profit',
      value: formatCurrency(actualGrossProfit),
      detail: formatPercent(grossMargin),
      tone: actualGrossProfit >= 0 ? 'success' : 'danger',
    },
  ]
  const financeQuickStats = [
    {
      id: 'open-balance',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Remaining budget' : 'Open balance',
      value: formatCurrency(
        project.financialMode === 'Budget-Only Project'
          ? project.finance.remainingBudget
          : openInvoiceValue || project.finance.outstandingReceivables,
      ),
      detail:
        project.financialMode === 'Budget-Only Project'
          ? `${formatCurrency(project.finance.actualCost)} spent`
          : `${projectInvoices.filter((invoice) => invoice.status !== 'paid').length} invoice${projectInvoices.filter((invoice) => invoice.status !== 'paid').length === 1 ? '' : 's'} open`,
    },
    {
      id: 'latest-payment',
      label:
        project.financialMode === 'Budget-Only Project' ? 'Spent this month' : 'Latest payment',
      value: projectPayments[0]
        ? formatCurrency(projectPayments[0].amount)
        : formatCurrency(project.financialMode === 'Budget-Only Project' ? project.finance.actualCost : 0),
      detail: projectPayments[0]
        ? `${projectPayments[0].method} · ${formatCompactDate(projectPayments[0].receivedDate)}`
        : project.financialMode === 'Budget-Only Project'
          ? 'Cost posture only'
          : 'No payments recorded',
    },
  ]
  const normalizedCostRows =
    financeDrilldown?.costBreakdown ??
    project.finance.categories.map((row) => {
      const variance = row.actual - row.estimated
      const status =
        variance > 0
          ? 'over'
          : row.actual >= row.estimated * 0.9
            ? 'watch'
            : 'healthy'

      return {
        ...row,
        variance,
        status,
      }
    })
  const permitDocuments = project.documents.filter(
    (document) =>
      document.sourceType === 'Inspection' ||
      /permit|application|jurisdiction/i.test(`${document.category} ${document.name}`),
  )
  const inspectionDocuments = project.documents.filter(
    (document) =>
      document.sourceType === 'Inspection' ||
      /inspection|correction|checklist/i.test(`${document.category} ${document.name}`),
  )
  const todayDate = new Date(`${TODAY}T00:00:00`)
  const permitWarningDate = new Date(todayDate)
  permitWarningDate.setDate(permitWarningDate.getDate() + 45)
  const permitWarningKey = permitWarningDate.toISOString().slice(0, 10)
  const openPermitCount = project.permits.filter(
    (permit) => !/(approved|issued|complete|closed)/i.test(permit.status),
  ).length
  const approvedPermitCount = project.permits.filter((permit) =>
    /(approved|issued|complete|closed)/i.test(permit.status),
  ).length
  const expiringPermitCount = project.permits.filter(
    (permit) => permit.expirationDate >= TODAY && permit.expirationDate <= permitWarningKey,
  ).length
  const reinspectionCount = inspections.filter((inspection) => inspection.reinspectionDate).length
  const nonPassedInspectionCount = inspections.filter(
    (inspection) => !/pass/i.test(inspection.result),
  ).length
  const inspectionAttachmentUploadCount = inspections.reduce(
    (total, inspection) => total + inspection.linkedUploads.length,
    0,
  )
  const inspectionShelfDocuments = [...inspectionDocuments, ...permitDocuments]
    .slice()
    .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
  const inspectionMissingItems = [
    !permitDocuments.length ? 'Permit packet' : null,
    !inspectionDocuments.length ? 'Inspection attachment set' : null,
    nextInspection && nextInspection.linkedUploads.length === 0
      ? `${nextInspection.inspectionType} photo proof`
      : null,
    correctionRows.length && !inspectionDocuments.length ? 'Correction note set' : null,
  ].filter(Boolean) as string[]
  const photoDocuments = project.documents.filter(
    (document) =>
      /photo|gallery|field|progress/i.test(`${document.category} ${document.name}`) ||
      document.sourceType === 'Daily Log',
  )
  const clientPdfDocuments = project.documents.filter(
    (document) =>
      /estimate|proposal|invoice|change order|co /i.test(`${document.category} ${document.name}`) ||
      document.sourceType === 'Change Order',
  )
  const closeoutDocuments = project.documents.filter(
    (document) =>
      document.sourceType === 'Closeout' ||
      /warranty|closeout|manual|completion|as-built/i.test(`${document.category} ${document.name}`),
  )
  const inspectionReadyState =
    correctionRows.length || blockedTasks.length || (nextInspection && nextInspection.linkedUploads.length === 0)
      ? ('warning' as const)
      : nextInspection
        ? ('success' as const)
        : ('neutral' as const)
  const inspectionPrepBlockers = [
    nextInspection && nextInspection.linkedUploads.length === 0
      ? {
          id: 'inspection-photos',
          title: 'Missing inspection photo set',
          detail: `Upload linked photos before ${nextInspection.inspectionType.toLowerCase()} is ready to brief.`,
          owner: project.siteLead || 'Site lead',
          tone: 'warning' as const,
        }
      : null,
    blockedTasks.length
      ? {
          id: 'field-blockers',
          title: `${blockedTasks.length} field blocker${blockedTasks.length === 1 ? '' : 's'} still open`,
          detail: `${blockedTasks[0].task.title} is still holding the current inspection lane.`,
          owner: blockedTasks[0].task.assignee || 'Project team',
          tone: 'danger' as const,
        }
      : null,
    permitWatchCount
      ? {
          id: 'permit-followup',
          title: `${permitWatchCount} permit item${permitWatchCount === 1 ? '' : 's'} still need follow-through`,
          detail: 'Keep permit status and approval paperwork clear before the next site check.',
          owner: project.siteLead || 'Office',
          tone: 'warning' as const,
        }
      : null,
    correctionRows.length
      ? {
          id: 'correction-followup',
          title: `${correctionRows.length} correction item${correctionRows.length === 1 ? '' : 's'} open`,
          detail: `${correctionRows[0].correction} still needs reinspection visibility.`,
          owner: correctionRows[0].inspectionType,
          tone: 'warning' as const,
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string
    title: string
    detail: string
    owner: string
    tone: 'warning' | 'danger'
  }>
  const inspectionHistoryRows = inspections
    .slice()
    .sort((left, right) => right.scheduledDate.localeCompare(left.scheduledDate))
  const ahjNotes = project.permits.slice(0, 4).map((permit) => ({
    id: permit.id,
    authority: permit.issuedBy,
    detail: `${permit.permitType} · ${permit.status} · expires ${formatCompactDate(permit.expirationDate)}`,
    note:
      permit.inspections[0]?.inspectorNotes ||
      `Permit ${permit.permitNumber} remains part of the current ${project.currentPhase.toLowerCase()} follow-through.`,
  }))
  const documentLibraryGroups = [
    {
      id: 'permit-packet',
      title: 'Permit Packet',
      count: permitDocuments.length,
      detail:
        permitDocuments[0]?.name ??
        `${project.permits.length} permit record${project.permits.length === 1 ? '' : 's'} tied to this job`,
      tone: permitDocuments.length ? ('success' as const) : ('warning' as const),
    },
    {
      id: 'client-pdfs',
      title: 'Estimate / Invoice / CO PDFs',
      count: clientPdfDocuments.length,
      detail:
        clientPdfDocuments[0]?.name ??
        `${project.changeOrders.length} change order${project.changeOrders.length === 1 ? '' : 's'} and billing output watch`,
      tone: clientPdfDocuments.length ? ('info' as const) : ('neutral' as const),
    },
    {
      id: 'inspection-files',
      title: 'Inspection Attachments',
      count: inspectionDocuments.length,
      detail:
        inspectionDocuments[0]?.name ??
        `${inspections.length} inspection row${inspections.length === 1 ? '' : 's'} linked to permit activity`,
      tone: inspectionDocuments.length ? ('success' as const) : ('warning' as const),
    },
    {
      id: 'field-gallery',
      title: 'Field Photo Log',
      count: photoDocuments.length,
      detail:
        photoDocuments[0]?.name ??
        `${project.logs.length} log entry${project.logs.length === 1 ? '' : 's'} currently feed project documentation`,
      tone: photoDocuments.length ? ('info' as const) : ('neutral' as const),
    },
    {
      id: 'closeout-package',
      title: 'Closeout Package',
      count: closeoutDocuments.length,
      detail:
        closeoutDocuments[0]?.name ??
        `${project.closeout.warrantyDocs} · ${project.closeout.finalInvoice}`,
      tone: closeoutDocuments.length ? ('success' as const) : ('warning' as const),
    },
  ]
  const missingDocumentItems = [
    !permitDocuments.length ? 'permit packet' : null,
    !clientPdfDocuments.length ? 'client-facing PDF' : null,
    !inspectionDocuments.length ? 'inspection attachment set' : null,
    !hasReadyStatus(project.closeout.warrantyDocs) ? 'warranty documents' : null,
    !hasReadyStatus(project.closeout.signedCompletion) ? 'final signoff' : null,
  ].filter(Boolean) as string[]
  const closeoutReadinessRows = [
    {
      id: 'final-invoice',
      label: 'Final invoice',
      value: project.closeout.finalInvoice,
      tone: getStatusTone(project.closeout.finalInvoice),
    },
    {
      id: 'warranty-docs',
      label: 'Warranty docs',
      value: project.closeout.warrantyDocs,
      tone: getStatusTone(project.closeout.warrantyDocs),
    },
    {
      id: 'as-built-manuals',
      label: 'Manuals / as-builts',
      value: project.closeout.manuals,
      tone: getStatusTone(project.closeout.manuals),
    },
    {
      id: 'signoff',
      label: 'Completion signoff',
      value: project.closeout.signedCompletion,
      tone: getStatusTone(project.closeout.signedCompletion),
    },
  ]
  const recentFileRows = project.documents
    .slice()
    .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
  const recentFileActivity = recentFileRows.slice(0, 6)
  const closeoutReadyCount = closeoutReadinessRows.filter((row) =>
    hasReadyStatus(row.value),
  ).length
  const laborCostRows = normalizedCostRows.filter((row) =>
    row.label.toLowerCase().includes('labor'),
  )
  const subcontractCostRows = normalizedCostRows.filter((row) =>
    /(sub|trade partner|vendor)/i.test(row.label),
  )
  const totalExpenseValue = projectExpenses.reduce((total, expense) => total + expense.amount, 0)
  const changeOrderApprovedValue = project.changeOrders
    .filter((changeOrder) => changeOrder.approvalStatus === 'Approved')
    .reduce(
      (total, changeOrder) => total + (changeOrder.addedCost - changeOrder.creditAmount),
      0,
    )
  const financialWorkspaceMeta: Record<
    FinancialWorkspaceTabId,
    {
      label: string
      count: number
      summary: string
      description: string
      actionLabel: string
      actionPath: string
      secondaryActionLabel: string
      secondaryActionPath: string
    }
  > = {
    summary: {
      label: 'Summary',
      count: openInvoices.length + projectExpenses.length,
      summary: `${openInvoices.length} open invoice${openInvoices.length === 1 ? '' : 's'} · ${projectExpenses.length} cost row${projectExpenses.length === 1 ? '' : 's'}`,
      description: 'Keep billing, current spend, and margin posture in one review lane.',
      actionLabel:
        project.financialMode === 'Budget-Only Project' ? 'Open Budget' : 'Open Finance',
      actionPath: financeModulePath,
      secondaryActionLabel: 'Invoice Center',
      secondaryActionPath: invoicesModulePath,
    },
    scope: {
      label: 'Scope',
      count: normalizedCostRows.length,
      summary: `${normalizedCostRows.length} budget bucket${normalizedCostRows.length === 1 ? '' : 's'} in view`,
      description: 'Compare estimate, committed cost, and actual cost by bucket.',
      actionLabel: 'Committed Cost',
      actionPath: purchaseOrdersModulePath,
      secondaryActionLabel: 'Review Expenses',
      secondaryActionPath: expensesModulePath,
    },
    'change-orders': {
      label: 'Change Orders',
      count: pendingChangeOrders.length || project.changeOrders.length,
      summary: `${pendingChangeOrders.length} pending · ${formatCurrency(changeOrderApprovedValue)} approved`,
      description: 'Track pending approvals, approved value, and invoice carryover.',
      actionLabel: 'Open Change Orders',
      actionPath: changeOrdersModulePath,
      secondaryActionLabel: 'Open Finance',
      secondaryActionPath: financeModulePath,
    },
    labor: {
      label: 'Labor',
      count: laborCostRows.length + openTasks.length,
      summary: `${laborCostRows.length} labor bucket${laborCostRows.length === 1 ? '' : 's'} · ${openTasks.length} open task${openTasks.length === 1 ? '' : 's'}`,
      description: 'Watch labor budget, field production load, and crew follow-through.',
      actionLabel: 'Open Crew Time',
      actionPath: crewTimeModulePath,
      secondaryActionLabel: 'Open Schedule',
      secondaryActionPath: scopedSchedulePath,
    },
    subs: {
      label: 'Subs',
      count: vendors.length || subcontractCostRows.length,
      summary: `${vendors.length} trade partner${vendors.length === 1 ? '' : 's'} linked`,
      description: 'Keep subcontractor coverage, vendor quotes, and trade partner posture visible.',
      actionLabel: 'Open Vendors',
      actionPath: vendorsModulePath,
      secondaryActionLabel: 'Open PO Watch',
      secondaryActionPath: purchaseOrdersModulePath,
    },
    expenses: {
      label: 'Expenses',
      count: projectExpenses.length,
      summary: `${projectExpenses.length} expense row${projectExpenses.length === 1 ? '' : 's'} · ${formatCurrency(totalExpenseValue)}`,
      description: 'Review direct project spend without leaving the financial workspace.',
      actionLabel: 'Open Expenses',
      actionPath: expensesModulePath,
      secondaryActionLabel: 'Open Records',
      secondaryActionPath: documentsModulePath,
    },
  }
  const activeFinancialWorkspace = financialWorkspaceMeta[financialView]
  const estimatorWorkspaceMeta: Record<
    EstimatorWorkspaceTabId,
    {
      label: string
      count: number
      summary: string
      description: string
    }
  > = {
    lines: {
      label: 'Line Items',
      count: estimatorLineCount,
      summary: `${estimatorGroupCount} group${estimatorGroupCount === 1 ? '' : 's'} · ${estimatorLineCount} editable line${estimatorLineCount === 1 ? '' : 's'}`,
      description:
        'Edit grouped scope, quantity, labor, material, subcontract, equipment, and markup directly inside the project workspace.',
    },
    groups: {
      label: 'Scope / Groups',
      count: estimatorGroupCount,
      summary: `${activeEstimateItem?.groupRollups.length ?? 0} grouped rollup${(activeEstimateItem?.groupRollups.length ?? 0) === 1 ? '' : 's'} across the active version`,
      description:
        'Keep unit, service, and section structure visible without demoting the estimate to a finance summary.',
    },
    versions: {
      label: 'Versions',
      count: activeEstimateItem?.versionSummaries.length ?? 0,
      summary: activeEstimateVersion
        ? `${activeEstimateVersion.name} is the current planning baseline`
        : 'No active version staged yet',
      description:
        'Switch versions, preserve prior pricing, and keep proposal history tied to this project.',
    },
    outputs: {
      label: 'Outputs',
      count:
        (activeEstimateItem?.workflowPaths.length ?? 0) +
        (activeEstimateItem?.outputSummary.assumptionCount ?? 0) +
        (activeEstimateItem?.outputSummary.exclusionCount ?? 0),
      summary: `${activeEstimateItem?.outputSummary.customerOutputMode ?? 'proposal'} output · ${activeEstimateItem?.outputSummary.vendorQuoteCount ?? 0} quote support`,
      description:
        'Proposal, internal estimate, workbook, and customer visibility posture stay with the estimate instead of hiding in finance.',
    },
    quotes: {
      label: 'Material Quotes',
      count: activeEstimateItem?.linkedVendorQuotes.length ?? 0,
      summary: `${activeEstimateItem?.linkedVendorQuotes.length ?? 0} supplier quote${(activeEstimateItem?.linkedVendorQuotes.length ?? 0) === 1 ? '' : 's'} linked to the estimate`,
      description:
        'Planning quotes stay attached to the estimate workspace before spend becomes live job cost.',
    },
  }
  const activeEstimatorWorkspace = estimatorWorkspaceMeta[estimatorView]
  const inspectionWorkspaceMeta: Record<
    InspectionWorkspaceTabId,
    {
      label: string
      count: number
      summary: string
      description: string
      actionLabel: string
      actionPath: string
      secondaryActionLabel: string
      secondaryActionPath: string
    }
  > = {
    inspections: {
      label: 'Inspections',
      count: inspections.length,
      summary: `${upcomingInspectionCount} upcoming · ${inspectionPrepBlockers.length} prep blocker${inspectionPrepBlockers.length === 1 ? '' : 's'}`,
      description:
        'Run the next site check, readiness watch, and scheduling follow-through from one day-to-day inspection lane.',
      actionLabel: 'Open Schedule',
      actionPath: scopedSchedulePath,
      secondaryActionLabel: 'Open Permits',
      secondaryActionPath: permitsModulePath,
    },
    permits: {
      label: 'Permits',
      count: project.permits.length,
      summary: `${openPermitCount} active · ${expiringPermitCount} expiring soon`,
      description:
        'Keep filed, approved, expiring, and next-up permit posture visible without fragmenting the compliance story.',
      actionLabel: 'Open Permits',
      actionPath: permitsModulePath,
      secondaryActionLabel: 'Open Documents',
      secondaryActionPath: documentsModulePath,
    },
    results: {
      label: 'Results',
      count: correctionRows.length + passedInspectionCount,
      summary: `${correctionRows.length} correction item${correctionRows.length === 1 ? '' : 's'} · ${reinspectionCount} reinspection watch`,
      description:
        'Track passed checks, failed items, correction pressure, and revisit timing in one result lane.',
      actionLabel: 'Open Permits',
      actionPath: permitsModulePath,
      secondaryActionLabel: 'Open Schedule',
      secondaryActionPath: scopedSchedulePath,
    },
    files: {
      label: 'Files',
      count: inspectionDocuments.length + permitDocuments.length,
      summary: `${inspectionShelfDocuments.length} permit and inspection file${inspectionShelfDocuments.length === 1 ? '' : 's'} in shelf view`,
      description:
        'Keep permit packets, inspection photos, correction notes, and checklist-ready files in one attached shelf.',
      actionLabel: 'Open Documents',
      actionPath: documentsModulePath,
      secondaryActionLabel: 'Open Permits',
      secondaryActionPath: permitsModulePath,
    },
  }
  const activeInspectionWorkspace = inspectionWorkspaceMeta[inspectionView]

  const moduleItems: ProjectModuleItem[] = [
    { id: 'overview', label: 'Overview', count: blockedTasks.length + overdueTasks.length },
    { id: 'financials', label: 'Financials', count: normalizedCostRows.length + pendingChangeOrders.length },
    { id: 'estimator', label: 'Estimator', count: estimatorLineCount || estimateWorkspace.items.length },
    { id: 'inspections', label: 'Permits & Inspections', count: inspections.length + correctionRows.length + permitWatchCount },
    { id: 'documents', label: 'Documents', count: project.documents.length },
    { id: 'progress', label: 'Progress', count: project.phases.length + openTasks.length },
  ]

  const statusItems: ProjectStatusItem[] = [
    { id: 'next', label: 'Next Move', value: projectNextAction.label, detail: projectNextAction.tab, tone: projectNextAction.tone },
    {
      id: 'money',
      label: primaryFinancialMetric.label,
      value: formatCurrency(primaryFinancialMetric.value),
      detail: project.financialMode === 'Budget-Only Project' ? `${project.budgetUsedPercent}% used` : `${formatCurrency(project.finance.receivedToDate)} received`,
      tone: watchMetric.tone,
    },
    { id: 'inspection', label: 'Next Inspection', value: nextInspection ? nextInspection.inspectionType : project.permitStatus, detail: nextInspection ? formatCompactDate(nextInspection.scheduledDate) : 'No upcoming', tone: nextInspection ? getStatusTone(nextInspection.result) : 'neutral' },
    { id: 'blockers', label: 'Blockers', value: `${blockedTasks.length + overdueTasks.length}`, detail: `${blockedTasks.length} blocked · ${overdueTasks.length} overdue`, tone: blockedTasks.length || overdueTasks.length ? 'danger' : 'success' },
    { id: 'health', label: 'Health', value: project.health, detail: `${project.percentComplete}% complete`, tone: healthTone },
  ]
  const moduleWorkspaceMeta: Record<
    Exclude<ProjectWorkspaceModuleId, 'financials'>,
    {
      label: string
      count: number
      summary: string
      description: string
      actionLabel: string
      actionPath: string
      secondaryActionLabel: string
      secondaryActionPath: string
    }
  > = {
    overview: {
      label: 'Overview',
      count: blockedTasks.length + overdueTasks.length + (projectCommunicationCoverage?.pendingItems ?? 0),
      summary: `${openTasks.length} open task${openTasks.length === 1 ? '' : 's'} · ${project.documents.length} linked record${project.documents.length === 1 ? '' : 's'}`,
      description: 'Keep next move, field posture, and owner follow-through aligned around the current phase.',
      actionLabel: 'Open Next Move',
      actionPath: projectNextActionPath,
      secondaryActionLabel: 'Open Workflow',
      secondaryActionPath: communicationsModulePath,
    },
    estimator: {
      label: 'Estimator',
      count: estimatorLineCount || estimateWorkspace.items.length,
      summary: activeEstimateVersion
        ? `${estimatorGroupCount} grouped section${estimatorGroupCount === 1 ? '' : 's'} · ${estimatorVisibleLineCount} customer-visible line${estimatorVisibleLineCount === 1 ? '' : 's'}`
        : 'No active estimate baseline linked to this project yet',
      description:
        'Build grouped scope, edit line items, manage versions, and stage proposal outputs in a dedicated estimate workspace.',
      actionLabel: 'Open Full Estimator',
      actionPath: estimatorDetailPath,
      secondaryActionLabel: 'Estimator Queue',
      secondaryActionPath: estimatorPath,
    },
    inspections: {
      label: 'Permits & Inspections',
      count: inspections.length + correctionRows.length + permitWatchCount,
      summary: `${upcomingInspectionCount} upcoming · ${permitWatchCount} permit watch item${permitWatchCount === 1 ? '' : 's'}`,
      description: 'Run inspections, permit posture, prep blockers, and correction follow-through from one contractor lane.',
      actionLabel: 'Open Permits',
      actionPath: permitsModulePath,
      secondaryActionLabel: 'Open Schedule',
      secondaryActionPath: scopedSchedulePath,
    },
    documents: {
      label: 'Documents',
      count: project.documents.length,
      summary: `${documentLibraryGroups.length} grouped shelves · ${missingDocumentItems.length} key gap${missingDocumentItems.length === 1 ? '' : 's'}`,
      description: 'Run the project file room, recent movement, and turnover packet from one document lane.',
      actionLabel: 'Open Gallery',
      actionPath: documentsModulePath,
      secondaryActionLabel: 'Open Closeout',
      secondaryActionPath: closeoutModulePath,
    },
    progress: {
      label: 'Progress',
      count: project.phases.length + openTasks.length + openPunchItems.length,
      summary: `${completedPhaseCount}/${project.phases.length} phases complete · ${openPunchItems.length} punch open`,
      description: 'Track sequencing, execution pressure, and closeout readiness from one progress lane.',
      actionLabel: 'Open Schedule',
      actionPath: scopedSchedulePath,
      secondaryActionLabel: 'Open Closeout',
      secondaryActionPath: closeoutModulePath,
    },
  }

  const activeModuleTitle =
    activeModule === 'overview'
      ? 'Control Center'
      : activeModule === 'financials'
        ? 'Financial Workspace'
        : activeModule === 'estimator'
        ? 'Estimator Workspace'
        : activeModule === 'inspections'
          ? 'Permits & Inspections'
          : activeModule === 'documents'
            ? 'Project File Room'
            : 'Progress Workspace'

  const activeModuleSubtitle =
    activeModule === 'overview'
      ? 'Structure-first project command view.'
      : activeModule === 'financials'
        ? 'Revenue, billing, job cost, and commercial posture in one active pane.'
        : activeModule === 'estimator'
        ? 'Enterprise estimate builder for grouped scope, line editing, pricing, and outputs.'
        : activeModule === 'inspections'
          ? 'One paired contractor workspace for what is filed, scheduled, approved, failed, and still needed.'
          : activeModule === 'documents'
            ? 'Control the project packet, key file shelves, and closeout records from one lane.'
            : 'Phase, execution, and closeout posture from one progress lane.'

  const activeModuleNavItems: ProjectPaneAnchorItem[] =
    activeModule === 'overview'
      ? [
          { href: '#control-center', label: 'Control Center', count: blockedTasks.length + overdueTasks.length },
          { href: '#field-activity', label: 'Field Activity', count: recentActivity.length },
          { href: '#financial-handoff', label: 'Financial Handoff', count: openInvoices.length + projectExpenses.length },
        ]
      : activeModule === 'financials'
        ? []
        : activeModule === 'estimator'
          ? [
              { href: '#estimator-summary', label: 'Summary', count: activeEstimateVersion ? 6 : 0 },
              { href: '#scope-builder', label: 'Line Items', count: estimatorLineCount },
              { href: '#estimate-versions', label: 'Versions', count: activeEstimateItem?.versionSummaries.length ?? 0 },
              { href: '#estimate-outputs', label: 'Outputs', count: (activeEstimateItem?.workflowPaths.length ?? 0) + (activeEstimateItem?.linkedVendorQuotes.length ?? 0) },
            ]
        : activeModule === 'inspections'
          ? [
              { href: '#inspection-timeline', label: 'Inspections', count: inspections.length },
              { href: '#permit-watch', label: 'Permits', count: permitWatchCount || inspectionPrepBlockers.length },
              { href: '#correction-items', label: 'Corrections', count: correctionRows.length },
              { href: '#inspection-files', label: 'Files', count: inspectionDocuments.length + permitDocuments.length },
            ]
          : activeModule === 'documents'
            ? [
                { href: '#document-library', label: 'Library', count: documentLibraryGroups.length },
                { href: '#recent-file-activity', label: 'Activity', count: recentFileActivity.length },
                { href: '#closeout-readiness', label: 'Closeout', count: missingDocumentItems.length || closeoutReadinessRows.length },
              ]
            : [
                { href: '#phase-workspace', label: 'Phases', count: project.phases.length },
                { href: '#execution-watch', label: 'Execution', count: openTasks.length + pendingSelections.length + pendingChangeOrders.length },
                { href: '#closeout-watch', label: 'Closeout', count: openPunchItems.length },
              ]

  const activeModuleWorkspaceMeta =
    activeModule === 'financials'
      ? null
      : activeModule === 'inspections'
        ? activeInspectionWorkspace
        : moduleWorkspaceMeta[activeModule]

  const activeModuleActionPath =
    activeModule === 'financials'
      ? activeFinancialWorkspace.actionPath
      : activeModule === 'inspections'
        ? activeInspectionWorkspace.actionPath
      : activeModule === 'estimator'
        ? estimatorDetailPath
      : activeModule === 'documents'
        ? documentsModulePath
        : activeModule === 'progress'
          ? scopedSchedulePath
          : activeModule === 'overview'
            ? projectNextActionPath
            : financeModulePath

  const activeModuleActionLabel =
    activeModule === 'financials'
      ? activeFinancialWorkspace.actionLabel
      : activeModule === 'inspections'
        ? activeInspectionWorkspace.actionLabel
      : activeModule === 'estimator'
        ? 'Open Full Estimator'
      : activeModule === 'documents'
        ? 'Open Documents'
        : activeModule === 'progress'
          ? 'Open Schedule'
          : activeModule === 'overview'
            ? 'Open Next Move'
            : 'Open Finance'

  return (
    <ProjectWorkspaceShell>
      <ProjectCommandHeader
        title={project.name}
        subtitle={`${project.clientName} · ${project.address}`}
        meta={
          <>
            <span className="project-chip" data-tone={healthTone}>{project.health}</span>
            <span className="project-chip">{project.currentPhase}</span>
            <span className="project-chip">{getProjectDisplayType(project)}</span>
            <span className="project-chip">{project.financialMode}</span>
          </>
        }
        actions={
          <>
            <Link className="button button-secondary" to={returnToProjectsPath}>{returnToProjectsLabel}</Link>
            <Link className="button button-secondary" to={estimatorPath}>Open Estimate</Link>
            <Link className="button" to={financeModulePath}>{project.financialMode === 'Budget-Only Project' ? 'Open Budget' : 'Open Billing'}</Link>
            <button className="button button-secondary" onClick={onRefresh} type="button">Refresh</button>
          </>
        }
      />

      <ProjectStatusStrip items={statusItems} />

      <div className="project-workspace-grid">
        <ProjectModuleRail modules={moduleItems} activeModule={activeModule} onSelect={(moduleId) => onSelectModule(moduleId as ProjectWorkspaceModuleId)} />

        <ProjectActivePane
          eyebrow="Active Workspace"
          title={activeModuleTitle}
          subtitle={activeModuleSubtitle}
          nav={
            activeModule === 'financials' ? (
              <div className="project-finance-nav-stack">
                <div
                  className="project-finance-tab-strip"
                  role="tablist"
                  aria-label="Financial workspace views"
                >
                  {financialWorkspaceTabs.map((tab) => {
                    const tabMeta = financialWorkspaceMeta[tab.id]

                    return (
                      <button
                        key={tab.id}
                        className={`project-finance-tab${financialView === tab.id ? ' active' : ''}`}
                        onClick={() => setFinancialView(tab.id)}
                        role="tab"
                        type="button"
                        aria-selected={financialView === tab.id}
                      >
                        <span>{tabMeta.label}</span>
                        <span className="project-finance-tab-count">{tabMeta.count}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="project-finance-lane-bar">
                  <div className="project-finance-lane-copy">
                    <span className="project-finance-callout-label">Active finance lane</span>
                    <strong>{activeFinancialWorkspace.label}</strong>
                    <p>{activeFinancialWorkspace.description}</p>
                  </div>
                  <div className="project-finance-lane-summary">
                    <span className="project-finance-callout-label">Live count</span>
                    <strong>{activeFinancialWorkspace.count}</strong>
                    <small>{activeFinancialWorkspace.summary}</small>
                  </div>
                </div>
              </div>
            ) : activeModule === 'estimator' ? (
              <div className="project-finance-nav-stack">
                <div
                  className="project-finance-tab-strip"
                  role="tablist"
                  aria-label="Estimator workspace views"
                >
                  {estimatorWorkspaceTabs.map((tab) => {
                    const tabMeta = estimatorWorkspaceMeta[tab.id]

                    return (
                      <button
                        key={tab.id}
                        className={`project-finance-tab${estimatorView === tab.id ? ' active' : ''}`}
                        onClick={() => setEstimatorView(tab.id)}
                        role="tab"
                        type="button"
                        aria-selected={estimatorView === tab.id}
                      >
                        <span>{tabMeta.label}</span>
                        <span className="project-finance-tab-count">{tabMeta.count}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="project-finance-lane-bar">
                  <div className="project-finance-lane-copy">
                    <span className="project-finance-callout-label">Enterprise estimator</span>
                    <strong>{activeEstimatorWorkspace.label}</strong>
                    <p>{activeEstimatorWorkspace.description}</p>
                  </div>
                  <div className="project-finance-lane-summary">
                    <span className="project-finance-callout-label">Live count</span>
                    <strong>{activeEstimatorWorkspace.count}</strong>
                    <small>{activeEstimatorWorkspace.summary}</small>
                  </div>
                </div>
              </div>
            ) : activeModule === 'inspections' ? (
              <div className="project-finance-nav-stack">
                <div
                  className="project-finance-tab-strip"
                  role="tablist"
                  aria-label="Permits and inspections workspace views"
                >
                  {inspectionWorkspaceTabs.map((tab) => {
                    const tabMeta = inspectionWorkspaceMeta[tab.id]

                    return (
                      <button
                        key={tab.id}
                        className={`project-finance-tab${inspectionView === tab.id ? ' active' : ''}`}
                        onClick={() => setInspectionView(tab.id)}
                        role="tab"
                        type="button"
                        aria-selected={inspectionView === tab.id}
                      >
                        <span>{tabMeta.label}</span>
                        <span className="project-finance-tab-count">{tabMeta.count}</span>
                      </button>
                    )
                  })}
                </div>

                <div className="project-finance-lane-bar">
                  <div className="project-finance-lane-copy">
                    <span className="project-finance-callout-label">Paired workspace</span>
                    <strong>{activeInspectionWorkspace.label}</strong>
                    <p>{activeInspectionWorkspace.description}</p>
                  </div>
                  <div className="project-finance-lane-summary">
                    <span className="project-finance-callout-label">Live count</span>
                    <strong>{activeInspectionWorkspace.count}</strong>
                    <small>{activeInspectionWorkspace.summary}</small>
                  </div>
                </div>
              </div>
            ) : (
              <div className="project-pane-nav-stack">
                <div className="project-pane-nav-strip">
                  {activeModuleNavItems.map((item, index) => (
                    <a
                      key={item.href}
                      className={`project-pane-nav-item${index === 0 ? ' active' : ''}`}
                      href={item.href}
                    >
                      <span>{item.label}</span>
                      {item.count != null ? (
                        <span className="project-pane-nav-count">{item.count}</span>
                      ) : null}
                    </a>
                  ))}
                </div>
                {activeModuleWorkspaceMeta ? (
                  <div className="project-pane-lane-bar">
                    <div className="project-pane-lane-copy">
                      <span className="project-finance-callout-label">Active module</span>
                      <strong>{activeModuleWorkspaceMeta.label}</strong>
                      <p>{activeModuleWorkspaceMeta.description}</p>
                    </div>
                    <div className="project-pane-lane-summary">
                      <span className="project-finance-callout-label">Live count</span>
                      <strong>{activeModuleWorkspaceMeta.count}</strong>
                      <small>{activeModuleWorkspaceMeta.summary}</small>
                    </div>
                  </div>
                ) : null}
              </div>
            )
          }
          actions={
            <>
              <Link
                className="button button-secondary"
                to={
                  activeModule === 'financials'
                    ? activeFinancialWorkspace.secondaryActionPath
                    : activeModule === 'inspections'
                      ? activeInspectionWorkspace.secondaryActionPath
                    : activeModuleWorkspaceMeta?.secondaryActionPath ?? projectNextActionPath
                }
              >
                {activeModule === 'financials'
                  ? activeFinancialWorkspace.secondaryActionLabel
                  : activeModule === 'inspections'
                    ? activeInspectionWorkspace.secondaryActionLabel
                  : activeModuleWorkspaceMeta?.secondaryActionLabel ?? 'Next Move'}
              </Link>
              <Link className="button" to={activeModuleActionPath}>
                {activeModuleActionLabel}
              </Link>
            </>
          }
        >
          {activeModule === 'overview' ? (
            <>
              <ProjectPanelSection
                id="control-center"
                title="Control Center"
                subtitle="Next move, stage, and owner follow-through in one section."
                actions={<Link className="button button-secondary" to={communicationsModulePath}>Open Workflow</Link>}
              >
                <div className="project-workspace-section-grid">
                  <ProjectWorkspaceFeed>
                    <ProjectWorkspaceFeedRow
                      eyebrow="Next move"
                      title={projectNextAction.label}
                      detail={`Drive the ${projectNextAction.tab.toLowerCase()} lane before the next project handoff drifts.`}
                      side={<Badge tone={projectNextAction.tone}>{projectNextAction.tab}</Badge>}
                      to={projectNextActionPath}
                    />
                    <ProjectWorkspaceFeedRow
                      eyebrow="Current stage"
                      title={project.currentPhase}
                      detail={`${project.percentComplete}% complete with ${openTasks.length} open task${openTasks.length === 1 ? '' : 's'} still active.`}
                      side={<PageTag tone={healthTone}>{project.health}</PageTag>}
                    />
                    <ProjectWorkspaceFeedRow
                      eyebrow="Next milestone"
                      title={project.nextMilestone}
                      detail={`${formatCompactDate(project.nextMilestoneDate)} target · ${project.siteLead || 'Site lead unassigned'}`}
                      side={<PageTag tone="info">milestone</PageTag>}
                    />
                    {nextPendingChangeOrder ? (
                      <ProjectWorkspaceFeedRow
                        eyebrow="Scope watch"
                        title={nextPendingChangeOrder.title}
                        detail={`${nextPendingChangeOrder.approvalStatus} · ${nextPendingChangeOrder.invoiceImpact}`}
                        side={<Badge tone={getStatusTone(nextPendingChangeOrder.approvalStatus)}>{nextPendingChangeOrder.approvalStatus}</Badge>}
                        to={getProjectScopedModulePath('/change-orders', project.id)}
                      />
                    ) : null}
                  </ProjectWorkspaceFeed>

                  <div className="project-workspace-side-stack">
                    <div className="project-workspace-stat-grid">
                      <div className="project-workspace-stat">
                        <span>Owner watch</span>
                        <strong>{projectCommunicationCoverage?.pendingItems ?? 0}</strong>
                        <small>Pending contact or approval items</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Inspection watch</span>
                        <strong>{upcomingInspectionCount}</strong>
                        <small>Upcoming or active site checks</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Open tasks</span>
                        <strong>{openTasks.length}</strong>
                        <small>{blockedTasks.length} currently blocked</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Closeout</span>
                        <strong>{openPunchItems.length ? 'Blocked' : 'Clear'}</strong>
                        <small>{openPunchItems.length} punch item{openPunchItems.length === 1 ? '' : 's'} open</small>
                      </div>
                    </div>

                    <div className="project-workspace-note">
                      <span className="project-finance-callout-label">Control pulse</span>
                      <strong>{project.id.toUpperCase()}</strong>
                      <p>
                        Keep owner communication, field timing, and finance posture aligned around the same current phase.
                      </p>
                    </div>
                  </div>
                </div>
              </ProjectPanelSection>
              <ProjectPanelSection
                id="field-activity"
                title="Field Activity"
                subtitle="Inspections, deliveries, and recent field movement."
                actions={<Link className="button button-secondary" to={scopedSchedulePath}>Open Schedule</Link>}
              >
                <div className="project-workspace-section-grid">
                  <ProjectWorkspaceFeed>
                    {recentActivity.slice(0, 4).map((item) => (
                      <ProjectWorkspaceFeedRow
                        key={item.id}
                        eyebrow={formatCompactDate(item.date)}
                        title={item.title}
                        detail={item.detail}
                        side={<Badge tone={item.tone}>{formatCompactDate(item.date)}</Badge>}
                      />
                    ))}
                  </ProjectWorkspaceFeed>

                  <div className="project-workspace-side-stack">
                    <div className="project-workspace-stat-grid">
                      <div className="project-workspace-stat">
                        <span>Next inspection</span>
                        <strong>{nextInspection ? nextInspection.inspectionType : 'None'}</strong>
                        <small>{nextInspection ? formatCompactDate(nextInspection.scheduledDate) : 'No active inspection watch'}</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Next delivery</span>
                        <strong>{nextDelivery ? nextDelivery.title : 'Clear'}</strong>
                        <small>{nextDelivery ? formatCompactDate(nextDelivery.date) : 'No delivery pressure'}</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Latest upload</span>
                        <strong>{latestUpload ? latestUpload.name : 'None yet'}</strong>
                        <small>{latestUpload ? formatCompactDate(latestUpload.uploadedOn) : 'Awaiting field proof'}</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Recent completions</span>
                        <strong>{recentCompletions.length}</strong>
                        <small>Finished work items in this cycle</small>
                      </div>
                    </div>

                    <div className="project-workspace-note">
                      <span className="project-finance-callout-label">Field pulse</span>
                      <strong>{project.siteLead || 'Unassigned lead'}</strong>
                      <p>
                        Field activity should stay tied to inspections, deliveries, and uploaded proof instead of living in separate page stacks.
                      </p>
                    </div>
                  </div>
                </div>
              </ProjectPanelSection>
              <ProjectPanelSection id="financial-handoff" title="Financial Handoff" subtitle="Budget posture and estimate carryover inside the main workspace.">
                <div className="project-workspace-link-grid">
                  <Link className="project-workspace-link" to={financeModulePath}>
                    <span className="project-finance-callout-label">{watchMetric.label}</span>
                    <strong>{formatCurrency(watchMetric.value)}</strong>
                    <p>
                      {project.financialMode === 'Budget-Only Project'
                        ? `${formatCurrency(project.finance.remainingBudget)} remains against ${formatCurrency(project.finance.projectBudget)} of rehab budget.`
                        : `${formatCurrency(project.finance.outstandingReceivables)} remains open against ${formatCurrency(project.finance.billedToDate)} billed.`}
                    </p>
                  </Link>
                  <Link className="project-workspace-link" to={estimatorPath}>
                    <span className="project-finance-callout-label">Estimator carryover</span>
                    <strong>{estimateVariance ? estimateVariance.versionLabel : 'No baseline staged'}</strong>
                    <p>
                      {estimateVariance
                        ? `${estimateVariance.bucketRows.length} scoped bucket${estimateVariance.bucketRows.length === 1 ? '' : 's'} are already compare-ready for this project.`
                        : 'Use the embedded estimator to stage grouped scope before comparing it to live cost.'}
                    </p>
                  </Link>
                  <Link className="project-workspace-link" to={documentsModulePath}>
                    <span className="project-finance-callout-label">Project records</span>
                    <strong>{project.documents.length} linked file{project.documents.length === 1 ? '' : 's'}</strong>
                    <p>{visibleDocumentCount} are project-visible, and the latest packet can stay routed from the same workspace.</p>
                  </Link>
                </div>
              </ProjectPanelSection>
            </>
          ) : null}

          {activeModule === 'financials' ? (
            <>
              {financialView === 'summary' ? (
                <>
                  <ProjectPanelSection
                    id="financial-summary"
                    title="Summary"
                    subtitle="Current contract, budget, billing, and realized-margin posture."
                  >
                    <div className="project-finance-summary-board">
                      <div className="project-finance-summary-list">
                        {financialSummaryRows.map((row) => (
                          <div key={row.id} className="project-finance-summary-row">
                            <div className="project-finance-summary-copy">
                              <span>{row.label}</span>
                              {row.detail ? <small>{row.detail}</small> : null}
                            </div>
                            <strong data-tone={row.tone ?? 'neutral'}>{row.value}</strong>
                          </div>
                        ))}
                      </div>

                      <div className="project-finance-summary-side">
                        <div className="project-finance-focus">
                          <div className="project-finance-callout-copy">
                            <span className="project-finance-callout-label">
                              {project.financialMode === 'Budget-Only Project' ? 'Budget posture' : 'Open balance'}
                            </span>
                            <strong>
                              {formatCurrency(
                                project.financialMode === 'Budget-Only Project'
                                  ? project.finance.remainingBudget
                                  : openInvoiceValue || project.finance.outstandingReceivables,
                              )}
                            </strong>
                            <p>
                              {project.financialMode === 'Budget-Only Project'
                                ? `${formatCurrency(project.finance.actualCost)} spent against the active project budget baseline.`
                                : `${projectInvoices.filter((invoice) => invoice.status !== 'paid').length} invoice${projectInvoices.filter((invoice) => invoice.status !== 'paid').length === 1 ? '' : 's'} still need collection follow-through.`}
                            </p>
                          </div>
                          <div className="project-finance-focus-bar">
                            <div className="project-finance-focus-metric">
                              <span>{project.financialMode === 'Budget-Only Project' ? 'Live spend' : 'Current invoice'}</span>
                              <strong>
                                {project.financialMode === 'Budget-Only Project'
                                  ? formatCurrency(project.finance.actualCost)
                                  : billingSpotlightInvoice?.invoiceNumber ?? 'No invoice'}
                              </strong>
                              <small>
                                {project.financialMode === 'Budget-Only Project'
                                  ? `${formatCurrency(project.finance.remainingBudget)} still open`
                                  : billingSpotlightInvoice
                                    ? `${formatCurrency(Math.max(billingSpotlightInvoice.amount - billingSpotlightInvoice.paidAmount, 0))} still due`
                                    : 'Billing has not started yet'}
                              </small>
                            </div>
                            <div className="project-finance-focus-metric">
                              <span>{project.financialMode === 'Budget-Only Project' ? 'Latest cost move' : 'Latest payment'}</span>
                              <strong>
                                {project.financialMode === 'Budget-Only Project'
                                  ? formatCurrency(projectExpenses[0]?.amount ?? project.finance.actualCost)
                                  : latestPayment
                                    ? formatCurrency(latestPayment.amount)
                                    : formatCurrency(0)}
                              </strong>
                              <small>
                                {project.financialMode === 'Budget-Only Project'
                                  ? projectExpenses[0]
                                    ? `${projectExpenses[0].vendorOrPayee} · ${formatCompactDate(projectExpenses[0].incurredDate)}`
                                    : 'No recorded cost movement'
                                  : latestPayment
                                    ? `${latestPayment.method} · ${formatCompactDate(latestPayment.receivedDate)}`
                                    : 'No payment recorded'}
                              </small>
                            </div>
                          </div>
                          <div className="project-finance-callout-actions">
                            <Link className="button" to={financeModulePath}>
                              {project.financialMode === 'Budget-Only Project' ? 'Review Budget' : 'Open Billing'}
                            </Link>
                            <Link className="button button-secondary" to={getProjectScopedModulePath('/invoices', project.id)}>
                              Invoice Center
                            </Link>
                          </div>
                        </div>

                        <div className="project-finance-mini-grid">
                          {financeQuickStats.map((item) => (
                            <div key={item.id} className="project-finance-mini-stat">
                              <span>{item.label}</span>
                              <strong>{item.value}</strong>
                              <small>{item.detail}</small>
                            </div>
                          ))}
                        </div>

                        <div className="project-finance-runway">
                          <div className="project-finance-callout-copy">
                            <span className="project-finance-callout-label">
                              {project.financialMode === 'Budget-Only Project' ? 'Recent cost watch' : 'Upcoming invoices'}
                            </span>
                            {projectInvoices.length || projectExpenses.length ? (
                              <div className="project-finance-ledger compact">
                                {project.financialMode === 'Budget-Only Project'
                                  ? projectExpenses.slice(0, 3).map((expense) => (
                                      <div key={expense.id} className="project-finance-ledger-row">
                                        <div>
                                          <strong>{expense.vendorOrPayee}</strong>
                                          <p>{expense.category} · {formatCompactDate(expense.incurredDate)}</p>
                                        </div>
                                        <div className="project-finance-ledger-side">
                                          <Badge tone={getExpenseTone(expense.status)}>{expense.status}</Badge>
                                          <strong>{formatCurrency(expense.amount)}</strong>
                                        </div>
                                      </div>
                                    ))
                                  : projectInvoices.slice(0, 3).map((invoice) => (
                                      <div key={invoice.id} className="project-finance-ledger-row">
                                        <div>
                                          <strong>{invoice.invoiceNumber}</strong>
                                          <p>{invoice.title}</p>
                                        </div>
                                        <div className="project-finance-ledger-side">
                                          <Badge tone={getInvoiceTone(invoice.status)}>{invoice.status}</Badge>
                                          <strong>{formatCurrency(Math.max(invoice.amount - invoice.paidAmount, 0))}</strong>
                                        </div>
                                      </div>
                                    ))}
                              </div>
                            ) : (
                              <p>
                                {project.financialMode === 'Budget-Only Project'
                                  ? 'No project expense records are staged yet.'
                                  : 'No invoice schedule is staged yet for this project.'}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </ProjectPanelSection>

                  <ProjectPanelSection
                    id="billing-lane"
                    title="Billing"
                    subtitle="Invoice flow, payment movement, and current next actions."
                  >
                    <div className="project-finance-billing-surface">
                      {billingSpotlightInvoice ? (
                        <div className="project-finance-billing-spotlight">
                          <div className="project-finance-billing-spotlight-copy">
                            <span className="project-finance-callout-label">Primary invoice</span>
                            <strong>{billingSpotlightInvoice.invoiceNumber}</strong>
                            <p>
                              {billingSpotlightInvoice.title} · Due {formatCompactDate(billingSpotlightInvoice.dueDate)} · {billingSpotlightInvoice.source}
                            </p>
                          </div>
                          <div className="project-finance-billing-spotlight-metrics">
                            <div className="project-finance-billing-spotlight-metric">
                              <span>Still due</span>
                              <strong>{formatCurrency(Math.max(billingSpotlightInvoice.amount - billingSpotlightInvoice.paidAmount, 0))}</strong>
                            </div>
                            <div className="project-finance-billing-spotlight-metric">
                              <span>Status</span>
                              <Badge tone={getInvoiceTone(billingSpotlightInvoice.status)}>{billingSpotlightInvoice.status}</Badge>
                            </div>
                          </div>
                        </div>
                      ) : null}

                      <div className="project-finance-ledger">
                        {projectInvoices.length ? (
                          projectInvoices.slice(0, 4).map((invoice) => (
                            <div key={invoice.id} className="project-finance-ledger-row">
                              <div>
                                <span className="project-finance-ledger-label">{invoice.invoiceNumber}</span>
                                <strong>{invoice.title}</strong>
                                <p>
                                  {formatCompactDate(invoice.issueDate)} · Due {formatCompactDate(invoice.dueDate)} · {invoice.source}
                                </p>
                              </div>
                              <div className="project-finance-ledger-side">
                                <Badge tone={getInvoiceTone(invoice.status)}>{invoice.status}</Badge>
                                <strong>{formatCurrency(Math.max(invoice.amount - invoice.paidAmount, 0))}</strong>
                              </div>
                            </div>
                          ))
                        ) : (
                          <PageInlineState
                            tone="info"
                            title="No invoices are staged yet"
                            detail="The financial workspace is ready for invoice and payment posture once project billing begins."
                          />
                        )}
                      </div>
                    </div>

                    <div className="project-finance-action-dock">
                      <Link className="button button-secondary" to={getProjectScopedModulePath('/expenses', project.id)}>
                        Review Costs
                      </Link>
                      <Link className="button button-secondary" to={getProjectScopedModulePath('/purchase-orders', project.id)}>
                        Committed Cost
                      </Link>
                      <Link className="button button-secondary" to={documentsModulePath}>
                        Open Records
                      </Link>
                      <Link className="button" to={financeModulePath}>
                        {project.financialMode === 'Budget-Only Project' ? 'Budget Workspace' : 'Payment Workspace'}
                      </Link>
                    </div>
                  </ProjectPanelSection>
                </>
              ) : null}

              {financialView === 'scope' ? (
                <ProjectPanelSection
                  id="cost-watch"
                  title="Scope Costing"
                  subtitle="Budget categories, committed posture, and live variance by cost bucket."
                >
                  <div className="project-finance-ledger">
                    {normalizedCostRows.map((row) => (
                      <div key={row.label} className="project-finance-ledger-row">
                        <div>
                          <strong>{row.label}</strong>
                          <p>
                            {formatCurrency(row.estimated)} estimate · {formatCurrency(row.committed)} committed
                          </p>
                        </div>
                        <div className="project-finance-ledger-side">
                          <Badge tone={getFinanceWatchTone(row.status)}>{row.status}</Badge>
                          <strong>{formatCurrency(row.actual)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </ProjectPanelSection>
              ) : null}

              {financialView === 'change-orders' ? (
                <ProjectPanelSection
                  id="change-order-finance"
                  title="Change Orders"
                  subtitle="Pending approvals, approved value, and invoice carryover from project changes."
                >
                  <div className="project-finance-ledger">
                    {project.changeOrders.map((changeOrder) => (
                      <div key={changeOrder.id} className="project-finance-ledger-row">
                        <div>
                          <strong>{changeOrder.title}</strong>
                          <p>
                            {changeOrder.invoiceImpact} · {changeOrder.timeExtensionDays} day extension
                          </p>
                        </div>
                        <div className="project-finance-ledger-side">
                          <Badge tone={getStatusTone(changeOrder.approvalStatus)}>{changeOrder.approvalStatus}</Badge>
                          <strong>{formatCurrency(changeOrder.addedCost - changeOrder.creditAmount)}</strong>
                        </div>
                      </div>
                    ))}
                  </div>
                </ProjectPanelSection>
              ) : null}

              {financialView === 'labor' ? (
                <ProjectPanelSection
                  id="labor-watch"
                  title="Labor"
                  subtitle="Labor budget posture and field production coverage."
                >
                  <div className="project-finance-ledger">
                    {normalizedCostRows
                      .filter((row) => row.label.toLowerCase().includes('labor'))
                      .map((row) => (
                        <div key={row.label} className="project-finance-ledger-row">
                          <div>
                            <strong>{row.label}</strong>
                            <p>{formatCurrency(row.estimated)} estimate · {formatCurrency(row.actual)} actual</p>
                          </div>
                          <div className="project-finance-ledger-side">
                            <Badge tone={getFinanceWatchTone(row.status)}>{row.status}</Badge>
                            <strong>{formatCurrency(row.variance)}</strong>
                          </div>
                        </div>
                      ))}

                    <div className="project-finance-ledger-row">
                      <div>
                        <strong>Field execution load</strong>
                        <p>{openTasks.length} open tasks across {project.currentPhase}</p>
                      </div>
                      <div className="project-finance-ledger-side">
                        <Badge tone={blockedTasks.length ? 'warning' : 'success'}>
                          {blockedTasks.length ? 'watch' : 'clear'}
                        </Badge>
                        <strong>{blockedTasks.length}</strong>
                      </div>
                    </div>
                  </div>
                </ProjectPanelSection>
              ) : null}

              {financialView === 'subs' ? (
                <ProjectPanelSection
                  id="subcontractor-watch"
                  title="Subs"
                  subtitle="Trade partner cost posture and current subcontractor coverage."
                >
                  <div className="project-finance-ledger">
                    {vendors.length ? (
                      vendors.slice(0, 5).map((vendor) => (
                        <div key={vendor.id} className="project-finance-ledger-row">
                          <div>
                            <strong>{vendor.company}</strong>
                            <p>{vendor.trade} · {vendor.contact}</p>
                          </div>
                          <div className="project-finance-ledger-side">
                            <Badge tone={getStatusTone(vendor.paymentStatus)}>{vendor.paymentStatus}</Badge>
                            <strong>{formatCurrency(vendor.quoteAmount)}</strong>
                          </div>
                        </div>
                      ))
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No linked trade partners yet"
                        detail="Vendor and subcontractor context will appear here once the project carries partner assignments."
                      />
                    )}
                  </div>
                </ProjectPanelSection>
              ) : null}

              {financialView === 'expenses' ? (
                <ProjectPanelSection
                  id="expense-watch"
                  title="Expenses"
                  subtitle="Recent expenses and cost postings tied to the current project."
                >
                  <div className="project-finance-ledger">
                    {projectExpenses.length ? (
                      projectExpenses.slice(0, 6).map((expense) => (
                        <div key={expense.id} className="project-finance-ledger-row">
                          <div>
                            <strong>{expense.vendorOrPayee}</strong>
                            <p>{expense.category} · {expense.source} · {formatCompactDate(expense.incurredDate)}</p>
                          </div>
                          <div className="project-finance-ledger-side">
                            <Badge tone={getExpenseTone(expense.status)}>{expense.status}</Badge>
                            <strong>{formatCurrency(expense.amount)}</strong>
                          </div>
                        </div>
                      ))
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No expense records are visible"
                        detail="Expense review remains available when local finance records are linked to this project."
                      />
                    )}
                  </div>
                </ProjectPanelSection>
              ) : null}
            </>
          ) : null}

          {activeModule === 'estimator' ? (
            <>
              {activeEstimateVersion ? (
                <ProjectWorkspaceStatusBand>
                  <ProjectWorkspaceStatusCell
                    label="Sell total"
                    value={formatCurrency(activeEstimateVersion.totalsSnapshot.sellTotal)}
                    detail="Customer-facing estimate total"
                    tone="info"
                  />
                  <ProjectWorkspaceStatusCell
                    label="Internal cost"
                    value={formatCurrency(activeEstimateVersion.totalsSnapshot.internalCostTotal)}
                    detail="Protected internal cost baseline"
                    tone="warning"
                  />
                  <ProjectWorkspaceStatusCell
                    label="Gross profit"
                    value={formatCurrency(activeEstimateVersion.totalsSnapshot.grossProfit)}
                    detail={`${formatPercent(activeEstimateVersion.totalsSnapshot.grossMargin)} projected margin`}
                    tone={
                      activeEstimateVersion.totalsSnapshot.grossProfit > 0
                        ? 'success'
                        : 'danger'
                    }
                  />
                  <ProjectWorkspaceStatusCell
                    label="Labor"
                    value={formatCurrency(activeEstimateVersion.totalsSnapshot.laborTotal)}
                    detail="Hours and rate carry"
                    tone="info"
                  />
                  <ProjectWorkspaceStatusCell
                    label="Materials"
                    value={formatCurrency(activeEstimateVersion.totalsSnapshot.materialTotal)}
                    detail={`${activeEstimateItem?.linkedVendorQuotes.length ?? 0} planning quote${(activeEstimateItem?.linkedVendorQuotes.length ?? 0) === 1 ? '' : 's'}`}
                    tone="info"
                  />
                  <ProjectWorkspaceStatusCell
                    label="Groups"
                    value={`${estimatorGroupCount}`}
                    detail={`${estimatorLineCount} editable line${estimatorLineCount === 1 ? '' : 's'}`}
                    tone="success"
                  />
                </ProjectWorkspaceStatusBand>
              ) : null}

              <ProjectPanelSection
                id="scope-builder"
                title={
                  estimatorView === 'lines'
                    ? 'Grouped Line Editor'
                    : estimatorView === 'groups'
                      ? 'Scope Structure'
                      : estimatorView === 'versions'
                        ? 'Version Control'
                        : estimatorView === 'outputs'
                          ? 'Proposal & Output Control'
                          : 'Planning Material Quotes'
                }
                subtitle={
                  estimatorView === 'lines'
                    ? 'Keep grouped scope, unit structure, and line-by-line pricing visible in the main workspace.'
                    : estimatorView === 'groups'
                      ? 'Review grouped scope totals, visibility, and rollup behavior before proposal or budget carryover.'
                      : estimatorView === 'versions'
                        ? 'Switch active versions without burying estimate history behind finance.'
                        : estimatorView === 'outputs'
                          ? 'Proposal, workbook, and internal output posture stay attached to the estimate workspace.'
                          : 'Planning supplier quotes support estimating before cost becomes live job spend.'
                }
                actions={
                  <Link className="button button-secondary" to={estimatorDetailPath}>
                    Open Full Estimator
                  </Link>
                }
              >
                {!activeEstimateItem || !activeEstimateVersion ? (
                  <PageInlineState
                    tone="warning"
                    title="No linked estimate baseline is staged yet"
                    detail="Open the estimator to create grouped scope, staged pricing, and proposal outputs for this project."
                  />
                ) : estimatorView === 'lines' ? (
                  <div className="project-estimator-editor">
                    <div className="project-estimator-group-list">
                      {activeEstimateVersion.scopeGroups.map((group) => {
                        const groupInternalTotal = group.lineItems.reduce(
                          (total, line) => total + line.internalTotal,
                          0,
                        )
                        const groupSellTotal = group.lineItems.reduce(
                          (total, line) => total + line.sellValue,
                          0,
                        )

                        return (
                          <section key={group.id} className="project-estimator-group">
                            <div className="project-estimator-group-header">
                              <div className="project-estimator-group-copy">
                                <span className="project-finance-callout-label">
                                  {group.groupingMode} · {group.rollupBehavior}
                                </span>
                                <strong>{group.name}</strong>
                                <p>
                                  {group.category} · {group.lineItems.length} line
                                  {group.lineItems.length === 1 ? '' : 's'} ·{' '}
                                  {group.customerVisible
                                    ? 'customer-visible grouping'
                                    : 'internal-only grouping'}
                                </p>
                              </div>
                              <div className="project-estimator-group-meta">
                                <PageTag tone={group.customerVisible ? 'success' : 'neutral'}>
                                  {group.customerVisible ? 'visible' : 'internal'}
                                </PageTag>
                                <div className="project-estimator-group-totals">
                                  <span>{formatCurrency(groupInternalTotal)} internal</span>
                                  <strong>{formatCurrency(groupSellTotal)} sell</strong>
                                </div>
                              </div>
                            </div>

                            <EstimateLineItemTable lines={group.lineItems} />
                          </section>
                        )
                      })}
                    </div>

                    <div className="project-estimator-support-stack">
                      <div className="project-workspace-note">
                        <span className="project-finance-callout-label">Active version</span>
                        <strong>{activeEstimateVersion.name}</strong>
                        <p>
                          {activeEstimateVersion.status} · priced {formatCompactDate(activeEstimateVersion.pricingDate)} ·{' '}
                          {activeEstimateVersion.scopeGroups.length} grouped section
                          {activeEstimateVersion.scopeGroups.length === 1 ? '' : 's'} in the editor.
                        </p>
                      </div>
                      <div className="project-workspace-note">
                        <span className="project-finance-callout-label">Estimator mode</span>
                        <strong>
                          {activeEstimateItem.internalBudgetMode ? 'Internal budget mode' : 'Proposal mode'}
                        </strong>
                        <p>
                          {activeEstimateItem.internalBudgetMode
                            ? 'Use this workspace to build rehab or owner-budget structure before converting it into live project budget posture.'
                            : 'Keep grouped scope and sell pricing editable here before handing proposal output to the client-facing workflow.'}
                        </p>
                      </div>
                    </div>
                  </div>
                ) : estimatorView === 'groups' ? (
                  <div className="project-workspace-zone-grid">
                    <ProjectWorkspaceFeed compact>
                      {activeEstimateItem.groupRollups.map((group) => (
                        <ProjectWorkspaceFeedRow
                          key={group.groupId}
                          eyebrow={`${group.groupingMode} · ${group.rollupBehavior}`}
                          title={group.name}
                          detail={`${group.category} · ${group.lineCount} lines · ${group.vendorQuoteRefs.length} quote reference${group.vendorQuoteRefs.length === 1 ? '' : 's'}`}
                          meta={
                            <>
                              <span>{formatCurrency(group.internalCostTotal)} internal</span>
                              <span>{formatCurrency(group.sellTotal)} sell</span>
                            </>
                          }
                          side={
                            <PageTag tone={group.customerVisible ? 'success' : 'neutral'}>
                              {group.customerVisible ? 'visible' : 'internal'}
                            </PageTag>
                          }
                        />
                      ))}
                    </ProjectWorkspaceFeed>

                    <div className="project-workspace-zone project-workspace-zone-soft">
                      <span className="project-finance-callout-label">Group posture</span>
                      <div className="project-workspace-mini-list">
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Optional lines</strong>
                            <small>Keep alternates and add-ons visible beside the base estimate structure.</small>
                          </div>
                          <span className="project-workspace-mini-note">
                            {activeEstimateItem.groupRollups.reduce((total, group) => total + group.optionalLineCount, 0)}
                          </span>
                        </div>
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Alternate paths</strong>
                            <small>Track grouped scope that should stay separate from the base proposal.</small>
                          </div>
                          <span className="project-workspace-mini-note">
                            {activeEstimateItem.groupRollups.reduce((total, group) => total + group.alternateLineCount, 0)}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : estimatorView === 'versions' ? (
                  <div className="project-workspace-section-grid">
                    <div className="project-estimator-version-stack">
                      <EstimateVersionSwitcher
                        versions={activeEstimateItem.versionSummaries}
                        selectedVersionId={activeEstimateVersion.id}
                        onChange={setSelectedEstimateVersionId}
                      />
                    </div>
                    <div className="project-workspace-side-stack">
                      <ProjectWorkspaceFeed compact>
                        {activeEstimateItem.versionSummaries.map((version) => (
                          <ProjectWorkspaceFeedRow
                            key={version.id}
                            eyebrow={formatCompactDate(version.pricingDate)}
                            title={version.label}
                            detail={`${formatCurrency(version.internalCostTotal)} internal · ${formatPercent(version.grossMargin)} margin`}
                            side={
                              <PageTag tone={version.isActive ? 'success' : 'neutral'}>
                                {version.status}
                              </PageTag>
                            }
                          />
                        ))}
                      </ProjectWorkspaceFeed>
                    </div>
                  </div>
                ) : estimatorView === 'outputs' ? (
                  <div className="project-workspace-zone-grid">
                    <ProjectWorkspaceFeed compact>
                      {activeEstimateItem.workflowPaths.map((path) => (
                        <ProjectWorkspaceFeedRow
                          key={path.id}
                          eyebrow={path.status}
                          title={path.label}
                          detail={path.detail}
                          side={<PageTag tone={path.status === 'ready' ? 'success' : path.status === 'watch' ? 'warning' : 'danger'}>{path.status}</PageTag>}
                          to={path.route}
                        />
                      ))}
                    </ProjectWorkspaceFeed>

                    <div className="project-workspace-zone project-workspace-zone-soft">
                      <span className="project-finance-callout-label">Output posture</span>
                      <div className="project-workspace-mini-list">
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Customer output mode</strong>
                            <small>{activeEstimateItem.outputSummary.customerOutputMode}</small>
                          </div>
                          <span className="project-workspace-mini-note">
                            {activeEstimateItem.outputSummary.hidesInternalCosts ? 'internal hidden' : 'internal shown'}
                          </span>
                        </div>
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Assumptions</strong>
                            <small>Default and version-specific estimating assumptions.</small>
                          </div>
                          <span className="project-workspace-mini-note">
                            {activeEstimateItem.outputSummary.assumptionCount}
                          </span>
                        </div>
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Exclusions</strong>
                            <small>Proposal guardrails and owner-supplied scope notes.</small>
                          </div>
                          <span className="project-workspace-mini-note">
                            {activeEstimateItem.outputSummary.exclusionCount}
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="project-workspace-zone-grid">
                    <ProjectWorkspaceFeed compact>
                      {activeEstimateItem.linkedVendorQuotes.length ? (
                        activeEstimateItem.linkedVendorQuotes.map((quote) => (
                          <ProjectWorkspaceFeedRow
                            key={quote.id}
                            eyebrow={quote.vendorName}
                            title={quote.quoteNumber}
                            detail={`${quote.documentType} · ${quote.lineItemCount} line item${quote.lineItemCount === 1 ? '' : 's'} · ${formatCompactDate(quote.quoteDate)}`}
                            meta={
                              <>
                                <span>{quote.sourceFile}</span>
                                {quote.expirationDate ? <span>Expires {formatCompactDate(quote.expirationDate)}</span> : null}
                              </>
                            }
                            side={<strong>{formatCurrency(quote.total)}</strong>}
                          />
                        ))
                      ) : (
                        <PageInlineState
                          tone="neutral"
                          title="No planning quotes are linked yet"
                          detail="Supplier and planning quote packets will appear here before job cost takes over."
                        />
                      )}
                    </ProjectWorkspaceFeed>

                    <div className="project-workspace-zone project-workspace-zone-soft">
                      <span className="project-finance-callout-label">Quote carryover</span>
                      <div className="project-workspace-mini-list">
                        {estimatorVendorQuoteRefs.slice(0, 4).map((quote) => (
                          <div key={quote.id} className="project-workspace-mini-row">
                            <div>
                              <strong>{quote.vendorName}</strong>
                              <small>{quote.quoteNumber} · {quote.lineItemCount} scoped line{quote.lineItemCount === 1 ? '' : 's'}</small>
                            </div>
                            <span className="project-workspace-mini-note">
                              {formatCurrency(quote.total)}
                            </span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                )}
              </ProjectPanelSection>

              {activeEstimateVersion ? (
                <ProjectPanelSection
                  id="estimate-versions"
                  title="Version & Output Support"
                  subtitle="Keep advanced estimator control visible without pushing editing back under finance."
                >
                  <div className="project-workspace-link-grid">
                    <Link className="project-workspace-link" to={estimatorDetailPath}>
                      <span className="project-finance-callout-label">Version editor</span>
                      <strong>{activeEstimateVersion.name}</strong>
                      <p>
                        Duplicate versions, adjust markup, and keep estimate history in the dedicated full estimator route.
                      </p>
                    </Link>
                    <Link className="project-workspace-link" to={estimatorPath}>
                      <span className="project-finance-callout-label">Proposal outputs</span>
                      <strong>{activeEstimateItem.outputSummary.customerOutputMode}</strong>
                      <p>
                        Proposal PDF, internal PDF, workbook export, and customer visibility controls stay attached to the estimator.
                      </p>
                    </Link>
                    <Link className="project-workspace-link" to={financeModulePath}>
                      <span className="project-finance-callout-label">Budget handoff</span>
                      <strong>{estimateVariance ? estimateVariance.versionLabel : 'No carryover yet'}</strong>
                      <p>
                        Financial Workspace now consumes approved estimate posture without acting like the estimate editor.
                      </p>
                    </Link>
                  </div>
                </ProjectPanelSection>
              ) : null}
            </>
          ) : null}

          {activeModule === 'inspections' ? (
            <>
              <ProjectWorkspaceStatusBand>
                {inspectionView === 'inspections' ? (
                  <>
                    <ProjectWorkspaceStatusCell
                      label="Next inspection"
                      value={nextInspection ? nextInspection.inspectionType : 'No upcoming'}
                      detail={nextInspection ? formatCompactDate(nextInspection.scheduledDate) : 'Schedule next site check'}
                      tone={nextInspection ? getStatusTone(nextInspection.result) : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Prep blockers"
                      value={`${inspectionPrepBlockers.length}`}
                      detail={inspectionPrepBlockers.length ? 'Still need pre-inspection follow-through' : 'Clear for now'}
                      tone={inspectionPrepBlockers.length ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Corrections"
                      value={`${correctionRows.length}`}
                      detail={correctionRows.length ? 'Open correction log items' : 'No active correction pressure'}
                      tone={correctionRows.length ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Attachments"
                      value={`${inspectionAttachmentUploadCount}`}
                      detail={`${inspectionDocuments.length} linked inspection files`}
                      tone={inspectionAttachmentUploadCount || inspectionDocuments.length ? 'info' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="AHJ"
                      value={project.permits[0]?.issuedBy ?? 'Not set'}
                      detail={`${project.permits.length} permit record${project.permits.length === 1 ? '' : 's'}`}
                      tone="info"
                    />
                    <ProjectWorkspaceStatusCell
                      label="Readiness"
                      value={inspectionPrepBlockers.length ? 'Watch' : nextInspection ? 'Ready' : 'Quiet'}
                      detail={nextInspection ? `${project.currentPhase} phase` : 'No scheduled inspection'}
                      tone={inspectionReadyState}
                    />
                  </>
                ) : inspectionView === 'permits' ? (
                  <>
                    <ProjectWorkspaceStatusCell
                      label="Permit records"
                      value={`${project.permits.length}`}
                      detail="Permits currently tied to this job"
                      tone={project.permits.length ? 'info' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Active permits"
                      value={`${openPermitCount}`}
                      detail={openPermitCount ? 'Still need approval or final follow-through' : 'No active permit pressure'}
                      tone={openPermitCount ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Approved"
                      value={`${approvedPermitCount}`}
                      detail="Issued or signed-off permit posture"
                      tone={approvedPermitCount ? 'success' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Expiring soon"
                      value={`${expiringPermitCount}`}
                      detail={`Inside ${permitWarningDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })} watch window`}
                      tone={expiringPermitCount ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Scheduled"
                      value={`${upcomingInspectionCount}`}
                      detail="Permit-linked inspection windows"
                      tone={upcomingInspectionCount ? 'info' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Permit packet"
                      value={permitDocuments.length ? 'Ready' : 'Missing'}
                      detail={`${permitDocuments.length} permit file${permitDocuments.length === 1 ? '' : 's'}`}
                      tone={permitDocuments.length ? 'success' : 'warning'}
                    />
                  </>
                ) : inspectionView === 'results' ? (
                  <>
                    <ProjectWorkspaceStatusCell
                      label="Passed"
                      value={`${passedInspectionCount}`}
                      detail="Results already cleared"
                      tone={passedInspectionCount ? 'success' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Open corrections"
                      value={`${correctionRows.length}`}
                      detail={correctionRows.length ? 'Still need revisit closure' : 'No open correction pressure'}
                      tone={correctionRows.length ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Reinspections"
                      value={`${reinspectionCount}`}
                      detail="Rows carrying a revisit date"
                      tone={reinspectionCount ? 'warning' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Non-passed"
                      value={`${nonPassedInspectionCount}`}
                      detail="Scheduled, pending, or failed result posture"
                      tone={nonPassedInspectionCount ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Files linked"
                      value={`${inspectionDocuments.length + permitDocuments.length}`}
                      detail="Permit and inspection record support"
                      tone={inspectionDocuments.length + permitDocuments.length ? 'info' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="AHJ"
                      value={project.permits[0]?.issuedBy ?? 'Not set'}
                      detail="Result trail stays jurisdiction-aware"
                      tone="info"
                    />
                  </>
                ) : (
                  <>
                    <ProjectWorkspaceStatusCell
                      label="Shelf files"
                      value={`${inspectionShelfDocuments.length}`}
                      detail="Permit and inspection records in file view"
                      tone={inspectionShelfDocuments.length ? 'info' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Permit docs"
                      value={`${permitDocuments.length}`}
                      detail="Permit packet and jurisdiction support"
                      tone={permitDocuments.length ? 'success' : 'warning'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Inspection docs"
                      value={`${inspectionDocuments.length}`}
                      detail="Photos, checklists, and correction evidence"
                      tone={inspectionDocuments.length ? 'success' : 'warning'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Linked uploads"
                      value={`${inspectionAttachmentUploadCount}`}
                      detail="Uploads tied directly to inspection rows"
                      tone={inspectionAttachmentUploadCount ? 'info' : 'neutral'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Missing key files"
                      value={`${inspectionMissingItems.length}`}
                      detail={inspectionMissingItems[0] ?? 'Core permit and inspection shelves are covered'}
                      tone={inspectionMissingItems.length ? 'warning' : 'success'}
                    />
                    <ProjectWorkspaceStatusCell
                      label="Closeout tie"
                      value={hasReadyStatus(project.closeout.inspectionApprovals) ? 'Ready' : 'Watch'}
                      detail={project.closeout.inspectionApprovals}
                      tone={hasReadyStatus(project.closeout.inspectionApprovals) ? 'success' : 'warning'}
                    />
                  </>
                )}
              </ProjectWorkspaceStatusBand>
              {inspectionView === 'inspections' ? (
                <>
                  <ProjectPanelSection
                    id="inspection-timeline"
                    title="Upcoming Inspection Queue"
                    subtitle="Upcoming site checks, readiness, and the next inspection action."
                    actions={<Link className="button button-secondary" to={scopedSchedulePath}>Open Schedule</Link>}
                  >
                    <div className="project-workspace-section-grid">
                      <ProjectWorkspaceFeed>
                        {inspectionHistoryRows.length ? inspectionHistoryRows.map((inspection) => (
                          <ProjectWorkspaceFeedRow
                            key={inspection.id}
                            eyebrow={inspection.permitType}
                            title={inspection.inspectionType}
                            detail={`${inspection.result} · ${formatCompactDate(inspection.scheduledDate)} · ${inspection.inspectorNotes}`}
                            meta={
                              <>
                                <span>{inspection.permitStatus}</span>
                                <span>{inspection.linkedUploads.length} attachment{inspection.linkedUploads.length === 1 ? '' : 's'}</span>
                                {inspection.reinspectionDate ? <span>Recheck {formatCompactDate(inspection.reinspectionDate)}</span> : null}
                              </>
                            }
                            side={<PageTag tone={getStatusTone(inspection.result)}>{inspection.result}</PageTag>}
                          />
                        )) : <PageInlineState tone="neutral" title="No inspections are visible" detail="Permit-linked inspection timing will surface here as project inspection data is added." />}
                      </ProjectWorkspaceFeed>

                      <div className="project-workspace-side-stack">
                        <ProjectWorkspaceFeed compact>
                          <ProjectWorkspaceFeedRow
                            eyebrow="Next action"
                            title={nextInspection ? `Prepare ${nextInspection.inspectionType}` : 'Schedule next inspection'}
                            detail={nextInspection ? `${inspectionPrepBlockers.length} prep blocker${inspectionPrepBlockers.length === 1 ? '' : 's'} still visible before ${formatCompactDate(nextInspection.scheduledDate)}.` : 'Use the permit lane to request or schedule the next site check.'}
                            side={<PageTag tone={inspectionReadyState}>{inspectionPrepBlockers.length ? 'watch' : 'ready'}</PageTag>}
                          />
                        </ProjectWorkspaceFeed>
                      </div>
                    </div>
                  </ProjectPanelSection>
                  <ProjectPanelSection
                    id="permit-watch"
                    title="Permit & Prep Watch"
                    subtitle="What still needs to happen before the next inspection clears and permit posture is ready."
                    actions={<Link className="button button-secondary" to={permitsModulePath}>Open Permits</Link>}
                  >
                    <div className="project-workspace-zone-grid">
                      <ProjectWorkspaceFeed compact>
                        {inspectionPrepBlockers.length ? inspectionPrepBlockers.map((blocker) => (
                          <ProjectWorkspaceFeedRow
                            key={blocker.id}
                            eyebrow={blocker.owner}
                            title={blocker.title}
                            detail={blocker.detail}
                            side={<PageTag tone={blocker.tone}>{blocker.tone}</PageTag>}
                          />
                        )) : (
                          <PageInlineState
                            tone="success"
                            title="No prep blockers are visible"
                            detail="The inspection lane is clear enough to keep scheduling and result follow-through moving."
                          />
                        )}
                      </ProjectWorkspaceFeed>

                      <div className="project-workspace-zone project-workspace-zone-soft">
                        <span className="project-finance-callout-label">Permit posture</span>
                        <div className="project-workspace-mini-list">
                          {project.permits.map((permit) => (
                            <div key={permit.id} className="project-workspace-mini-row">
                              <div>
                                <strong>{permit.permitType}</strong>
                                <small>{permit.permitNumber} · expires {formatCompactDate(permit.expirationDate)}</small>
                              </div>
                              <PageTag tone={getStatusTone(permit.status)}>{permit.status}</PageTag>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  </ProjectPanelSection>
                </>
              ) : null}

              {inspectionView === 'permits' ? (
                <ProjectPanelSection
                  id="permit-watch"
                  title="Permit Status"
                  subtitle="What is filed, approved, expiring, and still needs follow-through before the next inspection move."
                  actions={<Link className="button button-secondary" to={permitsModulePath}>Open Permits</Link>}
                >
                  <div className="project-workspace-zone-grid">
                    <ProjectWorkspaceFeed>
                      {project.permits.length ? project.permits.map((permit) => (
                        <ProjectWorkspaceFeedRow
                          key={permit.id}
                          eyebrow={permit.issuedBy}
                          title={permit.permitType}
                          detail={`${permit.status} · Permit ${permit.permitNumber} · expires ${formatCompactDate(permit.expirationDate)}`}
                          meta={
                            <>
                              {permit.approvalDate ? <span>Approved {formatCompactDate(permit.approvalDate)}</span> : <span>Submitted {formatCompactDate(permit.submissionDate)}</span>}
                              <span>{permit.inspections.length} inspection row{permit.inspections.length === 1 ? '' : 's'}</span>
                            </>
                          }
                          side={<PageTag tone={getStatusTone(permit.status)}>{permit.status}</PageTag>}
                        />
                      )) : (
                        <PageInlineState
                          tone="neutral"
                          title="No permit records are linked"
                          detail="Stage permit records here so the inspection lane always has the approval context it needs."
                        />
                      )}
                    </ProjectWorkspaceFeed>

                    <div className="project-workspace-zone project-workspace-zone-soft">
                      <span className="project-finance-callout-label">Permit packet</span>
                      <div className="project-workspace-mini-list">
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Permit file shelf</strong>
                            <small>{permitDocuments[0]?.name ?? 'No permit packet surfaced yet'}</small>
                          </div>
                          <PageTag tone={permitDocuments.length ? 'success' : 'warning'}>
                            {permitDocuments.length ? 'ready' : 'missing'}
                          </PageTag>
                        </div>
                        <div className="project-workspace-mini-row">
                          <div>
                            <strong>Next scheduled check</strong>
                            <small>{nextInspection ? `${nextInspection.inspectionType} · ${formatCompactDate(nextInspection.scheduledDate)}` : 'No inspection window scheduled'}</small>
                          </div>
                          <PageTag tone={nextInspection ? getStatusTone(nextInspection.result) : 'neutral'}>
                            {nextInspection ? 'scheduled' : 'quiet'}
                          </PageTag>
                        </div>
                      </div>
                    </div>
                  </div>
                </ProjectPanelSection>
              ) : null}
              {inspectionView === 'results' ? (
                <>
                  <ProjectPanelSection id="correction-items" title="Corrections & Revisit Watch" subtitle="Open correction items, revisit timing, and the work still needed to clear the permit lane.">
                    <div className="project-workspace-zone-grid">
                      <ProjectWorkspaceFeed compact>
                        {correctionRows.length ? correctionRows.map((row) => (
                          <ProjectWorkspaceFeedRow
                            key={row.id}
                            eyebrow={row.inspectionType}
                            title={row.correction}
                            detail={row.reinspectionDate ? `Reinspection ${formatCompactDate(row.reinspectionDate)}` : 'Keep this visible until the correction is closed.'}
                            side={<PageTag tone="warning">{row.reinspectionDate ? formatCompactDate(row.reinspectionDate) : 'watch'}</PageTag>}
                          />
                        )) : <PageInlineState tone="success" title="No open correction items are visible" detail="The project currently has a clean correction posture." />}
                      </ProjectWorkspaceFeed>

                      <div className="project-workspace-zone project-workspace-zone-soft">
                        <span className="project-finance-callout-label">Reinspection watch</span>
                        <div className="project-workspace-mini-list">
                          {inspectionHistoryRows
                            .filter((inspection) => inspection.reinspectionDate)
                            .slice(0, 4)
                            .map((inspection) => (
                              <div key={inspection.id} className="project-workspace-mini-row">
                                <div>
                                  <strong>{inspection.inspectionType}</strong>
                                  <small>Reinspect {formatCompactDate(inspection.reinspectionDate!)} · {inspection.inspectorNotes}</small>
                                </div>
                                <PageTag tone="warning">revisit</PageTag>
                              </div>
                            ))}
                        </div>
                      </div>
                    </div>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Results Log" subtitle="Passed checks, failed items, and the inspection record history tied to permit progress.">
                    <ProjectWorkspaceFeed compact>
                      {inspectionHistoryRows.length ? inspectionHistoryRows.map((inspection) => (
                        <ProjectWorkspaceFeedRow
                          key={inspection.id}
                          eyebrow={inspection.permitType}
                          title={inspection.inspectionType}
                          detail={`${inspection.result} · ${inspection.inspectorNotes}`}
                          meta={
                            <>
                              <span>{formatCompactDate(inspection.scheduledDate)}</span>
                              {inspection.reinspectionDate ? <span>Reinspect {formatCompactDate(inspection.reinspectionDate)}</span> : null}
                            </>
                          }
                          side={<PageTag tone={getStatusTone(inspection.result)}>{inspection.result}</PageTag>}
                        />
                      )) : <PageInlineState tone="neutral" title="No result history is visible" detail="Inspection outcomes will show here as the project permit trail grows." />}
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                </>
              ) : null}

              {inspectionView === 'files' ? (
                <>
                  <ProjectPanelSection id="inspection-files" title="Inspection & Permit Shelf" subtitle="Inspection photos, permit files, correction notes, and checklist-ready project records.">
                    <div className="project-workspace-zone-grid">
                      <ProjectWorkspaceFeed compact>
                        {inspectionShelfDocuments.length ? (
                          inspectionShelfDocuments.slice(0, 8).map((document) => (
                            <ProjectWorkspaceFeedRow
                              key={document.id}
                              eyebrow={document.sourceType}
                              title={document.name}
                              detail={`${document.category} · ${document.sourceLabel}`}
                              meta={
                                <>
                                  <span>{document.uploadedBy}</span>
                                  <span>{formatCompactDate(document.uploadedOn)}</span>
                                </>
                              }
                              side={<PageTag tone={document.projectLevelVisible ? 'success' : 'neutral'}>{document.projectLevelVisible ? 'visible' : 'record'}</PageTag>}
                            />
                          ))
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No permit or inspection shelf files are visible"
                            detail="Permit copies, photos, and checklist attachments will appear here as the compliance trail grows."
                          />
                        )}
                      </ProjectWorkspaceFeed>

                      <div className="project-workspace-zone">
                        <span className="project-finance-callout-label">Missing evidence</span>
                        <div className="project-workspace-mini-list">
                          {inspectionMissingItems.length ? inspectionMissingItems.map((item) => (
                            <div key={item} className="project-workspace-mini-row">
                              <div>
                                <strong>{item}</strong>
                                <small>Add this before the permit and inspection shelf can support closeout or reinspection follow-through.</small>
                              </div>
                              <PageTag tone="warning">missing</PageTag>
                            </div>
                          )) : (
                            <div className="project-workspace-mini-row">
                              <div>
                                <strong>Shelf coverage is steady</strong>
                                <small>Permit packet and inspection support files are in place for the current lane.</small>
                              </div>
                              <PageTag tone="success">ready</PageTag>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="AHJ Notes" subtitle="Jurisdiction reminders and project-specific notes that affect inspection and permit flow.">
                    <div className="project-workspace-zone-grid">
                      <div className="project-workspace-zone">
                        <div className="project-workspace-mini-list">
                          {ahjNotes.map((note) => (
                            <div key={note.id} className="project-workspace-mini-row">
                              <div>
                                <strong>{note.authority}</strong>
                                <small>{note.detail}</small>
                              </div>
                              <span className="project-workspace-mini-note">{note.note}</span>
                            </div>
                          ))}
                        </div>
                      </div>
                      <div className="project-workspace-zone project-workspace-zone-soft">
                        <span className="project-finance-callout-label">Closeout posture</span>
                        <div className="project-workspace-mini-list">
                          <div className="project-workspace-mini-row">
                            <div>
                              <strong>Inspection approvals</strong>
                              <small>{project.closeout.inspectionApprovals}</small>
                            </div>
                            <PageTag tone={hasReadyStatus(project.closeout.inspectionApprovals) ? 'success' : 'warning'}>
                              {hasReadyStatus(project.closeout.inspectionApprovals) ? 'ready' : 'watch'}
                            </PageTag>
                          </div>
                          <div className="project-workspace-mini-row">
                            <div>
                              <strong>Warranty docs</strong>
                              <small>{project.closeout.warrantyDocs}</small>
                            </div>
                            <PageTag tone={getStatusTone(project.closeout.warrantyDocs)}>{project.closeout.warrantyDocs}</PageTag>
                          </div>
                        </div>
                      </div>
                    </div>
                  </ProjectPanelSection>
                </>
              ) : null}
            </>
          ) : null}

          {activeModule === 'documents' ? (
            <>
              <ProjectWorkspaceStatusBand>
                <ProjectWorkspaceStatusCell
                  label="Total files"
                  value={project.documents.length}
                  detail={`${visibleDocumentCount} project visible`}
                  tone={project.documents.length ? 'info' : 'neutral'}
                />
                <ProjectWorkspaceStatusCell
                  label="Photos"
                  value={photoDocuments.length}
                  detail="Field and progress photo log"
                  tone={photoDocuments.length ? 'info' : 'neutral'}
                />
                <ProjectWorkspaceStatusCell
                  label="Permits"
                  value={permitDocuments.length}
                  detail={`${permitWatchCount} permit watch item${permitWatchCount === 1 ? '' : 's'}`}
                  tone={permitDocuments.length ? 'success' : 'warning'}
                />
                <ProjectWorkspaceStatusCell
                  label="Client PDFs"
                  value={clientPdfDocuments.length}
                  detail="Estimate, invoice, and CO output"
                  tone={clientPdfDocuments.length ? 'success' : 'warning'}
                />
                <ProjectWorkspaceStatusCell
                  label="Missing key items"
                  value={missingDocumentItems.length}
                  detail={
                    missingDocumentItems.length
                      ? missingDocumentItems[0]
                      : 'Key packet items are covered'
                  }
                  tone={missingDocumentItems.length ? 'warning' : 'success'}
                />
                <ProjectWorkspaceStatusCell
                  label="Closeout readiness"
                  value={`${closeoutReadyCount}/${closeoutReadinessRows.length}`}
                  detail="Final turnover document posture"
                  tone={closeoutReadyCount === closeoutReadinessRows.length ? 'success' : 'warning'}
                />
              </ProjectWorkspaceStatusBand>

              <ProjectPanelSection
                id="document-library"
                title="Document Library"
                subtitle="Group the project file room by what the job actually needs, not just upload date."
                actions={<Link className="button button-secondary" to={documentsModulePath}>Open Documents</Link>}
              >
                <div className="project-workspace-zone-grid">
                  <div className="project-workspace-zone">
                    <span className="project-finance-callout-label">Grouped library</span>
                    <ProjectWorkspaceFeed compact>
                      {documentLibraryGroups.map((group) => (
                        <ProjectWorkspaceFeedRow
                          key={group.id}
                          eyebrow={group.count ? `${group.count} file${group.count === 1 ? '' : 's'}` : 'waiting'}
                          title={group.title}
                          detail={group.detail}
                          side={<PageTag tone={group.tone}>{group.count || '0'}</PageTag>}
                        />
                      ))}
                    </ProjectWorkspaceFeed>
                  </div>

                  <div className="project-workspace-zone project-workspace-zone-soft">
                    <span className="project-finance-callout-label">Quick shelves</span>
                    <div className="project-workspace-mini-list">
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Approved permit packet</strong>
                          <small>{permitDocuments[0]?.name ?? 'No permit packet surfaced yet'}</small>
                        </div>
                        <span className="project-workspace-mini-note">
                          {permitDocuments.length ? 'ready' : 'missing'}
                        </span>
                      </div>
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Current invoice PDF</strong>
                          <small>
                            {clientPdfDocuments.find((document) =>
                              /invoice/i.test(`${document.category} ${document.name}`),
                            )?.name ?? 'No invoice PDF linked yet'}
                          </small>
                        </div>
                        <span className="project-workspace-mini-note">
                          {projectInvoices.length ? `${projectInvoices.length} live` : 'billing wait'}
                        </span>
                      </div>
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Estimate / CO docs</strong>
                          <small>
                            {clientPdfDocuments.find((document) =>
                              /estimate|proposal|change order|co /i.test(
                                `${document.category} ${document.name}`,
                              ),
                            )?.name ?? 'No estimate or change-order PDF linked yet'}
                          </small>
                        </div>
                        <span className="project-workspace-mini-note">
                          {clientPdfDocuments.length} linked
                        </span>
                      </div>
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Progress gallery</strong>
                          <small>
                            {photoDocuments[0]?.name ??
                              `${project.logs.length} field log${project.logs.length === 1 ? '' : 's'} can still feed the gallery`}
                          </small>
                        </div>
                        <span className="project-workspace-mini-note">
                          {photoDocuments.length ? `${photoDocuments.length} photo` : 'empty'}
                        </span>
                      </div>
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Closeout package</strong>
                          <small>{closeoutDocuments[0]?.name ?? 'Warranty, signoff, and manuals still need a final packet'}</small>
                        </div>
                        <span className="project-workspace-mini-note">
                          {closeoutReadyCount}/{closeoutReadinessRows.length}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </ProjectPanelSection>
              <ProjectPanelSection
                id="recent-file-activity"
                title="Recent File Activity"
                subtitle="Track what moved, who changed it, and what project workflow it belongs to."
                actions={<Link className="button button-secondary" to={documentsModulePath}>Open Gallery</Link>}
              >
                <div className="project-workspace-zone-grid">
                  <div className="project-workspace-zone">
                    <ProjectWorkspaceFeed>
                      {recentFileActivity.length ? (
                        recentFileActivity.map((document) => (
                          <ProjectWorkspaceFeedRow
                            key={document.id}
                            eyebrow={formatCompactDate(document.uploadedOn)}
                            title={document.name}
                            detail={`${document.sourceLabel} · ${document.sourceType}`}
                            meta={
                              <>
                                <span>{document.uploadedBy}</span>
                                <span>{document.projectLevelVisible ? 'project visible' : 'record only'}</span>
                              </>
                            }
                            side={<PageTag tone={document.projectLevelVisible ? 'success' : 'neutral'}>{document.category}</PageTag>}
                          />
                        ))
                      ) : (
                        <PageInlineState
                          tone="neutral"
                          title="No recent file activity"
                          detail="Uploads and generated output will show here once the project packet starts moving."
                        />
                      )}
                    </ProjectWorkspaceFeed>
                  </div>

                  <div className="project-workspace-zone project-workspace-zone-soft">
                    <span className="project-finance-callout-label">File posture</span>
                    <div className="project-workspace-mini-list">
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Project-visible packet</strong>
                          <small>Keep field, owner, and office-facing files accessible at the project layer.</small>
                        </div>
                        <span className="project-workspace-mini-note">{visibleDocumentCount} visible</span>
                      </div>
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Record-only layer</strong>
                          <small>Internal references stay available without flooding the active workspace.</small>
                        </div>
                        <span className="project-workspace-mini-note">{recordOnlyDocumentCount} internal</span>
                      </div>
                      <div className="project-workspace-mini-row">
                        <div>
                          <strong>Latest upload</strong>
                          <small>{latestUpload ? `${latestUpload.name} · ${formatCompactDate(latestUpload.uploadedOn)}` : 'Awaiting the next packet item'}</small>
                        </div>
                        <span className="project-workspace-mini-note">
                          {latestUpload?.uploadedBy ?? 'no upload'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </ProjectPanelSection>
              <ProjectPanelSection
                id="closeout-readiness"
                title="Closeout Readiness"
                subtitle="Tie the file room back to completion, turnover, and missing required records."
                actions={<Link className="button button-secondary" to={closeoutModulePath}>Open Closeout</Link>}
              >
                <div className="project-workspace-zone-grid">
                  <div className="project-workspace-zone">
                    <ProjectWorkspaceFeed compact>
                      {closeoutReadinessRows.map((row) => (
                        <ProjectWorkspaceFeedRow
                          key={row.id}
                          eyebrow="Closeout"
                          title={row.label}
                          detail={row.value}
                          side={<PageTag tone={row.tone}>{row.value}</PageTag>}
                        />
                      ))}
                    </ProjectWorkspaceFeed>
                  </div>

                  <div className="project-workspace-zone project-workspace-zone-soft">
                    <span className="project-finance-callout-label">Missing required files</span>
                    {missingDocumentItems.length ? (
                      <div className="project-workspace-mini-list">
                        {missingDocumentItems.map((item) => (
                          <div key={item} className="project-workspace-mini-row">
                            <div>
                              <strong>{item}</strong>
                              <small>Add this file to steady permit, billing, or turnover follow-through.</small>
                            </div>
                            <span className="project-workspace-mini-note">missing</span>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="Key file shelves are covered"
                        detail="Permit, client, inspection, and turnover packet posture is currently in a healthy range."
                      />
                    )}
                  </div>
                </div>
              </ProjectPanelSection>
            </>
          ) : null}

          {activeModule === 'progress' ? (
            <>
              <ProjectPanelSection
                id="phase-workspace"
                title="Phase Workspace"
                subtitle="Sequencing and phase visibility from one progress lane."
                actions={<Link className="button button-secondary" to={scopedSchedulePath}>Open Schedule</Link>}
              >
                <div className="project-workspace-section-grid">
                  <ProjectWorkspaceFeed>
                    {project.phases.map((phase) => (
                      <ProjectWorkspaceFeedRow
                        key={phase.name}
                        eyebrow={phase.status}
                        title={phase.name}
                        detail={phase.notes}
                        meta={
                          <>
                            <span>{phase.taskCount} tasks</span>
                            <span>{phase.uploadCount} uploads</span>
                            <span>Target {formatCompactDate(phase.targetDate)}</span>
                          </>
                        }
                        side={<PageTag tone={getStatusTone(phase.status)}>{phase.status}</PageTag>}
                      />
                    ))}
                  </ProjectWorkspaceFeed>

                  <div className="project-workspace-side-stack">
                    <div className="project-workspace-stat-grid">
                      <div className="project-workspace-stat">
                        <span>Completed phases</span>
                        <strong>{completedPhaseCount}</strong>
                        <small>{project.phases.length} phases in total</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Open tasks</span>
                        <strong>{openTasks.length}</strong>
                        <small>{blockedTasks.length} still blocked</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Selections</span>
                        <strong>{pendingSelections.length}</strong>
                        <small>Pending owner decisions</small>
                      </div>
                      <div className="project-workspace-stat">
                        <span>Uploads</span>
                        <strong>{project.documents.length}</strong>
                        <small>Linked project records</small>
                      </div>
                    </div>
                  </div>
                </div>
              </ProjectPanelSection>
              <ProjectPanelSection
                id="execution-watch"
                title="Execution Watch"
                subtitle="Task pressure and owner decisions tied to progress."
                actions={<Link className="button button-secondary" to={projectNextActionPath}>Open Next Move</Link>}
              >
                <ProjectWorkspaceFeed>
                  <ProjectWorkspaceFeedRow
                    eyebrow="Tasks"
                    title={projectNextAction.label}
                    detail={`${openTasks.length} open task${openTasks.length === 1 ? '' : 's'} still shape the current phase.`}
                    side={<Badge tone={projectNextAction.tone}>{projectNextAction.tab}</Badge>}
                    to={projectNextActionPath}
                  />
                  {nextPendingSelection ? (
                    <ProjectWorkspaceFeedRow
                      eyebrow="Selections"
                      title={nextPendingSelection.category}
                      detail={`${nextPendingSelection.selectedItem} · ${nextPendingSelection.approvalStatus}`}
                      side={<PageTag tone={getStatusTone(nextPendingSelection.approvalStatus)}>{nextPendingSelection.approvalStatus}</PageTag>}
                    />
                  ) : null}
                  {nextPendingChangeOrder ? (
                    <ProjectWorkspaceFeedRow
                      eyebrow="Change order"
                      title={nextPendingChangeOrder.title}
                      detail={`${nextPendingChangeOrder.invoiceImpact} · ${nextPendingChangeOrder.timeExtensionDays} day extension`}
                      side={<PageTag tone={getStatusTone(nextPendingChangeOrder.approvalStatus)}>{nextPendingChangeOrder.approvalStatus}</PageTag>}
                    />
                  ) : null}
                  {nextDelivery ? (
                    <ProjectWorkspaceFeedRow
                      eyebrow="Delivery"
                      title={nextDelivery.title}
                      detail={`${nextDelivery.status} · ${formatCompactDate(nextDelivery.date)}`}
                      side={<PageTag tone={getStatusTone(nextDelivery.status)}>{nextDelivery.status}</PageTag>}
                    />
                  ) : null}
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
              <ProjectPanelSection
                id="closeout-watch"
                title="Closeout Watch"
                subtitle="Punch, warranty, and next milestone posture."
                actions={<Link className="button button-secondary" to={closeoutModulePath}>Open Closeout</Link>}
              >
                <ProjectWorkspaceFeed compact>
                  <ProjectWorkspaceFeedRow
                    eyebrow="Next milestone"
                    title={project.nextMilestone}
                    detail={formatCompactDate(project.nextMilestoneDate)}
                    side={<PageTag tone="info">next</PageTag>}
                  />
                  <ProjectWorkspaceFeedRow
                    eyebrow="Punch posture"
                    title={openPunchItems.length ? `${openPunchItems} item${openPunchItems.length === 1 ? '' : 's'} still open` : 'Punch list is clear'}
                    detail={`${project.closeout.punchListComplete} · ${project.closeout.finalInvoice}`}
                    side={<PageTag tone={openPunchItems.length ? 'warning' : 'success'}>punch</PageTag>}
                  />
                  <ProjectWorkspaceFeedRow
                    eyebrow="Warranty and turnover"
                    title={project.closeout.warrantyDocs}
                    detail={`${project.closeout.manuals} · ${project.closeout.signedCompletion}`}
                    side={<PageTag tone={getStatusTone(project.closeout.warrantyDocs)}>{project.closeout.warrantyDocs}</PageTag>}
                  />
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
            </>
          ) : null}
        </ProjectActivePane>

        <ProjectContextRail>
          {activeModule === 'estimator' ? (
            <>
              <ProjectPanelSection title="Estimator Pulse" subtitle="Active version, visibility mode, and next estimate move.">
                {activeEstimateItem && activeEstimateVersion ? (
                  <ProjectWorkspaceFeed compact>
                    <ProjectWorkspaceFeedRow
                      title={activeEstimateItem.estimate.title}
                      detail={`${activeEstimateVersion.name} · ${activeEstimateVersion.status} · ${formatCompactDate(activeEstimateVersion.pricingDate)}`}
                      side={<PageTag tone="success">enterprise</PageTag>}
                    />
                    <ProjectWorkspaceFeedRow
                      title="Customer visibility"
                      detail={
                        activeEstimateItem.outputSummary.hidesInternalCosts
                          ? 'Customer output hides internal cost and markup math by default.'
                          : 'Customer output is currently showing more internal detail than usual.'
                      }
                      side={<PageTag tone={activeEstimateItem.outputSummary.hidesInternalCosts ? 'success' : 'warning'}>{activeEstimateItem.outputSummary.customerOutputMode}</PageTag>}
                    />
                  </ProjectWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone="warning"
                    title="Estimator is not staged yet"
                    detail="Open the estimator queue to attach an estimate workspace to this project."
                  />
                )}
              </ProjectPanelSection>
              <ProjectPanelSection title="Version Watch" subtitle="Version posture stays visible without taking over the main editor.">
                {activeEstimateItem?.versionSummaries.length ? (
                  <ProjectWorkspaceFeed compact>
                    {activeEstimateItem.versionSummaries.slice(0, 3).map((version) => (
                      <ProjectWorkspaceFeedRow
                        key={version.id}
                        title={version.label}
                        detail={`${formatCurrency(version.sellTotal)} sell · ${formatPercent(version.grossMargin)} margin`}
                        meta={<span>{formatCompactDate(version.pricingDate)}</span>}
                        side={<PageTag tone={version.isActive ? 'success' : 'neutral'}>{version.status}</PageTag>}
                      />
                    ))}
                  </ProjectWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone="neutral"
                    title="No version history"
                    detail="Version switching will appear here once the estimate carries more than one saved pricing revision."
                  />
                )}
              </ProjectPanelSection>
              <ProjectPanelSection title="Planning Quote Watch" subtitle="Supplier and planning quote posture beside the estimate editor.">
                {activeEstimateItem?.linkedVendorQuotes.length ? (
                  <ProjectWorkspaceFeed compact>
                    {activeEstimateItem.linkedVendorQuotes.slice(0, 3).map((quote) => (
                      <ProjectWorkspaceFeedRow
                        key={quote.id}
                        title={quote.vendorName}
                        detail={`${quote.quoteNumber} · ${formatCompactDate(quote.quoteDate)}`}
                        side={<strong>{formatCurrency(quote.total)}</strong>}
                      />
                    ))}
                  </ProjectWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone="neutral"
                    title="No planning quotes linked"
                    detail="Material and supplier quote packets will appear here before they become live cost records."
                  />
                )}
              </ProjectPanelSection>
              <ProjectPanelSection title="Budget Handoff" subtitle="Finance consumes estimate posture without becoming the estimate editor.">
                {estimateVariance ? (
                  <ProjectWorkspaceFeed compact>
                    <ProjectWorkspaceFeedRow
                      title={estimateVariance.versionLabel}
                      detail={`${estimateVariance.bucketRows.length} compare-ready bucket${estimateVariance.bucketRows.length === 1 ? '' : 's'} are already feeding budget review.`}
                      side={<PageTag tone="info">baseline</PageTag>}
                    />
                  </ProjectWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone="warning"
                    title="No estimate carryover yet"
                    detail="Once a live estimate is linked, Finance will compare against it without burying the editing workflow."
                  />
                )}
              </ProjectPanelSection>
            </>
          ) : activeModule === 'inspections' ? (
            <>
              {inspectionView === 'inspections' ? (
                <>
                  <ProjectPanelSection title="Inspection Pulse" subtitle="Next site check, readiness, and the immediate inspection move.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title={nextInspection ? nextInspection.inspectionType : 'No upcoming inspection'}
                        detail={
                          nextInspection
                            ? `${formatCompactDate(nextInspection.scheduledDate)} · ${nextInspection.permitType} · ${nextInspection.result}`
                            : 'Schedule the next inspection to keep permit progress visible.'
                        }
                        side={<PageTag tone={nextInspection ? getStatusTone(nextInspection.result) : 'neutral'}>{nextInspection ? 'next' : 'queue'}</PageTag>}
                      />
                      <ProjectWorkspaceFeedRow
                        title="Readiness"
                        detail={
                          inspectionPrepBlockers.length
                            ? `${inspectionPrepBlockers.length} prep item${inspectionPrepBlockers.length === 1 ? '' : 's'} still need follow-through`
                            : 'Inspection lane is clear for the next check'
                        }
                        side={<PageTag tone={inspectionReadyState}>{inspectionPrepBlockers.length ? 'watch' : 'ready'}</PageTag>}
                      />
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Prep Watch" subtitle="Key blockers and access posture beside the active lane.">
                    {inspectionPrepBlockers.length ? (
                      <ProjectWorkspaceFeed compact>
                        {inspectionPrepBlockers.slice(0, 3).map((blocker) => (
                          <ProjectWorkspaceFeedRow
                            key={blocker.id}
                            title={blocker.title}
                            detail={blocker.detail}
                            meta={<span>{blocker.owner}</span>}
                            side={<PageTag tone={blocker.tone}>open</PageTag>}
                          />
                        ))}
                      </ProjectWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="Prep lane is clear"
                        detail="Permit, field, and upload blockers are not currently holding the next inspection."
                      />
                    )}
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Permit & Site Notes" subtitle="Permit status, site access, and AHJ reminders kept quiet beside the workbench.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title="Permit posture"
                        detail={project.permitStatus}
                        side={<PageTag tone={getStatusTone(project.permitStatus)}>{project.permitStatus}</PageTag>}
                      />
                      <ProjectWorkspaceFeedRow
                        title="Client & site access"
                        detail={`${project.clientName} · ${project.address}`}
                        meta={
                          <>
                            <span>{project.siteLead || 'Site lead unassigned'}</span>
                            <span>{project.propertySummary}</span>
                          </>
                        }
                        side={<PageTag tone="neutral">access</PageTag>}
                      />
                      {ahjNotes[0] ? (
                        <ProjectWorkspaceFeedRow
                          title={ahjNotes[0].authority}
                          detail={ahjNotes[0].detail}
                          meta={<span>{ahjNotes[0].note}</span>}
                          side={<PageTag tone="info">AHJ</PageTag>}
                        />
                      ) : null}
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                </>
              ) : inspectionView === 'permits' ? (
                <>
                  <ProjectPanelSection title="Permit Pulse" subtitle="Filing, approval, and expiration posture beside the permit lane.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title={openPermitCount ? `${openPermitCount} active permit item${openPermitCount === 1 ? '' : 's'}` : 'Permit posture is steady'}
                        detail={`${approvedPermitCount} approved · ${expiringPermitCount} expiring soon`}
                        side={<PageTag tone={openPermitCount || expiringPermitCount ? 'warning' : 'success'}>{openPermitCount || expiringPermitCount ? 'watch' : 'ready'}</PageTag>}
                      />
                      <ProjectWorkspaceFeedRow
                        title="Permit file shelf"
                        detail={permitDocuments[0]?.name ?? 'No permit packet surfaced yet'}
                        side={<PageTag tone={permitDocuments.length ? 'success' : 'warning'}>{permitDocuments.length ? 'ready' : 'missing'}</PageTag>}
                      />
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Jurisdiction Notes" subtitle="AHJ timing, permit reminders, and permit-to-inspection handoff.">
                    <ProjectWorkspaceFeed compact>
                      {ahjNotes.map((note) => (
                        <ProjectWorkspaceFeedRow
                          key={note.id}
                          title={note.authority}
                          detail={note.detail}
                          meta={<span>{note.note}</span>}
                          side={<PageTag tone="info">AHJ</PageTag>}
                        />
                      ))}
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Client & Site Access" subtitle="Keep permit ownership and access notes visible but quiet.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title={project.clientName}
                        detail={project.address}
                        meta={
                          <>
                            <span>{project.siteLead || 'Site lead unassigned'}</span>
                            <span>{project.propertySummary}</span>
                          </>
                        }
                        side={<PageTag tone="neutral">access</PageTag>}
                      />
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                </>
              ) : inspectionView === 'results' ? (
                <>
                  <ProjectPanelSection title="Result Pulse" subtitle="Correction pressure, failed checks, and what still needs revisit.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title={`${correctionRows.length} correction item${correctionRows.length === 1 ? '' : 's'} open`}
                        detail={`${reinspectionCount} inspection row${reinspectionCount === 1 ? '' : 's'} still carry a reinspection date`}
                        side={<PageTag tone={correctionRows.length ? 'warning' : 'success'}>{correctionRows.length ? 'watch' : 'clear'}</PageTag>}
                      />
                      <ProjectWorkspaceFeedRow
                        title="Non-passed result watch"
                        detail={`${nonPassedInspectionCount} inspection row${nonPassedInspectionCount === 1 ? '' : 's'} still need a clean pass trail`}
                        side={<PageTag tone={nonPassedInspectionCount ? 'warning' : 'success'}>{nonPassedInspectionCount ? 'open' : 'clear'}</PageTag>}
                      />
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Permit State" subtitle="Permit and AHJ posture that still affects result clearance.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title="Permit posture"
                        detail={project.permitStatus}
                        side={<PageTag tone={getStatusTone(project.permitStatus)}>{project.permitStatus}</PageTag>}
                      />
                      {ahjNotes[0] ? (
                        <ProjectWorkspaceFeedRow
                          title={ahjNotes[0].authority}
                          detail={ahjNotes[0].detail}
                          meta={<span>{ahjNotes[0].note}</span>}
                          side={<PageTag tone="info">AHJ</PageTag>}
                        />
                      ) : null}
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                </>
              ) : (
                <>
                  <ProjectPanelSection title="Missing Key Files" subtitle="Quietly track the files most likely to slow reinspection, approvals, or closeout.">
                    {inspectionMissingItems.length ? (
                      <ProjectWorkspaceFeed compact>
                        {inspectionMissingItems.slice(0, 4).map((item) => (
                          <ProjectWorkspaceFeedRow
                            key={item}
                            title={item}
                            detail="Add this to steady the permit and inspection shelf."
                            side={<PageTag tone="warning">missing</PageTag>}
                          />
                        ))}
                      </ProjectWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="Permit and inspection shelves are covered"
                        detail="The file lane has the main packet and attachment support it needs right now."
                      />
                    )}
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Recent File Movement" subtitle="Latest upload and generation activity beside the file shelf.">
                    <ProjectWorkspaceFeed compact>
                      {inspectionShelfDocuments.slice(0, 3).map((document) => (
                        <ProjectWorkspaceFeedRow
                          key={document.id}
                          title={document.name}
                          detail={`${document.category} · ${formatCompactDate(document.uploadedOn)}`}
                          meta={<span>{document.uploadedBy}</span>}
                          side={<PageTag tone={document.projectLevelVisible ? 'success' : 'neutral'}>{document.sourceType}</PageTag>}
                        />
                      ))}
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                  <ProjectPanelSection title="Permit Posture" subtitle="Keep permit packet and approval state visible without competing with the file shelf.">
                    <ProjectWorkspaceFeed compact>
                      <ProjectWorkspaceFeedRow
                        title="Permit packet"
                        detail={permitDocuments[0]?.name ?? 'No permit packet surfaced yet'}
                        side={<PageTag tone={permitDocuments.length ? 'success' : 'warning'}>{permitDocuments.length ? 'ready' : 'missing'}</PageTag>}
                      />
                      <ProjectWorkspaceFeedRow
                        title="Inspection approvals"
                        detail={project.closeout.inspectionApprovals}
                        side={<PageTag tone={hasReadyStatus(project.closeout.inspectionApprovals) ? 'success' : 'warning'}>{hasReadyStatus(project.closeout.inspectionApprovals) ? 'ready' : 'watch'}</PageTag>}
                      />
                    </ProjectWorkspaceFeed>
                  </ProjectPanelSection>
                </>
              )}
            </>
          ) : activeModule === 'documents' ? (
            <>
              <ProjectPanelSection title="Missing Key Files" subtitle="Quietly track the files most likely to slow billing, inspections, or closeout.">
                {missingDocumentItems.length ? (
                  <ProjectWorkspaceFeed compact>
                    {missingDocumentItems.slice(0, 4).map((item) => (
                      <ProjectWorkspaceFeedRow
                        key={item}
                        title={item}
                        detail="Add this to steady the active document lane."
                        side={<PageTag tone="warning">missing</PageTag>}
                      />
                    ))}
                  </ProjectWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone="success"
                    title="Key shelves are covered"
                    detail="The project has its main permit, client, inspection, and closeout file shelves in place."
                  />
                )}
              </ProjectPanelSection>
              <ProjectPanelSection title="Closeout Posture" subtitle="Turnover document health kept beside the file room.">
                <ProjectWorkspaceFeed compact>
                  {closeoutReadinessRows.slice(0, 3).map((row) => (
                    <ProjectWorkspaceFeedRow
                      key={row.id}
                      title={row.label}
                      detail={row.value}
                      side={<PageTag tone={row.tone}>{row.value}</PageTag>}
                    />
                  ))}
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
              <ProjectPanelSection title="Recent Generation" subtitle="Recent upload and PDF movement without taking over the main pane.">
                <ProjectWorkspaceFeed compact>
                  {recentFileActivity.slice(0, 3).map((document) => (
                    <ProjectWorkspaceFeedRow
                      key={document.id}
                      eyebrow={formatCompactDate(document.uploadedOn)}
                      title={document.name}
                      detail={`${document.sourceType} · ${document.sourceLabel}`}
                      meta={<span>{document.uploadedBy}</span>}
                      side={<PageTag tone={document.projectLevelVisible ? 'success' : 'neutral'}>{document.category}</PageTag>}
                    />
                  ))}
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
              <ProjectPanelSection title="Permit Posture" subtitle="Permit packet and inspection attachment posture beside the file room.">
                <ProjectWorkspaceFeed compact>
                  <ProjectWorkspaceFeedRow
                    title="Permit packet"
                    detail={permitDocuments[0]?.name ?? 'No permit packet surfaced yet'}
                    side={<PageTag tone={permitDocuments.length ? 'success' : 'warning'}>{permitDocuments.length || 0}</PageTag>}
                  />
                  <ProjectWorkspaceFeedRow
                    title="Inspection files"
                    detail={inspectionDocuments[0]?.name ?? 'Inspection attachments still need to land in the packet'}
                    side={<PageTag tone={inspectionDocuments.length ? 'success' : 'warning'}>{inspectionDocuments.length || 0}</PageTag>}
                  />
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
            </>
          ) : (
            <>
              <ProjectPanelSection title="Client & Site" subtitle="Ownership and site coverage kept beside the active module.">
                <ProjectWorkspaceFeed compact>
                  <ProjectWorkspaceFeedRow
                    title={project.clientName}
                    detail={project.address}
                    meta={
                      <>
                        <span>{getProjectDisplayType(project)}</span>
                        <span>{project.siteLead || 'Site lead unassigned'}</span>
                      </>
                    }
                    side={<PageTag tone="neutral">{project.projectType}</PageTag>}
                  />
                </ProjectWorkspaceFeed>
                <div className="project-context-actions">
                  {ownerCallHref ? <a className="button button-secondary" href={ownerCallHref}>Call</a> : null}
                  {ownerSmsHref ? <a className="button button-secondary" href={ownerSmsHref}>Text</a> : null}
                  <Link className="button" to={communicationsModulePath}>Workflow</Link>
                </div>
              </ProjectPanelSection>
              <ProjectPanelSection title="Inspection & Permits" subtitle="Upcoming site checks and current permit posture.">
                <ProjectWorkspaceFeed compact>
                  <ProjectWorkspaceFeedRow
                    title={nextInspection ? nextInspection.inspectionType : 'No upcoming inspection'}
                    detail={nextInspection ? `${nextInspection.result} · ${formatCompactDate(nextInspection.scheduledDate)}` : project.permitStatus}
                    side={<PageTag tone={nextInspection ? getStatusTone(nextInspection.result) : 'neutral'}>inspection</PageTag>}
                  />
                  <ProjectWorkspaceFeedRow
                    title="Permit posture"
                    detail={project.permitStatus}
                    side={<PageTag tone={getStatusTone(project.permitStatus)}>{project.permitStatus}</PageTag>}
                  />
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
              <ProjectPanelSection title="Project Health" subtitle="Live risk, money pressure, and phase posture.">
                <ProjectWorkspaceFeed compact>
                  <ProjectWorkspaceFeedRow
                    title={project.health}
                    detail={`${blockedTasks.length} blocked · ${overdueTasks.length} overdue`}
                    side={<PageTag tone={healthTone}>{project.health}</PageTag>}
                  />
                  <ProjectWorkspaceFeedRow
                    title={watchMetric.label}
                    detail={formatCurrency(watchMetric.value)}
                    side={<PageTag tone={watchMetric.tone}>watch</PageTag>}
                  />
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
              <ProjectPanelSection title="Timeline" subtitle="Milestones and recent movement around the current phase.">
                <ProjectWorkspaceFeed compact>
                  <ProjectWorkspaceFeedRow
                    title={project.nextMilestone}
                    detail={formatCompactDate(project.nextMilestoneDate)}
                    meta={
                      <>
                        <span>Target end {formatCompactDate(project.targetCompletionDate)}</span>
                        <span>{project.percentComplete}% complete</span>
                      </>
                    }
                    side={<PageTag tone="info">next</PageTag>}
                  />
                  {nextDelivery ? (
                    <ProjectWorkspaceFeedRow
                      title={nextDelivery.title}
                      detail={`${nextDelivery.status} · ${formatCompactDate(nextDelivery.date)}`}
                      side={<PageTag tone={getStatusTone(nextDelivery.status)}>delivery</PageTag>}
                    />
                  ) : null}
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
              <ProjectPanelSection title="Audit Trail" subtitle="Recent activity kept beside the active workspace.">
                <ProjectWorkspaceFeed compact>
                  {recentActivity.slice(0, 3).map((item) => (
                    <ProjectWorkspaceFeedRow
                      key={item.id}
                      eyebrow={formatCompactDate(item.date)}
                      title={item.title}
                      detail={item.detail}
                      side={<Badge tone={item.tone}>{formatCompactDate(item.date)}</Badge>}
                    />
                  ))}
                </ProjectWorkspaceFeed>
              </ProjectPanelSection>
            </>
          )}
        </ProjectContextRail>
      </div>

      <div className="project-workspace-mobile-actions">
        <Link className="button" to={projectNextActionPath}>Next Move</Link>
        <Link className="button button-secondary" to={financeModulePath}>{project.financialMode === 'Budget-Only Project' ? 'Budget' : 'Billing'}</Link>
      </div>
    </ProjectWorkspaceShell>
  )
}
