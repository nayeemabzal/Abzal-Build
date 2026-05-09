import type {
  ChangeOrder,
  ClientRecord,
  CloseoutPackage,
  DailyLog,
  DocumentRecord,
  PermitRecord,
  ProjectFinancialMode,
  ProjectFinance,
  ProjectRecord,
  ProjectTask,
  ProjectType,
  PunchItem,
  ScheduleItem,
  VendorRecord,
} from '../../data/types'

export type BuildProviderMode = 'mock' | 'supabase-draft'

export type BuildModuleKey =
  | 'dashboard'
  | 'projects'
  | 'estimates'
  | 'labor'
  | 'field-capture'
  | 'rfis-submittals'
  | 'schedule'
  | 'documents'
  | 'finance'
  | 'project-outcomes'
  | 'communications'
  | 'chat'
  | 'clients'
  | 'vendors'
  | 'tasks'
  | 'daily-logs'
  | 'permits'
  | 'change-orders'
  | 'punch'
  | 'closeout'
  | 'workspace'
  | 'team'
  | 'settings'
  | 'activity'
  | 'admin'

export interface DraftAuditStamp {
  createdAt: string
  updatedAt: string
  createdBy?: string | null
  updatedBy?: string | null
}

export interface BuildWorkspaceRecord extends DraftAuditStamp {
  id: string
  slug: string
  displayName: string
  legalName: string
  status: 'local-draft' | 'implementation' | 'ready-for-backend'
  trade: 'general-contractor'
  timezone: string
  currency: 'USD'
  activeProviderMode: BuildProviderMode
}

export type BuildPlanId = 'starter' | 'pro' | 'enterprise' | 'custom'

export type BuildBillingStatus = 'trialing' | 'active' | 'past-due' | 'managed'

export interface BuildBillingSnapshot extends DraftAuditStamp {
  id: string
  workspaceId: string
  activePlanId: BuildPlanId
  status: BuildBillingStatus
  interval: 'monthly' | 'annual'
  contactModel: 'self-serve' | 'managed'
  billableSeatCount: number
  seatAllowance: number
  storageUsedGb: number
  storageAllowanceGb: number
  nextInvoiceDate?: string
  trialEndsAt?: string
  selfServePlanChangeReady: boolean
  portalReady: boolean
  note: string
}

export interface BuildFeatureFlagRecord {
  id: string
  workspaceId: string
  moduleKey: BuildModuleKey
  enabled: boolean
  locked: boolean
  source: 'workspace-default' | 'plan-draft' | 'admin-draft'
  note: string
}

export interface WorkspaceDefaultsRecord {
  id: string
  workspaceId: string
  phaseTemplateSet: string
  budgetCategorySet: string[]
  estimateTemplateSet: string
  estimateMarkupProfileKeys: string[]
  estimateDefaultAssumptions: string[]
  estimateDefaultExclusions: string[]
  estimateProposalTermKeys: string[]
  estimateLaborRateDefaults: string[]
  estimateGroupingModes: Array<
    'phase'
    | 'division'
    | 'area'
    | 'budget-bucket'
  >
  documentCategorySet: string[]
  financePresetKeys: string[]
  schedulePresetKeys: string[]
  documentGovernanceKeys: string[]
  scheduleViews: string[]
  clientTags: string[]
  communicationPresetKeys: string[]
}

export type BuildAccessRole =
  | 'owner'
  | 'admin'
  | 'project-manager'
  | 'coordinator'
  | 'field-lead'
  | 'accounting'
  | 'viewer'

export interface BuildEmployeeRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  displayName: string
  email: string
  phone?: string
  role: BuildAccessRole
  laborClass?: string
  status: 'invited' | 'active' | 'inactive'
}

export interface BuildAccessPolicyRecord {
  id: string
  workspaceId: string
  role: BuildAccessRole
  moduleKey: BuildModuleKey
  accessLevel: 'none' | 'read' | 'write' | 'admin'
  note: string
}

export interface BuildUserAccountDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  employeeId?: string | null
  displayName: string
  email: string
  accountType: 'owner-admin' | 'office-admin' | 'project-user' | 'finance-user' | 'field-user' | 'viewer'
  role: BuildAccessRole
  status: 'active' | 'invited' | 'inactive'
  lastSeenAt?: string
  activityVisibilityReady: boolean
  featureScope: BuildModuleKey[]
}

export interface BuildFeatureOverrideDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  moduleKey: BuildModuleKey
  label: string
  state: 'workspace-default' | 'override-ready' | 'locked'
  audience: 'owner' | 'admin' | 'workspace'
  previewWindow?: string
  note: string
}

export interface BuildRouteAccessDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  route: string
  moduleKey: BuildModuleKey
  label: string
  minimumRole: BuildAccessRole
  state: 'visible' | 'guard-ready' | 'locked'
  note: string
}

export interface BuildActivityEventRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  eventDate: string
  actorId?: string | null
  actorName: string
  actorRole: BuildAccessRole
  moduleKey: BuildModuleKey
  category: 'workspace' | 'access' | 'activity' | 'finance' | 'documents' | 'projects'
  targetLabel: string
  summary: string
  detail: string
  severity: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  visibility: 'workspace' | 'admin'
}

export type BuildCommunicationCategory =
  | 'owner-update'
  | 'approval-request'
  | 'billing-follow-up'
  | 'schedule-notice'
  | 'closeout-packet'
  | 'internal-handoff'

export type BuildCommunicationAudience =
  | 'homeowner'
  | 'investor'
  | 'owner-builder'
  | 'commercial-owner'
  | 'internal-team'

export type BuildCommunicationChannel = 'email' | 'sms' | 'portal-packet'

export type BuildCommunicationStatus =
  | 'draft'
  | 'ready'
  | 'pending-approval'
  | 'scheduled'
  | 'sent'
  | 'watch'
  | 'locked'

export interface BuildCommunicationTemplateDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  key: string
  title: string
  category: BuildCommunicationCategory
  audience: BuildCommunicationAudience
  channel: BuildCommunicationChannel
  status: 'ready' | 'watch' | 'locked'
  cadenceLabel: string
  bodyPreview: string
  placeholderKeys: string[]
  linkedModules: BuildModuleKey[]
  lastUsedAt?: string
  note: string
  lockedReason?: string
}

export interface BuildCommunicationWorkflowDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  templateId: string
  title: string
  category: BuildCommunicationCategory
  audience: BuildCommunicationAudience
  channel: BuildCommunicationChannel
  status: BuildCommunicationStatus
  projectId?: string
  projectName?: string
  clientId?: string
  clientName?: string
  ownerName: string
  responsibleUserId?: string
  responsibleUserName: string
  linkedRecordType:
    | 'project'
    | 'client'
    | 'invoice'
    | 'permit'
    | 'change-order'
    | 'closeout'
  linkedRecordId: string
  linkedRecordLabel: string
  dueDate?: string
  scheduledFor?: string
  lastSentAt?: string
  recipientCount: number
  linkedDocumentCount: number
  pendingApprovalCount: number
  packetReady: boolean
  note: string
}

export interface BuildClientAggregate extends ClientRecord {
  workspaceId: string
  archiveStatus: 'active' | 'inactive' | 'archived'
  relationshipOwnerId?: string | null
}

export interface BuildProjectAggregate extends ProjectRecord {
  workspaceId: string
  projectNumber: string
  ownerType: 'homeowner' | 'investor' | 'owner-builder' | 'commercial-owner'
  clientPhone?: string
  clientEmail?: string
  clientPreferredContactMethod?: ClientRecord['preferredContactMethod']
  invoiceCount: number
  latestInvoiceNumber?: string | null
  latestInvoiceStatus?: BuildInvoiceStatus | null
}

export interface BuildCreateProjectInput {
  name: string
  clientName: string
  clientPhone?: string
  clientEmail?: string
  address: string
  projectType: ProjectType
  financialMode: ProjectFinancialMode
  scopeSummary?: string
  expectedRevenue?: number
  depositTarget?: number
  projectBudget?: number
  purchasePrice?: number
  estimatedSalePrice?: number
  holdingCostBudget?: number
  contingencyTarget?: number
  targetStartDate?: string
  expectedDurationDays?: number
}

export type BuildPreconstructionStage =
  | 'inquiry'
  | 'site-visit'
  | 'estimating'
  | 'proposal-sent'
  | 'approval-watch'
  | 'ready-to-convert'
  | 'converted'

export type BuildPreconstructionLeadSource =
  | 'referral'
  | 'repeat-client'
  | 'web-inquiry'
  | 'investor-network'
  | 'realtor'
  | 'yard-sign'

export type BuildPreconstructionProposalStatus =
  | 'not-started'
  | 'drafting'
  | 'sent'
  | 'approved'
  | 'needs-revision'

export type BuildPreconstructionDepositStatus =
  | 'not-requested'
  | 'request-sent'
  | 'approved'

export type BuildEstimateStatus =
  | 'draft'
  | 'internal_review'
  | 'sent'
  | 'approved'
  | 'superseded'

export type BuildEstimateStage =
  | 'planning'
  | 'pricing'
  | 'proposal'
  | 'budget_baseline'
  | 'actuals_ready'

export type BuildEstimateMode = 'quick' | 'detailed'

export type BuildEstimateGroupingMode =
  | 'phase'
  | 'division'
  | 'area'
  | 'budget-bucket'

export type BuildEstimateLineItemType =
  | 'standard'
  | 'allowance'
  | 'alternate'
  | 'contingency'
  | 'permit-fee'

export type BuildEstimateMarkupType = 'percentage' | 'fixed' | 'profile'

export type BuildEstimateMarkupAppliesTo =
  | 'estimate'
  | 'vendor-quote'
  | 'group'
  | 'line-item'

export type BuildEstimateRollupBehavior =
  | 'line-detail'
  | 'rolled-up'
  | 'summary-only'

export type BuildEstimateCustomerOutputMode =
  | 'customer-proposal'
  | 'internal-budget'

export type BuildVendorQuoteDocumentType =
  | 'Quote'
  | 'Invoice'
  | 'Receipt'
  | 'Packing Slip'
  | 'Unknown'

export interface BuildEstimateTotalsSnapshot {
  internalCostTotal: number
  sellTotal: number
  grossProfit: number
  grossMargin: number
  laborTotal: number
  materialTotal: number
  equipmentTotal: number
  subcontractTotal: number
  otherTotal: number
  allowanceTotal: number
  alternateTotal: number
}

export interface BuildEstimateAssumptionRecord extends DraftAuditStamp {
  id: string
  estimateVersionId: string
  text: string
  customerVisible: boolean
  sortOrder: number
}

export interface BuildEstimateExclusionRecord extends DraftAuditStamp {
  id: string
  estimateVersionId: string
  text: string
  customerVisible: boolean
  sortOrder: number
}

export interface BuildEstimateAllowanceRecord extends DraftAuditStamp {
  id: string
  estimateVersionId: string
  label: string
  amount: number
  description: string
  customerVisible: boolean
}

export interface BuildEstimateAlternateRecord extends DraftAuditStamp {
  id: string
  estimateVersionId: string
  label: string
  amount: number
  description: string
  acceptedState: 'not-selected' | 'included' | 'selected'
  customerVisible: boolean
}

export interface BuildMarkupProfileRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  name: string
  markupType: BuildEstimateMarkupType
  markupValue: number
  appliesTo: BuildEstimateMarkupAppliesTo
  defaultForEstimates: boolean
  defaultForQuotes: boolean
}

export interface BuildVendorQuoteLineRecord extends DraftAuditStamp {
  id: string
  vendorQuoteId: string
  itemCode?: string
  description: string
  quantity: number
  unit: string
  unitCost: number
  extendedCost: number
  category?: string
  location?: string
  notes: string
}

export interface BuildVendorQuoteRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId?: string | null
  projectName?: string | null
  vendorId?: string | null
  vendorName: string
  documentType: BuildVendorQuoteDocumentType
  quoteNumber: string
  quoteDate: string
  expirationDate?: string
  subtotal: number
  tax: number
  total: number
  lineItemCount: number
  sourceFile: string
  extractedLineItemsJson: string
  notes: string
  linkedEstimateId?: string | null
  linkedEstimateVersionId?: string | null
  convertedToExpenseAt?: string | null
  linkedExpenseId?: string | null
  lines: BuildVendorQuoteLineRecord[]
}

export interface BuildEstimateLineItemRecord extends DraftAuditStamp {
  id: string
  estimateScopeGroupId: string
  itemType: BuildEstimateLineItemType
  code?: string
  name: string
  description: string
  quantity: number
  unit: string
  laborHours?: number | null
  laborRate?: number | null
  laborCost: number
  materialCost: number
  equipmentCost: number
  subcontractCost: number
  otherCost: number
  markupType: BuildEstimateMarkupType
  markupValue: number
  markupProfileId?: string | null
  internalTotal: number
  customerTotal: number
  sellValue: number
  customerVisible: boolean
  optionalFlag: boolean
  alternateFlag: boolean
  sortOrder: number
  notes: string
  vendorQuoteId?: string | null
  vendorQuoteLineId?: string | null
}

export interface BuildEstimateScopeGroupRecord extends DraftAuditStamp {
  id: string
  estimateVersionId: string
  name: string
  category: string
  groupingMode: BuildEstimateGroupingMode
  sortOrder: number
  internalNotes: string
  customerVisible: boolean
  rollupBehavior: BuildEstimateRollupBehavior
  lineItems: BuildEstimateLineItemRecord[]
}

export interface BuildEstimateVersionRecord extends DraftAuditStamp {
  id: string
  estimateId: string
  versionNumber: number
  name: string
  status: BuildEstimateStatus
  pricingDate: string
  notes: string
  customerNotes: string
  exclusions: BuildEstimateExclusionRecord[]
  assumptions: BuildEstimateAssumptionRecord[]
  internalOnlyNotes: string
  totalsSnapshot: BuildEstimateTotalsSnapshot
  isActiveVersion: boolean
  scopeGroups: BuildEstimateScopeGroupRecord[]
  allowances: BuildEstimateAllowanceRecord[]
  alternates: BuildEstimateAlternateRecord[]
}

export interface BuildEstimateTemplateRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  name: string
  category: string
  productSurface: 'build'
  reusableLinesJson: string
  reusableGroupJson: string
  defaultPricingBehavior: string
  activeFlag: boolean
}

export interface BuildEstimateRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId?: string | null
  projectName?: string | null
  clientId?: string | null
  clientName?: string | null
  linkedPreconstructionId?: string | null
  estimateNumber: string
  title: string
  status: BuildEstimateStatus
  estimateStage: BuildEstimateStage
  selectedVersionId: string
  estimator: string
  pricingDate: string
  projectType: ProjectType
  financialMode: ProjectFinancialMode
  estimateMode: BuildEstimateMode
  groupingMode: BuildEstimateGroupingMode
  ownerType: BuildPreconstructionRecord['ownerType']
  proposalOutputMode: BuildEstimateCustomerOutputMode
  sourceType: 'project' | 'preconstruction' | 'standalone'
  templateIds: string[]
  vendorQuoteIds: string[]
  versions: BuildEstimateVersionRecord[]
}

export interface BuildPreconstructionScopeLineDraft {
  id: string
  label: string
  costType: BuildExpenseCostType
  estimated: number
  allowanceValue?: number
  note: string
}

export interface BuildPreconstructionMilestoneSeedDraft {
  id: string
  label: string
  targetDate: string
  ownerLabel: string
  routeHint:
    | 'overview'
    | 'client'
    | 'scope'
    | 'schedule'
    | 'finance'
    | 'documents'
}

export interface BuildPreconstructionRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  clientId?: string | null
  clientName: string
  title: string
  ownerType: 'homeowner' | 'investor' | 'owner-builder' | 'commercial-owner'
  leadSource: BuildPreconstructionLeadSource
  jobAddress: string
  projectType: ProjectType
  projectTypeDetail: string
  financialMode: ProjectFinancialMode
  stage: BuildPreconstructionStage
  relationshipOwner: string
  estimator: string
  scopeSummary: string
  nextAction: string
  nextActionDate: string
  siteVisitDate?: string
  targetStartDate?: string
  expectedContractValue: number
  projectBudgetTarget: number
  expectedGrossProfit: number
  expectedDurationDays: number
  depositTarget: number
  purchasePrice?: number
  acquisitionFeesTarget?: number
  titleFeesTarget?: number
  attorneyFeesTarget?: number
  dueDiligenceTarget?: number
  lenderFeesTarget?: number
  holdingCostBudget?: number
  monthlyCarryingTarget?: number
  contingencyTarget?: number
  designEngineeringTarget?: number
  utilitySetupTarget?: number
  estimatedSalePrice?: number
  projectedDispositionCost?: number
  projectedProfitTarget?: number
  depositStatus: BuildPreconstructionDepositStatus
  proposalStatus: BuildPreconstructionProposalStatus
  packetStatus: 'not-started' | 'drafting' | 'ready' | 'sent' | 'signed'
  phaseTemplateSet: string
  budgetCategorySet: string[]
  linkedDocumentLabels: string[]
  riskNotes: string[]
  scopeLines: BuildPreconstructionScopeLineDraft[]
  milestoneSeeds: BuildPreconstructionMilestoneSeedDraft[]
  linkedProjectId?: string | null
  linkedProjectName?: string | null
}

export interface BuildFinanceAggregate extends DraftAuditStamp {
  workspaceId: string
  projectId: string
  projectName: string
  clientName: string
  clientId: string
  snapshot: ProjectFinance
  pendingInvoiceCount: number
  lastCollectionNote: string
}

export type BuildInvoiceStatus =
  | 'draft'
  | 'sent'
  | 'partially-paid'
  | 'paid'
  | 'overdue'
  | 'voided'

export type BuildExpenseCostType =
  | 'labor'
  | 'materials'
  | 'subcontractor'
  | 'permits-fees'
  | 'allowance'
  | 'equipment'
  | 'misc'

export interface BuildInvoiceRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  invoiceNumber: string
  title: string
  issueDate: string
  dueDate: string
  status: BuildInvoiceStatus
  amount: number
  paidAmount: number
  retentionHeld: number
  source: 'progress' | 'change-order' | 'allowance' | 'closeout'
  deliveryStatus?: 'unsent' | 'sent' | null
  printReady: boolean
  note: string
}

export interface BuildPaymentRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  invoiceId?: string | null
  receivedDate: string
  amount: number
  method: 'ACH' | 'Check' | 'Wire' | 'Card'
  status: 'pending' | 'cleared' | 'deposited'
  reference: string
  note: string
}

export interface BuildExpenseRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  category: string
  costType: BuildExpenseCostType
  vendorOrPayee: string
  incurredDate: string
  amount: number
  status: 'draft' | 'committed' | 'posted'
  source: 'timesheet' | 'vendor-bill' | 'card' | 'reimbursement' | 'allowance'
  printReady: boolean
  note: string
}

export type BuildLaborEntrySource = 'manual' | 'daily-log' | 'crew-sheet'

export type BuildLaborCostStatus = 'costed' | 'watch' | 'missing-rate'

export type BuildLaborBudgetStatus = 'healthy' | 'watch' | 'over'

export type BuildLaborType = 'field' | 'management' | 'office'

export interface BuildLaborTimeEntryRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  employeeId: string
  employeeName: string
  employeeRole: BuildAccessRole
  laborClass: string
  laborType: BuildLaborType
  workDate: string
  phase: string
  hours: number
  regularHours: number
  overtimeHours: number
  hourlyCostRate: number
  laborCost: number
  costStatus: BuildLaborCostStatus
  budgetStatus: BuildLaborBudgetStatus
  entrySource: BuildLaborEntrySource
  linkedLogId?: string | null
  linkedTaskId?: string | null
  note: string
}

export type BuildFieldCaptureType =
  | 'progress-photos'
  | 'inspection-proof'
  | 'delivery-proof'
  | 'punch-proof'
  | 'walkthrough'

export type BuildFieldCaptureStatus =
  | 'ready-offline'
  | 'captured-offline'
  | 'markup-watch'
  | 'sync-watch'
  | 'synced-local'

export type BuildFieldMarkupStatus =
  | 'not-started'
  | 'in-progress'
  | 'ready'
  | 'needs-review'

export interface BuildFieldCaptureRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  captureType: BuildFieldCaptureType
  phase: string
  title: string
  status: BuildFieldCaptureStatus
  markupStatus: BuildFieldMarkupStatus
  deviceLabel: string
  capturedBy: string
  captureDate: string
  syncTargetDate?: string
  linkedLogId?: string | null
  linkedPunchId?: string | null
  linkedPermitId?: string | null
  linkedDocumentIds: string[]
  photoCount: number
  markupCount: number
  noteCount: number
  documentCoverageCount: number
  offlineReady: boolean
  syncBlocked: boolean
  nextAction: string
  nextActionDate: string
  note: string
}

export type BuildRfiSubmittalKind = 'rfi' | 'submittal'

export type BuildRfiSubmittalStatus =
  | 'draft'
  | 'submitted'
  | 'awaiting-response'
  | 'returned-with-comments'
  | 'approved'
  | 'closed'

export type BuildRfiSubmittalPriority = 'standard' | 'urgent' | 'critical'

export type BuildRfiSubmittalImpact = 'none' | 'watch' | 'approved'

export type BuildRfiSubmittalPacketStatus = 'ready' | 'watch' | 'missing-docs'

export interface BuildRfiSubmittalRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  kind: BuildRfiSubmittalKind
  itemNumber: string
  title: string
  phase: string
  specSection?: string
  status: BuildRfiSubmittalStatus
  priority: BuildRfiSubmittalPriority
  requestedBy: string
  responsibleOwner: string
  vendorId?: string | null
  vendorName?: string | null
  linkedChangeOrderTitle?: string | null
  submittedDate: string
  targetResponseDate?: string
  responseDate?: string
  costImpact: BuildRfiSubmittalImpact
  scheduleImpact: BuildRfiSubmittalImpact
  packetStatus: BuildRfiSubmittalPacketStatus
  questionSummary: string
  responseSummary?: string
  linkedDocumentLabels: string[]
  linkedCommunicationTitle?: string | null
  nextAction: string
  nextActionDate: string
  note: string
}

export type BuildPurchaseOrderStatus =
  | 'draft'
  | 'approval-watch'
  | 'ready-to-issue'
  | 'issued'
  | 'partially-received'
  | 'received'
  | 'closed'

export type BuildPurchaseOrderSource =
  | 'buyout'
  | 'allowance'
  | 'change-order'
  | 'field-order'

export type BuildPurchaseOrderInvoiceStatus =
  | 'not-started'
  | 'waiting-vendor'
  | 'ready'
  | 'posted'

export type BuildPurchaseOrderDeliveryStatus =
  | 'not-scheduled'
  | 'scheduled'
  | 'in-transit'
  | 'partial'
  | 'received'
  | 'delayed'

export type BuildPurchaseOrderPacketStatus = 'drafting' | 'ready' | 'missing-docs'

export type BuildPurchaseOrderWaiverStatus = 'not-required' | 'needed' | 'received'

export interface BuildPurchaseOrderLineDraft {
  id: string
  label: string
  budgetCategory: string
  costType: BuildExpenseCostType
  quantity: number
  unit: string
  amount: number
  note: string
}

export interface BuildPurchaseOrderRecord extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  vendorId: string
  vendorName: string
  vendorKind: 'vendor' | 'subcontractor'
  phase: string
  title: string
  poNumber: string
  status: BuildPurchaseOrderStatus
  source: BuildPurchaseOrderSource
  costType: BuildExpenseCostType
  budgetCategory: string
  buyer: string
  approvalOwner: string
  nextAction: string
  nextActionDate: string
  issueDate?: string
  targetDeliveryDate?: string
  amount: number
  receivedValue: number
  billedValue: number
  invoiceStatus: BuildPurchaseOrderInvoiceStatus
  deliveryStatus: BuildPurchaseOrderDeliveryStatus
  packetStatus: BuildPurchaseOrderPacketStatus
  lienWaiverStatus: BuildPurchaseOrderWaiverStatus
  linkedDocumentLabels: string[]
  riskNotes: string[]
  linkedChangeOrderTitle?: string | null
  lineItems: BuildPurchaseOrderLineDraft[]
}

export interface BuildCollectionFollowUpDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  invoiceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  followUpOwner: string
  channel: 'email' | 'call' | 'text' | 'meeting'
  status: 'queued' | 'waiting-client' | 'escalated' | 'resolved'
  nextActionDate: string
  lastTouchDate: string
  packetReady: boolean
  auditReady: boolean
  note: string
}

export interface BuildFinanceReportDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  title: string
  detail: string
  audience: 'owner' | 'executive' | 'project-team' | 'finance'
  cadence: 'weekly' | 'monthly' | 'milestone' | 'ad-hoc'
  status: 'ready' | 'draft' | 'locked'
  printReady: boolean
  exportReady: boolean
  auditReady: boolean
  linkedProjectIds: string[]
  sections: string[]
}

export type BuildDocumentSourceType = DocumentRecord['sourceType'] | 'Client'

export type BuildDocumentFileType = 'pdf' | 'image' | 'spreadsheet' | 'document' | 'other'

export type BuildDocumentCriticality = 'critical' | 'important' | 'reference'

export type BuildDocumentReadiness =
  | 'ready'
  | 'watch'
  | 'missing-signature'
  | 'missing-companion'

export interface BuildDocumentLinkDraft {
  id: string
  type: 'record-origin' | 'project-hub' | 'client-workspace'
  linkedRecordType:
    | 'client'
    | 'project'
    | 'phase'
    | 'inspection'
    | 'change-order'
    | 'punch-item'
    | 'selection'
    | 'closeout'
    | 'daily-log'
  label: string
  note: string
}

export interface BuildDocumentAggregate extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId?: string
  projectName?: string
  clientId?: string
  clientName?: string
  name: string
  category: string
  sourceType: BuildDocumentSourceType
  sourceLabel: string
  sourceRecordId: string
  uploadedOn: string
  uploadedBy: string
  projectLevelVisible: boolean
  attachmentStatus: 'draft' | 'ready' | 'archived'
  bucketKey: 'client-files' | 'project-files' | 'field-photos' | 'closeout-files'
  visibilityDraft: 'private' | 'workspace' | 'owner-share'
  storagePathDraft: string
  fileType: BuildDocumentFileType
  criticality: BuildDocumentCriticality
  readiness: BuildDocumentReadiness
  isSigned: boolean
  isPhoto: boolean
  isFinanceSensitive: boolean
  isPermitDocument: boolean
  linkedRecords: BuildDocumentLinkDraft[]
}

export type BuildScheduleEventType = ScheduleItem['type']

export type BuildScheduleEventSource =
  | 'project-schedule'
  | 'inspection'
  | 'vendor-assignment'

export interface BuildScheduleEventDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  title: string
  eventType: BuildScheduleEventType
  eventDate: string
  window: string
  status: string
  responsible: string
  source: BuildScheduleEventSource
  linkedRecordType:
    | 'schedule-item'
    | 'inspection'
    | 'vendor-assignment'
    | 'delivery'
    | 'task'
    | 'selection'
    | 'closeout'
  linkedRecordId: string
  linkedRecordLabel: string
  note: string
}

export interface BuildTaskAggregate extends ProjectTask {
  workspaceId: string
  projectId: string
  projectName: string
}

export type BuildVendorComplianceStatus = 'current' | 'expiring-soon' | 'missing'

export type BuildVendorAgreementStatus = 'signed' | 'watch' | 'missing'

export type BuildVendorPaymentWatchStatus = 'clear' | 'watch' | 'hold'

export type BuildVendorEngagementStatus = 'active' | 'watch' | 'inactive'

export interface BuildVendorAssignmentDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  vendorId: string
  vendorName: string
  vendorKind: 'vendor' | 'subcontractor'
  projectId: string
  projectName: string
  phase: string
  scheduledDate: string
  window: string
  status: 'scheduled' | 'onsite' | 'needs-confirmation' | 'complete'
  coordinationOwner: string
  linkedRecordType:
    | 'schedule'
    | 'task'
    | 'permit'
    | 'inspection'
    | 'selection'
    | 'delivery'
    | 'closeout'
  linkedRecordLabel: string
  nextAction: string
  note: string
}

export interface BuildVendorDocumentDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  vendorId: string
  vendorName: string
  category: 'coi' | 'license' | 'signed-agreement' | 'w9' | 'safety' | 'waiver' | 'invoice'
  label: string
  status: 'current' | 'expiring-soon' | 'missing' | 'ready'
  bucketKey: 'vendor-files' | 'project-files'
  visibilityDraft: 'private' | 'workspace'
  storagePathDraft: string
  linkedProjectId?: string
  linkedProjectName?: string
  expiresOn?: string
  note: string
}

export interface BuildVendorAggregate extends VendorRecord {
  workspaceId: string
  vendorKind: 'vendor' | 'subcontractor'
  engagementStatus: BuildVendorEngagementStatus
  complianceStatus: BuildVendorComplianceStatus
  agreementStatus: BuildVendorAgreementStatus
  paymentWatchStatus: BuildVendorPaymentWatchStatus
  packetReady: boolean
  preferredPartner: boolean
  currentBalance: number
  insuranceExpiresOn?: string
  agreementUpdatedOn?: string
  lastActivityDate: string
  lastActivityDetail: string
  coordinationOwner: string
}

export interface BuildDailyLogAggregate extends DailyLog {
  workspaceId: string
  projectId: string
  projectName: string
}

export type BuildDailyLogFocus =
  | 'all'
  | 'this-week'
  | 'blockers'
  | 'deliveries'
  | 'inspections'
  | 'owner-follow-up'
  | 'photo-watch'

export type BuildPermitFocus =
  | 'all'
  | 'scheduled'
  | 'corrections'
  | 'expiring'
  | 'final-approval'
  | 'document-watch'

export type BuildScheduleFocus =
  | 'all'
  | 'inspections'
  | 'deliveries'
  | 'milestones'
  | 'subs'
  | 'deadlines'
  | 'conflicts'
  | 'overdue'

export type BuildChangeOrderFocus =
  | 'all'
  | 'awaiting-approval'
  | 'approved'
  | 'time-impact'
  | 'cost-watch'
  | 'packet-watch'

export type BuildPunchFocus =
  | 'all'
  | 'open'
  | 'scheduled'
  | 'needs-review'
  | 'overdue'
  | 'photo-watch'
  | 'closeout-ready'

export type BuildCloseoutFocus =
  | 'all'
  | 'turnover-ready'
  | 'signoff-pending'
  | 'invoice-watch'
  | 'inspection-watch'
  | 'punch-watch'
  | 'warranty-watch'
  | 'owner-share'

export interface BuildPermitAggregate extends PermitRecord {
  workspaceId: string
  projectId: string
  projectName: string
}

export interface BuildChangeOrderAggregate extends ChangeOrder {
  workspaceId: string
  projectId: string
  projectName: string
}

export interface BuildPunchAggregate extends PunchItem {
  workspaceId: string
  projectId: string
  projectName: string
}

export interface BuildWarrantyIssueDraft extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  itemCovered: string
  severity: 'low' | 'medium' | 'high'
  status: 'open' | 'scheduled' | 'monitoring' | 'resolved'
  source: 'owner-walkthrough' | 'post-closeout' | 'resale-prep' | 'trade-callback'
  owner: string
  reportedDate: string
  targetResolutionDate?: string
  linkedWarrantyItemId?: string
  linkedDocumentId?: string
  note: string
}

export interface BuildCloseoutAggregate extends DraftAuditStamp {
  id: string
  workspaceId: string
  projectId: string
  projectName: string
  clientId: string
  clientName: string
  snapshot: CloseoutPackage
  warrantyIssues: BuildWarrantyIssueDraft[]
}

export interface BuildStorageBucketDraft {
  key: 'client-files' | 'project-files' | 'field-photos' | 'closeout-files' | 'vendor-files'
  visibility: 'private' | 'workspace' | 'owner-share'
  pathPattern: string
  linkedModules: BuildModuleKey[]
  note: string
}

export interface BuildListQuery {
  search?: string
  statuses?: string[]
  clientId?: string
  projectId?: string
  limit?: number
}

export type BuildPreconstructionFocus =
  | 'all'
  | 'inquiry'
  | 'estimating'
  | 'proposal'
  | 'approval-watch'
  | 'ready-to-convert'
  | 'converted'
  | 'investor'
  | 'owner-builder'

export interface BuildPreconstructionQuery extends BuildListQuery {
  focus?: BuildPreconstructionFocus
  ownerType?: BuildPreconstructionRecord['ownerType'] | 'all'
}

export type BuildEstimateFocus =
  | 'all'
  | 'quick'
  | 'detailed'
  | 'phase'
  | 'division'
  | 'area'
  | 'budget-bucket'
  | 'proposal-ready'
  | 'internal-budget'
  | 'approved'
  | 'quote-linked'

export interface BuildEstimateQuery extends BuildListQuery {
  focus?: BuildEstimateFocus
  groupingMode?: BuildEstimateGroupingMode | 'all'
  estimateMode?: BuildEstimateMode | 'all'
  status?: BuildEstimateStatus | 'all'
  customerOutputMode?: BuildEstimateCustomerOutputMode | 'all'
}

export type BuildCommunicationFocus =
  | 'all'
  | 'owner-updates'
  | 'approvals'
  | 'billing'
  | 'schedule'
  | 'closeout'
  | 'internal'
  | 'watch'

export interface BuildCommunicationQuery extends BuildListQuery {
  focus?: BuildCommunicationFocus
}

export interface BuildDailyLogQuery extends BuildListQuery {
  focus?: BuildDailyLogFocus
  phase?: string
}

export interface BuildScheduleQuery extends BuildListQuery {
  focus?: BuildScheduleFocus
}

export interface BuildPermitQuery extends BuildListQuery {
  focus?: BuildPermitFocus
}

export interface BuildChangeOrderQuery extends BuildListQuery {
  focus?: BuildChangeOrderFocus
}

export interface BuildPunchQuery extends BuildListQuery {
  focus?: BuildPunchFocus
  area?: string
  responsibleTrade?: string
}

export interface BuildCloseoutQuery extends BuildListQuery {
  focus?: BuildCloseoutFocus
}

export interface BuildFinanceQuery extends BuildListQuery {
  scope?: 'all' | 'active' | 'closeout'
  focus?:
    | 'all'
    | 'collections'
    | 'budget-watch'
    | 'pending-invoices'
    | 'profit-watch'
    | 'recent-expenses'
}

export type BuildProjectOutcomeFocus =
  | 'all'
  | 'budget-only'
  | 'hybrid'
  | 'ready-for-sale'
  | 'sale-watch'
  | 'closeout'
  | 'recorded'

export interface BuildProjectOutcomeQuery extends BuildListQuery {
  focus?: BuildProjectOutcomeFocus
}

export type BuildLaborFocus =
  | 'all'
  | 'this-week'
  | 'overtime'
  | 'uncosted'
  | 'field-crew'
  | 'project-managers'
  | 'budget-watch'

export interface BuildLaborQuery extends BuildListQuery {
  focus?: BuildLaborFocus
  employeeId?: string
  laborClass?: string
}

export type BuildFieldCaptureFocus =
  | 'all'
  | 'ready-offline'
  | 'markup-watch'
  | 'sync-watch'
  | 'inspection-proof'
  | 'delivery-proof'
  | 'punch-proof'
  | 'walkthrough'

export interface BuildFieldCaptureQuery extends BuildListQuery {
  focus?: BuildFieldCaptureFocus
  captureType?: BuildFieldCaptureType | 'all'
}

export type BuildRfiSubmittalFocus =
  | 'all'
  | 'rfis'
  | 'submittals'
  | 'awaiting-response'
  | 'returned'
  | 'approval-watch'
  | 'cost-impact'
  | 'closed'

export interface BuildRfiSubmittalQuery extends BuildListQuery {
  focus?: BuildRfiSubmittalFocus
  kind?: BuildRfiSubmittalKind | 'all'
  vendorId?: string
}

export type BuildPurchaseOrderFocus =
  | 'all'
  | 'draft'
  | 'approval-watch'
  | 'ready-to-issue'
  | 'delivery-watch'
  | 'invoice-watch'
  | 'materials'
  | 'subcontractors'
  | 'received'

export interface BuildPurchaseOrderQuery extends BuildListQuery {
  focus?: BuildPurchaseOrderFocus
  vendorId?: string
  vendorKind?: 'all' | 'vendor' | 'subcontractor'
}

export type BuildDocumentFocus =
  | 'all'
  | 'critical'
  | 'permits'
  | 'cost-docs'
  | 'signed'
  | 'photos'
  | 'missing'

export interface BuildDocumentQuery extends BuildListQuery {
  category?: string
  focus?: BuildDocumentFocus
  fileType?: BuildDocumentFileType | 'all'
}

export type BuildVendorFocus =
  | 'all'
  | 'subcontractors'
  | 'suppliers'
  | 'compliance-watch'
  | 'payment-watch'
  | 'scheduled-this-week'
  | 'preferred'
  | 'inactive'

export interface BuildVendorQuery extends BuildListQuery {
  vendorId?: string
  focus?: BuildVendorFocus
  partnerKind?: 'all' | 'vendor' | 'subcontractor'
  trade?: string
}

export interface BuildPaginatedResult<T> {
  items: T[]
  total: number
  nextCursor?: string | null
}

/* ── Chat module types ─────────────────────────────────────── */

export type BuildChatThreadType =
  | 'general'
  | 'rfi'
  | 'change-order'
  | 'schedule'
  | 'billing'
  | 'punch'
  | 'closeout'
  | 'safety'

export type BuildChatThreadStatus = 'open' | 'resolved' | 'archived'

export type BuildChatMessageStatus = 'sent' | 'delivered' | 'read'

export interface BuildChatParticipant {
  userId: string
  displayName: string
  role: 'owner' | 'gc-admin' | 'project-manager' | 'field-lead' | 'subcontractor' | 'client' | 'viewer'
  avatarUrl?: string | null
}

export interface BuildChatMention {
  userId: string
  displayName: string
  offset: number
  length: number
}

export interface BuildChatAttachment {
  id: string
  fileName: string
  fileType: string
  fileSizeBytes: number
  url: string
}

export interface BuildChatMessageRecord extends DraftAuditStamp {
  id: string
  threadId: string
  projectId: string
  sender: BuildChatParticipant
  body: string
  mentions: BuildChatMention[]
  attachments: BuildChatAttachment[]
  status: BuildChatMessageStatus
  editedAt?: string | null
  deletedAt?: string | null
}

export interface BuildChatThreadRecord extends DraftAuditStamp {
  id: string
  projectId: string
  projectName: string
  title: string
  threadType: BuildChatThreadType
  status: BuildChatThreadStatus
  participants: BuildChatParticipant[]
  lastMessage?: BuildChatMessageRecord | null
  unreadCount: number
  pinnedAt?: string | null
  linkedRecordId?: string | null
  linkedRecordType?: string | null
}

export type BuildChatFocus =
  | 'all'
  | 'unread'
  | 'mentions'
  | 'pinned'
  | 'resolved'
  | 'archived'

export interface BuildChatQuery extends BuildListQuery {
  focus?: BuildChatFocus
  threadType?: BuildChatThreadType | 'all'
  threadStatus?: BuildChatThreadStatus | 'all'
}
