import type {
  ClientDirectorySummary,
  OperationsReadinessView,
  SettingsWorkspaceView,
  WorkspaceChecklistItem,
  WorkspaceSetupProgressView,
  WorkspaceSignalItem,
  WorkspaceShellView,
} from './contracts'
import type {
  BuildClientAggregate,
  BuildDocumentAggregate,
  BuildFinanceAggregate,
} from '../data/backendTypes'

const TODAY = new Date().toISOString().split('T')[0]

export function buildClientDirectorySummary(
  rows: BuildClientAggregate[],
  linkedProjectFinance: Array<{ clientId: string; outstanding: number }>,
): ClientDirectorySummary {
  return {
    totalClients: rows.length,
    activeClients: rows.filter((client) => client.status === 'Active').length,
    pendingApprovals: rows.reduce((total, client) => total + client.openApprovalCount, 0),
    outstandingBalances: linkedProjectFinance.reduce(
      (total, entry) => total + entry.outstanding,
      0,
    ),
    repeatClients: rows.filter(
      (client) =>
        client.lifecycleStage === 'Repeat Client' ||
        client.type.includes('Repeat') ||
        client.propertyList.length > 1,
    ).length,
    atRiskAccounts: rows.filter(
      (client) => client.status === 'Watch' || client.openApprovalCount > 0,
    ).length,
  }
}

export function buildWorkspaceChecklist(
  shell: WorkspaceShellView,
  financeRows: BuildFinanceAggregate[],
  documentRows: BuildDocumentAggregate[],
): WorkspaceChecklistItem[] {
  const adminLocked = shell.featureFlags.some(
    (entry) => entry.moduleKey === 'admin' && entry.locked,
  )

  return [
    {
      id: 'workspace-pages',
      label: 'Company Workspace page family',
      detail: 'Company Workspace, Team, and Settings now share a page-based company control structure.',
      status: 'ready',
      route: '/company-workspace',
    },
    {
      id: 'team-access',
      label: 'Team and access readiness',
      detail: `${shell.employees.length} employee records and ${shell.accessPolicies.length} access notes are staged locally.`,
      status:
        shell.employees.length > 0 && shell.accessPolicies.length > 0 ? 'ready' : 'watch',
      route: '/team',
    },
    {
      id: 'communication-presets',
      label: 'Communication preset follow-through',
      detail: `${shell.defaults.communicationPresetKeys.length} communication presets are staged locally, but owner update and closeout packet defaults still need setup follow-through.`,
      status: shell.defaults.communicationPresetKeys.length > 0 ? 'watch' : 'blocked',
      route: '/settings?editor=owner-update',
    },
    {
      id: 'finance-depth',
      label: 'Finance preset depth',
      detail: `${shell.defaults.financePresetKeys.length} finance presets are staged locally, and ${financeRows.filter((entry) => entry.snapshot.outstandingReceivables > 0).length} receivable-watch jobs still need stronger report-pack and collections defaults.`,
      status: 'watch',
      route: '/settings?editor=finance-preset',
    },
    {
      id: 'document-depth',
      label: 'Document governance depth',
      detail: `${shell.defaults.documentGovernanceKeys.length} document-governance presets are staged locally, but ${documentRows.length} document records still need deeper visibility and critical-doc defaults.`,
      status: 'watch',
      route: '/settings?editor=document-governance',
    },
    {
      id: 'schedule-presets',
      label: 'Schedule coordination presets',
      detail: `${shell.defaults.schedulePresetKeys.length} schedule presets are staged locally, but field timing, inspection notice, and access-window defaults still need follow-through.`,
      status: shell.defaults.schedulePresetKeys.length > 0 ? 'watch' : 'blocked',
      route: '/settings?editor=schedule-preset',
    },
    {
      id: 'admin-audit',
      label: 'Audit and feature-control maturity',
      detail: adminLocked
        ? 'Admin remains intentionally locked until audit, feature-control, and plan readiness catch up.'
        : 'Admin controls are available for the next parity wave.',
      status: adminLocked ? 'blocked' : 'ready',
      route: '/admin',
    },
    {
      id: 'live-backend',
      label: 'Dedicated Build backend hookup',
      detail: 'Still blocked until Abzal Build receives its own authorized Supabase project and Build-only keys.',
      status: 'blocked',
    },
  ]
}

export function buildWorkspaceSetupProgress(
  checklist: WorkspaceChecklistItem[],
): WorkspaceSetupProgressView {
  const readyStages = checklist.filter((item) => item.status === 'ready').length
  const watchStages = checklist.filter((item) => item.status === 'watch').length
  const blockedStages = checklist.filter((item) => item.status === 'blocked').length
  const totalStages = checklist.length
  const completionPercent =
    totalStages === 0 ? 0 : Math.round((readyStages / totalStages) * 100)
  const nextStep =
    checklist.find((item) => item.status === 'watch' && item.route) ??
    checklist.find((item) => item.status === 'watch') ??
    checklist.find((item) => item.status === 'blocked' && item.route) ??
    checklist.find((item) => item.status === 'blocked') ??
    checklist[0]

  return {
    totalStages,
    readyStages,
    watchStages,
    blockedStages,
    completionPercent,
    nextStepLabel: nextStep?.label ?? 'No setup stage selected',
    nextStepDetail:
      nextStep?.detail ?? 'Add workspace setup stages to surface the next recommended move.',
    nextStepRoute: nextStep?.route,
  }
}

export function buildCompanyWorkspaceSignals(
  documents: BuildDocumentAggregate[],
  dailyLogs: Array<{
    id: string
    projectId: string
    projectName: string
    date: string
    workCompleted: string
    blockers: string
  }>,
  permits: Array<{
    id: string
    projectName: string
    permitType: string
    inspections: Array<{
      id: string
      inspectionType: string
      scheduledDate: string
      result: string
    }>
  }>,
  financeRows: BuildFinanceAggregate[],
): WorkspaceSignalItem[] {
  const documentSignals = documents.slice(0, 4).map((document) => ({
    id: `document-${document.id}`,
    date: document.uploadedOn,
    title: 'Document staged',
    detail: `${document.name} · ${document.sourceLabel}`,
    moduleLabel: 'Documents',
    tone:
      document.bucketKey === 'closeout-files'
        ? ('success' as const)
        : document.bucketKey === 'client-files'
          ? ('warning' as const)
        : ('info' as const),
  }))

  const logSignals = dailyLogs.slice(0, 4).map((log) => ({
    id: `log-${log.id}`,
    date: log.date,
    title: 'Daily log captured',
    detail: `${log.projectName} · ${log.workCompleted}`,
    moduleLabel: 'Field',
    tone: log.blockers ? ('warning' as const) : ('info' as const),
  }))

  const inspectionSignals = permits
    .flatMap((permit) =>
      permit.inspections.map((inspection) => ({
        id: `inspection-${inspection.id}`,
        date: inspection.scheduledDate,
        title: inspection.inspectionType,
        detail: `${permit.projectName} · ${permit.permitType} · ${inspection.result}`,
        moduleLabel: 'Schedule',
        tone:
          inspection.result === 'Scheduled'
            ? ('warning' as const)
            : ('success' as const),
      })),
    )
    .filter((inspection) => inspection.date >= TODAY)
    .slice(0, 4)

  const receivableSignals = financeRows
    .filter((entry) => entry.snapshot.outstandingReceivables > 0)
    .map((entry) => ({
      id: `finance-${entry.projectId}`,
      date: entry.updatedAt,
      title: 'Receivable watch',
      detail: `${entry.projectName} · ${entry.lastCollectionNote}`,
      moduleLabel: 'Finance',
      tone: 'warning' as const,
    }))
    .slice(0, 4)

  return [...documentSignals, ...logSignals, ...inspectionSignals, ...receivableSignals]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 8)
}

export function buildSettingsSections(
  shellView: WorkspaceShellView,
  operations: OperationsReadinessView,
): SettingsWorkspaceView['settingsSections'] {
  return [
    {
      id: 'workspace-defaults',
      title: 'Workspace defaults',
      detail: `Phase templates, ${shellView.defaults.documentCategorySet.length} document categories, ${shellView.defaults.budgetCategorySet.length} budget categories, and ${shellView.defaults.schedulePresetKeys.length} schedule presets are staged locally.`,
      status: 'ready',
    },
    {
      id: 'communications',
      title: 'Communication templates and outbound posture',
      detail: `${shellView.defaults.communicationPresetKeys.length} communication presets and local outbound workflow structure are now staged for future owner, billing, and approval messaging.`,
      status: 'watch',
    },
    {
      id: 'role-access',
      title: 'Role and access readiness',
      detail: `${shellView.accessPolicies.length} access policies and ${shellView.routeAccess.filter((route) => route.state !== 'visible').length} route guards are draft-ready.`,
      status: 'watch',
    },
    {
      id: 'admin-controls',
      title: 'Admin and feature controls',
      detail: `${shellView.featureOverrides.filter((entry) => entry.state === 'override-ready').length} control previews are ready, but live execution remains blocked.`,
      status: 'watch',
    },
    {
      id: 'activity-readiness',
      title: 'Activity and audit readiness',
      detail: `${shellView.userAccounts.filter((account) => account.activityVisibilityReady).length} user accounts are already mapped for future activity visibility.`,
      status: 'watch',
    },
    {
      id: 'preset-coverage',
      title: 'Finance, schedule, and governance presets',
      detail: `${shellView.defaults.financePresetKeys.length} finance presets, ${shellView.defaults.schedulePresetKeys.length} schedule presets, and ${shellView.defaults.documentGovernanceKeys.length} document-governance presets are now staged for broader shared-core workflow coverage.`,
      status: 'watch',
    },
    {
      id: 'operations-links',
      title: 'Operations-linked settings',
      detail: `${operations.taskCount} tasks, ${operations.permitCount} permits, and ${operations.closeoutCount} closeout items still depend on future settings/admin depth.`,
      status: 'blocked',
    },
  ]
}
