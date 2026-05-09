import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import TeamActionWorkspace, { type TeamActionMode } from '../components/team/TeamActionWorkspace'
import {
  ProjectsActivePane,
  ProjectsCommandHeader,
  ProjectsContextRail,
  ProjectsModeRail,
  ProjectsPanelSection,
  ProjectsStatusStrip,
  ProjectsWorkspaceFeed,
  ProjectsWorkspaceFeedRow,
  ProjectsWorkspaceShell,
  type ProjectsStatusItem,
} from '../components/projects/ProjectsWorkspaceLayout'
import { PageInlineState, PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate } from '../utils/format'
import { getProjectDetailPath, getTeamMemberDetailPath } from '../utils/projectDetailRouting'
import { getRoleTone, getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const teamFilters = ['All', 'Active', 'Project Managers', 'Coordination', 'Accounting', 'Invited'] as const
const workspaceViews = [
  { id: 'roster', label: 'Roster' },
  { id: 'lifecycle', label: 'Lifecycle' },
  { id: 'activity', label: 'Activity Watch' },
  { id: 'access', label: 'Access / Guards' },
] as const

type TeamFilter = (typeof teamFilters)[number]
type TeamWorkspaceView = (typeof workspaceViews)[number]['id']

function getStatusTone(status: string) {
  if (status === 'active') return 'success' as const
  if (status === 'invited') return 'warning' as const
  return 'neutral' as const
}

function matchesTeamFilter(filter: TeamFilter, role: string, status: string) {
  if (filter === 'All') return true
  if (filter === 'Active') return status === 'active'
  if (filter === 'Project Managers') return role === 'project-manager'
  if (filter === 'Coordination') return role === 'coordinator'
  if (filter === 'Accounting') return role === 'accounting'
  if (filter === 'Invited') return status === 'invited'
  return true
}

function getWorkspaceCopy(view: TeamWorkspaceView) {
  if (view === 'lifecycle') {
    return {
      title: 'Invite And Lifecycle',
      subtitle: 'Invites, lifecycle, and handoff ops.',
    }
  }

  if (view === 'activity') {
    return {
      title: 'Activity Watch',
      subtitle: 'Active work and handoff pressure.',
    }
  }

  if (view === 'access') {
    return {
      title: 'Access And Guard Coverage',
      subtitle: 'Coverage, readiness, policy gaps.',
    }
  }

  return {
    title: 'Team Roster',
    subtitle: 'Roster tied to assignments and workload.',
  }
}

export default function Team() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<TeamFilter>('Active')
  const [workspaceView, setWorkspaceView] = useState<TeamWorkspaceView>('roster')
  const [selectedEmployeeId, setSelectedEmployeeId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<TeamActionMode | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) => buildProvider.services.workspace.getTeamWorkspaceView(),
    [],
  )

  const visibleEmployees = useMemo(() => {
    if (!value) {
      return []
    }

    const term = deferredQuery.trim().toLowerCase()

    return value.employees.filter((entry) => {
      if (!matchesTeamFilter(filter, entry.employee.role, entry.employee.status)) {
        return false
      }

      if (!term) {
        return true
      }

      return [
        entry.employee.displayName,
        entry.employee.role,
        entry.employee.status,
        entry.employee.email,
        entry.employee.laborClass,
        entry.currentLocation,
        entry.lastActivityDetail,
        entry.userAccount?.accountType ?? '',
        ...entry.currentAssignments,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [deferredQuery, filter, value])

  useEffect(() => {
    if (!visibleEmployees.length) {
      return
    }

    if (!selectedEmployeeId || !visibleEmployees.some((entry) => entry.employee.id === selectedEmployeeId)) {
      setSelectedEmployeeId(visibleEmployees[0].employee.id)
    }
  }, [selectedEmployeeId, visibleEmployees])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading team workspace" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Team workspace is not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return a team view in the current local mode.'
          }
          actions={
            <div className="projects-inline-actions">
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const selectedEmployee =
    visibleEmployees.find((entry) => entry.employee.id === selectedEmployeeId) ??
    visibleEmployees[0] ??
    value.employees[0]
  const selectedDrilldown =
    value.memberDrilldowns.find((entry) => entry.employeeId === selectedEmployee?.employee.id) ?? null
  const selectedActivityRows = selectedEmployee
    ? value.activityInvestigations.filter((entry) => entry.employeeId === selectedEmployee.employee.id).slice(0, 4)
    : []
  const selectedHandoffRows = selectedEmployee
    ? value.handoffInvestigations.filter((entry) => entry.employeeId === selectedEmployee.employee.id).slice(0, 4)
    : []
  const selectedLeadAction = selectedDrilldown?.nextActions[0] ?? null
  const selectedWorkflowPaths = selectedDrilldown?.workflowPaths ?? []
  const selectedCoverageRecovery = selectedDrilldown?.coverageRecovery ?? []
  const noResults = Boolean(deferredQuery.trim()) && visibleEmployees.length === 0
  const lifecycleQueue = value.actionQueue.filter((entry) => entry.category !== 'access')
  const statusItems: ProjectsStatusItem[] = [
    { id: 'active', label: 'Active Members', value: String(value.summary.activeMembers), detail: 'active roster', tone: 'info' },
    { id: 'invites', label: 'Pending Invites', value: String(value.summary.pendingInvites), detail: 'invites pending', tone: value.summary.pendingInvites ? 'warning' : 'success' },
    { id: 'exceptions', label: 'Access Exceptions', value: String(value.summary.accessExceptions), detail: 'access issues open', tone: value.summary.accessExceptions ? 'danger' : 'success' },
    { id: 'activity', label: 'Activity Watch', value: String(value.summary.activityWatchItems), detail: 'gaps still open', tone: value.summary.activityWatchItems ? 'warning' : 'success' },
    { id: 'handoff', label: 'Handoff Watch', value: String(value.summary.handoffItems), detail: 'transitions pending', tone: value.summary.handoffItems ? 'warning' : 'success' },
  ]
  const workspaceCopy = getWorkspaceCopy(workspaceView)
  const focusReviewEmployee = (employeeId: string | null) => {
    setSelectedEmployeeId(employeeId)
    setActiveAction('review-access')
  }

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Team"
          subtitle="Roster, access posture, lifecycle work, and route coverage in one people workspace."
          meta={
            <>
              <PageTag tone="neutral">{getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
              <PageTag tone="info">{visibleEmployees.length} in view</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button className="button" onClick={() => setActiveAction('invite-member')} type="button">
                Stage Invite
              </button>
              <button
                className="button button-secondary"
                onClick={() => setActiveAction('review-access')}
                type="button"
              >
                Review Access
              </button>
              <button
                className="button button-secondary"
                onClick={() => setActiveAction('lifecycle-review')}
                type="button"
              >
                Lifecycle Review
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Workspace" subtitle="Keep one team lane active.">
              <div className="projects-mode-list">
                {workspaceViews.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === workspaceView ? ' active' : ''}`}
                    onClick={() => setWorkspaceView(entry.id)}
                    type="button"
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Filter" subtitle="Focus the roster by role or invite posture.">
              <div className="projects-mode-list">
                {teamFilters.map((entry) => (
                  <button
                    key={entry}
                    className={`projects-mode-button${entry === filter ? ' active' : ''}`}
                    onClick={() => setFilter(entry)}
                    type="button"
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Jumps" subtitle="Keep admin and company routes close.">
              <div className="projects-inline-actions">
                <Link className="button button-secondary" to="/company-workspace">
                  Company
                </Link>
                <Link className="button button-secondary" to="/settings">
                  Settings
                </Link>
                <Link className="button button-secondary" to="/activity">
                  Activity
                </Link>
                <button className="button button-secondary" onClick={refresh} type="button">
                  Refresh
                </button>
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="People Workspace"
            title={workspaceCopy.title}
            subtitle={workspaceCopy.subtitle}
            actions={
              <div className="button-row">
                {selectedEmployee ? (
                  <Link className="button button-secondary" to={getTeamMemberDetailPath(selectedEmployee.employee.id)}>
                    Open Member
                  </Link>
                ) : null}
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search roster</span>
                <input
                  aria-label="Search team"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search person, role, account type, status, assignment, or location"
                  type="search"
                />
              </label>
            </div>

            {activeAction ? (
              <ProjectsPanelSection title="Action Workspace" subtitle="Local-only invite, access, and lifecycle staging.">
                <TeamActionWorkspace
                  actionQueue={value.actionQueue}
                  activityInvestigations={value.activityInvestigations}
                  guardInvestigations={value.guardInvestigations}
                  handoffInvestigations={value.handoffInvestigations}
                  mode={activeAction}
                  onClose={() => setActiveAction(null)}
                  onSelectEmployee={setSelectedEmployeeId}
                  routeCoverage={value.routeCoverage}
                  selectedDrilldown={selectedDrilldown}
                  selectedEmployee={selectedEmployee ?? null}
                  summary={value.summary}
                />
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection title="No team members match the current search" subtitle="Adjust the search or filter to restore the roster.">
                <PageStatePanel
                  kind="no-results"
                  eyebrow="No Results"
                  title="The current team controls returned no members"
                  detail="Clear the search or widen the filter to restore the roster view."
                />
              </ProjectsPanelSection>
            ) : null}

            {!noResults && workspaceView === 'roster' ? (
              <ProjectsPanelSection title="Current Roster" subtitle="Each row keeps workload, access, and route posture visible.">
                <div className="team-directory-list">
                  {visibleEmployees.map((entry) => (
                    <article
                      className={
                        entry.employee.id === selectedEmployee?.employee.id
                          ? 'team-member-row team-member-row-active'
                          : 'team-member-row'
                      }
                      key={entry.employee.id}
                    >
                      <div className="team-member-head">
                        <div className="stack">
                          <div className="row-title">
                            <strong>{entry.employee.displayName}</strong>
                            <Badge tone={getRoleTone(entry.employee.role)}>{entry.employee.role}</Badge>
                            <PageTag tone={getStatusTone(entry.employee.status)}>{entry.employee.status}</PageTag>
                            {entry.userAccount ? <PageTag tone="neutral">{entry.userAccount.accountType}</PageTag> : null}
                          </div>
                          <div className="list-kicker">
                            {entry.employee.email}
                            {entry.employee.phone ? ` / ${entry.employee.phone}` : ''}
                            {entry.employee.laborClass ? ` / ${entry.employee.laborClass}` : ''}
                          </div>
                        </div>

                        <div className="button-row">
                          <button className="button button-secondary" onClick={() => setSelectedEmployeeId(entry.employee.id)} type="button">
                            Focus
                          </button>
                          <Link className="button button-secondary" to={getTeamMemberDetailPath(entry.employee.id)}>
                            Open
                          </Link>
                        </div>
                      </div>

                      <div className="team-member-metrics">
                        <div className="detail-item"><span>Projects</span><strong>{entry.activeProjectCount}</strong></div>
                        <div className="detail-item"><span>Open tasks</span><strong>{entry.openTaskCount}</strong></div>
                        <div className="detail-item"><span>Due this week</span><strong>{entry.dueThisWeekCount}</strong></div>
                        <div className="detail-item"><span>Daily logs</span><strong>{entry.dailyLogCount}</strong></div>
                        <div className="detail-item"><span>Receivable watch</span><strong>{entry.receivableWatchCount}</strong></div>
                        <div className="detail-item"><span>Location</span><strong>{entry.currentLocation}</strong></div>
                      </div>

                      <div className="page-pill-row">
                        {entry.currentAssignments.map((assignment) => (
                          <span className="chip chip-static" key={assignment}>
                            {assignment}
                          </span>
                        ))}
                      </div>

                      <p className="helper-text">{entry.lastActivityDetail}</p>
                    </article>
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && workspaceView === 'lifecycle' ? (
              <ProjectsPanelSection title="Invite And Lifecycle Queue" subtitle="Invite staging and people handoffs tied to the live roster.">
                <ProjectsWorkspaceFeed>
                  {lifecycleQueue.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.id}
                      eyebrow={entry.ownerLabel}
                      title={entry.title}
                      detail={entry.detail}
                      meta={<span>{entry.route ?? 'local review'}</span>}
                      side={<Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && workspaceView === 'activity' ? (
              <>
                <ProjectsPanelSection title="Activity Visibility Watch" subtitle="Members carrying work without stable activity posture.">
                  <ProjectsWorkspaceFeed>
                    {value.activityInvestigations.map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        to={entry.route}
                        eyebrow={entry.employeeName}
                        title={entry.title}
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.projectCount} linked jobs</span>
                            <span>{entry.dailyLogCount} logs</span>
                          </>
                        }
                        side={<Badge tone={entry.status === 'blocked' ? 'danger' : 'warning'}>{entry.status}</Badge>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Project Handoff Watch" subtitle="Jobs still depending on invite or lifecycle follow-through.">
                  <ProjectsWorkspaceFeed>
                    {value.handoffInvestigations.map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        to={entry.route}
                        eyebrow={entry.employeeName}
                        title={entry.title}
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.projectName}</span>
                            <span>{formatCompactDate(entry.nextMilestoneDate)}</span>
                          </>
                        }
                        side={<Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && workspaceView === 'access' ? (
              <>
                <ProjectsPanelSection title="Route Coverage" subtitle="Guard-ready and blocked routes kept visible as one access lane.">
                  <ProjectsWorkspaceFeed>
                    {value.routeCoverage.map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        eyebrow={entry.minimumRole}
                        title={entry.label}
                        detail={entry.note}
                        meta={
                          <>
                            <span>{entry.route}</span>
                            <span>{entry.eligibleMemberCount} eligible</span>
                          </>
                        }
                        side={<PageTag tone={getTristateTone(entry.state === 'guard-ready' ? 'watch' : entry.state === 'locked' ? 'blocked' : 'ready')}>{entry.state}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Guard Investigations" subtitle="Where access posture still needs a clearer owner or backup plan.">
                  <ProjectsWorkspaceFeed>
                    {value.guardInvestigations.map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        eyebrow={entry.minimumRole}
                        title={entry.label}
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.route}</span>
                            <span>{entry.readyEligibleCount} ready</span>
                          </>
                        }
                        side={
                          entry.recommendedEmployeeId ? (
                            <button
                              className="button button-secondary"
                              onClick={() => focusReviewEmployee(entry.recommendedEmployeeId ?? null)}
                              type="button"
                            >
                              Focus
                            </button>
                          ) : (
                            <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                          )
                        }
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            {selectedEmployee ? (
              <ProjectsPanelSection title={selectedEmployee.employee.displayName} subtitle="Selected roster member and current follow-through.">
                <div className="stack">
                  <div className="row-title">
                    <strong>{selectedEmployee.employee.displayName}</strong>
                    <Badge tone={getRoleTone(selectedEmployee.employee.role)}>{selectedEmployee.employee.role}</Badge>
                    <PageTag tone={getStatusTone(selectedEmployee.employee.status)}>{selectedEmployee.employee.status}</PageTag>
                  </div>
                  <p className="helper-text">{selectedEmployee.lastActivityDetail}</p>
                  <div className="detail-item"><span>Current location</span><strong>{selectedEmployee.currentLocation}</strong></div>
                  <div className="detail-item"><span>Assignments</span><strong>{selectedEmployee.currentAssignments.length}</strong></div>
                  <div className="detail-item"><span>Route watch</span><strong>{selectedDrilldown?.watchRoutes.length ?? 0}</strong></div>
                  <div className="detail-item"><span>Blocked routes</span><strong>{selectedDrilldown?.blockedRoutes.length ?? 0}</strong></div>
                </div>
              </ProjectsPanelSection>
            ) : null}

            {selectedLeadAction ? (
              <ProjectsPanelSection title="Next Follow-Through" subtitle="The strongest next move for the selected member.">
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    eyebrow={selectedLeadAction.ownerLabel}
                    title={selectedLeadAction.title}
                    detail={selectedLeadAction.detail}
                    side={<Badge tone={getTristateTone(selectedLeadAction.status)}>{selectedLeadAction.status}</Badge>}
                  />
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection title="Linked Project Pressure" subtitle="Projects currently shaping this member's workload.">
              <ProjectsWorkspaceFeed compact>
                {selectedDrilldown?.linkedProjects.slice(0, 5).map((project) => (
                  <ProjectsWorkspaceFeedRow
                    key={project.projectId}
                    to={getProjectDetailPath(project.projectId, 'Team / Vendors')}
                    eyebrow={project.roleLabel}
                    title={project.projectName}
                    detail={`${project.currentPhase} · ${project.projectStatus}`}
                    meta={
                      <>
                        <span>{project.openTaskCount} open tasks</span>
                        <span>{formatCompactDate(project.nextMilestoneDate)}</span>
                      </>
                    }
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Workflow Paths" subtitle="Keep the next linked lanes close to the selected member.">
              <ProjectsWorkspaceFeed compact>
                {selectedWorkflowPaths.slice(0, 4).map((path) => (
                  <ProjectsWorkspaceFeedRow
                    key={path.id}
                    to={path.route}
                    title={path.label}
                    detail={path.detail}
                    side={<PageTag tone={getTristateTone(path.status)}>{path.metric}</PageTag>}
                  />
                ))}
                {selectedCoverageRecovery.slice(0, 2).map((item) => (
                  <ProjectsWorkspaceFeedRow
                    key={item.id}
                    title={item.label}
                    detail={item.detail}
                    meta={
                      <>
                        <span>{item.backupCount} backup options</span>
                        <span>{item.readyBackupCount} ready</span>
                      </>
                    }
                    side={<Badge tone={getTristateTone(item.status)}>{item.status}</Badge>}
                  />
                ))}
                {selectedActivityRows.length === 0 &&
                selectedHandoffRows.length === 0 &&
                selectedWorkflowPaths.length === 0 &&
                selectedCoverageRecovery.length === 0 ? (
                  <ProjectsWorkspaceFeedRow title="No elevated follow-through" detail="This member is not currently carrying activity, handoff, or backup-coverage pressure." />
                ) : null}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
