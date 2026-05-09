import type {
  BuildAccessPolicyRecord,
  BuildActivityEventRecord,
  BuildBillingSnapshot,
  BuildChangeOrderAggregate,
  BuildClientAggregate,
  BuildEstimateQuery,
  BuildEstimateRecord,
  BuildEstimateTemplateRecord,
  BuildPreconstructionQuery,
  BuildPreconstructionRecord,
  BuildMarkupProfileRecord,
  BuildCommunicationQuery,
  BuildCommunicationTemplateDraft,
  BuildCommunicationWorkflowDraft,
  BuildCloseoutQuery,
  BuildChangeOrderQuery,
  BuildCloseoutAggregate,
  BuildDailyLogAggregate,
  BuildDocumentAggregate,
  BuildDocumentQuery,
  BuildEmployeeRecord,
  BuildCollectionFollowUpDraft,
  BuildExpenseRecord,
  BuildFieldCaptureQuery,
  BuildFieldCaptureRecord,
  BuildFeatureOverrideDraft,
  BuildFeatureFlagRecord,
  BuildDailyLogQuery,
  BuildFinanceAggregate,
  BuildFinanceReportDraft,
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
  BuildPurchaseOrderRecord,
  BuildCreateProjectInput,
  BuildProjectAggregate,
  BuildPunchAggregate,
  BuildPunchQuery,
  BuildRouteAccessDraft,
  BuildStorageBucketDraft,
  BuildTaskAggregate,
  BuildUserAccountDraft,
  BuildVendorQuoteRecord,
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
  BuildVendorDocumentDraft,
  BuildVendorQuery,
  BuildWorkspaceRecord,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'

export interface WorkspaceRepository {
  getWorkspace(): Promise<BuildWorkspaceRecord>
  getBillingSnapshot(): Promise<BuildBillingSnapshot>
  getWorkspaceDefaults(): Promise<WorkspaceDefaultsRecord>
  listFeatureFlags(): Promise<BuildFeatureFlagRecord[]>
  listFeatureOverrides(): Promise<BuildFeatureOverrideDraft[]>
  listRouteAccessDrafts(): Promise<BuildRouteAccessDraft[]>
  listActivityEvents(): Promise<BuildActivityEventRecord[]>
}

export interface PeopleRepository {
  listEmployees(): Promise<BuildEmployeeRecord[]>
  listUserAccounts(): Promise<BuildUserAccountDraft[]>
  listAccessPolicies(): Promise<BuildAccessPolicyRecord[]>
}

export interface CommunicationRepository {
  listTemplates(
    query?: BuildCommunicationQuery,
  ): Promise<BuildPaginatedResult<BuildCommunicationTemplateDraft>>
  listWorkflowQueue(
    query?: BuildCommunicationQuery,
  ): Promise<BuildPaginatedResult<BuildCommunicationWorkflowDraft>>
}

export interface ClientRepository {
  listClients(query?: BuildListQuery): Promise<BuildPaginatedResult<BuildClientAggregate>>
  getClientById(clientId: string): Promise<BuildClientAggregate | null>
}

export interface PreconstructionRepository {
  listPreconstructionRecords(
    query?: BuildPreconstructionQuery,
  ): Promise<BuildPaginatedResult<BuildPreconstructionRecord>>
  getPreconstructionRecordById(
    recordId: string,
  ): Promise<BuildPreconstructionRecord | null>
}

export interface EstimateRepository {
  listEstimates(
    query?: BuildEstimateQuery,
  ): Promise<BuildPaginatedResult<BuildEstimateRecord>>
  getEstimateById(estimateId: string): Promise<BuildEstimateRecord | null>
  listVendorQuotes(
    query?: BuildEstimateQuery,
  ): Promise<BuildPaginatedResult<BuildVendorQuoteRecord>>
  listMarkupProfiles(): Promise<BuildPaginatedResult<BuildMarkupProfileRecord>>
  listEstimateTemplates(): Promise<BuildPaginatedResult<BuildEstimateTemplateRecord>>
}

export interface ProjectRepository {
  listProjects(query?: BuildListQuery): Promise<BuildPaginatedResult<BuildProjectAggregate>>
  getProjectById(projectId: string): Promise<BuildProjectAggregate | null>
  createProject(input: BuildCreateProjectInput): Promise<BuildProjectAggregate>
}

export interface PurchaseOrderRepository {
  listPurchaseOrders(
    query?: BuildPurchaseOrderQuery,
  ): Promise<BuildPaginatedResult<BuildPurchaseOrderRecord>>
  getPurchaseOrderById(
    purchaseOrderId: string,
  ): Promise<BuildPurchaseOrderRecord | null>
}

export interface FinanceRepository {
  listProjectFinance(query?: BuildFinanceQuery): Promise<BuildPaginatedResult<BuildFinanceAggregate>>
  getProjectFinance(projectId: string): Promise<BuildFinanceAggregate | null>
  listInvoices(query?: BuildFinanceQuery): Promise<BuildPaginatedResult<BuildInvoiceRecord>>
  listPayments(query?: BuildFinanceQuery): Promise<BuildPaginatedResult<BuildPaymentRecord>>
  listExpenses(query?: BuildFinanceQuery): Promise<BuildPaginatedResult<BuildExpenseRecord>>
  listCollectionFollowUps(
    query?: BuildFinanceQuery,
  ): Promise<BuildPaginatedResult<BuildCollectionFollowUpDraft>>
  listReportDrafts(query?: BuildFinanceQuery): Promise<BuildPaginatedResult<BuildFinanceReportDraft>>
}

export interface LaborRepository {
  listLaborEntries(
    query?: BuildLaborQuery,
  ): Promise<BuildPaginatedResult<BuildLaborTimeEntryRecord>>
}

export interface FieldCaptureRepository {
  listFieldCaptures(
    query?: BuildFieldCaptureQuery,
  ): Promise<BuildPaginatedResult<BuildFieldCaptureRecord>>
}

export interface RfiSubmittalRepository {
  listRfiSubmittals(
    query?: BuildRfiSubmittalQuery,
  ): Promise<BuildPaginatedResult<BuildRfiSubmittalRecord>>
  getRfiSubmittalById(
    recordId: string,
  ): Promise<BuildRfiSubmittalRecord | null>
}

export interface DocumentRepository {
  listDocuments(
    query?: BuildDocumentQuery,
  ): Promise<BuildPaginatedResult<BuildDocumentAggregate>>
  listStorageBuckets(): Promise<BuildStorageBucketDraft[]>
}

export interface TaskRepository {
  listTasks(query?: BuildListQuery): Promise<BuildPaginatedResult<BuildTaskAggregate>>
}

export interface VendorRepository {
  listVendors(query?: BuildVendorQuery): Promise<BuildPaginatedResult<BuildVendorAggregate>>
  listVendorAssignments(
    query?: BuildVendorQuery,
  ): Promise<BuildPaginatedResult<BuildVendorAssignmentDraft>>
  listVendorDocuments(
    query?: BuildVendorQuery,
  ): Promise<BuildPaginatedResult<BuildVendorDocumentDraft>>
}

export interface FieldRepository {
  listDailyLogs(
    query?: BuildDailyLogQuery,
  ): Promise<BuildPaginatedResult<BuildDailyLogAggregate>>
  listPermits(query?: BuildPermitQuery): Promise<BuildPaginatedResult<BuildPermitAggregate>>
  listChangeOrders(
    query?: BuildChangeOrderQuery,
  ): Promise<BuildPaginatedResult<BuildChangeOrderAggregate>>
  listPunchItems(query?: BuildPunchQuery): Promise<BuildPaginatedResult<BuildPunchAggregate>>
  listCloseoutReadiness(
    query?: BuildCloseoutQuery,
  ): Promise<BuildPaginatedResult<BuildCloseoutAggregate>>
}

export interface BuildRepositories {
  workspace: WorkspaceRepository
  people: PeopleRepository
  communications: CommunicationRepository
  clients: ClientRepository
  preconstruction: PreconstructionRepository
  estimates: EstimateRepository
  projects: ProjectRepository
  purchaseOrders: PurchaseOrderRepository
  finance: FinanceRepository
  labor: LaborRepository
  fieldCapture: FieldCaptureRepository
  rfiSubmittals: RfiSubmittalRepository
  documents: DocumentRepository
  tasks: TaskRepository
  vendors: VendorRepository
  field: FieldRepository
}
