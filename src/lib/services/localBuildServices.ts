import type { BuildRepositories } from '../repositories/contracts'
import type {
  ActivityWorkspaceView,
  AdminWorkspaceView,
  BuildServices,
  ClientDirectorySummary,
  ClientWorkspaceView,
  ChangeOrderWorkspaceItem,
  ChangeOrderWorkspaceView,
  CloseoutWorkspaceView,
  CommunicationWorkspaceView,
  CompanyWorkspaceView,
  CrewTimeWorkspaceItem,
  CrewTimeWorkflowPathItem,
  CrewTimeWorkspaceView,
  DailyLogLinkedRecordView,
  DailyLogWorkspaceItem,
  DailyLogWorkspaceView,
  DocumentGovernanceQueueItem,
  DocumentHubView,
  DocumentPreviewDrilldownView,
  DocumentShareInvestigationView,
  EstimateWorkspaceView,
  FieldCaptureLinkedRecordView,
  FieldCaptureWorkflowPathItem,
  FieldCaptureWorkspaceItem,
  FieldCaptureWorkspaceView,
  FinanceProjectDrilldownView,
  FinanceReportInvestigationView,
  FinanceOverviewView,
  FinanceTransactionFeedItem,
  InvestigationItemView,
  OperationsReadinessView,
  ProjectOutcomeWorkspaceItem,
  ProjectOutcomeWorkflowPathItem,
  ProjectOutcomeWorkspaceView,
  PurchaseOrderWorkspaceView,
  PreconstructionWorkspaceView,
  PresetCoverageLaneView,
  PunchWorkspaceView,
  PermitInspectionWorkspaceItem,
  PermitWorkspaceItem,
  PermitWorkspaceView,
  RfiSubmittalLinkedRecordView,
  RfiSubmittalWorkflowPathItem,
  RfiSubmittalWorkspaceItem,
  RfiSubmittalWorkspaceView,
  ScheduleWorkspaceView,
  SettingsWorkspaceView,
  TaskAssigneeLoadView,
  TaskLinkedRecordView,
  TaskWorkspaceItem,
  TaskWorkspaceView,
  TeamActivityInvestigationView,
  TeamActionQueueItem,
  TeamCoverageRecoveryItem,
  TeamGuardInvestigationView,
  TeamHandoffInvestigationView,
  TeamMemberDrilldownView,
  TeamMemberRouteScopeItem,
  TeamMemberWorkspaceView,
  TeamRouteCoverageItem,
  TeamSeatCoverageItem,
  TeamWorkflowPathItem,
  TeamWorkspaceView,
  VendorWorkspaceItem,
  VendorWorkspaceView,
  WorkspaceChecklistItem,
  WorkspaceShellView,
  WorkspaceSignalItem,
  WorkspaceSetupProgressView,
} from './contracts'
import { createChatService } from './chatWorkspace'
import type {
  BuildAccessPolicyRecord,
  BuildActivityEventRecord,
  BuildClientAggregate,
  BuildChangeOrderAggregate,
  BuildChangeOrderQuery,
  BuildCommunicationTemplateDraft,
  BuildCommunicationWorkflowDraft,
  BuildCommunicationQuery,
  BuildCloseoutAggregate,
  BuildCloseoutQuery,
  BuildCollectionFollowUpDraft,
  BuildDailyLogAggregate,
  BuildDailyLogQuery,
  BuildDocumentAggregate,
  BuildDocumentFocus,
  BuildDocumentQuery,
  BuildEmployeeRecord,
  BuildEstimateQuery,
  BuildExpenseCostType,
  BuildExpenseRecord,
  BuildFieldCaptureQuery,
  BuildFieldCaptureRecord,
  BuildFeatureOverrideDraft,
  BuildFinanceAggregate,
  BuildFinanceReportDraft,
  BuildFinanceQuery,
  BuildInvoiceRecord,
  BuildLaborQuery,
  BuildLaborTimeEntryRecord,
  BuildListQuery,
  BuildPaymentRecord,
  BuildPermitAggregate,
  BuildPermitQuery,
  BuildProjectOutcomeQuery,
  BuildRfiSubmittalQuery,
  BuildRfiSubmittalRecord,
  BuildPurchaseOrderQuery,
  BuildPreconstructionQuery,
  BuildProjectAggregate,
  BuildPunchAggregate,
  BuildPunchQuery,
  BuildRouteAccessDraft,
  BuildScheduleQuery,
  BuildTaskAggregate,
  BuildUserAccountDraft,
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
  BuildVendorDocumentDraft,
  BuildVendorQuery,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'
import {
  buildCrewTimeCrewCoverage,
  buildCrewTimeFocusSummary,
  buildCrewTimeProjectCoverage,
  getCrewTimeAttentionNote,
  getCrewTimeAttentionTone,
  isCrewTimeThisWeek,
} from './crewTimeWorkspace'
import {
  buildFieldCaptureFocusSummary,
  getFieldCaptureAttentionNote,
  getFieldCaptureAttentionTone,
} from './fieldCaptureWorkspace'
import {
  buildEstimateFocusSummary,
  buildEstimateProjectCoverage,
  buildEstimateWorkspaceItems,
} from './estimateWorkspace'
import {
  createCommunicationWorkspace,
} from './communicationWorkspace'
import {
  buildCloseoutFocusSummary,
  buildCloseoutProjectSnapshots,
  buildCloseoutWorkspaceItems,
  matchesCloseoutFocus,
  matchesCloseoutSearch,
} from './closeoutWorkspace'
import {
  buildPunchProjectSnapshots,
  buildPunchWorkspaceItems,
  matchesPunchFocus,
  matchesPunchSearch,
} from './punchWorkspace'
import {
  buildScheduleFocusSummary,
  buildScheduleProjectSnapshots,
  createScheduleWorkspace,
  matchesScheduleFocus,
  matchesScheduleSearch,
} from './scheduleWorkspace'
import {
  buildProjectOutcomeFocusSummary,
  getProjectOutcomeAttentionNote,
  getProjectOutcomeAttentionTone,
  matchesProjectOutcomeFocus,
  matchesProjectOutcomeSearch,
} from './projectOutcomeWorkspace'
import {
  buildRfiSubmittalFocusSummary,
  buildRfiSubmittalProjectCoverage,
  getRfiSubmittalAttentionNote,
  getRfiSubmittalAttentionTone,
} from './rfiSubmittalWorkspace'
import { formatCurrency } from '../../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../../utils/projectDetailRouting'
import {
  getProjectAcquisitionTotal,
  getProjectBudgetTarget,
  getProjectCarryingCostActual,
  getProjectCarryingCostBudget,
  getProjectDispositionCosts,
  getProjectDispositionTarget,
  getProjectActualOutcomeValue,
  getProjectOutcomeValue,
  getProjectProfitValue,
  getProjectRevenueTarget,
  hasProjectDispositionModule,
  isInvestmentStyleProject,
  supportsBudgetTracking,
  supportsRevenueTracking,
} from '../../utils/projectFinancialMode'
import {
  buildPurchaseOrderFocusSummary,
  buildPurchaseOrderProjectCoverage,
  buildPurchaseOrderVendorCoverage,
  buildPurchaseOrderWorkspaceItems,
} from './purchaseOrderWorkspace'
import {
  buildPreconstructionFocusSummary,
  buildPreconstructionProjectSeeds,
  buildPreconstructionWorkspaceItems,
} from './preconstructionWorkspace'
import {
  getInvoiceRemaining,
  getInvoiceAgingLabel,
  getExpenseTone,
  buildFinanceCategoryBreakdown,
  buildFinanceProjectSnapshots,
  buildFinanceReportPacks,
  buildCollectionLane,
  buildCollectionSummary,
  buildFinanceTransactionSummary,
  buildFinanceCostSummary,
  getInvoiceTone,
  getPaymentTone,
  getFollowUpTone,
  buildFinanceTransactionFeed,
  buildFinanceProjectNextActions,
  buildFinanceProjectDrilldowns,
  buildFinanceSignals,
  getReportHistoryMode,
  getReportHistoryStatusFromEvent,
  getReportTitleMatch,
  buildFinanceReportHistory,
  buildFinanceReportSummary,
  buildFinanceReportInvestigations,
  buildFinancePresetLanes,
} from './financeServiceHelpers'
import {
  matchesDocumentFocus,
  buildDocumentCategoryBreakdown,
  buildDocumentFocusSummary,
  buildDocumentGovernancePresetLanes,
  buildDocumentProjectHubs,
  buildDocumentHealthChecks,
  isDocumentAuditWatch,
  buildDocumentPermissionSummary,
  buildDocumentPermissionLanes,
  getDocumentAuditStatusFromEvent,
  getDocumentMatchForEvent,
  buildDocumentAuditTrail,
  getDocumentShareStatus,
  getDocumentGovernanceStatus,
  buildDocumentNextActions,
  buildDocumentDrilldowns,
  buildDocumentGovernanceQueue,
  buildDocumentShareInvestigations,
} from './documentServiceHelpers'
import {
  isTaskOverdue,
  isTaskDueThisWeek,
  isRecentTaskCompletion,
  getTaskStatusTone,
  getTaskPriorityTone,
  getTaskKeywordText,
  buildTaskLinkedRecords,
  buildTaskBlockerDetail,
  buildTaskWorkspaceItems,
  buildTaskAssigneeLoad,
} from './taskServiceHelpers'
import {
  isMeaningfulFieldNote,
  parseCrewCount,
  getDailyLogSourceLabel,
  buildDailyLogLinkedRecords,
  buildDailyLogWorkspaceItems,
  buildDailyLogProjectSnapshots,
} from './dailyLogServiceHelpers'
import {
  isPermitExpiringSoon,
  isInspectionScheduled,
  isInspectionPassed,
  isInspectionCorrectionResult,
  isFinalInspectionType,
  matchesPermitDocument,
  buildPermitInspectionItems,
  buildPermitWorkspaceItems,
  matchesPermitFocus,
  matchesPermitSearch,
  buildPermitProjectSnapshots,
} from './permitServiceHelpers'
import {
  isChangeOrderApproved,
  getChangeOrderNetValue,
  getChangeOrderKeywordTerms,
  matchesChangeOrderDocument,
  matchesChangeOrderTask,
  matchesChangeOrderLog,
  buildChangeOrderWorkspaceItems,
  matchesChangeOrderFocus,
  matchesChangeOrderSearch,
  buildChangeOrderProjectSnapshots,
} from './changeOrderServiceHelpers'
import {
  getVendorSearchTerms,
  taskMatchesVendor,
  punchMatchesVendor,
  buildVendorWorkspaceItems,
  matchesVendorFocus,
  matchesVendorSearch,
  buildVendorTradeBreakdown,
  buildVendorProjectCoverage,
  buildVendorSignals,
} from './vendorServiceHelpers'
import {
  buildSchedulePresetLanes,
  buildCrewTimeLinkedRecords,
  buildCrewTimeWorkflowPaths,
  buildCrewTimeWorkspaceItems,
  buildRfiSubmittalLinkedRecords,
  buildRfiSubmittalWorkflowPaths,
  buildRfiSubmittalWorkspaceItems,
  buildProjectOutcomeWorkflowPaths,
  buildProjectOutcomeWorkspaceItems,
  buildProjectOutcomeProjectCoverage,
  buildFieldCaptureLinkedRecords,
  buildFieldCaptureWorkflowPaths,
  buildFieldCaptureWorkspaceItems,
  buildFieldCaptureProjectCoverage,
} from './specializedWorkspaceHelpers'
import { TODAY, WEEK_START, WEEK_END, SETTINGS_TEMPLATE_GROUP_COUNT, isWithinCurrentWindow, buildPresetCoverageStatus, buildPresetPreviewItems } from './serviceConstants'
import {
  buildAdminInvestigationQueue,
  buildActivityWatchQueue,
  buildAdminControlLanes,
  buildActivityLanes,
  getInvestigationStatusFromSeverity,
  getInvestigationRoute,
} from './adminWorkspaceHelpers'
import {
  buildClientDirectorySummary,
  buildWorkspaceChecklist,
  buildWorkspaceSetupProgress,
  buildCompanyWorkspaceSignals,
  buildSettingsSections,
} from './workspaceSetupHelpers'
import {
  buildRoleAccessSummary,
  buildTeamSnapshots,
  buildAccessMatrix,
  getAccessRoleRank,
  roleMeetsMinimumAccess,
  buildTeamActionQueue,
  buildTeamRouteCoverage,
  buildTeamSeatCoverage,
  buildTeamMemberRouteScope,
  buildTeamMemberDrilldowns,
  buildTeamMemberWorkflowPaths,
  getTeamCoverageCandidateRank,
  buildTeamMemberCoverageRecovery,
  buildTeamGuardInvestigations,
  buildTeamHandoffInvestigations,
  buildTeamActivityInvestigations,
} from './teamWorkspaceHelpers'

export function createBuildServices(repositories: BuildRepositories): BuildServices {
  function buildCompanyPresetLanes(
    groups: Array<{
      label: string
      lanes: PresetCoverageLaneView[]
    }>,
  ): CompanyWorkspaceView['presetLanes'] {
    const statusRank: Record<PresetCoverageLaneView['status'], number> = {
      blocked: 0,
      watch: 1,
      ready: 2,
    }

    const merged = groups.flatMap(({ label, lanes }) =>
      lanes.map((lane) => ({
        ...lane,
        id: `company-${label.toLowerCase().replace(/[^a-z0-9]+/g, '-')}-${lane.id}`,
        title: `${label}: ${lane.title}`,
      })),
    )

    const prioritized = merged.filter(
      (lane) => lane.status !== 'ready' || lane.metricValue > 0 || lane.previewItems.length > 0,
    )

    return (prioritized.length ? prioritized : merged)
      .sort((left, right) => {
        const statusDelta = statusRank[left.status] - statusRank[right.status]

        if (statusDelta !== 0) {
          return statusDelta
        }

        if (left.metricValue !== right.metricValue) {
          return right.metricValue - left.metricValue
        }

        return left.title.localeCompare(right.title)
      })
      .slice(0, 8)
  }

  const services: BuildServices = {
    workspace: {
      async getWorkspaceShellView(): Promise<WorkspaceShellView> {
        const [
          workspace,
          billingSnapshot,
          defaults,
          featureFlags,
          featureOverrides,
          routeAccess,
          employees,
          userAccounts,
          accessPolicies,
        ] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.workspace.getBillingSnapshot(),
            repositories.workspace.getWorkspaceDefaults(),
            repositories.workspace.listFeatureFlags(),
            repositories.workspace.listFeatureOverrides(),
            repositories.workspace.listRouteAccessDrafts(),
            repositories.people.listEmployees(),
            repositories.people.listUserAccounts(),
            repositories.people.listAccessPolicies(),
          ])

        return {
          workspace,
          billingSnapshot,
          defaults,
          featureFlags,
          featureOverrides,
          routeAccess,
          employees,
          userAccounts,
          accessPolicies,
        }
      },

      async getCompanyWorkspaceView(): Promise<CompanyWorkspaceView> {
        const [
          workspace,
          billingSnapshot,
          defaults,
          featureFlags,
          employees,
          clients,
          projects,
          financeRows,
          documentRows,
          permits,
          dailyLogs,
          featureOverrides,
          routeAccess,
          activityEvents,
          userAccounts,
          financeOverview,
          documentHub,
          scheduleWorkspace,
          communicationWorkspace,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.workspace.getBillingSnapshot(),
          repositories.workspace.getWorkspaceDefaults(),
          repositories.workspace.listFeatureFlags(),
          repositories.people.listEmployees(),
          repositories.clients.listClients(),
          repositories.projects.listProjects(),
          repositories.finance.listProjectFinance(),
          repositories.documents.listDocuments(),
          repositories.field.listPermits(),
          repositories.field.listDailyLogs(),
          repositories.workspace.listFeatureOverrides(),
          repositories.workspace.listRouteAccessDrafts(),
          repositories.workspace.listActivityEvents(),
          repositories.people.listUserAccounts(),
          services.finance.getFinanceOverview(),
          services.documents.getDocumentHub(),
          services.schedule.getScheduleWorkspace(),
          services.communications.getCommunicationWorkspace(),
        ])

        const shellView: WorkspaceShellView = {
          workspace,
          billingSnapshot,
          defaults,
          featureFlags,
          featureOverrides,
          routeAccess,
          employees,
          userAccounts,
          accessPolicies: await repositories.people.listAccessPolicies(),
        }

        const summary = {
          activeProjects: projects.items.filter((project) => project.status === 'Active').length,
          activeClients: clients.items.filter((client) => client.status === 'Active').length,
          teamMembers: employees.filter((employee) => employee.status === 'active').length,
          officeUsers: userAccounts.filter(
            (account) =>
              account.accountType === 'owner-admin' || account.accountType === 'office-admin',
          ).length,
          openReceivables: financeRows.items.reduce(
            (total, entry) => total + entry.snapshot.outstandingReceivables,
            0,
          ),
          enabledModules: featureFlags.filter((entry) => entry.enabled).length,
          lockedModules: featureFlags.filter((entry) => entry.locked).length,
          guardReadyRoutes: routeAccess.filter((entry) => entry.state === 'guard-ready').length,
          adminReadyControls: featureOverrides.filter(
            (entry) => entry.state === 'override-ready',
          ).length,
          pendingApprovals: clients.items.reduce(
            (total, client) => total + client.openApprovalCount,
            0,
          ),
          visibleDocuments: documentRows.total,
          upcomingInspections: permits.items.reduce(
            (total, permit) =>
              total +
              permit.inspections.filter((inspection) => inspection.scheduledDate >= TODAY)
                .length,
            0,
          ),
        }
        const setupChecklist = buildWorkspaceChecklist(shellView, financeRows.items, documentRows.items)

        return {
          workspace,
          billingSnapshot,
          defaults,
          featureFlags,
          featureOverrides,
          routeAccess,
          employees,
          userAccounts,
          activityEvents,
          summary,
          setupChecklist,
          setupProgress: buildWorkspaceSetupProgress(setupChecklist),
          presetLanes: buildCompanyPresetLanes([
            {
              label: 'Finance',
              lanes: financeOverview.presetLanes,
            },
            {
              label: 'Schedule',
              lanes: scheduleWorkspace.presetLanes,
            },
            {
              label: 'Documents',
              lanes: documentHub.governancePresetLanes,
            },
            {
              label: 'Communications',
              lanes: communicationWorkspace.presetLanes,
            },
          ]),
          recentSignals: buildCompanyWorkspaceSignals(
            documentRows.items,
            dailyLogs.items,
            permits.items,
            financeRows.items,
          ),
        }
      },

      async getTeamWorkspaceView(): Promise<TeamWorkspaceView> {
        const [shellView, clientRows, projectRows, financeRows, documentRows, taskRows, dailyLogs] =
          await Promise.all([
            this.getWorkspaceShellView(),
            repositories.clients.listClients(),
            repositories.projects.listProjects(),
            repositories.finance.listProjectFinance(),
            repositories.documents.listDocuments(),
            repositories.tasks.listTasks(),
            repositories.field.listDailyLogs(),
          ])

        const employees = buildTeamSnapshots(
          shellView.employees,
          shellView.userAccounts,
          shellView.accessPolicies,
          clientRows.items,
          projectRows.items,
          financeRows.items,
          documentRows.items,
          taskRows.items,
          dailyLogs.items,
        )

        const recentSignals = employees
          .map((employee) => ({
            id: `team-${employee.employee.id}`,
            date: employee.lastActivityDate ?? employee.employee.updatedAt,
            title: employee.employee.displayName,
            detail: employee.lastActivityDetail,
            moduleLabel: employee.currentLocation,
            tone:
              employee.employee.status === 'invited'
                ? ('warning' as const)
                : employee.openTaskCount > 4 || employee.receivableWatchCount > 0
                  ? ('warning' as const)
                  : ('info' as const),
          }))
          .sort((left, right) => right.date.localeCompare(left.date))
          .slice(0, 6)
        const actionQueue = buildTeamActionQueue(employees, shellView.routeAccess)
        const routeCoverage = buildTeamRouteCoverage(shellView.routeAccess, employees)
        const seatCoverage = buildTeamSeatCoverage(employees, routeCoverage, actionQueue)
        const memberDrilldowns = buildTeamMemberDrilldowns(
          employees,
          routeCoverage,
          shellView.accessPolicies,
          actionQueue,
          projectRows.items,
          financeRows.items,
          taskRows.items,
          dailyLogs.items,
        )
        const handoffInvestigations = buildTeamHandoffInvestigations(
          employees,
          memberDrilldowns,
        )
        const activityInvestigations = buildTeamActivityInvestigations(
          employees,
          memberDrilldowns,
        )
        const workflowReadyMemberDrilldowns = buildTeamMemberWorkflowPaths(
          employees,
          memberDrilldowns,
          activityInvestigations,
          handoffInvestigations,
        )
        const guardInvestigations = buildTeamGuardInvestigations(routeCoverage, employees)
        const coverageReadyMemberDrilldowns = buildTeamMemberCoverageRecovery(
          workflowReadyMemberDrilldowns,
          guardInvestigations,
        )

        return {
          workspace: shellView.workspace,
          employees,
          userAccounts: shellView.userAccounts,
          accessPolicies: shellView.accessPolicies,
          summary: {
            totalMembers: employees.length,
            activeMembers: employees.filter((employee) => employee.employee.status === 'active')
              .length,
            invitedMembers: employees.filter((employee) => employee.employee.status === 'invited')
              .length,
            officeAdmins: shellView.userAccounts.filter(
              (account) =>
                account.accountType === 'owner-admin' ||
                account.accountType === 'office-admin',
            ).length,
            projectFacingUsers: shellView.userAccounts.filter(
              (account) =>
                account.accountType === 'project-user' ||
                account.accountType === 'field-user',
            ).length,
            laborVisibleMembers: employees.filter((employee) =>
              Boolean(employee.employee.laborClass),
            ).length,
            activityReadyMembers: employees.filter(
              (employee) => employee.activityVisibilityReady,
            ).length,
            openTaskCount: taskRows.items.filter((task) => task.status !== 'Done').length,
            projectsCoveredThisWeek: new Set(
              dailyLogs.items
                .filter((log) => isWithinCurrentWindow(log.date))
                .map((log) => log.projectId),
            ).size,
            rolesInRotation: new Set(
              employees
                .filter((employee) => employee.employee.status === 'active')
                .map((employee) => employee.employee.role),
            ).size,
            writePolicies: shellView.accessPolicies.filter(
              (policy) => policy.accessLevel === 'write' || policy.accessLevel === 'admin',
            ).length,
            pendingInvites: shellView.userAccounts.filter((account) => account.status === 'invited')
              .length,
            inactiveMembers: employees.filter((employee) => employee.employee.status === 'inactive')
              .length,
            accessExceptions: actionQueue.filter((entry) => entry.status !== 'ready').length,
            activityWatchItems: activityInvestigations.length,
            handoffItems: handoffInvestigations.length,
            guardReadyRoutes: shellView.routeAccess.filter(
              (entry) => entry.state === 'guard-ready',
            ).length,
          },
          seatCoverage,
          accessMatrix: buildAccessMatrix(shellView.accessPolicies),
          weeklyCoverage: employees
            .filter((employee) => employee.employee.status !== 'inactive')
            .map((employee) => ({
              employeeId: employee.employee.id,
              displayName: employee.employee.displayName,
              location: employee.currentLocation,
              detail: employee.currentAssignments.join(' · '),
            })),
          actionQueue,
          routeCoverage,
          memberDrilldowns: coverageReadyMemberDrilldowns,
          activityInvestigations,
          handoffInvestigations,
          guardInvestigations,
          recentSignals,
        }
      },

      async getSettingsWorkspaceView(): Promise<SettingsWorkspaceView> {
        const [
          shellView,
          taskResult,
          dailyLogs,
          permits,
          changeOrders,
          punchItems,
          closeoutReadiness,
        ] = await Promise.all([
          this.getWorkspaceShellView(),
          repositories.tasks.listTasks(),
          repositories.field.listDailyLogs(),
          repositories.field.listPermits(),
          repositories.field.listChangeOrders(),
          repositories.field.listPunchItems(),
          repositories.field.listCloseoutReadiness(),
        ])

        const operationsView: OperationsReadinessView = {
          taskCount: taskResult.total,
          dailyLogCount: dailyLogs.total,
          permitCount: permits.total,
          changeOrderCount: changeOrders.total,
          punchCount: punchItems.total,
          closeoutCount: closeoutReadiness.total,
        }

          return {
            workspace: shellView.workspace,
            billingSnapshot: shellView.billingSnapshot,
            defaults: shellView.defaults,
            featureFlags: shellView.featureFlags,
            featureOverrides: shellView.featureOverrides,
            routeAccess: shellView.routeAccess,
            employees: shellView.employees,
            userAccounts: shellView.userAccounts,
            accessPolicies: shellView.accessPolicies,
            summary: {
              templateGroups: SETTINGS_TEMPLATE_GROUP_COUNT,
              activeUsers: shellView.userAccounts.filter((account) => account.status === 'active')
                .length,
            invitedUsers: shellView.userAccounts.filter((account) => account.status === 'invited')
              .length,
            guardReadyRoutes: shellView.routeAccess.filter(
              (entry) => entry.state === 'guard-ready',
            ).length,
            overrideReadyControls: shellView.featureOverrides.filter(
              (entry) => entry.state === 'override-ready',
            ).length,
            lockedControls: shellView.featureOverrides.filter(
              (entry) => entry.state === 'locked',
            ).length,
          },
          settingsSections: buildSettingsSections(shellView, operationsView),
        }
      },

      async getAdminWorkspaceView(): Promise<AdminWorkspaceView> {
        const shellView = await this.getWorkspaceShellView()
        const [activityEvents, templateRows, workflowRows] = await Promise.all([
          repositories.workspace.listActivityEvents(),
          repositories.communications.listTemplates(),
          repositories.communications.listWorkflowQueue(),
        ])
        const investigationQueue = buildAdminInvestigationQueue(
          shellView.featureOverrides,
          shellView.routeAccess,
          activityEvents,
          templateRows.items,
          workflowRows.items,
        )

        return {
          workspace: shellView.workspace,
          featureFlags: shellView.featureFlags,
          featureOverrides: shellView.featureOverrides,
          routeAccess: shellView.routeAccess,
          userAccounts: shellView.userAccounts,
          accessPolicies: shellView.accessPolicies,
          activityEvents,
          summary: {
            enabledModules: shellView.featureFlags.filter((entry) => entry.enabled).length,
            overrideReadyControls: shellView.featureOverrides.filter(
              (entry) => entry.state === 'override-ready',
            ).length,
            lockedControls: shellView.featureOverrides.filter(
              (entry) => entry.state === 'locked',
            ).length,
            adminUsers: shellView.userAccounts.filter(
              (entry) =>
                entry.accountType === 'owner-admin' || entry.accountType === 'office-admin',
            ).length,
            guardReadyRoutes: shellView.routeAccess.filter(
              (entry) => entry.state === 'guard-ready',
            ).length,
            ownerOnlyRoutes: shellView.routeAccess.filter(
              (entry) => entry.minimumRole === 'owner',
            ).length,
              pendingInvites: shellView.userAccounts.filter((entry) => entry.status === 'invited')
                .length,
              adminVisibleEvents: activityEvents.filter((entry) => entry.visibility === 'admin')
                .length,
              investigationItems: investigationQueue.length,
              blockedCommunicationItems:
                templateRows.items.filter((entry) => entry.status === 'locked').length +
                workflowRows.items.filter(
                  (entry) => entry.status === 'locked' || !entry.packetReady,
                ).length,
            },
            controlLanes: buildAdminControlLanes(
              shellView.featureOverrides,
              shellView.routeAccess,
            ),
            investigationQueue,
          }
        },

      async getActivityWorkspaceView(): Promise<ActivityWorkspaceView> {
        const workspace = await repositories.workspace.getWorkspace()
        const events = (await repositories.workspace.listActivityEvents()).sort((left, right) =>
          right.eventDate.localeCompare(left.eventDate),
        )

        return {
          workspace,
          events,
          summary: {
            totalEvents: events.length,
            adminVisibleEvents: events.filter((event) => event.visibility === 'admin').length,
            accessEvents: events.filter((event) => event.category === 'access').length,
            financeEvents: events.filter((event) => event.category === 'finance').length,
            documentEvents: events.filter((event) => event.category === 'documents').length,
              warningEvents: events.filter(
                (event) => event.severity === 'warning' || event.severity === 'danger',
              ).length,
            },
            lanes: buildActivityLanes(events),
            watchQueue: buildActivityWatchQueue(events),
          }
        },
    },

    communications: {
      async getCommunicationWorkspace(
        query?: BuildCommunicationQuery,
      ): Promise<CommunicationWorkspaceView> {
        const [workspace, defaults, templateRows, workflowRows, activityEvents, clientRows, projectRows] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.workspace.getWorkspaceDefaults(),
            repositories.communications.listTemplates(query),
            repositories.communications.listWorkflowQueue(query),
            repositories.workspace.listActivityEvents(),
            repositories.clients.listClients({ clientId: query?.clientId, search: query?.search }),
            repositories.projects.listProjects({ projectId: query?.projectId, clientId: query?.clientId }),
          ])

        return createCommunicationWorkspace({
          workspace,
          defaults,
          templates: templateRows.items,
          workflows: workflowRows.items,
          activityEvents,
          clients: clientRows.items,
          projects: projectRows.items,
          query,
        })
      },
    },

    clients: {
      async getClientDirectory(query?: BuildListQuery) {
        const [clientResult, financeResult] = await Promise.all([
          repositories.clients.listClients(query),
          repositories.finance.listProjectFinance(),
        ])

        const summary = buildClientDirectorySummary(
          clientResult.items,
          financeResult.items.map((entry) => ({
            clientId: entry.clientId,
            outstanding: entry.snapshot.outstandingReceivables,
          })),
        )

        return {
          summary,
          rows: clientResult.items,
          total: clientResult.total,
        }
      },

      async getClientWorkspace(clientId: string): Promise<ClientWorkspaceView | null> {
        const [client, projectResult, financeResult, documentResult, taskResult] =
          await Promise.all([
            repositories.clients.getClientById(clientId),
            repositories.projects.listProjects(),
            repositories.finance.listProjectFinance(),
            repositories.documents.listDocuments({ clientId }),
            repositories.tasks.listTasks({ clientId }),
          ])

        if (!client) {
          return null
        }

        const linkedProjectIds = new Set(client.projectIds)
        const linkedProjects = projectResult.items.filter((project) => linkedProjectIds.has(project.id))
        const finance = financeResult.items.filter((entry) => entry.clientId === client.id)
        const documents = documentResult.items
        const tasks = taskResult.items

        const recentActivity = [
          ...client.notes.map((note) => ({
            id: note.id,
            date: note.date,
            title: note.title,
            detail: note.detail,
            source: 'client-note' as const,
          })),
          ...tasks.slice(0, 4).map((task) => ({
            id: task.id,
            date: task.dueDate,
            title: task.title,
            detail: `${task.projectName} · ${task.status}`,
            source: 'project-task' as const,
          })),
          ...documents.slice(0, 4).map((document) => ({
            id: document.id,
            date: document.uploadedOn,
            title: document.name,
            detail: `${document.category} · ${document.sourceLabel}`,
            source: 'project-doc' as const,
          })),
        ].sort((left, right) => right.date.localeCompare(left.date))

        return {
          client,
          linkedProjects,
          finance,
          documents,
          tasks,
          recentActivity,
        }
      },
    },

    preconstruction: {
      async getPreconstructionWorkspace(
        query?: BuildPreconstructionQuery,
      ): Promise<PreconstructionWorkspaceView> {
        const [workspace, preconstructionResult, clientResult, projectResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.preconstruction.listPreconstructionRecords(query),
            repositories.clients.listClients({
              clientId: query?.clientId,
            }),
            repositories.projects.listProjects({
              clientId: query?.clientId,
              projectId: query?.projectId,
            }),
          ])

        const items = buildPreconstructionWorkspaceItems(
          preconstructionResult.items,
          clientResult.items,
          projectResult.items,
        )

        return {
          workspace,
          summary: {
            totalRecords: items.length,
            inquiryCount: items.filter(
              (item) => item.record.stage === 'inquiry' || item.record.stage === 'site-visit',
            ).length,
            estimatingCount: items.filter((item) => item.record.stage === 'estimating').length,
            proposalSentCount: items.filter(
              (item) =>
                item.record.stage === 'proposal-sent' ||
                item.record.proposalStatus === 'sent',
            ).length,
            approvalWatchCount: items.filter((item) => item.approvalsWaiting).length,
            readyToConvertCount: items.filter((item) => item.readyToConvert).length,
            convertedCount: items.filter((item) => item.converted).length,
            expectedValue: items.reduce(
              (total, item) => total + item.record.expectedContractValue,
              0,
            ),
            budgetTargetValue: items.reduce(
              (total, item) => total + item.record.projectBudgetTarget,
              0,
            ),
            approvedValue: items
              .filter(
                (item) =>
                  item.record.proposalStatus === 'approved' ||
                  item.readyToConvert ||
                  item.converted,
              )
              .reduce(
                (total, item) =>
                  total +
                  Math.max(item.record.expectedContractValue, item.record.projectBudgetTarget),
                0,
              ),
            depositValue: items.reduce((total, item) => total + item.record.depositTarget, 0),
            revenueProjectCount: items.filter(
              (item) => item.record.financialMode === 'Revenue Project',
            ).length,
            budgetOnlyProjectCount: items.filter(
              (item) => item.record.financialMode === 'Budget-Only Project',
            ).length,
            hybridProjectCount: items.filter(
              (item) => item.record.financialMode === 'Hybrid Project',
            ).length,
          },
          focusSummary: buildPreconstructionFocusSummary(items),
          ownerMix: (
            ['homeowner', 'investor', 'owner-builder', 'commercial-owner'] as const
          )
            .map((ownerType) => {
              const ownerItems = items.filter((item) => item.record.ownerType === ownerType)

              return {
                id: ownerType,
                label:
                  ownerType === 'owner-builder'
                    ? 'Owner-Builder'
                    : ownerType === 'commercial-owner'
                      ? 'Commercial Owner'
                      : ownerType === 'investor'
                        ? 'Investor'
                        : 'Homeowner',
                count: ownerItems.length,
                expectedValue: ownerItems.reduce(
                  (total, item) =>
                    total +
                    Math.max(item.record.expectedContractValue, item.record.projectBudgetTarget),
                  0,
                ),
              }
            })
            .filter((entry) => entry.count > 0),
          items,
          approvalLane: items.filter((item) => item.approvalsWaiting).slice(0, 6),
          conversionLane: items
            .filter((item) => item.readyToConvert || item.converted)
            .slice(0, 6),
          projectSeeds: buildPreconstructionProjectSeeds(items),
        }
      },
    },

    estimates: {
      async getEstimateWorkspace(
        query?: BuildEstimateQuery,
      ): Promise<EstimateWorkspaceView> {
        const [
          workspace,
          estimateResult,
          vendorQuoteResult,
          markupProfileResult,
          templateResult,
          projectResult,
          clientResult,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.estimates.listEstimates(query),
          repositories.estimates.listVendorQuotes(query),
          repositories.estimates.listMarkupProfiles(),
          repositories.estimates.listEstimateTemplates(),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.clients.listClients({
            clientId: query?.clientId,
          }),
        ])

        const items = buildEstimateWorkspaceItems(
          estimateResult.items,
          projectResult.items,
          clientResult.items,
          vendorQuoteResult.items,
          markupProfileResult.items,
          templateResult.items,
        )

        return {
          workspace,
          summary: {
            totalEstimates: items.length,
            quickCount: items.filter((item) => item.quickEstimate).length,
            detailedCount: items.filter((item) => !item.quickEstimate).length,
            proposalReadyCount: items.filter((item) => item.proposalReady).length,
            internalBudgetCount: items.filter((item) => item.internalBudgetMode).length,
            approvedCount: items.filter((item) => item.estimate.status === 'approved').length,
            vendorQuoteCount: vendorQuoteResult.items.length,
            internalCostTotal: items.reduce(
              (total, item) => total + item.internalCostTotal,
              0,
            ),
            sellTotal: items.reduce((total, item) => total + item.sellTotal, 0),
            approvedBudgetTotal: items
              .filter((item) => item.estimate.status === 'approved' || item.budgetReady)
              .reduce((total, item) => total + item.sellTotal, 0),
          },
          focusSummary: buildEstimateFocusSummary(items),
          items,
          vendorQuotes: vendorQuoteResult.items,
          markupProfiles: markupProfileResult.items,
          templates: templateResult.items,
          projectCoverage: buildEstimateProjectCoverage(items),
        }
      },
    },

    purchaseOrders: {
      async getPurchaseOrderWorkspace(
        query?: BuildPurchaseOrderQuery,
      ): Promise<PurchaseOrderWorkspaceView> {
        const [
          workspace,
          purchaseOrderResult,
          projectResult,
          vendorResult,
          financeResult,
          vendorAssignmentResult,
          vendorDocumentResult,
          documentResult,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.purchaseOrders.listPurchaseOrders(query),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.vendors.listVendors({
            projectId: query?.projectId,
            clientId: query?.clientId,
            vendorId: query?.vendorId,
            partnerKind: query?.vendorKind,
          }),
          repositories.finance.listProjectFinance({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.vendors.listVendorAssignments({
            projectId: query?.projectId,
            clientId: query?.clientId,
            vendorId: query?.vendorId,
          }),
          repositories.vendors.listVendorDocuments({
            projectId: query?.projectId,
            vendorId: query?.vendorId,
          }),
          repositories.documents.listDocuments({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
        ])

        const items = buildPurchaseOrderWorkspaceItems(
          purchaseOrderResult.items,
          projectResult.items,
          vendorResult.items,
          financeResult.items,
          vendorAssignmentResult.items,
          vendorDocumentResult.items,
          documentResult.items,
        )

        return {
          workspace,
          summary: {
            totalOrders: items.length,
            draftCount: items.filter((item) => item.purchaseOrder.status === 'draft').length,
            approvalWatchCount: items.filter((item) => item.approvalsWaiting).length,
            readyToIssueCount: items.filter((item) => item.readyToIssue).length,
            issuedCount: items.filter(
              (item) =>
                item.purchaseOrder.status === 'issued' ||
                item.purchaseOrder.status === 'partially-received' ||
                item.purchaseOrder.status === 'received' ||
                item.purchaseOrder.status === 'closed',
            ).length,
            deliveryWatchCount: items.filter((item) => item.deliveryWatch).length,
            invoiceWatchCount: items.filter((item) => item.invoiceWatch).length,
            waiverWatchCount: items.filter((item) => item.waiverWatch).length,
            committedValue: items.reduce((total, item) => total + item.purchaseOrder.amount, 0),
            receivedValue: items.reduce(
              (total, item) => total + item.purchaseOrder.receivedValue,
              0,
            ),
            billedValue: items.reduce((total, item) => total + item.purchaseOrder.billedValue, 0),
            openCommittedValue: items.reduce((total, item) => total + item.remainingValue, 0),
          },
          focusSummary: buildPurchaseOrderFocusSummary(items),
          items,
          approvalLane: items.filter((item) => item.approvalsWaiting).slice(0, 6),
          deliveryLane: items.filter((item) => item.deliveryWatch).slice(0, 6),
          invoiceLane: items.filter((item) => item.invoiceWatch).slice(0, 6),
          projectCoverage: buildPurchaseOrderProjectCoverage(items),
          vendorCoverage: buildPurchaseOrderVendorCoverage(items),
        }
      },
    },

    projects: {
      async getProjectQueue(query?: BuildListQuery) {
        return repositories.projects.listProjects(query)
      },
      async createProject(input) {
        return repositories.projects.createProject(input)
      },
    },

    finance: {
      async getFinanceOverview(query?: BuildFinanceQuery): Promise<FinanceOverviewView> {
        const [
          workspace,
          defaults,
          financeResult,
          invoiceResult,
          paymentResult,
          expenseResult,
          collectionFollowUpResult,
          reportDraftResult,
          documentResult,
          changeOrderResult,
          activityEvents,
          projectResult,
        ] =
          await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.workspace.getWorkspaceDefaults(),
          repositories.finance.listProjectFinance(query),
          repositories.finance.listInvoices(query),
          repositories.finance.listPayments(query),
          repositories.finance.listExpenses(query),
          repositories.finance.listCollectionFollowUps(query),
          repositories.finance.listReportDrafts(query),
          repositories.documents.listDocuments({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.field.listChangeOrders({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.workspace.listActivityEvents(),
          repositories.projects.listProjects({
            search: query?.search,
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          ])

        const projectMap = new Map(projectResult.items.map((project) => [project.id, project]))

        const summary = financeResult.items.reduce(
          (accumulator, entry) => ({
            projectBudget:
              accumulator.projectBudget + (projectMap.get(entry.projectId)?.finance.projectBudget ?? entry.snapshot.projectBudget),
            contractValue:
              accumulator.contractValue +
              (projectMap.get(entry.projectId)?.financialMode === 'Budget-Only Project'
                ? 0
                : entry.snapshot.contractValue + entry.snapshot.approvedChangeOrderValue),
            spentToDate: accumulator.spentToDate + entry.snapshot.actualCost,
            committedCost: accumulator.committedCost + entry.snapshot.committedCost,
            remainingBudget: accumulator.remainingBudget + entry.snapshot.remainingBudget,
            outstandingReceivables:
              accumulator.outstandingReceivables +
              entry.snapshot.outstandingReceivables,
            paymentsReceived:
              accumulator.paymentsReceived + entry.snapshot.receivedToDate,
            approvedChangeOrders:
              accumulator.approvedChangeOrders + entry.snapshot.approvedChangeOrderValue,
            pendingInvoiceValue:
              accumulator.pendingInvoiceValue +
              invoiceResult.items
                .filter((invoice) => invoice.projectId === entry.projectId && invoice.status === 'draft')
                .reduce((total, invoice) => total + invoice.amount, 0),
            overdueInvoiceValue:
              accumulator.overdueInvoiceValue +
                invoiceResult.items
                .filter((invoice) => invoice.projectId === entry.projectId && invoice.status === 'overdue')
                .reduce((total, invoice) => total + getInvoiceRemaining(invoice), 0),
            projectedGrossProfit: accumulator.projectedGrossProfit + (projectMap.get(entry.projectId)?.finance.projectedNetProfit ?? entry.snapshot.projectedGrossProfit),
            revenueProjectCount:
              accumulator.revenueProjectCount +
              (projectMap.get(entry.projectId)?.financialMode === 'Revenue Project' ? 1 : 0),
            budgetOnlyProjectCount:
              accumulator.budgetOnlyProjectCount +
              (projectMap.get(entry.projectId)?.financialMode === 'Budget-Only Project' ? 1 : 0),
            hybridProjectCount:
              accumulator.hybridProjectCount +
              (projectMap.get(entry.projectId)?.financialMode === 'Hybrid Project' ? 1 : 0),
          }),
          {
            contractValue: 0,
            projectBudget: 0,
            spentToDate: 0,
            committedCost: 0,
            remainingBudget: 0,
            outstandingReceivables: 0,
            paymentsReceived: 0,
            approvedChangeOrders: 0,
            pendingInvoiceValue: 0,
            overdueInvoiceValue: 0,
            projectedGrossProfit: 0,
            revenueProjectCount: 0,
            budgetOnlyProjectCount: 0,
            hybridProjectCount: 0,
          },
        )

        const collectionLane = buildCollectionLane(
          invoiceResult.items,
          paymentResult.items,
          collectionFollowUpResult.items,
        )
        const transactionFeed = buildFinanceTransactionFeed(
          invoiceResult.items,
          paymentResult.items,
          expenseResult.items,
          collectionFollowUpResult.items,
        )
        const collectionSummary = buildCollectionSummary(
          invoiceResult.items,
          collectionLane,
          collectionFollowUpResult.items,
        )

        const categoryBreakdown = buildFinanceCategoryBreakdown(financeResult.items)
        const transactionSummary = buildFinanceTransactionSummary(
          invoiceResult.items,
          paymentResult.items,
          expenseResult.items,
          collectionFollowUpResult.items,
        )
        const costSummary = buildFinanceCostSummary(categoryBreakdown)
        const projectSnapshots = buildFinanceProjectSnapshots(
          projectResult.items,
          financeResult.items,
          invoiceResult.items,
        )
        const reportPacks = buildFinanceReportPacks(
          reportDraftResult.items,
          summary,
          collectionSummary,
        )
        const financeSignals = buildFinanceSignals(activityEvents)
        const reportHistory = buildFinanceReportHistory(reportPacks, activityEvents)
        const reportSummary = buildFinanceReportSummary(reportPacks, reportHistory)
        const reportInvestigations = buildFinanceReportInvestigations(
          reportPacks,
          reportHistory,
        )
        const presetLanes = buildFinancePresetLanes(
          defaults,
          collectionSummary,
          reportSummary,
          categoryBreakdown,
          collectionLane,
          reportPacks,
        )
        const projectDrilldowns = buildFinanceProjectDrilldowns(
          financeResult.items,
          projectSnapshots,
          invoiceResult.items,
          paymentResult.items,
          expenseResult.items,
          collectionFollowUpResult.items,
          reportPacks,
          transactionFeed,
          documentResult.items,
          changeOrderResult.items,
        )

        return {
          workspace,
          summary,
          collectionSummary,
          transactionSummary,
          costSummary,
          projectSnapshots,
          categoryBreakdown,
          invoices: invoiceResult.items,
          payments: paymentResult.items,
          expenses: expenseResult.items,
          transactionFeed,
          collectionLane,
          projectDrilldowns,
          reportSummary,
          presetLanes,
          reportInvestigations,
          reportHistory,
          reportPacks,
          financeSignals,
        }
      },
    },

    projectOutcomes: {
      async getProjectOutcomeWorkspace(
        query?: BuildProjectOutcomeQuery,
      ): Promise<ProjectOutcomeWorkspaceView> {
        const [workspace, projectResult, financeResult, documentResult, closeoutResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.projects.listProjects({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.finance.listProjectFinance({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.documents.listDocuments({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listCloseoutReadiness({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
          ])

        const filteredProjects = projectResult.items.filter(
          (project) =>
            matchesProjectOutcomeFocus(project, query?.focus) &&
            matchesProjectOutcomeSearch(project, query?.search),
        )
        const items = buildProjectOutcomeWorkspaceItems(
          filteredProjects,
          financeResult.items,
          documentResult.items,
          closeoutResult.items,
        )

        return {
          workspace,
          summary: {
            totalProjects: items.length,
            budgetOnlyCount: items.filter(
              (item) => item.project.financialMode === 'Budget-Only Project',
            ).length,
            hybridCount: items.filter(
              (item) => item.project.financialMode === 'Hybrid Project',
            ).length,
            readyForSaleCount: items.filter((item) => item.readyForSale).length,
            saleWatchCount: items.filter((item) => item.saleWatch).length,
            carryWatchCount: items.filter((item) => item.carryWatch).length,
            recordedCount: items.filter((item) => item.recordedSale).length,
            projectedOutcomeValue: items.reduce(
              (total, item) => total + getProjectOutcomeValue(item.project.finance),
              0,
            ),
            actualOutcomeValue: items.reduce(
              (total, item) => total + getProjectActualOutcomeValue(item.project.finance),
              0,
            ),
            saleTargetValue: items.reduce(
              (total, item) => total + getProjectDispositionTarget(item.project.finance),
              0,
            ),
            investedValue: items.reduce(
              (total, item) => total + item.project.finance.totalInvested,
              0,
            ),
          },
          focusSummary: buildProjectOutcomeFocusSummary(items),
          items,
          readyLane: items.filter((item) => item.readyForSale).slice(0, 6),
          saleWatchLane: items
            .filter((item) => item.saleWatch || item.carryWatch)
            .slice(0, 6),
          recordedLane: items.filter((item) => item.recordedSale).slice(0, 6),
          projectCoverage: buildProjectOutcomeProjectCoverage(items),
        }
      },
    },

    labor: {
      async getCrewTimeWorkspace(query?: BuildLaborQuery): Promise<CrewTimeWorkspaceView> {
        const [
          workspace,
          laborResult,
          projectResult,
          employeeResult,
          dailyLogResult,
          taskResult,
          expenseResult,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.labor.listLaborEntries(query),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.people.listEmployees(),
          repositories.field.listDailyLogs({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.tasks.listTasks({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.finance.listExpenses({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
        ])

        const items = buildCrewTimeWorkspaceItems(
          laborResult.items,
          projectResult.items,
          employeeResult,
          dailyLogResult.items,
          taskResult.items,
          expenseResult.items,
        )

        return {
          workspace,
          summary: {
            totalEntries: items.length,
            weekHours: items
              .filter((item) => item.thisWeek)
              .reduce((total, item) => total + item.entry.hours, 0),
            weekLaborCost: items
              .filter((item) => item.thisWeek)
              .reduce((total, item) => total + item.entry.laborCost, 0),
            overtimeHours: items.reduce(
              (total, item) => total + item.entry.overtimeHours,
              0,
            ),
            activeProjects: new Set(items.map((item) => item.entry.projectId)).size,
            crewMembers: new Set(items.map((item) => item.entry.employeeId)).size,
            missingCostEntries: items.filter((item) => item.uncosted).length,
            budgetWatchEntries: items.filter((item) => item.budgetWatch).length,
          },
          focusSummary: buildCrewTimeFocusSummary(items),
          items,
          recentEntries: items.slice(0, 6),
          overtimeLane: items.filter((item) => item.overtime).slice(0, 6),
          costWatchLane: items
            .filter((item) => item.uncosted || item.budgetWatch)
            .slice(0, 6),
          projectCoverage: buildCrewTimeProjectCoverage(items),
          crewCoverage: buildCrewTimeCrewCoverage(items),
        }
      },
    },

    fieldCapture: {
      async getFieldCaptureWorkspace(
        query?: BuildFieldCaptureQuery,
      ): Promise<FieldCaptureWorkspaceView> {
        const [workspace, captureResult, projectResult, logResult, permitResult, punchResult, documentResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.fieldCapture.listFieldCaptures(query),
            repositories.projects.listProjects({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listDailyLogs({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listPermits({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listPunchItems({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.documents.listDocuments({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
          ])

        const items = buildFieldCaptureWorkspaceItems(
          captureResult.items,
          projectResult.items,
          logResult.items,
          permitResult.items,
          punchResult.items,
          documentResult.items,
        )

        return {
          workspace,
          summary: {
            totalCaptures: items.length,
            readyOfflineCount: items.filter((item) => item.readyOffline).length,
            markupWatchCount: items.filter((item) => item.markupWatch).length,
            syncWatchCount: items.filter((item) => item.syncWatch).length,
            inspectionProofCount: items.filter((item) => item.inspectionProof).length,
            deliveryProofCount: items.filter((item) => item.deliveryProof).length,
            punchProofCount: items.filter((item) => item.punchProof).length,
            photoCount: items.reduce((total, item) => total + item.capture.photoCount, 0),
            markupCount: items.reduce((total, item) => total + item.capture.markupCount, 0),
            activeProjects: new Set(items.map((item) => item.capture.projectId)).size,
          },
          focusSummary: buildFieldCaptureFocusSummary(items),
          items,
          readyLane: items.filter((item) => item.readyOffline).slice(0, 6),
          markupLane: items.filter((item) => item.markupWatch).slice(0, 6),
          syncLane: items.filter((item) => item.syncWatch).slice(0, 6),
          projectCoverage: buildFieldCaptureProjectCoverage(items),
        }
      },
    },

    rfiSubmittals: {
      async getRfiSubmittalWorkspace(
        query?: BuildRfiSubmittalQuery,
      ): Promise<RfiSubmittalWorkspaceView> {
        const [
          workspace,
          rfiSubmittalResult,
          projectResult,
          vendorResult,
          documentResult,
          communicationResult,
          changeOrderResult,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.rfiSubmittals.listRfiSubmittals(query),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.vendors.listVendors({
            projectId: query?.projectId,
            clientId: query?.clientId,
            vendorId: query?.vendorId,
          }),
          repositories.documents.listDocuments({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.communications.listWorkflowQueue({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.field.listChangeOrders({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
        ])

        const items = buildRfiSubmittalWorkspaceItems(
          rfiSubmittalResult.items,
          projectResult.items,
          vendorResult.items,
          documentResult.items,
          communicationResult.items,
          changeOrderResult.items,
        )

        return {
          workspace,
          summary: {
            totalItems: items.length,
            rfiCount: items.filter((item) => item.record.kind === 'rfi').length,
            submittalCount: items.filter((item) => item.record.kind === 'submittal').length,
            awaitingResponseCount: items.filter((item) => item.awaitingResponse).length,
            returnedCount: items.filter((item) => item.returnedWithComments).length,
            approvalWatchCount: items.filter((item) => item.approvalWatch).length,
            costImpactWatchCount: items.filter((item) => item.costImpactWatch).length,
            scheduleImpactWatchCount: items.filter((item) => item.scheduleImpactWatch).length,
            overdueCount: items.filter((item) => item.overdueResponse).length,
            packetWatchCount: items.filter((item) => !item.packetReady).length,
            activeProjects: new Set(items.map((item) => item.record.projectId)).size,
          },
          focusSummary: buildRfiSubmittalFocusSummary(items),
          items,
          responseLane: items
            .filter((item) => item.awaitingResponse || item.overdueResponse)
            .slice(0, 6),
          reviewLane: items
            .filter(
              (item) =>
                item.returnedWithComments || !item.packetReady || item.scheduleImpactWatch,
            )
            .slice(0, 6),
          approvalLane: items.filter((item) => item.approvalWatch).slice(0, 6),
          projectCoverage: buildRfiSubmittalProjectCoverage(items),
        }
      },
    },

    documents: {
      async getDocumentHub(query?: BuildDocumentQuery): Promise<DocumentHubView> {
        const [defaults, documentResult, storageBuckets, projectRows, activityEvents] = await Promise.all([
          repositories.workspace.getWorkspaceDefaults(),
          repositories.documents.listDocuments(query),
          repositories.documents.listStorageBuckets(),
          repositories.projects.listProjects({
            clientId: query?.clientId,
            projectId: query?.projectId,
          }),
          repositories.workspace.listActivityEvents(),
        ])

        const summary = documentResult.items.reduce(
          (accumulator, document) => ({
            totalDocuments: accumulator.totalDocuments + 1,
            projectVisibleDocuments:
              accumulator.projectVisibleDocuments + (document.projectLevelVisible ? 1 : 0),
            projectHubCount: accumulator.projectHubCount,
            financeSensitiveDocuments:
              accumulator.financeSensitiveDocuments + (document.isFinanceSensitive ? 1 : 0),
            permitDocuments:
              accumulator.permitDocuments + (document.isPermitDocument ? 1 : 0),
            signedDocuments: accumulator.signedDocuments + (document.isSigned ? 1 : 0),
            photoDocuments: accumulator.photoDocuments + (document.isPhoto ? 1 : 0),
            missingCriticalDocuments:
              accumulator.missingCriticalDocuments +
              (document.criticality === 'critical' && document.readiness !== 'ready' ? 1 : 0),
            recentUploads:
              accumulator.recentUploads + (document.uploadedOn >= '2026-02-21' ? 1 : 0),
          }),
          {
            totalDocuments: 0,
            projectVisibleDocuments: 0,
            projectHubCount: 0,
            financeSensitiveDocuments: 0,
            permitDocuments: 0,
            signedDocuments: 0,
            photoDocuments: 0,
            missingCriticalDocuments: 0,
            recentUploads: 0,
          },
        )
        const projectHubs = buildDocumentProjectHubs(projectRows.items, documentResult.items)
        const permissionSummary = buildDocumentPermissionSummary(documentResult.items)
        const auditTrail = buildDocumentAuditTrail(documentResult.items, activityEvents)
        const documentDrilldowns = buildDocumentDrilldowns(
          documentResult.items,
          projectHubs,
          auditTrail,
        )
        const governanceQueue = buildDocumentGovernanceQueue(
          documentResult.items,
          auditTrail,
          projectHubs,
        )
        const shareInvestigations = buildDocumentShareInvestigations(
          documentResult.items,
          auditTrail,
        )
        const governancePresetLanes = buildDocumentGovernancePresetLanes(
          defaults,
          {
            ...summary,
            projectHubCount: projectHubs.length,
          },
          permissionSummary,
          governanceQueue,
          shareInvestigations,
        )

        return {
          summary: {
            ...summary,
            projectHubCount: projectHubs.length,
          },
          governancePresetLanes,
          documents: documentResult.items,
          governanceQueue,
          documentDrilldowns,
          shareInvestigations,
          permissionSummary,
          recentUploads: [...documentResult.items]
            .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
            .slice(0, 6),
          categoryBreakdown: buildDocumentCategoryBreakdown(documentResult.items),
          focusSummary: buildDocumentFocusSummary(documentResult.items),
          projectHubs,
          healthChecks: buildDocumentHealthChecks(projectHubs),
          permissionLanes: buildDocumentPermissionLanes(permissionSummary),
          auditTrail,
          storageBuckets,
        }
      },
    },

    schedule: {
      async getScheduleWorkspace(query?: BuildScheduleQuery): Promise<ScheduleWorkspaceView> {
        const [workspace, defaults, projectResult, permitResult, assignmentResult, vendorResult, logResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.workspace.getWorkspaceDefaults(),
            repositories.projects.listProjects({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listPermits({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.vendors.listVendorAssignments({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.vendors.listVendors({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listDailyLogs({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
          ])

        const items = createScheduleWorkspace(
          projectResult.items,
          permitResult.items,
          assignmentResult.items,
          vendorResult.items,
          logResult.items,
        ).filter(
          (item) =>
            matchesScheduleFocus(item, query?.focus) &&
            matchesScheduleSearch(item, query?.search),
        )

        return {
          workspace,
          summary: {
            totalEvents: items.length,
            inspections: items.filter((item) => item.event.eventType === 'Inspection').length,
            deliveries: items.filter((item) => item.event.eventType === 'Delivery').length,
            milestones: items.filter((item) => item.event.eventType === 'Milestone').length,
            subVisits: items.filter((item) => item.event.eventType === 'Sub Visit').length,
            deadlines: items.filter((item) => item.event.eventType === 'Deadline').length,
            conflictEvents: items.filter((item) => item.conflictWatch).length,
            overdueEvents: items.filter((item) => item.overdue).length,
            activeProjects: new Set(items.map((item) => item.event.projectId)).size,
          },
          items,
          focusSummary: buildScheduleFocusSummary(items),
          presetLanes: buildSchedulePresetLanes(defaults, items),
          upcomingInspections: items
            .filter((item) => item.event.eventType === 'Inspection')
            .slice(0, 6),
          conflictLane: items.filter((item) => item.conflictWatch).slice(0, 8),
          projectSnapshots: buildScheduleProjectSnapshots(items),
        }
      },
    },

    tasks: {
      async getTaskWorkspace(): Promise<TaskWorkspaceView> {
        const [workspace, taskResult, projectResult] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.tasks.listTasks(),
          repositories.projects.listProjects(),
        ])

        const tasks = buildTaskWorkspaceItems(taskResult.items, projectResult.items)
        const recentCompletions = tasks
          .filter((entry) => entry.recentCompletion)
          .sort((left, right) =>
            (right.task.completedDate ?? right.task.dueDate).localeCompare(
              left.task.completedDate ?? left.task.dueDate,
            ),
          )
          .slice(0, 6)

        return {
          workspace,
          summary: {
            totalTasks: tasks.length,
            openTasks: tasks.filter((entry) => entry.task.status === 'Open').length,
            inProgressTasks: tasks.filter((entry) => entry.task.status === 'In Progress').length,
            blockedTasks: tasks.filter((entry) => entry.task.blocked).length,
            overdueTasks: tasks.filter((entry) => entry.overdue).length,
            dueThisWeekTasks: tasks.filter((entry) => entry.dueThisWeek).length,
            highPriorityOpenTasks: tasks.filter(
              (entry) => entry.task.status !== 'Done' && entry.task.priority === 'High',
            ).length,
            recentCompletions: recentCompletions.length,
            activeProjects: new Set(
              tasks
                .filter((entry) => entry.task.status !== 'Done')
                .map((entry) => entry.task.projectId),
            ).size,
            activeAssignees: new Set(
              tasks
                .filter((entry) => entry.task.status !== 'Done')
                .map((entry) => entry.task.assignee),
            ).size,
          },
          tasks,
          blockerLane: tasks
            .filter((entry) => entry.task.blocked || entry.overdue || entry.ownerResponseNeeded)
            .slice(0, 8),
          recentCompletions,
          assigneeLoad: buildTaskAssigneeLoad(tasks).slice(0, 8),
        }
      },
    },

    dailyLogs: {
      async getDailyLogWorkspace(query?: BuildDailyLogQuery): Promise<DailyLogWorkspaceView> {
        const [
          workspace,
          logResult,
          projectResult,
          taskResult,
          permitResult,
          documentResult,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.field.listDailyLogs(query),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.tasks.listTasks({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.field.listPermits({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.documents.listDocuments({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
        ])

        const items = buildDailyLogWorkspaceItems(
          logResult.items,
          projectResult.items,
          taskResult.items,
          permitResult.items,
          documentResult.items,
        )

        return {
          workspace,
          summary: {
            totalLogs: items.length,
            logsThisWeek: items.filter((item) => isWithinCurrentWindow(item.log.date)).length,
            activeProjects: new Set(items.map((item) => item.log.projectId)).size,
            blockerDays: items.filter((item) => item.blockerActive).length,
            deliveryDays: items.filter((item) => item.deliveryActive).length,
            inspectionDays: items.filter((item) => item.inspectionTouch).length,
            ownerFollowUps: items.filter((item) => item.ownerFollowUp).length,
            photoReadyLogs: items.filter((item) => item.photoReady).length,
            safetyWatchDays: items.filter((item) => item.safetyWatch).length,
          },
          logs: items,
          recentLogs: [...items]
            .sort((left, right) => right.log.date.localeCompare(left.log.date))
            .slice(0, 6),
          blockerLane: items.filter((item) => item.blockerActive).slice(0, 6),
          deliveryLane: items
            .filter((item) => item.deliveryActive || item.inspectionTouch || item.ownerFollowUp)
            .slice(0, 6),
          projectSnapshots: buildDailyLogProjectSnapshots(items),
        }
      },
    },

    permits: {
      async getPermitWorkspace(query?: BuildPermitQuery): Promise<PermitWorkspaceView> {
        const [workspace, permitResult, projectResult, documentResult] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.field.listPermits(query),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.documents.listDocuments({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
        ])

        const items = buildPermitWorkspaceItems(
          permitResult.items,
          projectResult.items,
          documentResult.items,
        ).filter(
          (item) =>
            matchesPermitFocus(item, query?.focus) && matchesPermitSearch(item, query?.search),
        )

        const inspections = items
          .flatMap((item) => item.inspections)
          .sort((left, right) => {
            const leftScore =
              (left.correctionCount > 0 ? 200 : 0) +
              (isInspectionScheduled(left.result, left.scheduledDate) ? 120 : 0) +
              (left.closeoutLinked ? 30 : 0)
            const rightScore =
              (right.correctionCount > 0 ? 200 : 0) +
              (isInspectionScheduled(right.result, right.scheduledDate) ? 120 : 0) +
              (right.closeoutLinked ? 30 : 0)

            if (leftScore !== rightScore) {
              return rightScore - leftScore
            }

            return right.scheduledDate.localeCompare(left.scheduledDate)
          })

        return {
          workspace,
          summary: {
            totalPermits: items.length,
            activePermits: items.filter((item) => item.permit.status === 'Active').length,
            scheduledInspections: items.reduce(
              (total, item) => total + item.scheduledInspectionCount,
              0,
            ),
            correctionItems: items.reduce((total, item) => total + item.correctionCount, 0),
            expiringSoon: items.filter((item) => item.expiringSoon).length,
            finalApprovalPending: items.filter((item) => item.finalApprovalPending).length,
            documentWatch: items.filter((item) => item.documentWatch).length,
            closeoutLinked: items.filter((item) => item.closeoutLinked).length,
          },
          permits: items,
          inspections,
          correctionLane: inspections.filter((inspection) => inspection.correctionCount > 0),
          projectSnapshots: buildPermitProjectSnapshots(items),
        }
      },
    },

    changeOrders: {
      async getChangeOrderWorkspace(
        query?: BuildChangeOrderQuery,
      ): Promise<ChangeOrderWorkspaceView> {
        const [workspace, changeOrderResult, projectResult, documentResult, taskResult, logResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.field.listChangeOrders(query),
            repositories.projects.listProjects({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.documents.listDocuments({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.tasks.listTasks({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listDailyLogs({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
          ])

        const items = buildChangeOrderWorkspaceItems(
          changeOrderResult.items,
          projectResult.items,
          documentResult.items,
          taskResult.items,
          logResult.items,
        ).filter(
          (item) =>
            matchesChangeOrderFocus(item, query?.focus) &&
            matchesChangeOrderSearch(item, query?.search),
        )

        return {
          workspace,
          summary: {
            totalChangeOrders: items.length,
            awaitingApproval: items.filter(
              (item) => !isChangeOrderApproved(item.changeOrder.approvalStatus),
            ).length,
            approved: items.filter((item) =>
              isChangeOrderApproved(item.changeOrder.approvalStatus),
            ).length,
            pendingValue: items.reduce(
              (total, item) =>
                total +
                (!isChangeOrderApproved(item.changeOrder.approvalStatus) ? item.netValue : 0),
              0,
            ),
            approvedValue: items.reduce(
              (total, item) =>
                total +
                (isChangeOrderApproved(item.changeOrder.approvalStatus) ? item.netValue : 0),
              0,
            ),
            timeImpactDays: items.reduce(
              (total, item) => total + item.changeOrder.timeExtensionDays,
              0,
            ),
            packetWatch: items.filter((item) => !item.packetReady).length,
            invoiceReady: items.filter((item) => item.invoicingReady).length,
            riskWatch: items.filter((item) => item.marginRisk || item.scheduleRisk).length,
          },
          changeOrders: items,
          approvalLane: items.filter(
            (item) =>
              !isChangeOrderApproved(item.changeOrder.approvalStatus) || !item.packetReady,
          ),
          riskLane: items.filter((item) => item.marginRisk || item.scheduleRisk),
          projectSnapshots: buildChangeOrderProjectSnapshots(items),
        }
      },
    },

    punch: {
      async getPunchWorkspace(query?: BuildPunchQuery): Promise<PunchWorkspaceView> {
        const [workspace, punchResult, projectResult, documentResult, taskResult, logResult, closeoutResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.field.listPunchItems(query),
            repositories.projects.listProjects({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.documents.listDocuments({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.tasks.listTasks({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listDailyLogs({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listCloseoutReadiness({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
          ])

        const items = buildPunchWorkspaceItems(
          punchResult.items,
          projectResult.items,
          documentResult.items,
          taskResult.items,
          logResult.items,
          closeoutResult.items,
        ).filter(
          (item) => matchesPunchFocus(item, query?.focus) && matchesPunchSearch(item, query?.search),
        )

        return {
          workspace,
          summary: {
            totalItems: items.length,
            openItems: items.filter((item) => item.punch.status !== 'Closed').length,
            scheduledItems: items.filter((item) => item.scheduled).length,
            needsReviewItems: items.filter((item) => item.needsReview).length,
            overdueItems: items.filter((item) => item.overdue).length,
            photoWatchItems: items.filter((item) => !item.photoReady).length,
            closeoutReadyItems: items.filter((item) => item.closeoutReady).length,
            activeProjects: new Set(items.map((item) => item.punch.projectId)).size,
            tradesInRotation: new Set(items.map((item) => item.punch.responsibleTrade)).size,
          },
          items,
          overdueLane: items.filter((item) => item.overdue),
          reviewLane: items.filter(
            (item) => item.needsReview || item.waitingOnMaterials || !item.photoReady,
          ),
          projectSnapshots: buildPunchProjectSnapshots(items),
        }
      },
    },

    closeout: {
      async getCloseoutWorkspace(query?: BuildCloseoutQuery): Promise<CloseoutWorkspaceView> {
        const [workspace, closeoutResult, projectResult, documentResult, invoiceResult, permitResult, punchResult] =
          await Promise.all([
            repositories.workspace.getWorkspace(),
            repositories.field.listCloseoutReadiness(query),
            repositories.projects.listProjects({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.documents.listDocuments({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.finance.listInvoices({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listPermits({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
            repositories.field.listPunchItems({
              projectId: query?.projectId,
              clientId: query?.clientId,
            }),
          ])

        const items = buildCloseoutWorkspaceItems(
          closeoutResult.items,
          projectResult.items,
          documentResult.items,
          invoiceResult.items,
          permitResult.items,
          punchResult.items,
        ).filter(
          (item) =>
            matchesCloseoutFocus(item, query?.focus) &&
            matchesCloseoutSearch(item, query?.search),
        )

        const turnoverLane = items.filter(
          (item) => item.signoffPending || item.inspectionPending || item.punchOpen || !item.packetReady,
        )
        const warrantyLane = items
          .flatMap((item) => item.warrantyIssueViews)
          .filter((entry) => entry.issue.status !== 'resolved')

        return {
          workspace,
          summary: {
            totalPackages: items.length,
            turnoverReady: items.filter(
              (item) =>
                item.packetReady &&
                !item.signoffPending &&
                !item.inspectionPending &&
                !item.punchOpen,
            ).length,
            signoffPending: items.filter((item) => item.signoffPending).length,
            invoiceWatch: items.filter((item) => !item.finalInvoiceReady).length,
            inspectionWatch: items.filter((item) => item.inspectionPending).length,
            punchWatch: items.filter((item) => item.punchOpen).length,
            ownerShareReady: items.filter((item) => item.ownerShareReady).length,
            activeWarrantyItems: items.reduce(
              (total, item) => total + item.activeWarrantyItems,
              0,
            ),
            openWarrantyIssues: items.reduce(
              (total, item) => total + item.openWarrantyIssues,
              0,
            ),
          },
          items,
          turnoverLane,
          warrantyLane,
          focusSummary: buildCloseoutFocusSummary(items),
          projectSnapshots: buildCloseoutProjectSnapshots(items),
        }
      },
    },

    vendors: {
      async getVendorWorkspace(query?: BuildVendorQuery): Promise<VendorWorkspaceView> {
        const repoQuery = {
          vendorId: query?.vendorId,
          projectId: query?.projectId,
          clientId: query?.clientId,
          statuses: query?.statuses,
          limit: query?.limit,
          partnerKind: query?.partnerKind,
          trade: query?.trade,
        }

        const [
          workspace,
          vendorResult,
          assignmentResult,
          documentResult,
          projectResult,
          taskResult,
          permitResult,
          punchResult,
        ] = await Promise.all([
          repositories.workspace.getWorkspace(),
          repositories.vendors.listVendors(repoQuery),
          repositories.vendors.listVendorAssignments(repoQuery),
          repositories.vendors.listVendorDocuments(repoQuery),
          repositories.projects.listProjects({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.tasks.listTasks({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.field.listPermits({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
          repositories.field.listPunchItems({
            projectId: query?.projectId,
            clientId: query?.clientId,
          }),
        ])

        const items = buildVendorWorkspaceItems(
          vendorResult.items,
          assignmentResult.items,
          documentResult.items,
          projectResult.items,
          taskResult.items,
          permitResult.items,
          punchResult.items,
        ).filter((item) => matchesVendorFocus(item, query?.focus) && matchesVendorSearch(item, query?.search))

        return {
          workspace,
          summary: {
            totalPartners: items.length,
            subcontractors: items.filter((item) => item.vendor.vendorKind === 'subcontractor').length,
            suppliers: items.filter((item) => item.vendor.vendorKind === 'vendor').length,
            activeThisWeek: items.filter((item) => item.scheduledThisWeekCount > 0).length,
            complianceWatch: items.filter((item) => item.vendor.complianceStatus !== 'current').length,
            paymentWatch: items.filter((item) => item.vendor.paymentWatchStatus !== 'clear').length,
            packetReady: items.filter((item) => item.vendor.packetReady).length,
            activeProjects: new Set(
              items.flatMap((item) => item.linkedProjects.map((project) => project.id)),
            ).size,
            atRiskPartners: items.filter((item) => item.atRisk).length,
          },
          partners: items,
          tradeBreakdown: buildVendorTradeBreakdown(items),
          projectCoverage: buildVendorProjectCoverage(items),
          recentSignals: buildVendorSignals(items),
        }
      },
    },

    operations: {
      async getOperationsReadiness(): Promise<OperationsReadinessView> {
        const [taskResult, dailyLogs, permits, changeOrders, punchItems, closeoutReadiness] =
          await Promise.all([
            repositories.tasks.listTasks(),
            repositories.field.listDailyLogs(),
            repositories.field.listPermits(),
            repositories.field.listChangeOrders(),
            repositories.field.listPunchItems(),
            repositories.field.listCloseoutReadiness(),
          ])

        return {
          taskCount: taskResult.total,
          dailyLogCount: dailyLogs.total,
          permitCount: permits.total,
          changeOrderCount: changeOrders.total,
          punchCount: punchItems.total,
          closeoutCount: closeoutReadiness.total,
        }
      },
    },

    chat: createChatService(),
  }

  return services
}
