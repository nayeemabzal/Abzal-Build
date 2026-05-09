import type {
  TeamMemberWorkspaceView,
  TeamActionQueueItem,
  TeamRouteCoverageItem,
  TeamSeatCoverageItem,
  TeamMemberRouteScopeItem,
  TeamCoverageRecoveryItem,
  TeamHandoffInvestigationView,
  TeamActivityInvestigationView,
  TeamWorkflowPathItem,
  TeamMemberDrilldownView,
  TeamGuardInvestigationView,
  TeamWorkspaceView,
} from './contracts'
import type {
  BuildAccessPolicyRecord,
  BuildClientAggregate,
  BuildDailyLogAggregate,
  BuildDocumentAggregate,
  BuildEmployeeRecord,
  BuildFinanceAggregate,
  BuildProjectAggregate,
  BuildRouteAccessDraft,
  BuildTaskAggregate,
  BuildUserAccountDraft,
} from '../data/backendTypes'
import { TODAY, WEEK_END, isWithinCurrentWindow } from './serviceConstants'
import { formatCurrency } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

export function buildRoleAccessSummary(
  role: BuildEmployeeRecord['role'],
  accessPolicies: BuildAccessPolicyRecord[],
) {
  const rolePolicies = accessPolicies.filter((policy) => policy.role === role)

  return rolePolicies.reduce(
    (summary, policy) => ({
      read: summary.read + (policy.accessLevel === 'read' ? 1 : 0),
      write:
        summary.write +
        (policy.accessLevel === 'write' || policy.accessLevel === 'admin' ? 1 : 0),
      admin: summary.admin + (policy.accessLevel === 'admin' ? 1 : 0),
    }),
    {
      read: 0,
      write: 0,
      admin: 0,
    },
  )
}

export function buildTeamSnapshots(
  employees: BuildEmployeeRecord[],
  userAccounts: BuildUserAccountDraft[],
  accessPolicies: BuildAccessPolicyRecord[],
  clients: BuildClientAggregate[],
  projects: BuildProjectAggregate[],
  financeRows: BuildFinanceAggregate[],
  documents: BuildDocumentAggregate[],
  tasks: BuildTaskAggregate[],
  dailyLogs: Array<{
    id: string
    projectId: string
    projectName: string
    date: string
    workCompleted: string
  }>,
): TeamMemberWorkspaceView[] {
  return employees.map((employee) => {
    const userAccount =
      userAccounts.find((entry) => entry.employeeId === employee.id) ?? null
    const relatedClients = clients.filter(
      (client) => client.relationshipOwner === employee.displayName,
    )

    const projectMatches = projects.filter(
      (project) =>
        project.siteLead === employee.displayName ||
        project.team.some((member) => member.name === employee.displayName),
    )

    const relatedProjectIds = new Set(projectMatches.map((project) => project.id))
    const exactTaskMatches = tasks.filter(
      (task) => task.assignee === employee.displayName && task.status !== 'Done',
    )
    const projectTaskMatches =
      employee.role === 'project-manager'
        ? tasks.filter(
            (task) => relatedProjectIds.has(task.projectId) && task.status !== 'Done',
          )
        : []

    const uniqueTasks = Array.from(
      new Map(
        [...exactTaskMatches, ...projectTaskMatches].map((task) => [task.id, task]),
      ).values(),
    )

    const relatedLogs = dailyLogs.filter((log) => relatedProjectIds.has(log.projectId))
    const weeklyLogs = relatedLogs.filter((log) => isWithinCurrentWindow(log.date))
    const relatedClientIds = new Set(relatedClients.map((client) => client.id))

    const relatedFinanceRows =
      employee.role === 'accounting'
        ? financeRows
        : financeRows.filter(
            (entry) =>
              relatedProjectIds.has(entry.projectId) || relatedClientIds.has(entry.clientId),
          )

    const receivableWatchRows = relatedFinanceRows.filter(
      (entry) => entry.snapshot.outstandingReceivables > 0,
    )

    const roleFallbackAssignments =
      employee.role === 'accounting'
        ? ['Collections watch']
        : employee.status === 'invited'
          ? ['Invitation pending']
          : ['No live assignment linked yet']

    const currentAssignments = [
      ...projectMatches.map((project) => project.name),
      ...relatedClients.map((client) => client.name),
    ]

    const assignmentList = Array.from(new Set(currentAssignments)).slice(0, 3)
    const currentLocation =
      projectMatches[0]?.name ??
      relatedClients[0]?.propertyList[0] ??
      (employee.role === 'accounting'
        ? 'Finance and collections lane'
        : employee.status === 'invited'
          ? 'Invite pending'
          : 'Office coordination')

    const latestDocument = documents
      .filter(
        (document) =>
          (document.projectId ? relatedProjectIds.has(document.projectId) : false) ||
          (document.clientId ? relatedClientIds.has(document.clientId) : false),
      )
      .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))[0]

    const latestLog = [...relatedLogs].sort((left, right) =>
      right.date.localeCompare(left.date),
    )[0]

    const latestTask = [...uniqueTasks].sort((left, right) =>
      right.dueDate.localeCompare(left.dueDate),
    )[0]

    const latestFinance = [...receivableWatchRows].sort((left, right) =>
      right.updatedAt.localeCompare(left.updatedAt),
    )[0]

    const latestActivityCandidates = [
      latestDocument
        ? {
            date: latestDocument.uploadedOn,
            detail: `Document touch on ${latestDocument.sourceLabel}`,
          }
        : null,
      latestLog
        ? {
            date: latestLog.date,
            detail: `Site log on ${latestLog.projectName}`,
          }
        : null,
      latestTask
        ? {
            date: latestTask.dueDate,
            detail: `Task pressure on ${latestTask.projectName}`,
          }
        : null,
      latestFinance
        ? {
            date: latestFinance.updatedAt,
            detail: `Collections watch on ${latestFinance.projectName}`,
          }
        : null,
    ]
      .filter(Boolean)
      .sort((left, right) => right!.date.localeCompare(left!.date))[0]

    return {
      employee,
      activeProjectCount: projectMatches.length,
      relationshipCount: relatedClients.length,
      openTaskCount: uniqueTasks.length,
      dueThisWeekCount: uniqueTasks.filter((task) => task.dueDate <= WEEK_END).length,
      dailyLogCount: weeklyLogs.length,
      receivableWatchCount: receivableWatchRows.length,
      currentAssignments: assignmentList.length ? assignmentList : roleFallbackAssignments,
      currentLocation,
      accessSummary: buildRoleAccessSummary(employee.role, accessPolicies),
      userAccount,
      activityVisibilityReady: userAccount?.activityVisibilityReady ?? false,
      lastActivityDate: latestActivityCandidates?.date,
      lastActivityDetail:
        latestActivityCandidates?.detail ??
        (employee.status === 'invited'
          ? 'Invitation has not been accepted yet.'
          : 'No recent local activity is mapped to this role yet.'),
    }
  })
}

export function buildAccessMatrix(accessPolicies: BuildAccessPolicyRecord[]): TeamWorkspaceView['accessMatrix'] {
  const roles = [...new Set(accessPolicies.map((policy) => policy.role))]

  return roles.map((role) => {
    const rolePolicies = accessPolicies.filter((policy) => policy.role === role)

    return rolePolicies.reduce(
      (summary, policy) => ({
        role,
        read: summary.read + (policy.accessLevel === 'read' ? 1 : 0),
        write:
          summary.write +
          (policy.accessLevel === 'write' || policy.accessLevel === 'admin' ? 1 : 0),
        admin: summary.admin + (policy.accessLevel === 'admin' ? 1 : 0),
      }),
      {
        role,
        read: 0,
        write: 0,
        admin: 0,
      },
    )
  })
}

export function getAccessRoleRank(role: BuildEmployeeRecord['role']) {
  const ranking: Record<BuildEmployeeRecord['role'], number> = {
    viewer: 0,
    'field-lead': 1,
    coordinator: 2,
    accounting: 2,
    'project-manager': 3,
    admin: 4,
    owner: 5,
  }

  return ranking[role]
}

export function roleMeetsMinimumAccess(
  candidateRole: BuildEmployeeRecord['role'],
  minimumRole: BuildRouteAccessDraft['minimumRole'],
) {
  return getAccessRoleRank(candidateRole) >= getAccessRoleRank(minimumRole)
}

export function buildTeamActionQueue(
  employees: TeamMemberWorkspaceView[],
  routeAccess: BuildRouteAccessDraft[],
): TeamActionQueueItem[] {
  const queue: TeamActionQueueItem[] = []

  employees.forEach((entry) => {
    if (entry.employee.status === 'invited') {
      queue.push({
        id: `invite-${entry.employee.id}`,
        category: 'invite',
        status: 'watch',
        title: `Finish invite for ${entry.employee.displayName}`,
        detail: entry.userAccount
          ? `${entry.userAccount.accountType} seat is staged locally and still needs the future auth-backed acceptance path.`
          : 'Employee record exists, but account staging still needs to be finalized in the local-only roster.',
        ownerLabel: 'Invite posture',
        route: '/team',
        targetEmployeeId: entry.employee.id,
      })
    }

    if (
      entry.employee.status === 'active' &&
      !entry.userAccount &&
      (entry.accessSummary.write > 0 || entry.accessSummary.admin > 0)
    ) {
      queue.push({
        id: `access-${entry.employee.id}`,
        category: 'access',
        status: 'blocked',
        title: `Stage account coverage for ${entry.employee.displayName}`,
        detail:
          'This member carries write or admin-ready access posture in policy drafts, but no staged user account is attached yet.',
        ownerLabel: 'Access coverage',
        route: '/settings',
        targetEmployeeId: entry.employee.id,
      })
    }

    if (
      entry.employee.status === 'inactive' &&
      (entry.activeProjectCount > 0 || entry.openTaskCount > 0)
    ) {
      queue.push({
        id: `lifecycle-${entry.employee.id}`,
        category: 'lifecycle',
        status: 'blocked',
        title: `Resolve inactive handoff for ${entry.employee.displayName}`,
        detail:
          'The member is inactive locally, but project coverage or open work still appears tied to this record.',
        ownerLabel: 'Lifecycle watch',
        route: '/team',
        targetEmployeeId: entry.employee.id,
      })
    }

    if (
      entry.employee.status === 'active' &&
      entry.userAccount &&
      !entry.activityVisibilityReady
    ) {
      queue.push({
        id: `activity-${entry.employee.id}`,
        category: 'lifecycle',
        status: 'watch',
        title: `Complete activity visibility for ${entry.employee.displayName}`,
        detail:
          'The account is active, but activity visibility still needs to be completed before deeper audit follow-through exists.',
        ownerLabel: 'Activity readiness',
        route: '/activity',
        targetEmployeeId: entry.employee.id,
      })
    }
  })

  routeAccess
    .filter((entry) => entry.state !== 'visible')
    .forEach((entry) => {
      queue.push({
        id: `route-${entry.id}`,
        category: 'access',
        status: entry.state === 'guard-ready' ? 'watch' : 'blocked',
        title: `${entry.label} still needs enforced access`,
        detail: entry.note,
        ownerLabel: 'Route gating',
        route: '/admin',
      })
    })

  const statusRank: Record<TeamActionQueueItem['status'], number> = {
    blocked: 0,
    watch: 1,
    ready: 2,
  }

  return queue.sort((left, right) => {
    const statusDelta = statusRank[left.status] - statusRank[right.status]

    if (statusDelta !== 0) {
      return statusDelta
    }

    return left.title.localeCompare(right.title)
  })
}

export function buildTeamRouteCoverage(
  routeAccess: BuildRouteAccessDraft[],
  employees: TeamMemberWorkspaceView[],
): TeamRouteCoverageItem[] {
  return routeAccess
    .map((entry) => ({
      id: entry.id,
      label: entry.label,
      route: entry.route,
      moduleKey: entry.moduleKey,
      minimumRole: entry.minimumRole,
      state: entry.state,
      eligibleMemberCount: employees.filter(
        (employee) =>
          employee.employee.status === 'active' &&
          roleMeetsMinimumAccess(employee.employee.role, entry.minimumRole),
      ).length,
      note: entry.note,
    }))
    .sort((left, right) => {
      const stateRank = (state: TeamRouteCoverageItem['state']) =>
        state === 'locked' ? 0 : state === 'guard-ready' ? 1 : 2

      const delta = stateRank(left.state) - stateRank(right.state)

      if (delta !== 0) {
        return delta
      }

      return left.label.localeCompare(right.label)
    })
}

export function buildTeamSeatCoverage(
  employees: TeamMemberWorkspaceView[],
  routeCoverage: TeamRouteCoverageItem[],
  actionQueue: TeamActionQueueItem[],
): TeamSeatCoverageItem[] {
  const seatConfigs = [
    {
      id: 'owner-admin',
      label: 'Owner And Admin Coverage',
      detail:
        'Company controls, feature posture, activity visibility, and route-guard review readiness.',
      matches: (entry: TeamMemberWorkspaceView) =>
        entry.employee.role === 'owner' || entry.employee.role === 'admin',
    },
    {
      id: 'office-ops',
      label: 'Office And Coordination Coverage',
      detail:
        'Client communication, document movement, schedule follow-through, and workspace routing.',
      matches: (entry: TeamMemberWorkspaceView) => entry.employee.role === 'coordinator',
    },
    {
      id: 'project-delivery',
      label: 'Project Delivery Coverage',
      detail:
        'Projects, field execution, permits, scheduling, and owner-facing project workflow coverage.',
      matches: (entry: TeamMemberWorkspaceView) =>
        entry.employee.role === 'project-manager' || entry.employee.role === 'field-lead',
    },
    {
      id: 'finance-ops',
      label: 'Finance Coverage',
      detail:
        'Billing, receivable watch, finance reporting posture, and sensitive document visibility.',
      matches: (entry: TeamMemberWorkspaceView) => entry.employee.role === 'accounting',
    },
  ] as const

  return seatConfigs.map((config) => {
    const matchingEmployees = employees.filter(config.matches)
    const activeEmployees = matchingEmployees.filter(
      (entry) => entry.employee.status === 'active',
    )
    const invitedCount = matchingEmployees.filter(
      (entry) =>
        entry.employee.status === 'invited' || entry.userAccount?.status === 'invited',
    ).length
    const accountCount = matchingEmployees.filter((entry) => Boolean(entry.userAccount)).length
    const routeCoverageCount = routeCoverage.filter((route) =>
      activeEmployees.some((entry) =>
        roleMeetsMinimumAccess(entry.employee.role, route.minimumRole),
      ),
    ).length
    const exceptionCount = actionQueue.filter((item) =>
      matchingEmployees.some((entry) => item.targetEmployeeId === entry.employee.id),
    ).length

    const status: TeamSeatCoverageItem['status'] =
      matchingEmployees.length === 0
        ? 'blocked'
        : exceptionCount > 0 || accountCount < activeEmployees.length
          ? 'blocked'
          : invitedCount > 0
            ? 'watch'
            : 'ready'

    return {
      id: config.id,
      label: config.label,
      detail: config.detail,
      status,
      memberCount: matchingEmployees.length,
      accountCount,
      invitedCount,
      routeCoverageCount,
    }
  })
}

export function buildTeamMemberRouteScope(
  employee: TeamMemberWorkspaceView,
  routeCoverage: TeamRouteCoverageItem[],
): TeamMemberRouteScopeItem[] {
  return routeCoverage
    .filter((entry) => roleMeetsMinimumAccess(employee.employee.role, entry.minimumRole))
    .map((entry) => ({
      id: entry.id,
      label: entry.label,
      route: entry.route,
      minimumRole: entry.minimumRole,
      state: entry.state,
    }))
}

export function buildTeamMemberDrilldowns(
  employees: TeamMemberWorkspaceView[],
  routeCoverage: TeamRouteCoverageItem[],
  accessPolicies: BuildAccessPolicyRecord[],
  actionQueue: TeamActionQueueItem[],
  projects: BuildProjectAggregate[],
  financeRows: BuildFinanceAggregate[],
  tasks: BuildTaskAggregate[],
  dailyLogs: BuildDailyLogAggregate[],
): TeamMemberDrilldownView[] {
  return employees.map((entry) => {
    const scope = buildTeamMemberRouteScope(entry, routeCoverage)
    const policyNotes = accessPolicies
      .filter((policy) => policy.role === entry.employee.role)
      .map(
        (policy) =>
          `${policy.moduleKey}: ${policy.accessLevel.toUpperCase()} · ${policy.note}`,
      )
      .slice(0, 5)
    const linkedProjects = projects
      .filter(
        (project) =>
          project.siteLead === entry.employee.displayName ||
          project.team.some((member) => member.name === entry.employee.displayName),
      )
      .map((project) => {
        const teamAssignment = project.team.find(
          (member) => member.name === entry.employee.displayName,
        )
        const relatedProjectTasks = tasks.filter(
          (task) =>
            task.projectId === project.id &&
            task.status !== 'Done' &&
            (task.assignee === entry.employee.displayName ||
              project.siteLead === entry.employee.displayName),
        )
        const financeRow = financeRows.find((row) => row.projectId === project.id)
        const logsThisWeek = dailyLogs.filter(
          (log) => log.projectId === project.id && isWithinCurrentWindow(log.date),
        ).length

        return {
          projectId: project.id,
          projectName: project.name,
          projectStatus: project.status,
          currentPhase: project.currentPhase,
          roleLabel:
            project.siteLead === entry.employee.displayName
              ? 'Site lead'
              : teamAssignment?.role ?? 'Team coverage',
          nextMilestoneDate: project.nextMilestoneDate,
          openTaskCount: relatedProjectTasks.length,
          receivableWatchAmount: financeRow?.snapshot.outstandingReceivables ?? 0,
          logsThisWeek,
        }
      })
      .sort((left, right) => {
        const leftScore =
          left.openTaskCount * 10 + (left.receivableWatchAmount > 0 ? 5 : 0) + left.logsThisWeek
        const rightScore =
          right.openTaskCount * 10 +
          (right.receivableWatchAmount > 0 ? 5 : 0) +
          right.logsThisWeek

        if (leftScore !== rightScore) {
          return rightScore - leftScore
        }

        return left.nextMilestoneDate.localeCompare(right.nextMilestoneDate)
      })
      .slice(0, 4)

    return {
      employeeId: entry.employee.id,
      accountLabel: entry.userAccount
        ? `${entry.userAccount.accountType} · ${entry.userAccount.status}`
        : 'No staged user account',
      policyNotes,
      featureScope: entry.userAccount?.featureScope ?? [],
      linkedProjects,
      coverageRecovery: [],
      workflowPaths: [],
      readyRoutes: scope.filter((item) => item.state === 'visible'),
      watchRoutes: scope.filter((item) => item.state === 'guard-ready'),
      blockedRoutes: scope.filter((item) => item.state === 'locked'),
      nextActions: actionQueue.filter((item) => item.targetEmployeeId === entry.employee.id).slice(0, 4),
    }
  })
}

export function buildTeamMemberWorkflowPaths(
  employees: TeamMemberWorkspaceView[],
  memberDrilldowns: TeamMemberDrilldownView[],
  activityInvestigations: TeamActivityInvestigationView[],
  handoffInvestigations: TeamHandoffInvestigationView[],
): TeamMemberDrilldownView[] {
  return memberDrilldowns.map((drilldown) => {
    const employee = employees.find((entry) => entry.employee.id === drilldown.employeeId)

    if (!employee) {
      return drilldown
    }

    const matchingActivity = activityInvestigations.filter(
      (entry) => entry.employeeId === drilldown.employeeId,
    )
    const matchingHandoffs = handoffInvestigations.filter(
      (entry) => entry.employeeId === drilldown.employeeId,
    )
    const topProject = drilldown.linkedProjects[0]
    const totalReceivableWatch = drilldown.linkedProjects.reduce(
      (sum, project) => sum + project.receivableWatchAmount,
      0,
    )
    const projectLogCount = drilldown.linkedProjects.reduce(
      (sum, project) => sum + project.logsThisWeek,
      0,
    )

    const workflowPaths: TeamWorkflowPathItem[] = []

    if (topProject) {
      workflowPaths.push({
        id: `workflow-project-${drilldown.employeeId}`,
        label: 'Open top job',
        route: getProjectDetailPath(topProject.projectId, 'Team / Vendors'),
        status:
          topProject.receivableWatchAmount > 0 || topProject.openTaskCount > 4
            ? 'watch'
            : 'ready',
        detail: `${topProject.projectName} is the strongest current operating context for ${employee.employee.displayName}.`,
        metric: `${topProject.openTaskCount} open tasks · ${topProject.roleLabel}`,
      })
    }

    if (employee.openTaskCount > 0 || matchingHandoffs.some((entry) => entry.openTaskCount > 0)) {
      workflowPaths.push({
        id: `workflow-tasks-${drilldown.employeeId}`,
        label: 'Review task load',
        route: '/tasks',
        status: employee.openTaskCount > 6 ? 'blocked' : employee.openTaskCount > 3 ? 'watch' : 'ready',
        detail: `Task coverage is active across ${drilldown.linkedProjects.length || 1} linked job lane${drilldown.linkedProjects.length === 1 ? '' : 's'} and should stay visible during access or lifecycle review.`,
        metric: `${employee.openTaskCount} open tasks`,
      })
    }

    if (employee.dailyLogCount > 0 || projectLogCount > 0) {
      workflowPaths.push({
        id: `workflow-logs-${drilldown.employeeId}`,
        label: 'Check site journal',
        route: '/logs',
        status: employee.dailyLogCount === 0 ? 'watch' : 'ready',
        detail: `Daily log posture is already active around this member's job coverage, so field context should stay visible while access posture is reviewed.`,
        metric: `${employee.dailyLogCount} direct logs · ${projectLogCount} team logs`,
      })
    }

    if (employee.receivableWatchCount > 0 || totalReceivableWatch > 0) {
      workflowPaths.push({
        id: `workflow-finance-${drilldown.employeeId}`,
        label: 'Open finance watch',
        route: '/finance',
        status: totalReceivableWatch > 0 ? 'watch' : 'ready',
        detail: `Receivable pressure is tied to this member's linked work and should stay in view before invite or lifecycle follow-through closes.`,
        metric: formatCurrency(totalReceivableWatch || 0),
      })
    }

    if (matchingActivity.length) {
      workflowPaths.push({
        id: `workflow-activity-${drilldown.employeeId}`,
        label: 'Review activity trail',
        route: '/activity',
        status: matchingActivity.some((entry) => entry.status === 'blocked') ? 'blocked' : 'watch',
        detail: `Activity visibility still needs review for ${employee.employee.displayName} before future audit posture can be trusted.`,
        metric: `${matchingActivity.length} watch item${matchingActivity.length === 1 ? '' : 's'}`,
      })
    }

    if (drilldown.watchRoutes.length > 0 || drilldown.blockedRoutes.length > 0) {
      const guardedCount = drilldown.watchRoutes.length + drilldown.blockedRoutes.length

      workflowPaths.push({
        id: `workflow-admin-${drilldown.employeeId}`,
        label: 'Check route guards',
        route: '/admin',
        status: drilldown.blockedRoutes.length > 0 ? 'blocked' : 'watch',
        detail: `Access posture still depends on route coverage and admin follow-through for this member's current seat.`,
        metric: `${guardedCount} guarded route${guardedCount === 1 ? '' : 's'}`,
      })
    }

    return {
      ...drilldown,
      workflowPaths: workflowPaths.slice(0, 6),
    }
  })
}

export function getTeamCoverageCandidateRank(
  candidate: TeamGuardInvestigationView['eligibleMembers'][number],
) {
  return (
    getAccessRoleRank(candidate.role) * 10 +
    (candidate.status === 'active' ? 6 : candidate.status === 'invited' ? 3 : 0) +
    (candidate.accountType ? 2 : 0)
  )
}

export function buildTeamMemberCoverageRecovery(
  memberDrilldowns: TeamMemberDrilldownView[],
  guardInvestigations: TeamGuardInvestigationView[],
): TeamMemberDrilldownView[] {
  return memberDrilldowns.map((drilldown) => {
    const affectedRoutes = [...drilldown.blockedRoutes, ...drilldown.watchRoutes]

    const coverageRecovery = affectedRoutes
      .map<TeamCoverageRecoveryItem>((route) => {
        const investigation = guardInvestigations.find((entry) => entry.routeId === route.id)
        const backupCandidates = (investigation?.eligibleMembers ?? []).filter(
          (candidate) => candidate.employeeId !== drilldown.employeeId,
        )
        const rankedBackups = [...backupCandidates].sort((left, right) => {
          const rankDelta =
            getTeamCoverageCandidateRank(right) - getTeamCoverageCandidateRank(left)

          if (rankDelta !== 0) {
            return rankDelta
          }

          return left.displayName.localeCompare(right.displayName)
        })
        const recommendedBackup = rankedBackups[0]
        const readyBackupCount = backupCandidates.filter(
          (candidate) => candidate.status === 'active' && Boolean(candidate.accountType),
        ).length
        const invitedBackupCount = backupCandidates.filter(
          (candidate) => candidate.status === 'invited',
        ).length

        let status: TeamCoverageRecoveryItem['status'] = 'blocked'
        let detail = `No alternate eligible coverage is staged for ${route.label.toLowerCase()} yet.`

        if (readyBackupCount > 0 && recommendedBackup) {
          status = 'ready'
          detail = `${recommendedBackup.displayName} can cover ${route.label.toLowerCase()} while access or lifecycle review continues.`
        } else if (backupCandidates.length > 0) {
          status = route.state === 'locked' ? 'blocked' : 'watch'
          detail = `${backupCandidates.length} backup candidate${
            backupCandidates.length === 1 ? '' : 's'
          } exist for ${route.label.toLowerCase()}, but staged account or invite posture still needs follow-through.`
        }

        return {
          id: `coverage-${drilldown.employeeId}-${route.id}`,
          routeId: route.id,
          label: route.label,
          route: route.route,
          status,
          detail,
          backupCount: backupCandidates.length,
          readyBackupCount,
          invitedBackupCount,
          recommendedMemberId: recommendedBackup?.employeeId,
          recommendedMemberName: recommendedBackup?.displayName,
          recommendedMemberRole: recommendedBackup?.role,
          recommendedAccountType: recommendedBackup?.accountType ?? null,
        }
      })
      .slice(0, 4)

    return {
      ...drilldown,
      coverageRecovery,
    }
  })
}

export function buildTeamGuardInvestigations(
  routeCoverage: TeamRouteCoverageItem[],
  employees: TeamMemberWorkspaceView[],
): TeamGuardInvestigationView[] {
  const statusRank: Record<TeamGuardInvestigationView['status'], number> = {
    blocked: 0,
    watch: 1,
    ready: 2,
  }

  return routeCoverage
    .filter((entry) => entry.state !== 'visible')
    .map((entry) => {
      const eligibleEntries = employees.filter((employee) =>
        roleMeetsMinimumAccess(employee.employee.role, entry.minimumRole),
      )
      const eligibleMembers = eligibleEntries.map((employee) => ({
        employeeId: employee.employee.id,
        displayName: employee.employee.displayName,
        role: employee.employee.role,
        status: employee.employee.status,
        accountType: employee.userAccount?.accountType ?? null,
      }))
      const missingAccountCount = eligibleEntries.filter(
        (employee) => employee.employee.status === 'active' && !employee.userAccount,
      ).length
      const invitedEligibleCount = eligibleEntries.filter(
        (employee) =>
          employee.employee.status === 'invited' || employee.userAccount?.status === 'invited',
      ).length
      const activityReadyEligibleCount = eligibleEntries.filter(
        (employee) => employee.activityVisibilityReady,
      ).length
      const readyEligibleCount = eligibleEntries.filter(
        (employee) =>
          employee.employee.status === 'active' && Boolean(employee.userAccount),
      ).length
      const recommendedEligibleMember = [...eligibleMembers].sort((left, right) => {
        const rankDelta =
          getTeamCoverageCandidateRank(right) - getTeamCoverageCandidateRank(left)

        if (rankDelta !== 0) {
          return rankDelta
        }

        return left.displayName.localeCompare(right.displayName)
      })[0]

      const status: TeamGuardInvestigationView['status'] =
        entry.state === 'locked' || missingAccountCount > 0 || eligibleEntries.length === 0
          ? 'blocked'
          : invitedEligibleCount > 0 || activityReadyEligibleCount === 0
            ? 'watch'
            : 'ready'

      const detail =
        entry.state === 'locked'
          ? `${entry.note} ${eligibleMembers.length} eligible members are already visible for later admin enforcement.`
          : missingAccountCount > 0
            ? `${missingAccountCount} eligible member${missingAccountCount === 1 ? '' : 's'} still need staged account coverage before this route can be trusted.`
            : invitedEligibleCount > 0
              ? `${invitedEligibleCount} eligible member${invitedEligibleCount === 1 ? '' : 's'} still have invited posture, so route coverage should stay in watch mode.`
              : `${eligibleMembers.length} active members already meet the minimum role for this route.`

      return {
        id: `guard-${entry.id}`,
        routeId: entry.id,
        label: entry.label,
        route: entry.route,
        minimumRole: entry.minimumRole,
        state: entry.state,
        status,
        detail,
        missingAccountCount,
        invitedEligibleCount,
        activityReadyEligibleCount,
        readyEligibleCount,
        recommendedEmployeeId: recommendedEligibleMember?.employeeId,
        recommendedEmployeeName: recommendedEligibleMember?.displayName,
        recommendedEmployeeRole: recommendedEligibleMember?.role,
        recommendedAccountType: recommendedEligibleMember?.accountType ?? null,
        eligibleMembers,
      }
    })
    .sort((left, right) => {
      const statusDelta = statusRank[left.status] - statusRank[right.status]

      if (statusDelta !== 0) {
        return statusDelta
      }

      return left.label.localeCompare(right.label)
    })
}

export function buildTeamHandoffInvestigations(
  employees: TeamMemberWorkspaceView[],
  memberDrilldowns: TeamMemberDrilldownView[],
): TeamHandoffInvestigationView[] {
  const statusRank: Record<TeamHandoffInvestigationView['status'], number> = {
    blocked: 0,
    watch: 1,
    ready: 2,
  }

  return employees
    .flatMap((employee) => {
      const drilldown = memberDrilldowns.find(
        (entry) => entry.employeeId === employee.employee.id,
      )

      if (!drilldown) {
        return []
      }

      return drilldown.linkedProjects.flatMap<TeamHandoffInvestigationView>((project) => {
        if (employee.employee.status === 'inactive') {
          return {
            id: `handoff-inactive-${employee.employee.id}-${project.projectId}`,
            employeeId: employee.employee.id,
            employeeName: employee.employee.displayName,
            projectId: project.projectId,
            projectName: project.projectName,
            roleLabel: project.roleLabel,
            status: 'blocked',
            title: `Resolve inactive handoff on ${project.projectName}`,
            detail: `${employee.employee.displayName} is inactive locally, but ${project.projectName} still depends on this seat for ${project.roleLabel.toLowerCase()} coverage.`,
            openTaskCount: project.openTaskCount,
            receivableWatchAmount: project.receivableWatchAmount,
            logsThisWeek: project.logsThisWeek,
            nextMilestoneDate: project.nextMilestoneDate,
            route: getProjectDetailPath(project.projectId, 'Team / Vendors'),
          }
        }

        if (employee.employee.status === 'invited') {
          return {
            id: `handoff-invite-${employee.employee.id}-${project.projectId}`,
            employeeId: employee.employee.id,
            employeeName: employee.employee.displayName,
            projectId: project.projectId,
            projectName: project.projectName,
            roleLabel: project.roleLabel,
            status: 'watch',
            title: `Invite acceptance still gates ${project.projectName}`,
            detail: `${employee.employee.displayName} is already linked to ${project.projectName}, but invite posture is still pending before this handoff can be trusted.`,
            openTaskCount: project.openTaskCount,
            receivableWatchAmount: project.receivableWatchAmount,
            logsThisWeek: project.logsThisWeek,
            nextMilestoneDate: project.nextMilestoneDate,
            route: getProjectDetailPath(project.projectId, 'Team / Vendors'),
          }
        }

        if (
          !employee.userAccount &&
          (employee.accessSummary.write > 0 || employee.accessSummary.admin > 0)
        ) {
          return {
            id: `handoff-account-${employee.employee.id}-${project.projectId}`,
            employeeId: employee.employee.id,
            employeeName: employee.employee.displayName,
            projectId: project.projectId,
            projectName: project.projectName,
            roleLabel: project.roleLabel,
            status: 'blocked',
            title: `Stage account coverage for ${project.projectName}`,
            detail: `${employee.employee.displayName} is linked to ${project.projectName}, but no staged account exists for the write-capable handoff posture this job expects.`,
            openTaskCount: project.openTaskCount,
            receivableWatchAmount: project.receivableWatchAmount,
            logsThisWeek: project.logsThisWeek,
            nextMilestoneDate: project.nextMilestoneDate,
            route: getProjectDetailPath(project.projectId, 'Team / Vendors'),
          }
        }

        return []
      })
    })
    .sort((left, right) => {
      const statusDelta = statusRank[left.status] - statusRank[right.status]

      if (statusDelta !== 0) {
        return statusDelta
      }

      return left.nextMilestoneDate.localeCompare(right.nextMilestoneDate)
    })
}

export function buildTeamActivityInvestigations(
  employees: TeamMemberWorkspaceView[],
  memberDrilldowns: TeamMemberDrilldownView[],
): TeamActivityInvestigationView[] {
  const statusRank: Record<TeamActivityInvestigationView['status'], number> = {
    blocked: 0,
    watch: 1,
  }

  return employees
    .flatMap<TeamActivityInvestigationView>((employee) => {
      const drilldown = memberDrilldowns.find(
        (entry) => entry.employeeId === employee.employee.id,
      )

      if (!drilldown) {
        return []
      }

      const hasOperationalActivity =
        drilldown.linkedProjects.length > 0 ||
        employee.openTaskCount > 0 ||
        employee.dailyLogCount > 0 ||
        employee.receivableWatchCount > 0

      if (!hasOperationalActivity || employee.employee.status === 'inactive') {
        return []
      }

      if (!employee.userAccount) {
        return {
          id: `activity-account-${employee.employee.id}`,
          employeeId: employee.employee.id,
          employeeName: employee.employee.displayName,
          status: 'blocked',
          title: `Stage activity-ready account for ${employee.employee.displayName}`,
          detail: `${employee.employee.displayName} is already touching active project work, but no staged account exists to support future activity visibility or audit posture.`,
          accountLabel: 'No staged account',
          projectCount: drilldown.linkedProjects.length,
          openTaskCount: employee.openTaskCount,
          dailyLogCount: employee.dailyLogCount,
          receivableWatchCount: employee.receivableWatchCount,
          lastSignalDate: employee.lastActivityDate,
          route: '/activity',
        }
      }

      if (!employee.activityVisibilityReady) {
        return {
          id: `activity-visibility-${employee.employee.id}`,
          employeeId: employee.employee.id,
          employeeName: employee.employee.displayName,
          status: 'watch',
          title: `Complete activity visibility for ${employee.employee.displayName}`,
          detail: `${employee.employee.displayName} has a staged account and active job posture, but activity visibility is still incomplete for future audit and follow-through use.`,
          accountLabel: `${employee.userAccount.accountType} · ${employee.userAccount.status}`,
          projectCount: drilldown.linkedProjects.length,
          openTaskCount: employee.openTaskCount,
          dailyLogCount: employee.dailyLogCount,
          receivableWatchCount: employee.receivableWatchCount,
          lastSignalDate: employee.lastActivityDate,
          route: '/activity',
        }
      }

      return []
    })
    .sort((left, right) => {
      const statusDelta = statusRank[left.status] - statusRank[right.status]

      if (statusDelta !== 0) {
        return statusDelta
      }

      const leftScore =
        left.projectCount * 8 +
        left.openTaskCount * 4 +
        left.dailyLogCount * 2 +
        left.receivableWatchCount * 3
      const rightScore =
        right.projectCount * 8 +
        right.openTaskCount * 4 +
        right.dailyLogCount * 2 +
        right.receivableWatchCount * 3

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return (right.lastSignalDate ?? '').localeCompare(left.lastSignalDate ?? '')
    })
}
