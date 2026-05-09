export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

export interface QuickAction {
  id: string
  label: string
  detail: string
  route: string
  group: 'Capture' | 'Coordination' | 'Money' | 'Records'
  context: string
  tone: Tone
}

export type ProjectType =
  | 'Flip'
  | 'Remodel'
  | 'Handyman'
  | 'Spec Build'
  | 'Rental Turn'
  | 'Maintenance / Punch List'
  | 'Other'

export type ProjectFinancialMode =
  | 'Revenue Project'
  | 'Budget-Only Project'
  | 'Hybrid Project'

export interface ProjectAlert {
  label: string
  tone: Tone
}

export interface Phase {
  name: string
  status: string
  startDate: string
  targetDate: string
  completedDate?: string
  notes: string
  uploadCount: number
  taskCount: number
}

export interface ProjectTask {
  id: string
  title: string
  phase: string
  assignee: string
  dueDate: string
  completedDate?: string
  priority: 'Low' | 'Medium' | 'High'
  status: 'Open' | 'In Progress' | 'Blocked' | 'Done'
  dependency?: string
  blocked: boolean
}

export interface ScheduleItem {
  id: string
  title: string
  type: 'Milestone' | 'Inspection' | 'Delivery' | 'Sub Visit' | 'Deadline'
  date: string
  window: string
  status: string
  responsible: string
  notes: string
}

export interface Inspection {
  id: string
  inspectionType: string
  requestedDate: string
  scheduledDate: string
  result: string
  inspectorNotes: string
  corrections: string[]
  reinspectionDate?: string
  linkedUploads: string[]
}

export interface PermitRecord {
  id: string
  permitType: string
  permitNumber: string
  issuedBy: string
  submissionDate: string
  approvalDate?: string
  expirationDate: string
  status: string
  inspections: Inspection[]
}

export interface ChangeOrder {
  id: string
  requestedBy: string
  title: string
  description: string
  originalScopeReference: string
  addedCost: number
  creditAmount: number
  timeExtensionDays: number
  approvalStatus: string
  signedDoc: string
  invoiceImpact: string
}

export interface PunchItem {
  id: string
  title: string
  area: string
  responsibleTrade: string
  dueDate: string
  status: string
  priority: string
  notes: string
  photo: string
}

export interface DailyLog {
  id: string
  date: string
  weather: string
  crewOnSite: string
  hoursWorked: number
  workCompleted: string
  blockers: string
  inspectionActivity: string
  deliveries: string
  clientConversations: string
  safetyNote: string
  photos: number
  linkedPhase: string
  linkedTask: string
}

export interface DocumentRecord {
  id: string
  name: string
  category: string
  uploadedOn: string
  uploadedBy: string
  sourceType:
    | 'Project'
    | 'Phase'
    | 'Inspection'
    | 'Change Order'
    | 'Punch Item'
    | 'Selection'
    | 'Closeout'
    | 'Daily Log'
  sourceLabel: string
  projectLevelVisible: boolean
}

export interface BudgetCategory {
  label: string
  estimated: number
  committed: number
  actual: number
}

export interface SelectionItem {
  id: string
  category: string
  allowanceAmount: number
  selectedItem: string
  vendor: string
  actualCost: number
  leadTime: string
  installDate: string
  approvalStatus: string
  uploadedSpec: string
}

export interface WarrantyItem {
  id: string
  itemCovered: string
  vendor: string
  issueDate: string
  expirationDate: string
  notes: string
}

export interface CloseoutPackage {
  finalInvoice: string
  finalPhotos: string
  signedCompletion: string
  warrantyDocs: string
  manuals: string
  productRegistrations: string
  inspectionApprovals: string
  lienWaivers: string
  punchListComplete: string
  warrantyItems: WarrantyItem[]
}

export interface TeamContact {
  name: string
  role: string
  company: string
  phone: string
}

export interface ProjectAcquisitionProfile {
  closingDate?: string
  acquisitionFees?: number
  titleFees?: number
  attorneyFees?: number
  dueDiligenceCosts?: number
  lenderFees?: number
}

export interface ProjectRehabBudgetProfile {
  contingencyBudget?: number
  laborBudget?: number
  materialBudget?: number
  permitBudget?: number
  subcontractorBudget?: number
  designEngineeringBudget?: number
  utilitySetupBudget?: number
}

export interface ProjectCarryingCostProfile {
  loanInterestBudget?: number
  insuranceBudget?: number
  utilitiesBudget?: number
  taxesBudget?: number
  maintenanceBudget?: number
  stagingStorageBudget?: number
  actualTotal?: number
}

export interface ProjectDispositionProfile {
  targetSalePrice?: number
  actualSalePrice?: number
  realtorFees?: number
  attorneyFees?: number
  titleClosingFees?: number
  transferCosts?: number
  sellerConcessions?: number
  closingDate?: string
}

export interface ProjectOutcomeProfile {
  projectedNetOutcome?: number
  actualNetOutcome?: number
}

export interface ProjectFinance {
  projectBudget: number
  budgetTarget: number
  contractValue: number
  approvedChangeOrderValue: number
  pendingChangeOrderValue: number
  billedToDate: number
  receivedToDate: number
  outstandingReceivables: number
  estimatedCost: number
  actualCost: number
  committedCost: number
  remainingBudget: number
  totalInvested: number
  purchasePrice?: number
  holdingCostBudget?: number
  holdingCostActual?: number
  estimatedSalePrice?: number
  projectedNetProfit?: number
  projectedGrossProfit: number
  acquisition?: ProjectAcquisitionProfile
  rehabBudget?: ProjectRehabBudgetProfile
  carryingCosts?: ProjectCarryingCostProfile
  disposition?: ProjectDispositionProfile
  outcome?: ProjectOutcomeProfile
  categories: BudgetCategory[]
}

export interface ProjectRecord {
  id: string
  name: string
  clientId: string
  clientName: string
  address: string
  projectType: ProjectType
  projectTypeDetail: string
  financialMode: ProjectFinancialMode
  status: string
  currentPhase: string
  percentComplete: number
  budgetUsedPercent: number
  nextMilestone: string
  nextMilestoneDate: string
  nextInspection: string
  nextInspectionDate: string
  permitStatus: string
  health: 'Healthy' | 'Watch' | 'At Risk'
  alerts: ProjectAlert[]
  siteLead: string
  description: string
  propertySummary: string
  startDate: string
  targetCompletionDate: string
  phases: Phase[]
  tasks: ProjectTask[]
  finance: ProjectFinance
  schedule: ScheduleItem[]
  permits: PermitRecord[]
  changeOrders: ChangeOrder[]
  punchItems: PunchItem[]
  logs: DailyLog[]
  documents: DocumentRecord[]
  selections: SelectionItem[]
  closeout: CloseoutPackage
  team: TeamContact[]
  assignedVendorIds: string[]
  flipperMode?: {
    acquisitionCost: number
    rehabBudget: number
    carryingCost: number
    totalInvested: number
    resaleTarget: number
    projectedRoi: number
  }
}

export interface ClientRecord {
  id: string
  name: string
  type: string
  status: 'Active' | 'Watch' | 'Inactive'
  lifecycleStage: 'Active Build' | 'Repeat Client' | 'Investor Watch' | 'Closeout Follow-Up' | 'Inactive'
  relationshipOwner: string
  email: string
  phone: string
  billingContact: string
  preferredContactMethod: 'Email' | 'Phone' | 'Text'
  propertyList: string[]
  projectIds: string[]
  communicationNotes: string
  lastTouchDate: string
  lastTouchSummary: string
  nextFollowUpDate?: string
  inactiveReason?: string
  openApprovalCount: number
  recentActivity: string
  tags: string[]
  notes: Array<{
    id: string
    date: string
    title: string
    detail: string
    tone: Tone
  }>
  approvals: Array<{
    id: string
    title: string
    detail: string
    status: 'Pending' | 'Approved' | 'Needs Review'
    dueDate: string
    projectId?: string
  }>
  documents: Array<{
    id: string
    name: string
    category: string
    status: 'Current' | 'Pending Signature' | 'Draft'
    uploadedOn: string
    projectId?: string
  }>
  files: string[]
  changeOrderApprovals: string
  invoiceHistory: string
}

export interface VendorRecord {
  id: string
  company: string
  trade: string
  contact: string
  phone: string
  email: string
  insuranceLicenseDocs: string
  quoteAmount: number
  scheduledDate: string
  paymentStatus: string
  projectIds: string[]
  notes: string
  uploadedAgreements: string
}

export interface ActivityItem {
  id: string
  projectId: string
  projectName: string
  title: string
  detail: string
  date: string
  tone: Tone
}
