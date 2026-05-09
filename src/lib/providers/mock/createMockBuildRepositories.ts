import {
  clients,
  projects,
  vendors,
} from '../../../data'
import type {
  BuildChangeOrderAggregate,
  BuildChangeOrderQuery,
  BuildClientAggregate,
  BuildCloseoutAggregate,
  BuildCloseoutQuery,
  BuildCommunicationQuery,
  BuildCommunicationTemplateDraft,
  BuildCommunicationWorkflowDraft,
  BuildDailyLogAggregate,
  BuildDailyLogQuery,
  BuildDocumentAggregate,
  BuildDocumentFileType,
  BuildDocumentLinkDraft,
  BuildDocumentQuery,
  BuildEstimateQuery,
  BuildExpenseRecord,
  BuildFieldCaptureQuery,
  BuildFieldCaptureRecord,
  BuildFinanceAggregate,
  BuildFinanceQuery,
  BuildInvoiceRecord,
  BuildLaborQuery,
  BuildLaborTimeEntryRecord,
  BuildListQuery,
  BuildPaymentRecord,
  BuildPaginatedResult,
  BuildPermitAggregate,
  BuildPermitQuery,
  BuildRfiSubmittalQuery,
  BuildRfiSubmittalRecord,
  BuildPurchaseOrderQuery,
  BuildCreateProjectInput,
  BuildPreconstructionQuery,
  BuildProjectAggregate,
  BuildPunchAggregate,
  BuildPunchQuery,
  BuildTaskAggregate,
  BuildUserAccountDraft,
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
  BuildVendorDocumentDraft,
  BuildVendorQuery,
} from '../../data/backendTypes'
import {
  LOCAL_WORKSPACE_ID,
  mockAccessPolicies,
  mockBillingSnapshot,
  mockEmployeeRecords,
  mockStorageBucketDrafts,
  mockWorkspaceDefaults,
  mockWorkspaceFeatures,
  mockWorkspaceRecord,
} from '../../data/mockWorkspaceDraft'
import {
  mockFeatureOverrideDrafts,
  mockRouteAccessDrafts,
  mockUserAccountDrafts,
  mockWorkspaceActivityEvents,
} from '../../data/mockWorkspaceAdminDraft'
import {
  mockCollectionFollowUpDrafts,
  mockExpenseRecords,
  mockFinanceReportDrafts,
  mockInvoiceRecords,
  mockPaymentRecords,
} from '../../data/mockFinanceDraft'
import { mockFieldCaptureRecords } from '../../data/mockFieldCaptureDraft'
import { mockLaborTimeEntries } from '../../data/mockLaborDraft'
import { mockRfiSubmittalRecords } from '../../data/mockRfiSubmittalDraft'
import {
  mockCommunicationTemplateDrafts,
  mockCommunicationWorkflowDrafts,
} from '../../data/mockCommunicationDraft'
import { mockWarrantyIssueDrafts } from '../../data/mockCloseoutDraft'
import { mockPreconstructionRecords } from '../../data/mockPreconstructionDraft'
import {
  mockEstimateRecords,
  mockEstimateTemplates,
  mockMarkupProfiles,
  mockVendorQuoteRecords,
} from '../../data/mockEstimateDraft'
import { mockPurchaseOrderRecords } from '../../data/mockPurchaseOrderDraft'
import {
  mockVendorAssignmentDrafts,
  mockVendorDocumentDrafts,
  mockVendorProfileDrafts,
} from '../../data/mockVendorDraft'
import type { BuildRepositories } from '../../repositories/contracts'
import {
  matchesCrewTimeFocus,
  matchesCrewTimeSearch,
} from '../../services/crewTimeWorkspace'
import {
  matchesFieldCaptureFocus,
  matchesFieldCaptureSearch,
} from '../../services/fieldCaptureWorkspace'
import {
  matchesEstimateFocus,
  matchesEstimateSearch,
} from '../../services/estimateWorkspace'
import {
  matchesPreconstructionFocus,
  matchesPreconstructionSearch,
} from '../../services/preconstructionWorkspace'
import {
  matchesPurchaseOrderFocus,
  matchesPurchaseOrderSearch,
} from '../../services/purchaseOrderWorkspace'
import {
  matchesRfiSubmittalFocus,
  matchesRfiSubmittalSearch,
} from '../../services/rfiSubmittalWorkspace'

function slugify(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
}

function paginate<T>(items: T[], limit?: number): BuildPaginatedResult<T> {
  const scopedItems = typeof limit === 'number' ? items.slice(0, limit) : items

  return {
    items: scopedItems,
    total: items.length,
    nextCursor:
      typeof limit === 'number' && items.length > limit ? String(limit) : null,
  }
}

function matchesSearch(values: Array<string | undefined>, search?: string) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return values.join(' ').toLowerCase().includes(term)
}

function getClientLookup() {
  return new Map(clients.map((client) => [client.id, client]))
}

function getProjectOwnerType(project: (typeof projects)[number]) {
  const client = getClientLookup().get(project.clientId)

  if (project.flipperMode || client?.type.includes('Investor') || client?.type.includes('Flipper')) {
    return 'investor' as const
  }

  if (client?.type.includes('Owner-builder')) {
    return 'owner-builder' as const
  }

  if (client?.type.includes('Commercial')) {
    return 'commercial-owner' as const
  }

  return 'homeowner' as const
}

function buildProjectInvoiceMap() {
  const map = new Map<string, BuildInvoiceRecord[]>()

  mockInvoiceRecords.forEach((invoice) => {
    const current = map.get(invoice.projectId) ?? []
    current.push(invoice)
    map.set(invoice.projectId, current)
  })

  map.forEach((entries, key) => {
    map.set(
      key,
      [...entries].sort((left, right) =>
        right.issueDate.localeCompare(left.issueDate),
      ),
    )
  })

  return map
}

const clientLookup = getClientLookup()
const projectInvoiceMap = buildProjectInvoiceMap()

function toClientAggregate(client: (typeof clients)[number]): BuildClientAggregate {
  return {
    ...client,
    workspaceId: LOCAL_WORKSPACE_ID,
    archiveStatus: client.status === 'Inactive' ? 'inactive' : 'active',
    relationshipOwnerId: client.relationshipOwner
      .toLowerCase()
      .replace(/\s+/g, '-'),
  }
}

function toProjectAggregate(project: (typeof projects)[number], index: number): BuildProjectAggregate {
  const client = clientLookup.get(project.clientId)
  const projectInvoices = projectInvoiceMap.get(project.id) ?? []
  const latestInvoice = projectInvoices[0] ?? null
  const financialMode =
    project.financialMode ?? (project.flipperMode ? 'Budget-Only Project' : 'Revenue Project')
  const projectBudget =
    project.finance.projectBudget ??
    project.finance.budgetTarget ??
    project.flipperMode?.rehabBudget ??
    project.finance.estimatedCost
  const totalInvested =
    project.finance.totalInvested ??
    project.flipperMode?.totalInvested ??
    project.finance.actualCost

  return {
    ...project,
    projectTypeDetail: project.projectTypeDetail ?? project.projectType,
    financialMode,
    finance: {
      ...project.finance,
      projectBudget,
      budgetTarget: project.finance.budgetTarget ?? projectBudget,
      totalInvested,
      purchasePrice: project.finance.purchasePrice ?? project.flipperMode?.acquisitionCost,
      holdingCostBudget:
        project.finance.holdingCostBudget ?? project.flipperMode?.carryingCost,
      holdingCostActual:
        project.finance.holdingCostActual ??
        (project.flipperMode
          ? Math.max(totalInvested - project.finance.actualCost - (project.finance.purchasePrice ?? project.flipperMode.acquisitionCost), 0)
          : undefined),
      estimatedSalePrice:
        project.finance.estimatedSalePrice ?? project.flipperMode?.resaleTarget,
      projectedNetProfit:
        project.finance.projectedNetProfit ??
        (project.flipperMode
          ? project.flipperMode.resaleTarget - totalInvested
          : project.finance.projectedGrossProfit),
    },
    workspaceId: LOCAL_WORKSPACE_ID,
    projectNumber: `BLD-${String(index + 1).padStart(3, '0')}`,
    ownerType: getProjectOwnerType(project),
    clientPhone: client?.phone,
    clientEmail: client?.email,
    clientPreferredContactMethod: client?.preferredContactMethod,
    invoiceCount: projectInvoices.length,
    latestInvoiceNumber: latestInvoice?.invoiceNumber ?? null,
    latestInvoiceStatus: latestInvoice?.status ?? null,
  }
}

function buildProjectMap() {
  return new Map(
    projects.map((project, index) => [project.id, toProjectAggregate(project, index)]),
  )
}

function buildVendorProfileMap() {
  return new Map(mockVendorProfileDrafts.map((draft) => [draft.vendorId, draft]))
}

const vendorProfileMap = buildVendorProfileMap()

function toFinanceAggregate(project: BuildProjectAggregate): BuildFinanceAggregate {
  return {
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
    clientName: project.clientName,
    clientId: project.clientId,
    snapshot: project.finance,
    pendingInvoiceCount: project.finance.outstandingReceivables > 0 ? 1 : 0,
    lastCollectionNote:
      project.finance.outstandingReceivables > 0
        ? 'Receivable follow-up still needed in the local mock ledger.'
        : 'No open receivable follow-up is currently staged.',
    createdAt: project.startDate,
    updatedAt: project.nextMilestoneDate,
  }
}

function getBucketKey(category: string, sourceType: BuildDocumentAggregate['sourceType']) {
  if (sourceType === 'Client') {
    return 'client-files' as const
  }

  if (sourceType === 'Closeout' || category.includes('Warranty') || category.includes('Closeout')) {
    return 'closeout-files' as const
  }

  if (category.includes('Photo') || sourceType === 'Daily Log' || sourceType === 'Punch Item') {
    return 'field-photos' as const
  }

  return 'project-files' as const
}

function getBucketVisibility(bucketKey: BuildDocumentAggregate['bucketKey']) {
  return (
    mockStorageBucketDrafts.find((bucket) => bucket.key === bucketKey)?.visibility ?? 'workspace'
  )
}

function getLinkedRecordType(
  sourceType: BuildDocumentAggregate['sourceType'],
): BuildDocumentLinkDraft['linkedRecordType'] {
  if (sourceType === 'Client') return 'client'
  if (sourceType === 'Project') return 'project'
  if (sourceType === 'Phase') return 'phase'
  if (sourceType === 'Inspection') return 'inspection'
  if (sourceType === 'Change Order') return 'change-order'
  if (sourceType === 'Punch Item') return 'punch-item'
  if (sourceType === 'Selection') return 'selection'
  if (sourceType === 'Closeout') return 'closeout'
  return 'daily-log'
}

function getDocumentFileType(
  name: string,
  category: string,
  sourceType: BuildDocumentAggregate['sourceType'],
): BuildDocumentFileType {
  const value = `${name} ${category} ${sourceType}`.toLowerCase()

  if (
    value.includes('photo') ||
    sourceType === 'Daily Log' ||
    sourceType === 'Punch Item'
  ) {
    return 'image'
  }

  if (
    value.includes('invoice') ||
    value.includes('pricing') ||
    value.includes('receipt') ||
    value.includes('budget')
  ) {
    return 'spreadsheet'
  }

  if (
    value.includes('permit') ||
    value.includes('inspection') ||
    value.includes('plan') ||
    value.includes('contract') ||
    value.includes('packet') ||
    value.includes('proposal') ||
    value.includes('spec') ||
    value.includes('schedule')
  ) {
    return 'pdf'
  }

  return 'document'
}

function isSignedDocument(name: string, category: string) {
  const value = `${name} ${category}`.toLowerCase()
  return value.includes('signed') || value.includes('executed')
}

function isFinanceSensitiveDocument(
  name: string,
  category: string,
  sourceType: BuildDocumentAggregate['sourceType'],
) {
  const value = `${name} ${category} ${sourceType}`.toLowerCase()

  return (
    value.includes('contract') ||
    value.includes('invoice') ||
    value.includes('receipt') ||
    value.includes('proposal') ||
    value.includes('billing') ||
    value.includes('pricing') ||
    value.includes('allowance')
  )
}

function isPermitDocument(
  category: string,
  sourceType: BuildDocumentAggregate['sourceType'],
) {
  const value = `${category} ${sourceType}`.toLowerCase()
  return sourceType === 'Inspection' || value.includes('permit') || value.includes('inspection')
}

function getDocumentCriticality(
  name: string,
  category: string,
  sourceType: BuildDocumentAggregate['sourceType'],
) {
  if (
    isPermitDocument(category, sourceType) ||
    isFinanceSensitiveDocument(name, category, sourceType) ||
    category.includes('Closeout') ||
    sourceType === 'Closeout'
  ) {
    return 'critical' as const
  }

  if (sourceType === 'Selection' || sourceType === 'Phase' || category.includes('Plan')) {
    return 'important' as const
  }

  return 'reference' as const
}

function getDocumentReadiness(
  name: string,
  category: string,
  sourceType: BuildDocumentAggregate['sourceType'],
  attachmentStatus: BuildDocumentAggregate['attachmentStatus'],
) {
  const value = `${name} ${category} ${sourceType}`.toLowerCase()

  if (attachmentStatus === 'archived') {
    return 'watch' as const
  }

  if (value.includes('closeout prep') || value.includes('not started')) {
    return 'missing-companion' as const
  }

  if (value.includes('contract') && !isSignedDocument(name, category)) {
    return 'missing-signature' as const
  }

  if (
    value.includes('approval package') ||
    value.includes('request packet') ||
    value.includes('proposal')
  ) {
    return 'watch' as const
  }

  if (attachmentStatus === 'draft') {
    return 'watch' as const
  }

  return 'ready' as const
}

function buildDocumentLinks({
  project,
  client,
  sourceType,
  sourceLabel,
  sourceRecordId,
  projectLevelVisible,
}: {
  project?: BuildProjectAggregate
  client?: BuildClientAggregate
  sourceType: BuildDocumentAggregate['sourceType']
  sourceLabel: string
  sourceRecordId: string
  projectLevelVisible: boolean
}) {
  const links: BuildDocumentLinkDraft[] = [
    {
      id: sourceRecordId,
      type: 'record-origin',
      linkedRecordType: getLinkedRecordType(sourceType),
      label: sourceLabel,
      note: `Primary ${sourceType.toLowerCase()} record`,
    },
  ]

  if (project && projectLevelVisible) {
    links.push({
      id: project.id,
      type: 'project-hub',
      linkedRecordType: 'project',
      label: project.name,
      note: 'Visible in the broader project document hub',
    })
  }

  if (client) {
    links.push({
      id: client.id,
      type: 'client-workspace',
      linkedRecordType: 'client',
      label: client.name,
      note: 'Visible in the related owner/client workspace',
    })
  }

  return links
}

function toProjectDocumentAggregates(project: BuildProjectAggregate): BuildDocumentAggregate[] {
  return project.documents.map((document) => {
    const bucketKey = getBucketKey(document.category, document.sourceType)
    const sourceRecordId = `${project.id}-${slugify(`${document.sourceType}-${document.sourceLabel}`)}`
    const linkedClient = getClientLookup().get(project.clientId)
    const attachmentStatus = document.category.includes('Photo') ? 'ready' : 'ready'

    return {
      id: document.id,
      workspaceId: LOCAL_WORKSPACE_ID,
      projectId: project.id,
      projectName: project.name,
      clientId: project.clientId,
      clientName: project.clientName,
      name: document.name,
      category: document.category,
      sourceType: document.sourceType,
      sourceLabel: document.sourceLabel,
      sourceRecordId,
      uploadedOn: document.uploadedOn,
      uploadedBy: document.uploadedBy,
      projectLevelVisible: document.projectLevelVisible,
      attachmentStatus,
      bucketKey,
      visibilityDraft: getBucketVisibility(bucketKey),
      storagePathDraft: `${LOCAL_WORKSPACE_ID}/projects/${project.id}/${bucketKey}/${slugify(document.name)}`,
      fileType: getDocumentFileType(document.name, document.category, document.sourceType),
      criticality: getDocumentCriticality(document.name, document.category, document.sourceType),
      readiness: getDocumentReadiness(
        document.name,
        document.category,
        document.sourceType,
        attachmentStatus,
      ),
      isSigned: isSignedDocument(document.name, document.category),
      isPhoto:
        document.sourceType === 'Daily Log' || getDocumentFileType(document.name, document.category, document.sourceType) === 'image',
      isFinanceSensitive: isFinanceSensitiveDocument(
        document.name,
        document.category,
        document.sourceType,
      ),
      isPermitDocument: isPermitDocument(document.category, document.sourceType),
      linkedRecords: buildDocumentLinks({
        project,
        client: linkedClient ? toClientAggregate(linkedClient) : undefined,
        sourceType: document.sourceType,
        sourceLabel: document.sourceLabel,
        sourceRecordId,
        projectLevelVisible: document.projectLevelVisible,
      }),
      createdAt: document.uploadedOn,
      updatedAt: document.uploadedOn,
    }
  })
}

function toClientDocumentAggregates(client: BuildClientAggregate): BuildDocumentAggregate[] {
  return client.documents.map((document) => {
    const project = document.projectId ? buildProjectMap().get(document.projectId) : undefined
    const attachmentStatus =
      document.status === 'Current'
        ? 'ready'
        : document.status === 'Draft'
          ? 'draft'
          : 'ready'
    const sourceRecordId = `${client.id}-${slugify(document.category)}`
    const bucketKey = 'client-files'

    return {
      id: document.id,
      workspaceId: LOCAL_WORKSPACE_ID,
      clientId: client.id,
      clientName: client.name,
      projectId: document.projectId,
      projectName: project?.name,
      name: document.name,
      category: document.category,
      sourceType: 'Client',
      sourceLabel: client.name,
      sourceRecordId,
      uploadedOn: document.uploadedOn,
      uploadedBy: client.relationshipOwner,
      projectLevelVisible: Boolean(document.projectId),
      attachmentStatus,
      bucketKey,
      visibilityDraft: getBucketVisibility(bucketKey),
      storagePathDraft: `${LOCAL_WORKSPACE_ID}/clients/${client.id}/client-files/${slugify(document.name)}`,
      fileType: getDocumentFileType(document.name, document.category, 'Client'),
      criticality: getDocumentCriticality(document.name, document.category, 'Client'),
      readiness: getDocumentReadiness(
        document.name,
        document.category,
        'Client',
        attachmentStatus,
      ),
      isSigned: isSignedDocument(document.name, document.category),
      isPhoto: false,
      isFinanceSensitive: isFinanceSensitiveDocument(document.name, document.category, 'Client'),
      isPermitDocument: isPermitDocument(document.category, 'Client'),
      linkedRecords: buildDocumentLinks({
        project,
        client,
        sourceType: 'Client',
        sourceLabel: client.name,
        sourceRecordId,
        projectLevelVisible: Boolean(document.projectId),
      }),
      createdAt: document.uploadedOn,
      updatedAt: document.uploadedOn,
    }
  })
}

function matchesDocumentFocus(query: BuildDocumentQuery | undefined, document: BuildDocumentAggregate) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  if (query.focus === 'critical') {
    return document.criticality === 'critical'
  }

  if (query.focus === 'permits') {
    return document.isPermitDocument
  }

  if (query.focus === 'cost-docs') {
    return document.isFinanceSensitive
  }

  if (query.focus === 'signed') {
    return document.isSigned
  }

  if (query.focus === 'photos') {
    return document.isPhoto
  }

  return document.readiness !== 'ready'
}

function toTaskAggregates(project: BuildProjectAggregate): BuildTaskAggregate[] {
  return project.tasks.map((task) => ({
    ...task,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
  }))
}

function getVendorKind(trade: string) {
  const value = trade.toLowerCase()

  if (
    value.includes('electric') ||
    value.includes('hvac') ||
    value.includes('plumbing') ||
    value.includes('painting') ||
    value.includes('carpentry')
  ) {
    return 'subcontractor' as const
  }

  return 'vendor' as const
}

function toVendorAggregate(vendor: (typeof vendors)[number]): BuildVendorAggregate {
  const profile = vendorProfileMap.get(vendor.id)

  return {
    ...vendor,
    workspaceId: LOCAL_WORKSPACE_ID,
    vendorKind: getVendorKind(vendor.trade),
    engagementStatus: profile?.engagementStatus ?? 'active',
    complianceStatus: profile?.complianceStatus ?? 'current',
    agreementStatus: profile?.agreementStatus ?? 'signed',
    paymentWatchStatus: profile?.paymentWatchStatus ?? 'clear',
    packetReady: profile?.packetReady ?? true,
    preferredPartner: profile?.preferredPartner ?? false,
    currentBalance: profile?.currentBalance ?? 0,
    insuranceExpiresOn: profile?.insuranceExpiresOn,
    agreementUpdatedOn: profile?.agreementUpdatedOn,
    lastActivityDate: profile?.lastActivityDate ?? vendor.scheduledDate,
    lastActivityDetail: profile?.lastActivityDetail ?? vendor.notes,
    coordinationOwner: profile?.coordinationOwner ?? 'Unassigned',
  }
}

function toDailyLogs(project: BuildProjectAggregate): BuildDailyLogAggregate[] {
  return project.logs.map((log) => ({
    ...log,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
  }))
}

function toPermits(project: BuildProjectAggregate): BuildPermitAggregate[] {
  return project.permits.map((permit) => ({
    ...permit,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
  }))
}

function toChangeOrders(project: BuildProjectAggregate): BuildChangeOrderAggregate[] {
  return project.changeOrders.map((changeOrder) => ({
    ...changeOrder,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
  }))
}

function toPunchItems(project: BuildProjectAggregate): BuildPunchAggregate[] {
  return project.punchItems.map((item) => ({
    ...item,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
  }))
}

function toCloseoutAggregate(project: BuildProjectAggregate): BuildCloseoutAggregate {
  return {
    id: `closeout-${project.id}`,
    workspaceId: LOCAL_WORKSPACE_ID,
    projectId: project.id,
    projectName: project.name,
    clientId: project.clientId,
    clientName: project.clientName,
    snapshot: project.closeout,
    warrantyIssues: mockWarrantyIssueDrafts.filter((issue) => issue.projectId === project.id),
    createdAt: project.startDate,
    updatedAt: project.targetCompletionDate,
  }
}

function filterByStatuses<T extends { status?: string; archiveStatus?: string; engagementStatus?: string }>(
  items: T[],
  query?: BuildListQuery,
) {
  if (!query?.statuses?.length) {
    return items
  }

  return items.filter((item) =>
    query.statuses?.includes(item.status ?? item.archiveStatus ?? item.engagementStatus ?? ''),
  )
}

function getLinkedProjectIdsForClient(clientId?: string) {
  if (!clientId) {
    return null
  }

  const client = clients.find((entry) => entry.id === clientId)
  return client ? new Set(client.projectIds) : new Set<string>()
}

function matchesFinanceScope(query: BuildFinanceQuery | undefined, project: BuildProjectAggregate) {
  if (query?.scope === 'active') {
    return project.status === 'Active'
  }

  if (query?.scope === 'closeout') {
    return project.status === 'Closeout' || project.percentComplete >= 85
  }

  return true
}

function matchesFinanceProjectFocus(
  query: BuildFinanceQuery | undefined,
  project: BuildProjectAggregate,
) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  if (query.focus === 'collections') {
    return project.finance.outstandingReceivables > 0
  }

  if (query.focus === 'budget-watch') {
    return project.budgetUsedPercent >= 65 || project.health !== 'Healthy'
  }

  if (query.focus === 'pending-invoices') {
    return (
      project.finance.outstandingReceivables > 0 ||
      project.finance.pendingChangeOrderValue > 0
    )
  }

  if (query.focus === 'profit-watch') {
    const contractTotal =
      project.finance.contractValue + project.finance.approvedChangeOrderValue
    const grossMargin =
      contractTotal > 0 ? project.finance.projectedGrossProfit / contractTotal : 0

    return grossMargin < 0.25 || project.health !== 'Healthy'
  }

  return true
}

function matchesFinanceRecordProject(
  projectMap: Map<string, BuildProjectAggregate>,
  query: BuildFinanceQuery | undefined,
  projectId: string,
  clientId: string,
) {
  const project = projectMap.get(projectId)

  if (!project) {
    return false
  }

  if (query?.projectId && project.id !== query.projectId) {
    return false
  }

  if (query?.clientId && clientId !== query.clientId) {
    return false
  }

  if (!matchesFinanceScope(query, project)) {
    return false
  }

  return matchesFinanceProjectFocus(query, project)
}

function matchesDailyLogFocus(query: BuildDailyLogQuery | undefined, log: BuildDailyLogAggregate) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  if (query.focus === 'this-week') {
    return log.date >= '2026-03-16' && log.date <= '2026-03-29'
  }

  if (query.focus === 'blockers') {
    return !['', 'none', 'none.', 'no blockers', 'no blockers.'].includes(
      log.blockers.trim().toLowerCase(),
    )
  }

  if (query.focus === 'deliveries') {
    return !['', 'none', 'none.', 'no deliveries', 'no deliveries.', 'no delivery', 'no delivery.'].includes(
      log.deliveries.trim().toLowerCase(),
    )
  }

  if (query.focus === 'inspections') {
    return !['', 'none', 'none.'].includes(log.inspectionActivity.trim().toLowerCase())
  }

  if (query.focus === 'owner-follow-up') {
    return !['', 'none', 'none.'].includes(log.clientConversations.trim().toLowerCase())
  }

  return log.photos > 0
}

function getDaysUntil(date: string) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24
  const targetTime = new Date(date).getTime()
  const todayTime = new Date('2026-03-22').getTime()

  return Math.round((targetTime - todayTime) / millisecondsPerDay)
}

function matchesPermitFocus(query: BuildPermitQuery | undefined, permit: BuildPermitAggregate) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  if (query.focus === 'scheduled') {
    return permit.inspections.some(
      (inspection) =>
        inspection.result.toLowerCase().includes('scheduled') ||
        inspection.scheduledDate >= '2026-03-22',
    )
  }

  if (query.focus === 'corrections') {
    return permit.inspections.some(
      (inspection) =>
        inspection.corrections.length > 0 ||
        inspection.result.toLowerCase().includes('correction') ||
        inspection.result.toLowerCase().includes('failed'),
    )
  }

  if (query.focus === 'expiring') {
    const daysUntil = getDaysUntil(permit.expirationDate)
    return daysUntil >= 0 && daysUntil <= 45
  }

  if (query.focus === 'final-approval') {
    return (
      permit.status.toLowerCase().includes('final') ||
      permit.inspections.some(
        (inspection) =>
          inspection.inspectionType.toLowerCase().includes('final') &&
          !inspection.result.toLowerCase().includes('pass'),
      )
    )
  }

  return permit.inspections.some((inspection) => inspection.linkedUploads.length === 0)
}

function matchesChangeOrderFocus(
  query: BuildChangeOrderQuery | undefined,
  changeOrder: BuildChangeOrderAggregate,
) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  if (query.focus === 'awaiting-approval') {
    return changeOrder.approvalStatus !== 'Approved'
  }

  if (query.focus === 'approved') {
    return changeOrder.approvalStatus === 'Approved'
  }

  if (query.focus === 'time-impact') {
    return changeOrder.timeExtensionDays > 0
  }

  if (query.focus === 'cost-watch') {
    return changeOrder.addedCost - changeOrder.creditAmount >= 4000
  }

  return (
    !changeOrder.signedDoc.toLowerCase().includes('.pdf') &&
    !changeOrder.signedDoc.toLowerCase().includes('signed')
  )
}

function matchesPunchFocus(query: BuildPunchQuery | undefined, punchItem: BuildPunchAggregate) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  const normalizedStatus = punchItem.status.toLowerCase()
  const dueDatePast = punchItem.dueDate < '2026-03-22'

  if (query.focus === 'open') {
    return normalizedStatus === 'open' || normalizedStatus === 'waiting on materials'
  }

  if (query.focus === 'scheduled') {
    return normalizedStatus === 'scheduled'
  }

  if (query.focus === 'needs-review') {
    return normalizedStatus === 'needs review'
  }

  if (query.focus === 'overdue') {
    return dueDatePast && normalizedStatus !== 'closed'
  }

  if (query.focus === 'photo-watch') {
    return !punchItem.photo
  }

  return punchItem.projectName.toLowerCase().includes('closeout') || normalizedStatus !== 'closed'
}

function matchesCloseoutFocus(
  query: BuildCloseoutQuery | undefined,
  closeout: BuildCloseoutAggregate,
) {
  if (!query?.focus || query.focus === 'all') {
    return true
  }

  const snapshotText = [
    closeout.snapshot.finalInvoice,
    closeout.snapshot.finalPhotos,
    closeout.snapshot.signedCompletion,
    closeout.snapshot.warrantyDocs,
    closeout.snapshot.manuals,
    closeout.snapshot.productRegistrations,
    closeout.snapshot.inspectionApprovals,
    closeout.snapshot.lienWaivers,
    closeout.snapshot.punchListComplete,
  ]
    .join(' ')
    .toLowerCase()

  if (query.focus === 'turnover-ready') {
    return (
      snapshotText.includes('ready') ||
      snapshotText.includes('uploaded') ||
      snapshotText.includes('collected') ||
      snapshotText.includes('registered')
    )
  }

  if (query.focus === 'signoff-pending') {
    return closeout.snapshot.signedCompletion.toLowerCase().includes('pending')
  }

  if (query.focus === 'invoice-watch') {
    return !closeout.snapshot.finalInvoice.toLowerCase().includes('ready')
  }

  if (query.focus === 'inspection-watch') {
    return (
      closeout.snapshot.inspectionApprovals.toLowerCase().includes('awaiting') ||
      closeout.snapshot.inspectionApprovals.toLowerCase().includes('scheduled')
    )
  }

  if (query.focus === 'punch-watch') {
    return closeout.snapshot.punchListComplete.toLowerCase().includes('open')
  }

  if (query.focus === 'warranty-watch') {
    return closeout.snapshot.warrantyItems.length > 0 || closeout.warrantyIssues.length > 0
  }

  return closeout.snapshot.signedCompletion.toLowerCase().includes('signed')
}

export function createMockBuildRepositories(): BuildRepositories {
  const projectMap = buildProjectMap()
  const projectList = [...projectMap.values()]
  const preconstructionRows = [...mockPreconstructionRecords]
  const estimateRows = [...mockEstimateRecords]
  const vendorQuoteRows = [...mockVendorQuoteRecords]
  const markupProfileRows = [...mockMarkupProfiles]
  const estimateTemplateRows = [...mockEstimateTemplates]
  const purchaseOrderRows = [...mockPurchaseOrderRecords]
  const invoiceRows = [...mockInvoiceRecords]
  const paymentRows = [...mockPaymentRecords]
  const expenseRows = [...mockExpenseRecords]
  const laborRows = [...mockLaborTimeEntries]
  const fieldCaptureRows = [...mockFieldCaptureRecords]
  const rfiSubmittalRows = [...mockRfiSubmittalRecords]
  const collectionFollowUpRows = [...mockCollectionFollowUpDrafts]
  const financeReportRows = [...mockFinanceReportDrafts]
  const communicationTemplateRows = [...mockCommunicationTemplateDrafts]
  const communicationWorkflowRows = [...mockCommunicationWorkflowDrafts]

  return {
    workspace: {
      async getWorkspace() {
        return mockWorkspaceRecord
      },
      async getBillingSnapshot() {
        return mockBillingSnapshot
      },
      async getWorkspaceDefaults() {
        return mockWorkspaceDefaults
      },
      async listFeatureFlags() {
        return mockWorkspaceFeatures
      },
      async listFeatureOverrides() {
        return mockFeatureOverrideDrafts
      },
      async listRouteAccessDrafts() {
        return mockRouteAccessDrafts
      },
      async listActivityEvents() {
        return mockWorkspaceActivityEvents
      },
    },

    people: {
      async listEmployees() {
        return mockEmployeeRecords
      },
      async listUserAccounts() {
        return mockUserAccountDrafts
      },
      async listAccessPolicies() {
        return mockAccessPolicies
      },
    },

    communications: {
      async listTemplates(query?: BuildCommunicationQuery) {
        const rows = communicationTemplateRows.filter((template) => {
          if (query?.focus && query.focus !== 'all' && query.focus !== 'watch') {
            const focusMap: Record<string, BuildCommunicationTemplateDraft['category']> = {
              'owner-updates': 'owner-update',
              approvals: 'approval-request',
              billing: 'billing-follow-up',
              schedule: 'schedule-notice',
              closeout: 'closeout-packet',
              internal: 'internal-handoff',
            }

            if (focusMap[query.focus] && template.category !== focusMap[query.focus]) {
              return false
            }
          }

          if (query?.focus === 'watch' && template.status === 'ready') {
            return false
          }

          return matchesSearch(
            [
              template.key,
              template.title,
              template.note,
              template.audience,
              template.channel,
              template.category,
              ...template.placeholderKeys,
            ],
            query?.search,
          )
        })

        return paginate(rows, query?.limit)
      },

      async listWorkflowQueue(query?: BuildCommunicationQuery) {
        const rows = communicationWorkflowRows.filter((workflow) => {
          if (query?.projectId && workflow.projectId !== query.projectId) {
            return false
          }

          if (query?.clientId && workflow.clientId !== query.clientId) {
            return false
          }

          if (query?.focus && query.focus !== 'all') {
            const focusMatches =
              (query.focus === 'owner-updates' && workflow.category === 'owner-update') ||
              (query.focus === 'approvals' && workflow.category === 'approval-request') ||
              (query.focus === 'billing' && workflow.category === 'billing-follow-up') ||
              (query.focus === 'schedule' && workflow.category === 'schedule-notice') ||
              (query.focus === 'closeout' && workflow.category === 'closeout-packet') ||
              (query.focus === 'internal' && workflow.category === 'internal-handoff') ||
              (query.focus === 'watch' &&
                (workflow.status === 'watch' ||
                  workflow.status === 'locked' ||
                  workflow.status === 'pending-approval' ||
                  !workflow.packetReady))

            if (!focusMatches) {
              return false
            }
          }

          return matchesSearch(
            [
              workflow.title,
              workflow.projectName,
              workflow.clientName,
              workflow.ownerName,
              workflow.responsibleUserName,
              workflow.linkedRecordLabel,
              workflow.category,
              workflow.status,
              workflow.note,
            ],
            query?.search,
          )
        })

        return paginate(rows, query?.limit)
      },
    },

    clients: {
      async listClients(query) {
        const clientRows = filterByStatuses(
          clients
            .map(toClientAggregate)
            .filter((client) =>
              matchesSearch(
                [
                  client.name,
                  client.type,
                  client.email,
                  client.phone,
                  client.relationshipOwner,
                  ...client.propertyList,
                  ...client.tags,
                  ...client.notes.map((note) => `${note.title} ${note.detail}`),
                ],
                query?.search,
              ),
            ),
          query,
        )

        return paginate(clientRows, query?.limit)
      },

      async getClientById(clientId) {
        const match = clients.find((client) => client.id === clientId)
        return match ? toClientAggregate(match) : null
      },
    },

    preconstruction: {
      async listPreconstructionRecords(query?: BuildPreconstructionQuery) {
        const rows = preconstructionRows
          .filter((record) => (query?.clientId ? record.clientId === query.clientId : true))
          .filter((record) =>
            query?.projectId ? record.linkedProjectId === query.projectId : true,
          )
          .filter((record) =>
            query?.ownerType && query.ownerType !== 'all'
              ? record.ownerType === query.ownerType
              : true,
          )
          .filter((record) =>
            query?.statuses?.length ? query.statuses.includes(record.stage) : true,
          )
          .filter((record) => matchesPreconstructionFocus(record, query?.focus))
          .filter((record) => matchesPreconstructionSearch(record, query?.search))
          .sort((left, right) => left.nextActionDate.localeCompare(right.nextActionDate))

        return paginate(rows, query?.limit)
      },

      async getPreconstructionRecordById(recordId) {
        return preconstructionRows.find((record) => record.id === recordId) ?? null
      },
    },

    estimates: {
      async listEstimates(query?: BuildEstimateQuery) {
        const rows = estimateRows
          .filter((record) => (query?.projectId ? record.projectId === query.projectId : true))
          .filter((record) => (query?.clientId ? record.clientId === query.clientId : true))
          .filter((record) =>
            query?.groupingMode && query.groupingMode !== 'all'
              ? record.groupingMode === query.groupingMode
              : true,
          )
          .filter((record) =>
            query?.estimateMode && query.estimateMode !== 'all'
              ? record.estimateMode === query.estimateMode
              : true,
          )
          .filter((record) =>
            query?.status && query.status !== 'all'
              ? record.status === query.status
              : true,
          )
          .filter((record) =>
            query?.customerOutputMode && query.customerOutputMode !== 'all'
              ? record.proposalOutputMode === query.customerOutputMode
              : true,
          )
          .filter((record) => matchesEstimateFocus(record, query?.focus))
          .filter((record) => matchesEstimateSearch(record, query?.search))
          .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))

        return paginate(rows, query?.limit)
      },

      async getEstimateById(estimateId) {
        return estimateRows.find((record) => record.id === estimateId) ?? null
      },

      async listVendorQuotes(query?: BuildEstimateQuery) {
        const rows = vendorQuoteRows
          .filter((record) => (query?.projectId ? record.projectId === query.projectId : true))
          .filter((record) =>
            query?.clientId
              ? estimateRows.some(
                  (estimate) =>
                    estimate.clientId === query.clientId &&
                    estimate.vendorQuoteIds.includes(record.id),
                )
              : true,
          )
          .filter((record) =>
            query?.search
              ? matchesSearch(
                  [
                    record.vendorName,
                    record.projectName ?? undefined,
                    record.quoteNumber,
                    record.notes,
                    record.documentType,
                    ...record.lines.map(
                      (line) =>
                        `${line.description} ${line.category ?? ''} ${line.location ?? ''}`,
                    ),
                  ],
                  query.search,
                )
              : true,
          )
          .sort((left, right) => right.quoteDate.localeCompare(left.quoteDate))

        return paginate(rows, query?.limit)
      },

      async listMarkupProfiles() {
        return paginate(markupProfileRows)
      },

      async listEstimateTemplates() {
        return paginate(estimateTemplateRows)
      },
    },

    projects: {
      async listProjects(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const projectRows = filterByStatuses(
          projectList.filter((project) => {
            if (linkedProjectIds && !linkedProjectIds.has(project.id)) {
              return false
            }

            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            return matchesSearch(
              [
                project.name,
                project.clientName,
                project.address,
                project.currentPhase,
                project.status,
                project.health,
              ],
              query?.search,
            )
          }),
          query,
        )

        return paginate(projectRows, query?.limit)
      },

      async getProjectById(projectId) {
        return projectMap.get(projectId) ?? null
      },

      async createProject(input: BuildCreateProjectInput) {
        const template = projectList[0]
        if (!template) {
          throw new Error('Cannot create project: no template available in mock store.')
        }

        const id = `local-project-${Date.now()}`
        const projectNumber = `LOC-${id.slice(-6).toUpperCase()}`
        const startDate = input.targetStartDate || new Date().toISOString().slice(0, 10)
        const targetCompletionDate = (() => {
          if (!input.expectedDurationDays || input.expectedDurationDays <= 0) {
            return template.targetCompletionDate
          }
          const start = new Date(startDate)
          start.setDate(start.getDate() + input.expectedDurationDays)
          return start.toISOString().slice(0, 10)
        })()

        // Match an existing client by name (case-insensitive trim) and reuse
        // its clientId so the new project shows up under client filters and on
        // the Client Detail page. Fall back to a synthetic id if nothing
        // matches; the project will still appear in the unfiltered queue.
        const wizardClientName = (input.clientName || '').trim()
        const wizardClientNameKey = wizardClientName.toLowerCase()
        const matchedClient = wizardClientName
          ? clients.find(
              (entry) => entry.name.trim().toLowerCase() === wizardClientNameKey,
            )
          : undefined
        const clientId = matchedClient?.id ?? `local-client-${Date.now()}`

        const cloned: BuildProjectAggregate =
          typeof structuredClone === 'function'
            ? structuredClone(template)
            : (JSON.parse(JSON.stringify(template)) as BuildProjectAggregate)
        const projectBudget = input.projectBudget ?? 0
        const contractValue = input.expectedRevenue ?? 0

        const newProject: BuildProjectAggregate = {
          ...cloned,
          id,
          projectNumber,
          name: input.name,
          clientId,
          clientName: matchedClient?.name ?? wizardClientName ?? 'Unassigned client',
          clientPhone: input.clientPhone,
          clientEmail: input.clientEmail,
          address: input.address,
          projectType: input.projectType,
          projectTypeDetail: input.projectType,
          financialMode: input.financialMode,
          status: 'Active',
          currentPhase: 'Pre-Construction',
          percentComplete: 0,
          budgetUsedPercent: 0,
          nextMilestone: 'Kickoff',
          nextMilestoneDate: targetCompletionDate,
          nextInspection: '',
          nextInspectionDate: '',
          permitStatus: 'Not started',
          health: 'Healthy',
          alerts: [],
          siteLead: 'Unassigned',
          description: input.scopeSummary ?? '',
          propertySummary: input.address,
          startDate,
          targetCompletionDate,
          phases: [],
          tasks: [],
          finance: {
            ...cloned.finance,
            projectBudget,
            budgetTarget: projectBudget,
            contractValue,
            approvedChangeOrderValue: 0,
            pendingChangeOrderValue: 0,
            billedToDate: 0,
            receivedToDate: 0,
            outstandingReceivables: 0,
            estimatedCost: projectBudget,
            actualCost: 0,
            committedCost: 0,
            remainingBudget: projectBudget,
            totalInvested: 0,
            purchasePrice: input.purchasePrice,
            holdingCostBudget: input.holdingCostBudget,
            holdingCostActual: 0,
            estimatedSalePrice: input.estimatedSalePrice,
            projectedGrossProfit: contractValue - projectBudget,
            categories: [],
          },
          schedule: [],
          permits: [],
          changeOrders: [],
          punchItems: [],
          logs: [],
          documents: [],
          selections: [],
          closeout: {
            finalInvoice: '',
            finalPhotos: '',
            signedCompletion: '',
            warrantyDocs: '',
            manuals: '',
            productRegistrations: '',
            inspectionApprovals: '',
            lienWaivers: '',
            punchListComplete: '',
            warrantyItems: [],
          },
          team: [],
          assignedVendorIds: [],
          invoiceCount: 0,
          latestInvoiceNumber: null,
          latestInvoiceStatus: null,
          flipperMode: input.financialMode === 'Revenue Project'
            ? undefined
            : {
                acquisitionCost: input.purchasePrice ?? 0,
                rehabBudget: projectBudget,
                carryingCost: input.holdingCostBudget ?? 0,
                totalInvested:
                  (input.purchasePrice ?? 0) +
                  projectBudget +
                  (input.holdingCostBudget ?? 0) +
                  (input.contingencyTarget ?? 0),
                resaleTarget: input.estimatedSalePrice ?? 0,
                projectedRoi: 0,
              },
        }

        projectList.push(newProject)
        projectMap.set(newProject.id, newProject)

        // If we matched an existing client, link the new project so it
        // appears under their projectIds. We mutate the array in place to
        // preserve referential identity for any cached client snapshots.
        if (matchedClient && !matchedClient.projectIds.includes(newProject.id)) {
          matchedClient.projectIds.push(newProject.id)
        }

        return newProject
      },
    },

    purchaseOrders: {
      async listPurchaseOrders(query?: BuildPurchaseOrderQuery) {
        const rows = purchaseOrderRows
          .filter((record) => (query?.projectId ? record.projectId === query.projectId : true))
          .filter((record) => (query?.clientId ? record.clientId === query.clientId : true))
          .filter((record) => (query?.vendorId ? record.vendorId === query.vendorId : true))
          .filter((record) =>
            query?.vendorKind && query.vendorKind !== 'all'
              ? record.vendorKind === query.vendorKind
              : true,
          )
          .filter((record) =>
            query?.statuses?.length ? query.statuses.includes(record.status) : true,
          )
          .filter((record) => matchesPurchaseOrderFocus(record, query?.focus))
          .filter((record) => matchesPurchaseOrderSearch(record, query?.search))
          .sort((left, right) => left.nextActionDate.localeCompare(right.nextActionDate))

        return paginate(rows, query?.limit)
      },

      async getPurchaseOrderById(purchaseOrderId) {
        return purchaseOrderRows.find((record) => record.id === purchaseOrderId) ?? null
      },
    },

    finance: {
      async listProjectFinance(query) {
        const financeRows = projectList
          .filter((project) => {
            if (!matchesFinanceRecordProject(projectMap, query, project.id, project.clientId)) {
              return false
            }

            return matchesSearch(
              [
                project.name,
                project.clientName,
                project.currentPhase,
                project.health,
                project.projectNumber,
              ],
              query?.search,
            )
          })
          .map(toFinanceAggregate)

        return paginate(financeRows, query?.limit)
      },

      async getProjectFinance(projectId) {
        const project = projectMap.get(projectId)
        return project ? toFinanceAggregate(project) : null
      },

      async listInvoices(query) {
        const rows = invoiceRows
          .filter((invoice) => {
            if (!matchesFinanceRecordProject(projectMap, query, invoice.projectId, invoice.clientId)) {
              return false
            }

            if (query?.focus === 'collections') {
              return invoice.status === 'sent' || invoice.status === 'partially-paid' || invoice.status === 'overdue'
            }

            if (query?.focus === 'pending-invoices') {
              return invoice.status === 'draft' || invoice.status === 'sent' || invoice.status === 'overdue'
            }

            return true
          })
          .filter((invoice) =>
            matchesSearch(
              [
                invoice.projectName,
                invoice.clientName,
                invoice.invoiceNumber,
                invoice.title,
                invoice.note,
                invoice.status,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.dueDate.localeCompare(left.dueDate))

        return paginate(rows, query?.limit)
      },

      async listPayments(query) {
        const rows = paymentRows
          .filter((payment) =>
            matchesFinanceRecordProject(projectMap, query, payment.projectId, payment.clientId),
          )
          .filter((payment) =>
            matchesSearch(
              [
                payment.projectName,
                payment.clientName,
                payment.reference,
                payment.note,
                payment.method,
                payment.status,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.receivedDate.localeCompare(left.receivedDate))

        return paginate(rows, query?.limit)
      },

      async listExpenses(query) {
        const rows = expenseRows
          .filter((expense) =>
            matchesFinanceRecordProject(projectMap, query, expense.projectId, expense.clientId),
          )
          .filter((expense) => {
            if (query?.focus === 'recent-expenses') {
              return expense.incurredDate >= '2026-03-13'
            }

            if (query?.focus === 'budget-watch') {
              return expense.status === 'committed' || expense.costType === 'subcontractor'
            }

            return true
          })
          .filter((expense) =>
            matchesSearch(
              [
                expense.projectName,
                expense.clientName,
                expense.category,
                expense.vendorOrPayee,
                expense.note,
                expense.status,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.incurredDate.localeCompare(left.incurredDate))

        return paginate(rows, query?.limit)
      },

      async listCollectionFollowUps(query) {
        const rows = collectionFollowUpRows
          .filter((entry) =>
            matchesFinanceRecordProject(projectMap, query, entry.projectId, entry.clientId),
          )
          .filter((entry) => {
            if (query?.focus === 'collections') {
              return entry.status !== 'resolved'
            }

            return true
          })
          .filter((entry) =>
            matchesSearch(
              [
                entry.projectName,
                entry.clientName,
                entry.followUpOwner,
                entry.channel,
                entry.status,
                entry.note,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => left.nextActionDate.localeCompare(right.nextActionDate))

        return paginate(rows, query?.limit)
      },

      async listReportDrafts(query) {
        const rows = financeReportRows
          .filter((entry) => {
            if (query?.projectId) {
              return entry.linkedProjectIds.includes(query.projectId)
            }

            if (query?.clientId) {
              const linkedProjectIds = getLinkedProjectIdsForClient(query.clientId)
              return linkedProjectIds
                ? entry.linkedProjectIds.some((projectId) => linkedProjectIds.has(projectId))
                : false
            }

            return true
          })
          .filter((entry) =>
            matchesSearch(
              [
                entry.title,
                entry.detail,
                entry.audience,
                entry.cadence,
                entry.status,
                ...entry.sections,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.updatedAt.localeCompare(left.updatedAt))

        return paginate(rows, query?.limit)
      },
    },

    labor: {
      async listLaborEntries(query?: BuildLaborQuery): Promise<BuildPaginatedResult<BuildLaborTimeEntryRecord>> {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = laborRows
          .filter((entry) => {
            if (query?.projectId && entry.projectId !== query.projectId) {
              return false
            }

            if (query?.employeeId && entry.employeeId !== query.employeeId) {
              return false
            }

            if (query?.laborClass && entry.laborClass !== query.laborClass) {
              return false
            }

            if (linkedProjectIds && !linkedProjectIds.has(entry.projectId)) {
              return false
            }

            if (!matchesCrewTimeFocus(entry, query?.focus)) {
              return false
            }

            return matchesCrewTimeSearch(entry, query?.search)
          })
          .sort((left, right) => right.workDate.localeCompare(left.workDate))

        return paginate(rows, query?.limit)
      },
    },

    fieldCapture: {
      async listFieldCaptures(
        query?: BuildFieldCaptureQuery,
      ): Promise<BuildPaginatedResult<BuildFieldCaptureRecord>> {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = fieldCaptureRows
          .filter((entry) => (query?.projectId ? entry.projectId === query.projectId : true))
          .filter((entry) =>
            query?.captureType && query.captureType !== 'all'
              ? entry.captureType === query.captureType
              : true,
          )
          .filter((entry) => (linkedProjectIds ? linkedProjectIds.has(entry.projectId) : true))
          .filter((entry) => matchesFieldCaptureFocus(entry, query?.focus))
          .filter((entry) => matchesFieldCaptureSearch(entry, query?.search))
          .sort((left, right) => left.nextActionDate.localeCompare(right.nextActionDate))

        return paginate(rows, query?.limit)
      },
    },

    rfiSubmittals: {
      async listRfiSubmittals(
        query?: BuildRfiSubmittalQuery,
      ): Promise<BuildPaginatedResult<BuildRfiSubmittalRecord>> {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = rfiSubmittalRows
          .filter((record) => (query?.projectId ? record.projectId === query.projectId : true))
          .filter((record) => (query?.vendorId ? record.vendorId === query.vendorId : true))
          .filter((record) =>
            query?.kind && query.kind !== 'all' ? record.kind === query.kind : true,
          )
          .filter((record) => (linkedProjectIds ? linkedProjectIds.has(record.projectId) : true))
          .filter((record) => matchesRfiSubmittalFocus(record, query?.focus))
          .filter((record) => matchesRfiSubmittalSearch(record, query?.search))
          .sort((left, right) => left.nextActionDate.localeCompare(right.nextActionDate))

        return paginate(rows, query?.limit)
      },

      async getRfiSubmittalById(recordId) {
        return rfiSubmittalRows.find((record) => record.id === recordId) ?? null
      },
    },

    documents: {
      async listDocuments(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const clientDocumentRows = clients
          .map(toClientAggregate)
          .filter((client) => (query?.clientId ? client.id === query.clientId : true))
          .flatMap(toClientDocumentAggregates)

        const projectDocumentRows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            if (linkedProjectIds && !linkedProjectIds.has(project.id)) {
              return false
            }

            return true
          })
          .flatMap(toProjectDocumentAggregates)

        const rows = [...clientDocumentRows, ...projectDocumentRows]
          .filter((document) => (query?.category && query.category !== 'all' ? document.category === query.category : true))
          .filter((document) =>
            query?.fileType && query.fileType !== 'all' ? document.fileType === query.fileType : true,
          )
          .filter((document) => matchesDocumentFocus(query, document))
          .filter((document) =>
            matchesSearch(
              [
                document.name,
                document.category,
                document.sourceLabel,
                document.projectName,
                document.clientName,
                document.uploadedBy,
                document.readiness,
                document.criticality,
                ...document.linkedRecords.map((entry) => `${entry.label} ${entry.note}`),
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))

        return paginate(rows, query?.limit)
      },

      async listStorageBuckets() {
        return mockStorageBucketDrafts
      },
    },

    tasks: {
      async listTasks(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const taskRows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            if (linkedProjectIds && !linkedProjectIds.has(project.id)) {
              return false
            }

            return true
          })
          .flatMap(toTaskAggregates)
          .filter((task) => filterByStatuses([task], query).length > 0)
          .filter((task) =>
            matchesSearch(
              [task.title, task.projectName, task.phase, task.assignee, task.status],
              query?.search,
            ),
          )
          .sort((left, right) => left.dueDate.localeCompare(right.dueDate))

        return paginate(taskRows, query?.limit)
      },
    },

    vendors: {
      async listVendors(query?: BuildVendorQuery) {
        const vendorRows = filterByStatuses(
          vendors
            .map(toVendorAggregate)
            .filter((vendor) => {
              if (query?.vendorId && vendor.id !== query.vendorId) {
                return false
              }

              if (query?.projectId && !vendor.projectIds.includes(query.projectId)) {
                return false
              }

              if (query?.partnerKind && query.partnerKind !== 'all' && vendor.vendorKind !== query.partnerKind) {
                return false
              }

              if (query?.trade && vendor.trade !== query.trade) {
                return false
              }

              return matchesSearch(
                [
                  vendor.company,
                  vendor.trade,
                  vendor.contact,
                  vendor.notes,
                  vendor.paymentStatus,
                  vendor.insuranceLicenseDocs,
                  vendor.uploadedAgreements,
                  vendor.lastActivityDetail,
                  vendor.coordinationOwner,
                ],
                query?.search,
              )
            }),
          query,
        )

        return paginate(vendorRows, query?.limit)
      },

      async listVendorAssignments(query?: BuildVendorQuery) {
        const rows = filterByStatuses(
          mockVendorAssignmentDrafts
            .filter((assignment) => {
              if (query?.vendorId && assignment.vendorId !== query.vendorId) {
                return false
              }

              if (query?.projectId && assignment.projectId !== query.projectId) {
                return false
              }

              if (query?.partnerKind && query.partnerKind !== 'all' && assignment.vendorKind !== query.partnerKind) {
                return false
              }

              return matchesSearch(
                [
                  assignment.vendorName,
                  assignment.projectName,
                  assignment.phase,
                  assignment.linkedRecordLabel,
                  assignment.nextAction,
                  assignment.note,
                ],
                query?.search,
              )
            })
            .sort((left, right) => left.scheduledDate.localeCompare(right.scheduledDate)),
          query,
        )

        return paginate(rows, query?.limit)
      },

      async listVendorDocuments(query?: BuildVendorQuery) {
        const rows = filterByStatuses(
          mockVendorDocumentDrafts
            .filter((document) => {
              if (query?.vendorId && document.vendorId !== query.vendorId) {
                return false
              }

              if (query?.projectId && document.linkedProjectId !== query.projectId) {
                return false
              }

              return matchesSearch(
                [
                  document.vendorName,
                  document.label,
                  document.category,
                  document.note,
                  document.status,
                  document.linkedProjectName,
                ],
                query?.search,
              )
            })
            .sort((left, right) =>
              (right.expiresOn ?? right.updatedAt).localeCompare(left.expiresOn ?? left.updatedAt),
            ),
          query,
        )

        return paginate(rows, query?.limit)
      },
    },

    field: {
      async listDailyLogs(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            return linkedProjectIds ? linkedProjectIds.has(project.id) : true
          })
          .flatMap(toDailyLogs)
          .filter((log) => (query?.phase ? log.linkedPhase === query.phase : true))
          .filter((log) => matchesDailyLogFocus(query, log))
          .filter((log) =>
            matchesSearch(
              [
                log.projectName,
                log.weather,
                log.crewOnSite,
                log.workCompleted,
                log.blockers,
                log.deliveries,
                log.inspectionActivity,
                log.clientConversations,
                log.safetyNote,
                log.linkedPhase,
                log.linkedTask,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.date.localeCompare(left.date))

        return paginate(rows, query?.limit)
      },

      async listPermits(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            return linkedProjectIds ? linkedProjectIds.has(project.id) : true
          })
          .flatMap(toPermits)
          .filter((permit) => matchesPermitFocus(query, permit))
          .filter((permit) =>
            matchesSearch(
              [
                permit.projectName,
                permit.permitType,
                permit.permitNumber,
                permit.status,
                permit.issuedBy,
                ...permit.inspections.map(
                  (inspection) =>
                    `${inspection.inspectionType} ${inspection.result} ${inspection.inspectorNotes} ${inspection.corrections.join(' ')} ${inspection.linkedUploads.join(' ')}`,
                ),
              ],
              query?.search,
            ),
          )
          .sort((left, right) => right.expirationDate.localeCompare(left.expirationDate))

        return paginate(rows, query?.limit)
      },

      async listChangeOrders(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            return linkedProjectIds ? linkedProjectIds.has(project.id) : true
          })
          .flatMap(toChangeOrders)
          .filter((changeOrder) => matchesChangeOrderFocus(query, changeOrder))
          .filter((changeOrder) =>
            matchesSearch(
              [
                changeOrder.projectName,
                changeOrder.title,
                changeOrder.approvalStatus,
                changeOrder.requestedBy,
                changeOrder.description,
                changeOrder.originalScopeReference,
                changeOrder.signedDoc,
                changeOrder.invoiceImpact,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => {
            const leftScore =
              (left.approvalStatus !== 'Approved' ? 200 : 0) +
              left.timeExtensionDays * 20 +
              Math.max(left.addedCost - left.creditAmount, 0) / 100
            const rightScore =
              (right.approvalStatus !== 'Approved' ? 200 : 0) +
              right.timeExtensionDays * 20 +
              Math.max(right.addedCost - right.creditAmount, 0) / 100

            if (leftScore !== rightScore) {
              return rightScore - leftScore
            }

            return right.projectName.localeCompare(left.projectName)
          })

        return paginate(rows, query?.limit)
      },

      async listPunchItems(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            return linkedProjectIds ? linkedProjectIds.has(project.id) : true
          })
          .flatMap(toPunchItems)
          .filter((item) => (query?.area ? item.area === query.area : true))
          .filter((item) =>
            query?.responsibleTrade ? item.responsibleTrade === query.responsibleTrade : true,
          )
          .filter((item) => matchesPunchFocus(query, item))
          .filter((item) =>
            matchesSearch(
              [
                item.projectName,
                item.title,
                item.area,
                item.responsibleTrade,
                item.status,
                item.notes,
                item.photo,
              ],
              query?.search,
            ),
          )
          .sort((left, right) => left.dueDate.localeCompare(right.dueDate))

        return paginate(rows, query?.limit)
      },

      async listCloseoutReadiness(query) {
        const linkedProjectIds = getLinkedProjectIdsForClient(query?.clientId)
        const rows = projectList
          .filter((project) => {
            if (query?.projectId && project.id !== query.projectId) {
              return false
            }

            return linkedProjectIds ? linkedProjectIds.has(project.id) : true
          })
          .map(toCloseoutAggregate)
          .filter((closeout) => matchesCloseoutFocus(query, closeout))
          .filter((closeout) =>
            matchesSearch(
              [
                closeout.projectName,
                closeout.clientName,
                closeout.snapshot.finalInvoice,
                closeout.snapshot.finalPhotos,
                closeout.snapshot.signedCompletion,
                closeout.snapshot.warrantyDocs,
                closeout.snapshot.manuals,
                closeout.snapshot.productRegistrations,
                closeout.snapshot.inspectionApprovals,
                closeout.snapshot.lienWaivers,
                closeout.snapshot.punchListComplete,
                ...closeout.snapshot.warrantyItems.map(
                  (item) => `${item.itemCovered} ${item.vendor} ${item.notes}`,
                ),
                ...closeout.warrantyIssues.map(
                  (issue) => `${issue.itemCovered} ${issue.note} ${issue.status} ${issue.owner}`,
                ),
              ],
              query?.search,
            ),
          )

        return paginate(rows, query?.limit)
      },
    },
  }
}
