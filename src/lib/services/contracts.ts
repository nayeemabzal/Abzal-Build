import type {
  BuildAccessPolicyRecord,
  BuildActivityEventRecord,
  BuildBillingSnapshot,
  BuildCollectionFollowUpDraft,
  BuildFeatureOverrideDraft,
  BuildClientAggregate,
  BuildChangeOrderAggregate,
  BuildChangeOrderQuery,
  BuildCommunicationCategory,
  BuildCommunicationFocus,
  BuildCommunicationQuery,
  BuildCommunicationTemplateDraft,
  BuildCommunicationWorkflowDraft,
  BuildCloseoutAggregate,
  BuildCloseoutFocus,
  BuildCloseoutQuery,
  BuildDailyLogAggregate,
  BuildDailyLogQuery,
  BuildDocumentAggregate,
  BuildDocumentFocus,
  BuildDocumentQuery,
  BuildEmployeeRecord,
  BuildEstimateCustomerOutputMode,
  BuildEstimateFocus,
  BuildEstimateQuery,
  BuildEstimateRecord,
  BuildEstimateScopeGroupRecord,
  BuildEstimateTemplateRecord,
  BuildEstimateVersionRecord,
  BuildExpenseRecord,
  BuildFieldCaptureFocus,
  BuildFieldCaptureQuery,
  BuildFieldCaptureRecord,
  BuildFeatureFlagRecord,
  BuildFinanceAggregate,
  BuildFinanceReportDraft,
  BuildFinanceQuery,
  BuildInvoiceRecord,
  BuildLaborFocus,
  BuildLaborQuery,
  BuildLaborTimeEntryRecord,
  BuildListQuery,
  BuildMarkupProfileRecord,
  BuildModuleKey,
  BuildPaymentRecord,
  BuildPermitAggregate,
  BuildPermitQuery,
  BuildPaginatedResult,
  BuildProjectOutcomeFocus,
  BuildProjectOutcomeQuery,
  BuildRfiSubmittalFocus,
  BuildRfiSubmittalQuery,
  BuildRfiSubmittalRecord,
  BuildPurchaseOrderFocus,
  BuildPurchaseOrderQuery,
  BuildPurchaseOrderRecord,
  BuildPreconstructionFocus,
  BuildPreconstructionQuery,
  BuildPreconstructionRecord,
  BuildCreateProjectInput,
  BuildProjectAggregate,
  BuildPunchAggregate,
  BuildPunchQuery,
  BuildRouteAccessDraft,
  BuildScheduleEventDraft,
  BuildScheduleFocus,
  BuildScheduleQuery,
  BuildStorageBucketDraft,
  BuildTaskAggregate,
  BuildUserAccountDraft,
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
  BuildVendorDocumentDraft,
  BuildVendorQuoteRecord,
  BuildVendorQuery,
  BuildWarrantyIssueDraft,
  BuildChatFocus,
  BuildChatMessageRecord,
  BuildChatQuery,
  BuildChatThreadRecord,
  BuildChatThreadType,
  BuildWorkspaceRecord,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'

export interface WorkspaceShellView {
  workspace: BuildWorkspaceRecord
  billingSnapshot: BuildBillingSnapshot
  defaults: WorkspaceDefaultsRecord
  featureFlags: BuildFeatureFlagRecord[]
  featureOverrides: BuildFeatureOverrideDraft[]
  routeAccess: BuildRouteAccessDraft[]
  employees: BuildEmployeeRecord[]
  userAccounts: BuildUserAccountDraft[]
  accessPolicies: BuildAccessPolicyRecord[]
}

export interface WorkspaceSignalItem {
  id: string
  date: string
  title: string
  detail: string
  moduleLabel: string
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface WorkspaceChecklistItem {
  id: string
  label: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
  route?: string
}

export interface WorkspaceSetupProgressView {
  totalStages: number
  readyStages: number
  watchStages: number
  blockedStages: number
  completionPercent: number
  nextStepLabel: string
  nextStepDetail: string
  nextStepRoute?: string
}

export interface PresetCoverageLaneView {
  id: string
  title: string
  detail: string
  metricLabel: string
  metricValue: number
  previewItems: string[]
  status: 'ready' | 'watch' | 'blocked'
  route: string
}

export interface CompanyWorkspaceView {
  workspace: BuildWorkspaceRecord
  billingSnapshot: BuildBillingSnapshot
  defaults: WorkspaceDefaultsRecord
  featureFlags: BuildFeatureFlagRecord[]
  featureOverrides: BuildFeatureOverrideDraft[]
  routeAccess: BuildRouteAccessDraft[]
  employees: BuildEmployeeRecord[]
  userAccounts: BuildUserAccountDraft[]
  activityEvents: BuildActivityEventRecord[]
  summary: {
    activeProjects: number
    activeClients: number
    teamMembers: number
    officeUsers: number
    openReceivables: number
    enabledModules: number
    lockedModules: number
    guardReadyRoutes: number
    adminReadyControls: number
    pendingApprovals: number
    visibleDocuments: number
    upcomingInspections: number
  }
  setupChecklist: WorkspaceChecklistItem[]
  setupProgress: WorkspaceSetupProgressView
  presetLanes: PresetCoverageLaneView[]
  recentSignals: WorkspaceSignalItem[]
}

export interface TeamMemberWorkspaceView {
  employee: BuildEmployeeRecord
  userAccount?: BuildUserAccountDraft | null
  activeProjectCount: number
  relationshipCount: number
  openTaskCount: number
  dueThisWeekCount: number
  dailyLogCount: number
  receivableWatchCount: number
  currentAssignments: string[]
  currentLocation: string
  accessSummary: {
    read: number
    write: number
    admin: number
  }
  activityVisibilityReady: boolean
  lastActivityDate?: string
  lastActivityDetail: string
}

export interface TeamActionQueueItem {
  id: string
  category: 'invite' | 'access' | 'lifecycle'
  status: 'ready' | 'watch' | 'blocked'
  title: string
  detail: string
  ownerLabel: string
  route?: string
  targetEmployeeId?: string
}

export interface TeamRouteCoverageItem {
  id: string
  label: string
  route: string
  moduleKey: BuildRouteAccessDraft['moduleKey']
  minimumRole: BuildRouteAccessDraft['minimumRole']
  state: BuildRouteAccessDraft['state']
  eligibleMemberCount: number
  note: string
}

export interface TeamSeatCoverageItem {
  id: string
  label: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
  memberCount: number
  accountCount: number
  invitedCount: number
  routeCoverageCount: number
}

export interface TeamMemberRouteScopeItem {
  id: string
  label: string
  route: string
  minimumRole: TeamRouteCoverageItem['minimumRole']
  state: TeamRouteCoverageItem['state']
}

export interface TeamMemberLinkedProjectItem {
  projectId: string
  projectName: string
  projectStatus: BuildProjectAggregate['status']
  currentPhase: BuildProjectAggregate['currentPhase']
  roleLabel: string
  nextMilestoneDate: string
  openTaskCount: number
  receivableWatchAmount: number
  logsThisWeek: number
}

export interface TeamCoverageRecoveryItem {
  id: string
  routeId: string
  label: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
  detail: string
  backupCount: number
  readyBackupCount: number
  invitedBackupCount: number
  recommendedMemberId?: string
  recommendedMemberName?: string
  recommendedMemberRole?: BuildEmployeeRecord['role']
  recommendedAccountType?: BuildUserAccountDraft['accountType'] | null
}

export interface TeamHandoffInvestigationView {
  id: string
  employeeId: string
  employeeName: string
  projectId: string
  projectName: string
  roleLabel: string
  status: 'ready' | 'watch' | 'blocked'
  title: string
  detail: string
  openTaskCount: number
  receivableWatchAmount: number
  logsThisWeek: number
  nextMilestoneDate: string
  route: string
}

export interface TeamActivityInvestigationView {
  id: string
  employeeId: string
  employeeName: string
  status: 'watch' | 'blocked'
  title: string
  detail: string
  accountLabel: string
  projectCount: number
  openTaskCount: number
  dailyLogCount: number
  receivableWatchCount: number
  lastSignalDate?: string
  route: string
}

export interface TeamWorkflowPathItem {
  id: string
  label: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
  detail: string
  metric: string
}

export interface TeamMemberDrilldownView {
  employeeId: string
  accountLabel: string
  policyNotes: string[]
  featureScope: BuildModuleKey[]
  linkedProjects: TeamMemberLinkedProjectItem[]
  coverageRecovery: TeamCoverageRecoveryItem[]
  workflowPaths: TeamWorkflowPathItem[]
  readyRoutes: TeamMemberRouteScopeItem[]
  watchRoutes: TeamMemberRouteScopeItem[]
  blockedRoutes: TeamMemberRouteScopeItem[]
  nextActions: TeamActionQueueItem[]
}

export interface TeamGuardInvestigationView {
  id: string
  routeId: string
  label: string
  route: string
  minimumRole: TeamRouteCoverageItem['minimumRole']
  state: TeamRouteCoverageItem['state']
  status: 'ready' | 'watch' | 'blocked'
  detail: string
  missingAccountCount: number
  invitedEligibleCount: number
  activityReadyEligibleCount: number
  readyEligibleCount: number
  recommendedEmployeeId?: string
  recommendedEmployeeName?: string
  recommendedEmployeeRole?: BuildEmployeeRecord['role']
  recommendedAccountType?: BuildUserAccountDraft['accountType'] | null
  eligibleMembers: Array<{
    employeeId: string
    displayName: string
    role: BuildEmployeeRecord['role']
    status: BuildEmployeeRecord['status']
    accountType?: BuildUserAccountDraft['accountType'] | null
  }>
}

export interface TeamWorkspaceView {
  workspace: BuildWorkspaceRecord
  employees: TeamMemberWorkspaceView[]
  userAccounts: BuildUserAccountDraft[]
  accessPolicies: BuildAccessPolicyRecord[]
  summary: {
    totalMembers: number
    activeMembers: number
    invitedMembers: number
    officeAdmins: number
    projectFacingUsers: number
    laborVisibleMembers: number
    activityReadyMembers: number
    openTaskCount: number
    projectsCoveredThisWeek: number
    rolesInRotation: number
    writePolicies: number
    pendingInvites: number
    inactiveMembers: number
    accessExceptions: number
    activityWatchItems: number
    handoffItems: number
    guardReadyRoutes: number
  }
  seatCoverage: TeamSeatCoverageItem[]
  accessMatrix: Array<{
    role: BuildAccessPolicyRecord['role']
    read: number
    write: number
    admin: number
  }>
  weeklyCoverage: Array<{
    employeeId: string
    displayName: string
    location: string
    detail: string
  }>
  actionQueue: TeamActionQueueItem[]
  routeCoverage: TeamRouteCoverageItem[]
  memberDrilldowns: TeamMemberDrilldownView[]
  activityInvestigations: TeamActivityInvestigationView[]
  handoffInvestigations: TeamHandoffInvestigationView[]
  guardInvestigations: TeamGuardInvestigationView[]
  recentSignals: WorkspaceSignalItem[]
}

export interface SettingsWorkspaceView {
  workspace: BuildWorkspaceRecord
  billingSnapshot: BuildBillingSnapshot
  defaults: WorkspaceDefaultsRecord
  featureFlags: BuildFeatureFlagRecord[]
  featureOverrides: BuildFeatureOverrideDraft[]
  routeAccess: BuildRouteAccessDraft[]
  employees: BuildEmployeeRecord[]
  userAccounts: BuildUserAccountDraft[]
  accessPolicies: BuildAccessPolicyRecord[]
  summary: {
    templateGroups: number
    activeUsers: number
    invitedUsers: number
    guardReadyRoutes: number
    overrideReadyControls: number
    lockedControls: number
  }
  settingsSections: Array<{
    id: string
    title: string
    detail: string
    status: 'ready' | 'watch' | 'blocked'
  }>
}

export interface AdminWorkspaceView {
  workspace: BuildWorkspaceRecord
  featureFlags: BuildFeatureFlagRecord[]
  featureOverrides: BuildFeatureOverrideDraft[]
  routeAccess: BuildRouteAccessDraft[]
  userAccounts: BuildUserAccountDraft[]
  accessPolicies: BuildAccessPolicyRecord[]
  activityEvents: BuildActivityEventRecord[]
  summary: {
    enabledModules: number
    overrideReadyControls: number
    lockedControls: number
    adminUsers: number
    guardReadyRoutes: number
    ownerOnlyRoutes: number
    pendingInvites: number
    adminVisibleEvents: number
    investigationItems: number
    blockedCommunicationItems: number
  }
  controlLanes: Array<{
    id: string
    title: string
    detail: string
    status: 'ready' | 'watch' | 'locked'
  }>
  investigationQueue: InvestigationItemView[]
}

export interface ActivityWorkspaceView {
  workspace: BuildWorkspaceRecord
  events: BuildActivityEventRecord[]
  summary: {
    totalEvents: number
    adminVisibleEvents: number
    accessEvents: number
    financeEvents: number
    documentEvents: number
    warningEvents: number
  }
  lanes: Array<{
    id: 'all' | 'workspace' | 'access' | 'finance' | 'documents' | 'admin'
    label: string
    count: number
    detail: string
  }>
  watchQueue: InvestigationItemView[]
}

export interface InvestigationItemView {
  id: string
  date: string
  title: string
  detail: string
  sourceLabel: string
  ownerLabel: string
  severity: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  status: 'ready' | 'watch' | 'blocked'
  moduleKey: BuildModuleKey
  targetLabel?: string
  relatedRoute?: string
}

export interface CommunicationTemplateView {
  template: BuildCommunicationTemplateDraft
  usageCount: number
  pendingWorkflowCount: number
  linkedProjectCount: number
  watchCount: number
}

export interface CommunicationTemplateSetView {
  id: string
  label: string
  detail: string
  templateCount: number
  readyCount: number
  watchCount: number
  lockedCount: number
  pendingWorkflowCount: number
  channels: string[]
  audiences: string[]
}

export interface CommunicationWorkflowView {
  workflow: BuildCommunicationWorkflowDraft
  overdue: boolean
  dueToday: boolean
  pendingApproval: boolean
  sentRecently: boolean
  watchState: boolean
  linkedProjectStatus?: string
  linkedClientType?: string
  nextActionLabel: string
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface CommunicationWorkspaceView {
  workspace: BuildWorkspaceRecord
  defaults: WorkspaceDefaultsRecord
  summary: {
    templates: number
    readyTemplates: number
    lockedTemplates: number
    pendingApprovals: number
    scheduledSends: number
    dueToday: number
    sentThisWeek: number
    watchItems: number
    blockedWorkflows: number
  }
  presetLanes: PresetCoverageLaneView[]
  focusLanes: Array<{
    id: BuildCommunicationFocus
    label: string
    count: number
    detail: string
  }>
  templates: CommunicationTemplateView[]
  templateSets: CommunicationTemplateSetView[]
  workflows: CommunicationWorkflowView[]
  recentDeliveries: CommunicationWorkflowView[]
  auditTrail: InvestigationItemView[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    pendingItems: number
    scheduledItems: number
    sentThisWeek: number
    watchItems: number
    primaryCategory: BuildCommunicationCategory
    nextTouchDate?: string
    lastDeliveryDate?: string
  }>
}

export interface ClientDirectorySummary {
  totalClients: number
  activeClients: number
  pendingApprovals: number
  outstandingBalances: number
  repeatClients: number
  atRiskAccounts: number
}

export interface ClientDirectoryView {
  summary: ClientDirectorySummary
  rows: BuildClientAggregate[]
  total: number
}

export interface ClientWorkspaceView {
  client: BuildClientAggregate
  linkedProjects: BuildProjectAggregate[]
  finance: BuildFinanceAggregate[]
  documents: BuildDocumentAggregate[]
  tasks: BuildTaskAggregate[]
  recentActivity: Array<{
    id: string
    date: string
    title: string
    detail: string
    source: 'client-note' | 'project-task' | 'project-doc'
  }>
}

export interface PreconstructionScopeLineView {
  id: string
  label: string
  costType: BuildPreconstructionRecord['scopeLines'][number]['costType']
  estimated: number
  allowanceValue?: number
  status: 'ready' | 'watch' | 'blocked'
  detail: string
}

export interface PreconstructionPacketItemView {
  id: string
  label: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface PreconstructionConversionItemView {
  id: string
  label: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
  route?: string
}

export interface PreconstructionWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface PreconstructionWorkspaceItem {
  record: BuildPreconstructionRecord
  linkedClient?: BuildClientAggregate | null
  linkedProject?: BuildProjectAggregate | null
  scopeValue: number
  allowanceValue: number
  packetCoverageCount: number
  conversionReadyCount: number
  approvalsWaiting: boolean
  readyToConvert: boolean
  converted: boolean
  conversionBlocked: boolean
  focusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  scopeRollup: PreconstructionScopeLineView[]
  packetChecklist: PreconstructionPacketItemView[]
  conversionChecklist: PreconstructionConversionItemView[]
  workflowPaths: PreconstructionWorkflowPathItem[]
}

export interface PreconstructionWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalRecords: number
    inquiryCount: number
    estimatingCount: number
    proposalSentCount: number
    approvalWatchCount: number
    readyToConvertCount: number
    convertedCount: number
    expectedValue: number
    budgetTargetValue: number
    approvedValue: number
    depositValue: number
    revenueProjectCount: number
    budgetOnlyProjectCount: number
    hybridProjectCount: number
  }
  focusSummary: Array<{
    id: BuildPreconstructionFocus
    label: string
    count: number
    detail: string
  }>
  ownerMix: Array<{
    id: PreconstructionWorkspaceItem['record']['ownerType']
    label: string
    count: number
    expectedValue: number
  }>
  items: PreconstructionWorkspaceItem[]
  approvalLane: PreconstructionWorkspaceItem[]
  conversionLane: PreconstructionWorkspaceItem[]
  projectSeeds: Array<{
    id: string
    title: string
    detail: string
    targetDate?: string
    status: 'ready' | 'watch' | 'blocked'
    route: string
  }>
}

export interface EstimateWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface EstimateVersionSummaryView {
  id: string
  label: string
  status: BuildEstimateVersionRecord['status']
  pricingDate: string
  sellTotal: number
  internalCostTotal: number
  grossMargin: number
  isActive: boolean
}

export interface EstimateGroupRollupView {
  groupId: string
  name: string
  category: string
  groupingMode: BuildEstimateScopeGroupRecord['groupingMode']
  rollupBehavior: BuildEstimateScopeGroupRecord['rollupBehavior']
  customerVisible: boolean
  lineCount: number
  optionalLineCount: number
  alternateLineCount: number
  internalCostTotal: number
  sellTotal: number
  grossProfit: number
  vendorQuoteRefs: string[]
}

export interface EstimateWorkspaceItem {
  estimate: BuildEstimateRecord
  linkedProject: BuildProjectAggregate | null
  linkedClient: BuildClientAggregate | null
  activeVersion: BuildEstimateVersionRecord
  linkedVendorQuotes: BuildVendorQuoteRecord[]
  markupProfile: BuildMarkupProfileRecord | null
  templates: BuildEstimateTemplateRecord[]
  internalCostTotal: number
  sellTotal: number
  grossProfit: number
  grossMargin: number
  laborTotal: number
  materialTotal: number
  subcontractTotal: number
  equipmentTotal: number
  otherTotal: number
  allowanceTotal: number
  alternateTotal: number
  totalLineItems: number
  proposalReady: boolean
  budgetReady: boolean
  quickEstimate: boolean
  internalBudgetMode: boolean
  focusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  versionSummaries: EstimateVersionSummaryView[]
  groupRollups: EstimateGroupRollupView[]
  workflowPaths: EstimateWorkflowPathItem[]
  outputSummary: {
    customerOutputMode: BuildEstimateCustomerOutputMode
    hidesInternalCosts: boolean
    vendorQuoteCount: number
    assumptionCount: number
    exclusionCount: number
  }
}

export interface EstimateWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalEstimates: number
    quickCount: number
    detailedCount: number
    proposalReadyCount: number
    internalBudgetCount: number
    approvedCount: number
    vendorQuoteCount: number
    internalCostTotal: number
    sellTotal: number
    approvedBudgetTotal: number
  }
  focusSummary: Array<{
    id: BuildEstimateFocus
    label: string
    count: number
    detail: string
  }>
  items: EstimateWorkspaceItem[]
  vendorQuotes: BuildVendorQuoteRecord[]
  markupProfiles: BuildMarkupProfileRecord[]
  templates: BuildEstimateTemplateRecord[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    estimateCount: number
    sellTotal: number
    internalCostTotal: number
    approvedCount: number
    internalBudgetMode: boolean
  }>
}

export interface PurchaseOrderLineView {
  id: string
  label: string
  budgetCategory: string
  costType: BuildPurchaseOrderRecord['costType']
  amount: number
  quantityLabel: string
  status: 'ready' | 'watch' | 'blocked'
  detail: string
}

export interface PurchaseOrderPacketItemView {
  id: string
  label: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface PurchaseOrderWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface PurchaseOrderWorkspaceItem {
  purchaseOrder: BuildPurchaseOrderRecord
  linkedProject: BuildProjectAggregate | null
  linkedVendor: BuildVendorAggregate | null
  linkedFinance: BuildFinanceAggregate | null
  linkedProjectDocuments: BuildDocumentAggregate[]
  linkedVendorDocuments: BuildVendorDocumentDraft[]
  linkedAssignments: BuildVendorAssignmentDraft[]
  approvalsWaiting: boolean
  readyToIssue: boolean
  deliveryWatch: boolean
  invoiceWatch: boolean
  waiverWatch: boolean
  packetReady: boolean
  receivedPercent: number
  remainingValue: number
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  lineRollup: PurchaseOrderLineView[]
  packetChecklist: PurchaseOrderPacketItemView[]
  workflowPaths: PurchaseOrderWorkflowPathItem[]
}

export interface PurchaseOrderWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalOrders: number
    draftCount: number
    approvalWatchCount: number
    readyToIssueCount: number
    issuedCount: number
    deliveryWatchCount: number
    invoiceWatchCount: number
    waiverWatchCount: number
    committedValue: number
    receivedValue: number
    billedValue: number
    openCommittedValue: number
  }
  focusSummary: Array<{
    id: BuildPurchaseOrderFocus
    label: string
    count: number
    detail: string
  }>
  items: PurchaseOrderWorkspaceItem[]
  approvalLane: PurchaseOrderWorkspaceItem[]
  deliveryLane: PurchaseOrderWorkspaceItem[]
  invoiceLane: PurchaseOrderWorkspaceItem[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    totalOrders: number
    committedValue: number
    deliveryWatchCount: number
    invoiceWatchCount: number
    approvalWatchCount: number
  }>
  vendorCoverage: Array<{
    vendorId: string
    vendorName: string
    vendorKind: 'vendor' | 'subcontractor'
    paymentWatchStatus: BuildVendorAggregate['paymentWatchStatus']
    totalOrders: number
    committedValue: number
    deliveryWatchCount: number
    invoiceWatchCount: number
    packetReady: boolean
  }>
}

export interface CrewTimeLinkedRecordView {
  id: string
  linkedRecordType: 'project' | 'daily-log' | 'task' | 'expense'
  label: string
  detail: string
  route?: string
}

export interface CrewTimeWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface CrewTimeWorkspaceItem {
  entry: BuildLaborTimeEntryRecord
  linkedProject: BuildProjectAggregate | null
  linkedEmployee: BuildEmployeeRecord | null
  linkedLog: BuildDailyLogAggregate | null
  linkedTask: BuildTaskAggregate | null
  linkedExpense: BuildExpenseRecord | null
  thisWeek: boolean
  overtime: boolean
  uncosted: boolean
  budgetWatch: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  linkedRecords: CrewTimeLinkedRecordView[]
  workflowPaths: CrewTimeWorkflowPathItem[]
}

export interface CrewTimeWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalEntries: number
    weekHours: number
    weekLaborCost: number
    overtimeHours: number
    activeProjects: number
    crewMembers: number
    missingCostEntries: number
    budgetWatchEntries: number
  }
  focusSummary: Array<{
    id: BuildLaborFocus
    label: string
    count: number
    detail: string
  }>
  items: CrewTimeWorkspaceItem[]
  recentEntries: CrewTimeWorkspaceItem[]
  overtimeLane: CrewTimeWorkspaceItem[]
  costWatchLane: CrewTimeWorkspaceItem[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    weekHours: number
    weekLaborCost: number
    overtimeHours: number
    budgetWatchCount: number
    missingCostEntries: number
  }>
  crewCoverage: Array<{
    employeeId: string
    displayName: string
    laborClass: string
    role: BuildEmployeeRecord['role']
    laborType: BuildLaborTimeEntryRecord['laborType']
    weekHours: number
    overtimeHours: number
    weekLaborCost: number
    activeProjects: number
    budgetWatchCount: number
  }>
}

export interface FieldCaptureLinkedRecordView {
  id: string
  linkedRecordType: 'project' | 'daily-log' | 'document' | 'permit' | 'punch-item'
  label: string
  detail: string
  route?: string
}

export interface FieldCaptureWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface FieldCaptureWorkspaceItem {
  capture: BuildFieldCaptureRecord
  linkedProject: BuildProjectAggregate | null
  linkedLog: BuildDailyLogAggregate | null
  linkedPermit: BuildPermitAggregate | null
  linkedPunch: BuildPunchAggregate | null
  linkedDocuments: BuildDocumentAggregate[]
  readyOffline: boolean
  markupWatch: boolean
  syncWatch: boolean
  inspectionProof: boolean
  deliveryProof: boolean
  punchProof: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  linkedRecords: FieldCaptureLinkedRecordView[]
  workflowPaths: FieldCaptureWorkflowPathItem[]
}

export interface FieldCaptureWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalCaptures: number
    readyOfflineCount: number
    markupWatchCount: number
    syncWatchCount: number
    inspectionProofCount: number
    deliveryProofCount: number
    punchProofCount: number
    photoCount: number
    markupCount: number
    activeProjects: number
  }
  focusSummary: Array<{
    id: BuildFieldCaptureFocus
    label: string
    count: number
    detail: string
  }>
  items: FieldCaptureWorkspaceItem[]
  readyLane: FieldCaptureWorkspaceItem[]
  markupLane: FieldCaptureWorkspaceItem[]
  syncLane: FieldCaptureWorkspaceItem[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    readyOfflineCount: number
    markupWatchCount: number
    syncWatchCount: number
    photoCount: number
  }>
}

export interface RfiSubmittalLinkedRecordView {
  id: string
  linkedRecordType:
    | 'project'
    | 'document'
    | 'communication'
    | 'vendor'
    | 'change-order'
  label: string
  detail: string
  route?: string
}

export interface RfiSubmittalWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface RfiSubmittalWorkspaceItem {
  record: BuildRfiSubmittalRecord
  linkedProject: BuildProjectAggregate | null
  linkedVendor: BuildVendorAggregate | null
  linkedDocuments: BuildDocumentAggregate[]
  linkedCommunications: BuildCommunicationWorkflowDraft[]
  linkedChangeOrders: BuildChangeOrderAggregate[]
  awaitingResponse: boolean
  returnedWithComments: boolean
  approvalWatch: boolean
  costImpactWatch: boolean
  scheduleImpactWatch: boolean
  overdueResponse: boolean
  packetReady: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  linkedRecords: RfiSubmittalLinkedRecordView[]
  workflowPaths: RfiSubmittalWorkflowPathItem[]
}

export interface RfiSubmittalWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalItems: number
    rfiCount: number
    submittalCount: number
    awaitingResponseCount: number
    returnedCount: number
    approvalWatchCount: number
    costImpactWatchCount: number
    scheduleImpactWatchCount: number
    overdueCount: number
    packetWatchCount: number
    activeProjects: number
  }
  focusSummary: Array<{
    id: BuildRfiSubmittalFocus
    label: string
    count: number
    detail: string
  }>
  items: RfiSubmittalWorkspaceItem[]
  responseLane: RfiSubmittalWorkspaceItem[]
  reviewLane: RfiSubmittalWorkspaceItem[]
  approvalLane: RfiSubmittalWorkspaceItem[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    openItems: number
    awaitingResponseCount: number
    approvalWatchCount: number
    costImpactWatchCount: number
    overdueCount: number
    packetWatchCount: number
  }>
}

export interface FinanceOverviewView {
  workspace: BuildWorkspaceRecord
  summary: {
    contractValue: number
    projectBudget: number
    spentToDate: number
    committedCost: number
    remainingBudget: number
    outstandingReceivables: number
    paymentsReceived: number
    approvedChangeOrders: number
    pendingInvoiceValue: number
    overdueInvoiceValue: number
    projectedGrossProfit: number
    revenueProjectCount: number
    budgetOnlyProjectCount: number
    hybridProjectCount: number
  }
  collectionSummary: {
    openInvoices: number
    overdueInvoices: number
    dueSoonInvoices: number
    invoiceDrafts: number
    followUpDue: number
    escalatedAccounts: number
    packetReady: number
    currentBalance: number
    dueSoonBalance: number
    overdueBalance: number
    waitingClientAccounts: number
    packetPending: number
  }
  transactionSummary: {
    invoiceCount: number
    invoiceOpenValue: number
    paymentCount: number
    paymentValue: number
    expenseCount: number
    expenseValue: number
    followUpCount: number
    escalatedFollowUps: number
  }
  costSummary: {
    laborActual: number
    materialActual: number
    subcontractorActual: number
    permitsFeesActual: number
    allowanceActual: number
    equipmentActual: number
    watchCategories: number
    overCategories: number
  }
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    projectType: BuildProjectAggregate['projectType']
    projectTypeDetail: BuildProjectAggregate['projectTypeDetail']
    financialMode: BuildProjectAggregate['financialMode']
    status: string
    currentPhase: string
    contractValue: number
    projectBudget: number
    approvedChangeOrders: number
    invoiced: number
    received: number
    openBalance: number
    estimatedCost: number
    committedCost: number
    actualCost: number
    projectedGrossProfit: number
    grossMargin: number
    budgetUsedPercent: number
    laborActual: number
    materialActual: number
    subcontractorActual: number
    invoiceStatus: 'healthy' | 'watch' | 'needs-billing'
    reportReady: boolean
    printReady: boolean
    attentionNote: string
  }>
  categoryBreakdown: Array<{
    label: string
    estimated: number
    committed: number
    actual: number
    variance: number
    costType: 'labor' | 'materials' | 'subcontractor' | 'permits-fees' | 'allowance' | 'equipment' | 'misc'
    status: 'healthy' | 'watch' | 'over'
  }>
  invoices: BuildInvoiceRecord[]
  payments: BuildPaymentRecord[]
  expenses: BuildExpenseRecord[]
  transactionFeed: FinanceTransactionFeedItem[]
  collectionLane: Array<{
    invoice: BuildInvoiceRecord
    remainingBalance: number
    agingLabel: 'Current' | 'Due Soon' | 'Overdue'
    tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
    followUp: BuildCollectionFollowUpDraft | null
    lastPaymentDate?: string
  }>
  projectDrilldowns: FinanceProjectDrilldownView[]
  reportSummary: {
    reportPacks: number
    printReady: number
    exportReady: number
    auditReady: number
    blockedExports: number
    recentRuns: number
  }
  presetLanes: PresetCoverageLaneView[]
  reportInvestigations: FinanceReportInvestigationView[]
  reportHistory: Array<{
    id: string
    date: string
    title: string
    detail: string
    actorName: string
    mode: 'print' | 'export' | 'audit' | 'review'
    status: 'completed' | 'watch' | 'blocked' | 'ready'
    reportTitle?: string
  }>
  reportPacks: BuildFinanceReportDraft[]
  financeSignals: BuildActivityEventRecord[]
}

export interface FinanceTransactionFeedItem {
  id: string
  date: string
  kind: 'invoice' | 'payment' | 'expense' | 'follow-up'
  title: string
  detail: string
  statusLabel: string
  tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  amount?: number
  projectId?: string
  projectName?: string
  clientName?: string
}

export interface FinanceProjectActionItem {
  id: string
  title: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface FinanceProjectDrilldownView {
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  projectType: BuildProjectAggregate['projectType']
  projectTypeDetail: BuildProjectAggregate['projectTypeDetail']
  financialMode: BuildProjectAggregate['financialMode']
  status: string
  currentPhase: string
  invoiceStatus: 'healthy' | 'watch' | 'needs-billing'
  contractValue: number
  approvedChangeOrders: number
  projectBudget: number
  actualCost: number
  committedCost: number
  acquisitionTotal: number
  carryingCostBudget: number
  carryingCostActual: number
  saleTarget: number
  dispositionCost: number
  projectedNetOutcome: number
  actualNetOutcome: number
  projectedGrossProfit: number
  openReceivables: number
  overdueReceivables: number
  pendingInvoiceValue: number
  followUpsDue: number
  escalatedAccounts: number
  reportPackCount: number
  exportWatchCount: number
  invoiceCount: number
  paymentCount: number
  expenseCount: number
  documentCount: number
  financeDocumentCount: number
  changeOrderCount: number
  pendingChangeOrderValue: number
  latestInvoiceDate?: string
  latestPaymentDate?: string
  latestExpenseDate?: string
  latestDocumentTitle?: string
  latestChangeOrderTitle?: string
  linkedReportTitles: string[]
  costBreakdown: Array<{
    label: string
    estimated: number
    committed: number
    actual: number
    variance: number
    status: 'healthy' | 'watch' | 'over'
  }>
  topCategories: Array<{
    label: string
    actual: number
    variance: number
    status: 'healthy' | 'watch' | 'over'
  }>
  recentTransactions: FinanceTransactionFeedItem[]
  nextActions: FinanceProjectActionItem[]
}

export interface FinanceReportInvestigationView {
  id: string
  title: string
  detail: string
  ownerLabel: string
  updatedAt: string
  projectScope: number
  mode: 'print' | 'export' | 'audit' | 'review'
  status: 'ready' | 'watch' | 'blocked'
}

export interface ProjectOutcomeWorkflowPathItem {
  id: string
  label: string
  detail: string
  route: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface ProjectOutcomeWorkspaceItem {
  project: BuildProjectAggregate
  linkedFinance: BuildFinanceAggregate | null
  linkedCloseout: BuildCloseoutAggregate | null
  linkedDocuments: BuildDocumentAggregate[]
  readyForSale: boolean
  saleWatch: boolean
  carryWatch: boolean
  recordedSale: boolean
  outcomeWatch: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  attentionNote: string
  workflowPaths: ProjectOutcomeWorkflowPathItem[]
}

export interface ProjectOutcomeWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalProjects: number
    budgetOnlyCount: number
    hybridCount: number
    readyForSaleCount: number
    saleWatchCount: number
    carryWatchCount: number
    recordedCount: number
    projectedOutcomeValue: number
    actualOutcomeValue: number
    saleTargetValue: number
    investedValue: number
  }
  focusSummary: Array<{
    id: BuildProjectOutcomeFocus
    label: string
    count: number
    detail: string
  }>
  items: ProjectOutcomeWorkspaceItem[]
  readyLane: ProjectOutcomeWorkspaceItem[]
  saleWatchLane: ProjectOutcomeWorkspaceItem[]
  recordedLane: ProjectOutcomeWorkspaceItem[]
  projectCoverage: Array<{
    projectId: string
    projectName: string
    clientName: string
    projectType: BuildProjectAggregate['projectType']
    financialMode: BuildProjectAggregate['financialMode']
    currentPhase: string
    saleTarget: number
    projectedOutcome: number
    actualOutcome: number
    carryWatch: boolean
    readyForSale: boolean
    recordedSale: boolean
  }>
}

export interface DocumentHubView {
  summary: {
    totalDocuments: number
    projectVisibleDocuments: number
    projectHubCount: number
    financeSensitiveDocuments: number
    permitDocuments: number
    signedDocuments: number
    photoDocuments: number
    missingCriticalDocuments: number
    recentUploads: number
  }
  permissionSummary: {
    privateDocuments: number
    workspaceDocuments: number
    ownerShareDocuments: number
    financeSensitivePrivate: number
    blockedShareItems: number
    auditWatchItems: number
  }
  governancePresetLanes: PresetCoverageLaneView[]
  documents: BuildDocumentAggregate[]
  governanceQueue: DocumentGovernanceQueueItem[]
  documentDrilldowns: DocumentPreviewDrilldownView[]
  shareInvestigations: DocumentShareInvestigationView[]
  recentUploads: BuildDocumentAggregate[]
  categoryBreakdown: Array<{
    category: string
    count: number
    criticalCount: number
    signedCount: number
    photoCount: number
  }>
  focusSummary: Array<{
    id: BuildDocumentFocus
    label: string
    count: number
    detail: string
  }>
  projectHubs: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    documentCount: number
    financeDocumentCount: number
    permitDocumentCount: number
    signedDocumentCount: number
    photoDocumentCount: number
    latestUpload?: string
    missingItems: string[]
    health: 'healthy' | 'watch' | 'missing'
  }>
  healthChecks: Array<{
    id: string
    projectId?: string
    title: string
    detail: string
    status: 'healthy' | 'watch' | 'missing'
  }>
  permissionLanes: Array<{
    id: 'private' | 'workspace' | 'owner-share' | 'audit-watch'
    label: string
    count: number
    detail: string
    status: 'healthy' | 'watch' | 'missing'
  }>
  auditTrail: Array<{
    id: string
    date: string
    title: string
    detail: string
    actorName: string
    visibility: 'private' | 'workspace' | 'owner-share' | 'admin'
    status: 'ready' | 'watch' | 'blocked'
    documentId?: string
    documentName?: string
    projectId?: string
  }>
  storageBuckets: BuildStorageBucketDraft[]
}

export interface DocumentGovernanceQueueItem {
  id: string
  documentId: string
  lane:
    | 'critical-watch'
    | 'owner-share-review'
    | 'private-finance'
    | 'hub-rollup'
    | 'audit-watch'
  title: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
  visibility: 'private' | 'workspace' | 'owner-share'
  projectName?: string
  clientName?: string
  updatedAt: string
}

export interface DocumentPreviewActionItem {
  id: string
  title: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface DocumentPreviewSiblingItem {
  id: string
  name: string
  category: string
  uploadedOn: string
  readiness: BuildDocumentAggregate['readiness']
  relationLabel: string
}

export interface DocumentPreviewDrilldownView {
  documentId: string
  governanceStatus: 'ready' | 'watch' | 'blocked'
  shareStatus: 'ready' | 'watch' | 'blocked'
  sourceOwnershipLabel: string
  projectHubLabel: string
  projectHubHealth?: 'healthy' | 'watch' | 'missing'
  linkedAuditEvents: DocumentHubView['auditTrail']
  siblingDocuments: DocumentPreviewSiblingItem[]
  nextActions: DocumentPreviewActionItem[]
}

export interface DocumentShareInvestigationView {
  id: string
  documentId?: string
  title: string
  detail: string
  ownerLabel: string
  visibility: 'private' | 'workspace' | 'owner-share' | 'admin'
  status: 'ready' | 'watch' | 'blocked'
  updatedAt: string
}

export interface ScheduleWorkspaceItem {
  event: BuildScheduleEventDraft
  currentPhase: string
  projectStatus: string
  linkedPermits: BuildPermitAggregate[]
  linkedAssignments: BuildVendorAssignmentDraft[]
  linkedVendors: BuildVendorAggregate[]
  blockerNotes: string[]
  overloadedSameDayEvents: number
  overdue: boolean
  delayed: boolean
  needsConfirmation: boolean
  inspectionWatch: boolean
  deliveryWatch: boolean
  conflictWatch: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface ScheduleWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalEvents: number
    inspections: number
    deliveries: number
    milestones: number
    subVisits: number
    deadlines: number
    conflictEvents: number
    overdueEvents: number
    activeProjects: number
  }
  items: ScheduleWorkspaceItem[]
  focusSummary: Array<{
    id: BuildScheduleFocus
    label: string
    count: number
    detail: string
  }>
  presetLanes: PresetCoverageLaneView[]
  upcomingInspections: ScheduleWorkspaceItem[]
  conflictLane: ScheduleWorkspaceItem[]
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    nextEventDate: string
    nextEventLabel: string
    conflictEvents: number
    overdueEvents: number
  }>
}

export interface TaskLinkedRecordView {
  id: string
  linkedRecordType: 'phase' | 'daily-log' | 'inspection' | 'change-order' | 'document'
  label: string
  detail: string
}

export interface TaskWorkspaceItem {
  task: BuildTaskAggregate
  clientName: string
  overdue: boolean
  dueThisWeek: boolean
  recentCompletion: boolean
  priorityTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  statusTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  blockerDetail: string
  externalDependency: boolean
  ownerResponseNeeded: boolean
  linkedRecords: TaskLinkedRecordView[]
}

export interface TaskAssigneeLoadView {
  assignee: string
  openTasks: number
  blockedTasks: number
  dueThisWeekTasks: number
  projectNames: string[]
}

export interface DailyLogLinkedRecordView {
  id: string
  linkedRecordType: 'phase' | 'task' | 'inspection' | 'document'
  label: string
  detail: string
}

export interface DailyLogWorkspaceItem {
  log: BuildDailyLogAggregate
  clientName: string
  currentPhase: string
  crewCount: number
  blockerActive: boolean
  deliveryActive: boolean
  inspectionTouch: boolean
  ownerFollowUp: boolean
  safetyWatch: boolean
  photoReady: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  linkedRecords: DailyLogLinkedRecordView[]
  linkedDocuments: BuildDocumentAggregate[]
}

export interface DailyLogWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalLogs: number
    logsThisWeek: number
    activeProjects: number
    blockerDays: number
    deliveryDays: number
    inspectionDays: number
    ownerFollowUps: number
    photoReadyLogs: number
    safetyWatchDays: number
  }
  logs: DailyLogWorkspaceItem[]
  recentLogs: DailyLogWorkspaceItem[]
  blockerLane: DailyLogWorkspaceItem[]
  deliveryLane: DailyLogWorkspaceItem[]
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    lastLogDate: string
    logsThisWeek: number
    blockerDays: number
    deliveryDays: number
    inspectionDays: number
    photoReadyLogs: number
  }>
}

export interface PermitInspectionWorkspaceItem {
  id: string
  permitId: string
  projectId: string
  projectName: string
  clientName: string
  permitType: string
  permitStatus: string
  inspectionType: string
  requestedDate: string
  scheduledDate: string
  result: string
  inspectorNotes: string
  correctionCount: number
  reinspectionDate?: string
  linkedUploads: string[]
  documentCount: number
  closeoutLinked: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface PermitWorkspaceItem {
  permit: BuildPermitAggregate
  clientName: string
  currentPhase: string
  linkedDocuments: BuildDocumentAggregate[]
  inspections: PermitInspectionWorkspaceItem[]
  scheduledInspectionCount: number
  passedInspectionCount: number
  correctionCount: number
  expiringSoon: boolean
  finalApprovalPending: boolean
  documentWatch: boolean
  closeoutLinked: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface PermitWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalPermits: number
    activePermits: number
    scheduledInspections: number
    correctionItems: number
    expiringSoon: number
    finalApprovalPending: number
    documentWatch: number
    closeoutLinked: number
  }
  permits: PermitWorkspaceItem[]
  inspections: PermitInspectionWorkspaceItem[]
  correctionLane: PermitInspectionWorkspaceItem[]
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    openPermits: number
    scheduledInspections: number
    correctionItems: number
    expiringSoon: number
    finalApprovalPending: number
  }>
}

export interface ChangeOrderWorkspaceItem {
  changeOrder: BuildChangeOrderAggregate
  clientName: string
  currentPhase: string
  netValue: number
  linkedDocuments: BuildDocumentAggregate[]
  linkedTasks: BuildTaskAggregate[]
  linkedLogs: BuildDailyLogAggregate[]
  approvalAgingDays: number
  packetReady: boolean
  invoicingReady: boolean
  marginRisk: boolean
  scheduleRisk: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface ChangeOrderWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalChangeOrders: number
    awaitingApproval: number
    approved: number
    pendingValue: number
    approvedValue: number
    timeImpactDays: number
    packetWatch: number
    invoiceReady: number
    riskWatch: number
  }
  changeOrders: ChangeOrderWorkspaceItem[]
  approvalLane: ChangeOrderWorkspaceItem[]
  riskLane: ChangeOrderWorkspaceItem[]
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    openChangeOrders: number
    pendingValue: number
    approvedValue: number
    timeImpactDays: number
  }>
}

export interface PunchWorkspaceItem {
  punch: BuildPunchAggregate
  clientName: string
  currentPhase: string
  linkedDocuments: BuildDocumentAggregate[]
  linkedTasks: BuildTaskAggregate[]
  linkedLogs: BuildDailyLogAggregate[]
  closeoutPackage: BuildCloseoutAggregate | null
  dueInDays: number
  overdue: boolean
  scheduled: boolean
  needsReview: boolean
  waitingOnMaterials: boolean
  photoReady: boolean
  verificationReady: boolean
  closeoutReady: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface PunchWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalItems: number
    openItems: number
    scheduledItems: number
    needsReviewItems: number
    overdueItems: number
    photoWatchItems: number
    closeoutReadyItems: number
    activeProjects: number
    tradesInRotation: number
  }
  items: PunchWorkspaceItem[]
  overdueLane: PunchWorkspaceItem[]
  reviewLane: PunchWorkspaceItem[]
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    openItems: number
    overdueItems: number
    needsReviewItems: number
    photoWatchItems: number
  }>
}

export interface CloseoutChecklistEntry {
  id: string
  label: string
  detail: string
  status: 'ready' | 'watch' | 'blocked'
}

export interface CloseoutWarrantyIssueView {
  issue: BuildWarrantyIssueDraft
  linkedDocuments: BuildDocumentAggregate[]
  dueInDays: number
  overdue: boolean
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface CloseoutWorkspaceItem {
  closeout: BuildCloseoutAggregate
  currentPhase: string
  projectStatus: string
  percentComplete: number
  ownerType: BuildProjectAggregate['ownerType']
  linkedDocuments: BuildDocumentAggregate[]
  linkedInvoices: BuildInvoiceRecord[]
  linkedPermits: BuildPermitAggregate[]
  linkedPunchItems: BuildPunchAggregate[]
  checklist: CloseoutChecklistEntry[]
  warrantyIssueViews: CloseoutWarrantyIssueView[]
  finalInvoiceReady: boolean
  signoffPending: boolean
  inspectionPending: boolean
  punchOpen: boolean
  packetReady: boolean
  ownerShareReady: boolean
  activeWarrantyItems: number
  openWarrantyIssues: number
  attentionTone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
}

export interface CloseoutWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalPackages: number
    turnoverReady: number
    signoffPending: number
    invoiceWatch: number
    inspectionWatch: number
    punchWatch: number
    ownerShareReady: number
    activeWarrantyItems: number
    openWarrantyIssues: number
  }
  items: CloseoutWorkspaceItem[]
  turnoverLane: CloseoutWorkspaceItem[]
  warrantyLane: CloseoutWarrantyIssueView[]
  focusSummary: Array<{
    id: BuildCloseoutFocus
    label: string
    count: number
    detail: string
  }>
  projectSnapshots: Array<{
    projectId: string
    projectName: string
    clientName: string
    currentPhase: string
    packetReady: boolean
    ownerShareReady: boolean
    openPunchItems: number
    openWarrantyIssues: number
    signoffPending: boolean
  }>
}

export interface TaskWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalTasks: number
    openTasks: number
    inProgressTasks: number
    blockedTasks: number
    overdueTasks: number
    dueThisWeekTasks: number
    highPriorityOpenTasks: number
    recentCompletions: number
    activeProjects: number
    activeAssignees: number
  }
  tasks: TaskWorkspaceItem[]
  blockerLane: TaskWorkspaceItem[]
  recentCompletions: TaskWorkspaceItem[]
  assigneeLoad: TaskAssigneeLoadView[]
}

export interface VendorWorkspaceItem {
  vendor: BuildVendorAggregate
  linkedProjects: BuildProjectAggregate[]
  assignments: BuildVendorAssignmentDraft[]
  documents: BuildVendorDocumentDraft[]
  scheduledThisWeekCount: number
  openCoordinationCount: number
  permitTouchCount: number
  punchWatchCount: number
  atRisk: boolean
}

export interface VendorWorkspaceView {
  workspace: BuildWorkspaceRecord
  summary: {
    totalPartners: number
    subcontractors: number
    suppliers: number
    activeThisWeek: number
    complianceWatch: number
    paymentWatch: number
    packetReady: number
    activeProjects: number
    atRiskPartners: number
  }
  partners: VendorWorkspaceItem[]
  tradeBreakdown: Array<{
    trade: string
    partnerCount: number
    scheduledThisWeekCount: number
    complianceWatchCount: number
    paymentWatchCount: number
  }>
  projectCoverage: Array<{
    projectId: string
    projectName: string
    projectStatus: string
    partnerCount: number
    scheduledThisWeekCount: number
    paymentWatchCount: number
    complianceWatchCount: number
  }>
  recentSignals: WorkspaceSignalItem[]
}

export interface OperationsReadinessView {
  taskCount: number
  dailyLogCount: number
  permitCount: number
  changeOrderCount: number
  punchCount: number
  closeoutCount: number
}

export interface WorkspaceService {
  getWorkspaceShellView(): Promise<WorkspaceShellView>
  getCompanyWorkspaceView(): Promise<CompanyWorkspaceView>
  getTeamWorkspaceView(): Promise<TeamWorkspaceView>
  getSettingsWorkspaceView(): Promise<SettingsWorkspaceView>
  getAdminWorkspaceView(): Promise<AdminWorkspaceView>
  getActivityWorkspaceView(): Promise<ActivityWorkspaceView>
}

export interface ClientService {
  getClientDirectory(query?: BuildListQuery): Promise<ClientDirectoryView>
  getClientWorkspace(clientId: string): Promise<ClientWorkspaceView | null>
}

export interface PreconstructionService {
  getPreconstructionWorkspace(
    query?: BuildPreconstructionQuery,
  ): Promise<PreconstructionWorkspaceView>
}

export interface EstimateService {
  getEstimateWorkspace(query?: BuildEstimateQuery): Promise<EstimateWorkspaceView>
}

export interface PurchaseOrderService {
  getPurchaseOrderWorkspace(
    query?: BuildPurchaseOrderQuery,
  ): Promise<PurchaseOrderWorkspaceView>
}

export interface ProjectService {
  getProjectQueue(query?: BuildListQuery): Promise<BuildPaginatedResult<BuildProjectAggregate>>
  createProject(input: BuildCreateProjectInput): Promise<BuildProjectAggregate>
}

export interface FinanceService {
  getFinanceOverview(query?: BuildFinanceQuery): Promise<FinanceOverviewView>
}

export interface ProjectOutcomeService {
  getProjectOutcomeWorkspace(
    query?: BuildProjectOutcomeQuery,
  ): Promise<ProjectOutcomeWorkspaceView>
}

export interface LaborService {
  getCrewTimeWorkspace(query?: BuildLaborQuery): Promise<CrewTimeWorkspaceView>
}

export interface FieldCaptureService {
  getFieldCaptureWorkspace(
    query?: BuildFieldCaptureQuery,
  ): Promise<FieldCaptureWorkspaceView>
}

export interface RfiSubmittalService {
  getRfiSubmittalWorkspace(
    query?: BuildRfiSubmittalQuery,
  ): Promise<RfiSubmittalWorkspaceView>
}

export interface DocumentService {
  getDocumentHub(query?: BuildDocumentQuery): Promise<DocumentHubView>
}

export interface CommunicationService {
  getCommunicationWorkspace(
    query?: BuildCommunicationQuery,
  ): Promise<CommunicationWorkspaceView>
}

export interface ScheduleService {
  getScheduleWorkspace(query?: BuildScheduleQuery): Promise<ScheduleWorkspaceView>
}

export interface TaskService {
  getTaskWorkspace(): Promise<TaskWorkspaceView>
}

export interface DailyLogService {
  getDailyLogWorkspace(query?: BuildDailyLogQuery): Promise<DailyLogWorkspaceView>
}

export interface PermitService {
  getPermitWorkspace(query?: BuildPermitQuery): Promise<PermitWorkspaceView>
}

export interface ChangeOrderService {
  getChangeOrderWorkspace(query?: BuildChangeOrderQuery): Promise<ChangeOrderWorkspaceView>
}

export interface PunchService {
  getPunchWorkspace(query?: BuildPunchQuery): Promise<PunchWorkspaceView>
}

export interface CloseoutService {
  getCloseoutWorkspace(query?: BuildCloseoutQuery): Promise<CloseoutWorkspaceView>
}

export interface VendorService {
  getVendorWorkspace(query?: BuildVendorQuery): Promise<VendorWorkspaceView>
}

export interface OperationsService {
  getOperationsReadiness(): Promise<OperationsReadinessView>
}

/* ── Chat workspace ────────────────────────────────────────── */

export interface ChatThreadSummaryView {
  thread: BuildChatThreadRecord
  lastMessagePreview: string
  lastSenderName: string
  lastActivityDate: string
  participantCount: number
  unreadCount: number
}

export interface ChatWorkspaceView {
  threads: ChatThreadSummaryView[]
  messages: BuildChatMessageRecord[]
  activeThreadId: string | null
  summary: {
    totalThreads: number
    openThreads: number
    unreadThreads: number
    mentionCount: number
    pinnedCount: number
    resolvedCount: number
    archivedCount: number
  }
  focusLanes: Array<{
    id: BuildChatFocus
    label: string
    count: number
    detail: string
  }>
  threadTypeLanes: Array<{
    id: BuildChatThreadType | 'all'
    label: string
    count: number
  }>
  projectCoverage: Array<{
    projectId: string
    projectName: string
    threadCount: number
    unreadCount: number
  }>
}

export interface ChatService {
  getChatWorkspace(query?: BuildChatQuery): Promise<ChatWorkspaceView>
  getThreadMessages(threadId: string): Promise<BuildChatMessageRecord[]>
}

export interface BuildServices {
  workspace: WorkspaceService
  clients: ClientService
  preconstruction: PreconstructionService
  estimates: EstimateService
  purchaseOrders: PurchaseOrderService
  projects: ProjectService
  finance: FinanceService
  projectOutcomes: ProjectOutcomeService
  labor: LaborService
  fieldCapture: FieldCaptureService
  rfiSubmittals: RfiSubmittalService
  documents: DocumentService
  communications: CommunicationService
  schedule: ScheduleService
  tasks: TaskService
  dailyLogs: DailyLogService
  permits: PermitService
  changeOrders: ChangeOrderService
  punch: PunchService
  closeout: CloseoutService
  vendors: VendorService
  operations: OperationsService
  chat: ChatService
}
