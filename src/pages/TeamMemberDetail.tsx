import React, { useMemo, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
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
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageShell,
  PageStatePanel,
  PageTag,
  PageWorkspaceStage,
} from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency } from '../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
  getTeamMemberDetailPath,
} from '../utils/projectDetailRouting'
import { getRoleTone, getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

function getStatusTone(status: string) {
  if (status === 'active') return 'success' as const
  if (status === 'invited') return 'warning' as const
  return 'neutral' as const
}

const views = [
  { id: 'overview', label: 'Overview' },
  { id: 'projects', label: 'Projects' },
  { id: 'access', label: 'Access' },
  { id: 'activity', label: 'Activity' },
] as const

type TeamMemberViewMode = (typeof views)[number]['id']

export default function TeamMemberDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const [activeAction, setActiveAction] = useState<TeamActionMode | null>(null)
  const [activeView, setActiveView] = useState<TeamMemberViewMode>('overview')
  const scopedProjectId = searchParams.get('project') ?? undefined

  const { value, loading, error, refresh } = useBuildView(
    async (provider) => {
      if (!id) {
        return null
      }

      return provider.services.workspace.getTeamWorkspaceView()
    },
    [id],
  )

  if (!id) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Route State"
          title="Team member workspace could not open"
          detail="A team member id is required before the people workspace can load."
          actions={
            <PageActionBar compact>
              <Link className="button" to="/team">
                Back To Team
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading team member details" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Team member data is not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return a local team-member workspace. Keep Build local-first until the dedicated backend is ready.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to="/team">
                Back To Team
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const selectedEmployee =
    value.employees.find((entry) => entry.employee.id === id) ?? null
  const selectedDrilldown =
    value.memberDrilldowns.find((entry) => entry.employeeId === id) ?? null
  const selectedActivityRows = value.activityInvestigations.filter((entry) => entry.employeeId === id)
  const selectedHandoffRows = value.handoffInvestigations.filter((entry) => entry.employeeId === id)

  if (!selectedEmployee) {
    return (
      <PageShell>
        <PageStatePanel
          kind="no-results"
          eyebrow="People"
          title="This team member is not visible in the current local scope"
          detail="The selected employee may not be staged locally yet, or the current project scope is filtering them out of the visible roster."
          actions={
            <PageActionBar compact>
              <Link className="button" to="/team">
                Team Directory
              </Link>
              {scopedProjectId ? (
                <Link
                  className="button button-secondary"
                  to={getProjectDetailPath(scopedProjectId, 'Team / Vendors')}
                >
                  Back To Project
                </Link>
              ) : null}
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const selectedLeadAction = selectedDrilldown?.nextActions[0] ?? null
  const selectedWorkflowPaths = selectedDrilldown?.workflowPaths ?? []
  const selectedCoverageRecovery = selectedDrilldown?.coverageRecovery ?? []
  const relatedProject =
    selectedDrilldown?.linkedProjects.find((project) => project.projectId === scopedProjectId) ?? null
  const projectScopeId = scopedProjectId ?? selectedDrilldown?.linkedProjects[0]?.projectId
  const ownerCallHref = selectedEmployee.employee.phone ? `tel:${selectedEmployee.employee.phone}` : null
  const ownerSmsHref = selectedEmployee.employee.phone ? `sms:${selectedEmployee.employee.phone}` : null

  const routeLookup = useMemo(
    () => new Map(value.guardInvestigations.map((entry) => [entry.routeId, entry])),
    [value.guardInvestigations],
  )

  const focusRoutes = [
    ...(selectedDrilldown?.blockedRoutes ?? []),
    ...(selectedDrilldown?.watchRoutes ?? []),
    ...(selectedDrilldown?.readyRoutes ?? []).slice(0, 3),
  ]

  const relatedSignals = value.recentSignals
    .filter((signal) =>
      `${signal.title} ${signal.detail}`.toLowerCase().includes(selectedEmployee.employee.displayName.toLowerCase()),
    )
    .slice(0, 4)

  const statusItems: ProjectsStatusItem[] = [
    { id: 'linked-jobs', label: 'Linked Jobs', value: String(selectedEmployee.activeProjectCount), detail: 'Active jobs currently tied to this member', tone: 'info' },
    { id: 'open-tasks', label: 'Open Tasks', value: String(selectedEmployee.openTaskCount), detail: 'Outstanding work still carried by this member', tone: selectedEmployee.openTaskCount > 4 ? 'warning' : 'success' },
    { id: 'due-this-week', label: 'Due This Week', value: String(selectedEmployee.dueThisWeekCount), detail: 'Near-term execution pressure', tone: selectedEmployee.dueThisWeekCount > 0 ? 'warning' : 'neutral' },
    { id: 'daily-logs', label: 'Daily Logs', value: String(selectedEmployee.dailyLogCount), detail: 'Field-memory records linked this week', tone: 'info' },
    { id: 'receivable-watch', label: 'Receivable Watch', value: String(selectedEmployee.receivableWatchCount), detail: 'Linked project billing-watch rows', tone: selectedEmployee.receivableWatchCount > 0 ? 'warning' : 'success' },
    { id: 'backup-coverage', label: 'Backup Coverage', value: String(selectedCoverageRecovery.length), detail: 'Coverage recovery lanes surfaced for this member', tone: selectedCoverageRecovery.length ? 'warning' : 'success' },
    { id: 'activity-ready', label: 'Activity Ready', value: selectedEmployee.activityVisibilityReady ? 'Yes' : 'Pending', detail: 'Future activity-trail posture for the linked account', tone: selectedEmployee.activityVisibilityReady ? 'success' : 'warning' },
    { id: 'status', label: 'Status', value: selectedEmployee.employee.status, detail: 'Current lifecycle posture for this seat', tone: selectedEmployee.employee.status === 'active' ? 'success' : 'warning' },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title={selectedEmployee.employee.displayName}
          subtitle={
            relatedProject
              ? `${relatedProject.projectName} is scoped here, so access posture, handoff pressure, and project continuity stay centered on one active job while the broader team record remains visible.`
              : `${selectedEmployee.employee.role} workspace for access readiness, linked-job continuity, activity posture, and workload follow-through without forcing everything through the team directory.`
          }
          meta={
            <>
              <PageTag tone={getRoleTone(selectedEmployee.employee.role)}>
                {selectedEmployee.employee.role}
              </PageTag>
              <PageTag tone={getStatusTone(selectedEmployee.employee.status)}>
                {selectedEmployee.employee.status}
              </PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <Link className="button" to="/team">
                Team Directory
              </Link>
              {projectScopeId ? (
                <Link
                  className="button button-secondary"
                  to={getProjectDetailPath(projectScopeId, 'Team / Vendors')}
                >
                  Back To Project
                </Link>
              ) : null}
              {ownerCallHref ? (
                <a className="button button-secondary" href={ownerCallHref}>
                  Call
                </a>
              ) : null}
              {ownerSmsHref ? (
                <a className="button button-secondary" href={ownerSmsHref}>
                  Text
                </a>
              ) : null}
              <button
                className="button button-secondary"
                onClick={() =>
                  setActiveAction(
                    selectedEmployee.employee.status === 'invited' ? 'invite-member' : 'review-access',
                  )
                }
                type="button"
              >
                {selectedEmployee.employee.status === 'invited' ? 'Stage Invite' : 'Review Access'}
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Workspace" subtitle="Keep one member lane active.">
              <div className="projects-mode-list">
                {views.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === activeView ? ' active' : ''}`}
                    onClick={() => setActiveView(entry.id)}
                    type="button"
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Jumps" subtitle="Keep team and project lanes close.">
              <div className="projects-inline-actions">
                {projectScopeId ? (
                  <>
                    <Link className="button button-secondary" to={getProjectDetailPath(projectScopeId, 'Team / Vendors')}>
                      Back To Project
                    </Link>
                    <Link className="button button-secondary" to="/team">
                      All Members
                    </Link>
                  </>
                ) : (
                  <Link className="button button-secondary" to="/team">
                    Team Directory
                  </Link>
                )}
                <button className="button button-secondary" type="button" onClick={() => setActiveAction('review-access')}>
                  Review Access
                </button>
                <button className="button button-secondary" type="button" onClick={() => setActiveAction(selectedEmployee.employee.status === 'invited' ? 'invite-member' : 'lifecycle-review')}>
                  {selectedEmployee.employee.status === 'invited' ? 'Stage Invite' : 'Lifecycle'}
                </button>
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={`${activeView.charAt(0).toUpperCase() + activeView.slice(1)} View`}
            title="Member workspace"
            subtitle="Keep access posture, project continuity, and activity pressure visible in one routed lane."
          >
            {activeAction && (
              <ProjectsPanelSection title="Action Workspace" subtitle="Member access, lifecycle, and team follow-through staging.">
                <PageWorkspaceStage
                  eyebrow="People Lane"
                  title="Member access and lifecycle follow-through"
                  description="Use the existing team action workspace here so routed people review stays aligned with the team directory instead of splitting into a second admin model."
                  active={true}
                  emptyTitle="This member is in compact display mode"
                  emptyDetail="Open access review or lifecycle review when this routed people workspace needs active admin follow-through."
                  actions={
                    <PageActionBar compact>
                      <button className="button button-secondary" onClick={() => setActiveAction(null)} type="button">
                        Close Workspace
                      </button>
                    </PageActionBar>
                  }
                >
                  <TeamActionWorkspace
                    mode={activeAction}
                    selectedEmployee={selectedEmployee}
                    selectedDrilldown={selectedDrilldown}
                    actionQueue={value.actionQueue}
                    activityInvestigations={value.activityInvestigations}
                    handoffInvestigations={value.handoffInvestigations}
                    routeCoverage={value.routeCoverage}
                    guardInvestigations={value.guardInvestigations}
                    summary={value.summary}
                    onSelectEmployee={(employeeId) => {
                      if (!employeeId) {
                        return
                      }

                      navigate(getTeamMemberDetailPath(employeeId, projectScopeId))
                    }}
                    onClose={() => setActiveAction(null)}
                  />
                </PageWorkspaceStage>
              </ProjectsPanelSection>
            )}

            {activeView === 'overview' && (
              <>
                <ProjectsPanelSection title="Linked Project Pressure" subtitle="Keep active project coverage and handoff posture visible for this member.">
                  <ProjectsWorkspaceFeed>
                    {selectedDrilldown?.linkedProjects.length ? (
                      selectedDrilldown.linkedProjects.slice(0, 4).map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.projectId}
                          to={getProjectDetailPath(project.projectId, 'Team / Vendors')}
                          eyebrow={project.roleLabel}
                          title={
                            <div className="row-title">
                              <strong>{project.projectName}</strong>
                              <Badge
                                tone={
                                  project.projectStatus === 'Active'
                                    ? 'success'
                                    : project.projectStatus === 'Closeout'
                                      ? 'warning'
                                      : 'neutral'
                                }
                              >
                                {project.projectStatus}
                              </Badge>
                            </div>
                          }
                          detail={`${project.currentPhase} · milestone ${formatCompactDate(project.nextMilestoneDate)}`}
                          meta={
                            <>
                              <span>{project.openTaskCount} open tasks</span>
                              <span>{project.logsThisWeek} logs this week</span>
                            </>
                          }
                          side={
                            project.receivableWatchAmount > 0 ? (
                              <PageTag tone="warning">
                                {formatCurrency(project.receivableWatchAmount)} due
                              </PageTag>
                            ) : (
                              <PageTag tone="success">steady</PageTag>
                            )
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No linked projects are currently visible"
                        detail="Project coverage will appear here once the selected member is tied to live project assignments in the local workspace."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Activity And Handoff Watch" subtitle="Latest member-specific operational pressure across activity posture and project handoff continuity.">
                  <ProjectsWorkspaceFeed>
                    {selectedActivityRows.length || selectedHandoffRows.length ? (
                      <>
                        {selectedActivityRows.slice(0, 2).map((entry) => (
                          <ProjectsWorkspaceFeedRow
                            key={entry.id}
                            to={entry.route}
                            eyebrow={entry.accountLabel}
                            title={
                              <div className="row-title">
                                <strong>{entry.title}</strong>
                                <Badge tone={entry.status === 'blocked' ? 'danger' : 'warning'}>
                                  {entry.status}
                                </Badge>
                              </div>
                            }
                            detail={entry.detail}
                            meta={
                              <>
                                <span>{entry.projectCount} linked jobs</span>
                                <span>{entry.openTaskCount} open tasks</span>
                              </>
                            }
                            side={
                              entry.receivableWatchCount > 0 ? (
                                <PageTag tone="warning">
                                  {entry.receivableWatchCount} watch
                                </PageTag>
                              ) : (
                                <PageTag tone="neutral">activity</PageTag>
                              )
                            }
                          />
                        ))}
                        {selectedHandoffRows.slice(0, 2).map((entry) => (
                          <ProjectsWorkspaceFeedRow
                            key={entry.id}
                            to={entry.route}
                            eyebrow={entry.roleLabel}
                            title={
                              <div className="row-title">
                                <strong>{entry.title}</strong>
                                <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                              </div>
                            }
                            detail={entry.detail}
                            meta={
                              <>
                                <span>{entry.projectName}</span>
                                <span>{formatCompactDate(entry.nextMilestoneDate)}</span>
                              </>
                            }
                            side={
                              entry.receivableWatchAmount > 0 ? (
                                <PageTag tone="warning">
                                  {formatCurrency(entry.receivableWatchAmount)} due
                                </PageTag>
                              ) : (
                                <PageTag tone="neutral">handoff</PageTag>
                              )
                            }
                          />
                        ))}
                      </>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No member-specific activity or handoff watch is elevated"
                        detail="The current local workspace is not surfacing additional lifecycle pressure for this member."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Route Coverage Watch" subtitle="Current blocked, watch, and ready routes tied to the selected member.">
                  <ProjectsWorkspaceFeed>
                    {focusRoutes.length ? (
                      focusRoutes.slice(0, 3).map((route) => {
                        const investigation = routeLookup.get(route.id)

                        return (
                          <ProjectsWorkspaceFeedRow
                            key={route.id}
                            to={route.route}
                            eyebrow={route.minimumRole}
                            title={
                              <div className="row-title">
                                <strong>{route.label}</strong>
                                <Badge
                                  tone={
                                    route.state === 'locked'
                                      ? 'danger'
                                      : route.state === 'guard-ready'
                                        ? 'warning'
                                        : 'success'
                                  }
                                >
                                  {route.state}
                                </Badge>
                              </div>
                            }
                            detail={
                              investigation?.detail ??
                              'Route coverage is staged from the team access matrix and local readiness notes.'
                            }
                            meta={
                              <>
                                <span>{route.route}</span>
                                {investigation ? (
                                  <span>{investigation.readyEligibleCount} ready eligible</span>
                                ) : null}
                              </>
                            }
                            side={
                              investigation?.recommendedEmployeeName ? (
                                <PageTag tone={getTristateTone(investigation.status)}>
                                  {investigation.recommendedEmployeeName}
                                </PageTag>
                              ) : (
                                <PageTag
                                  tone={
                                    route.state === 'locked'
                                      ? 'danger'
                                      : route.state === 'guard-ready'
                                        ? 'warning'
                                        : 'success'
                                  }
                                >
                                  {route.state}
                                </PageTag>
                              )
                            }
                          />
                        )
                      })
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No elevated route coverage is visible"
                        detail="Blocked or watch routes for this member will appear here when they need follow-through."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            )}

            {activeView === 'projects' && (
              <ProjectsPanelSection title="Linked Project Pressure" subtitle="All active project coverage and handoff posture for this member.">
                <ProjectsWorkspaceFeed>
                  {selectedDrilldown?.linkedProjects.length ? (
                    selectedDrilldown.linkedProjects.map((project) => (
                      <ProjectsWorkspaceFeedRow
                        key={project.projectId}
                        to={getProjectDetailPath(project.projectId, 'Team / Vendors')}
                        eyebrow={project.roleLabel}
                        title={
                          <div className="row-title">
                            <strong>{project.projectName}</strong>
                            <Badge
                              tone={
                                project.projectStatus === 'Active'
                                  ? 'success'
                                  : project.projectStatus === 'Closeout'
                                    ? 'warning'
                                    : 'neutral'
                              }
                            >
                              {project.projectStatus}
                            </Badge>
                          </div>
                        }
                        detail={`${project.currentPhase} · milestone ${formatCompactDate(project.nextMilestoneDate)}`}
                        meta={
                          <>
                            <span>{project.openTaskCount} open tasks</span>
                            <span>{project.logsThisWeek} logs this week</span>
                          </>
                        }
                        side={
                          project.receivableWatchAmount > 0 ? (
                            <PageTag tone="warning">
                              {formatCurrency(project.receivableWatchAmount)} due
                            </PageTag>
                          ) : (
                            <PageTag tone="success">steady</PageTag>
                          )
                        }
                      />
                    ))
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No linked projects are currently visible"
                      detail="Project coverage will appear here once the selected member is tied to live project assignments in the local workspace."
                    />
                  )}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            )}

            {activeView === 'access' && (
              <>
                <ProjectsPanelSection title="Route Coverage Watch" subtitle="Current blocked, watch, and ready routes tied to the selected member.">
                  <ProjectsWorkspaceFeed>
                    {focusRoutes.length ? (
                      focusRoutes.map((route) => {
                        const investigation = routeLookup.get(route.id)

                        return (
                          <ProjectsWorkspaceFeedRow
                            key={route.id}
                            to={route.route}
                            eyebrow={route.minimumRole}
                            title={
                              <div className="row-title">
                                <strong>{route.label}</strong>
                                <Badge
                                  tone={
                                    route.state === 'locked'
                                      ? 'danger'
                                      : route.state === 'guard-ready'
                                        ? 'warning'
                                        : 'success'
                                  }
                                >
                                  {route.state}
                                </Badge>
                              </div>
                            }
                            detail={
                              investigation?.detail ??
                              'Route coverage is staged from the team access matrix and local readiness notes.'
                            }
                            meta={
                              <>
                                <span>{route.route}</span>
                                {investigation ? (
                                  <span>{investigation.readyEligibleCount} ready eligible</span>
                                ) : null}
                              </>
                            }
                            side={
                              investigation?.recommendedEmployeeName ? (
                                <PageTag tone={getTristateTone(investigation.status)}>
                                  {investigation.recommendedEmployeeName}
                                </PageTag>
                              ) : (
                                <PageTag
                                  tone={
                                    route.state === 'locked'
                                      ? 'danger'
                                      : route.state === 'guard-ready'
                                        ? 'warning'
                                        : 'success'
                                  }
                                >
                                  {route.state}
                                </PageTag>
                              )
                            }
                          />
                        )
                      })
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No elevated route coverage is visible"
                        detail="Blocked or watch routes for this member will appear here when they need follow-through."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Backup Coverage" subtitle="Recovery options and next backup candidates tied to this member's route and project ownership.">
                  <ProjectsWorkspaceFeed>
                    {selectedCoverageRecovery.length ? (
                      selectedCoverageRecovery.map((item) => (
                        <ProjectsWorkspaceFeedRow
                          key={item.id}
                          eyebrow="Coverage recovery"
                          title={
                            <div className="row-title">
                              <strong>{item.label}</strong>
                              <Badge tone={getTristateTone(item.status)}>{item.status}</Badge>
                            </div>
                          }
                          detail={item.detail}
                          meta={
                            <>
                              <span>{item.backupCount} backup options</span>
                              <span>{item.readyBackupCount} ready</span>
                            </>
                          }
                          side={
                            item.recommendedMemberId ? (
                              <Link
                                className="button button-secondary"
                                to={getTeamMemberDetailPath(item.recommendedMemberId, projectScopeId)}
                              >
                                Open Backup
                              </Link>
                            ) : (
                              <PageTag tone={getTristateTone(item.status)}>no backup</PageTag>
                            )
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No backup recovery items are elevated"
                        detail="Coverage recovery lanes will appear here when route or project ownership needs explicit backup planning."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            )}

            {activeView === 'activity' && (
              <>
                <ProjectsPanelSection title="Activity And Handoff Watch" subtitle="Latest member-specific operational pressure across activity posture and project handoff continuity.">
                  <ProjectsWorkspaceFeed>
                    {selectedActivityRows.length || selectedHandoffRows.length ? (
                      <>
                        {selectedActivityRows.map((entry) => (
                          <ProjectsWorkspaceFeedRow
                            key={entry.id}
                            to={entry.route}
                            eyebrow={entry.accountLabel}
                            title={
                              <div className="row-title">
                                <strong>{entry.title}</strong>
                                <Badge tone={entry.status === 'blocked' ? 'danger' : 'warning'}>
                                  {entry.status}
                                </Badge>
                              </div>
                            }
                            detail={entry.detail}
                            meta={
                              <>
                                <span>{entry.projectCount} linked jobs</span>
                                <span>{entry.openTaskCount} open tasks</span>
                                <span>{entry.dailyLogCount} logs this week</span>
                              </>
                            }
                            side={
                              entry.receivableWatchCount > 0 ? (
                                <PageTag tone="warning">
                                  {entry.receivableWatchCount} receivable watch
                                </PageTag>
                              ) : (
                                <PageTag tone="neutral">activity</PageTag>
                              )
                            }
                          />
                        ))}
                        {selectedHandoffRows.map((entry) => (
                          <ProjectsWorkspaceFeedRow
                            key={entry.id}
                            to={entry.route}
                            eyebrow={entry.roleLabel}
                            title={
                              <div className="row-title">
                                <strong>{entry.title}</strong>
                                <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                              </div>
                            }
                            detail={entry.detail}
                            meta={
                              <>
                                <span>{entry.projectName}</span>
                                <span>{entry.openTaskCount} open tasks</span>
                                <span>{formatCompactDate(entry.nextMilestoneDate)}</span>
                              </>
                            }
                            side={
                              entry.receivableWatchAmount > 0 ? (
                                <PageTag tone="warning">
                                  {formatCurrency(entry.receivableWatchAmount)} due
                                </PageTag>
                              ) : (
                                <PageTag tone="neutral">handoff</PageTag>
                              )
                            }
                          />
                        ))}
                      </>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No member-specific activity or handoff watch is elevated"
                        detail="The current local workspace is not surfacing additional lifecycle pressure for this member."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Workflow Paths" subtitle="Cross-surface routes already staged for this member inside the local team workspace.">
                  <ProjectsWorkspaceFeed>
                    {selectedWorkflowPaths.length ? (
                      selectedWorkflowPaths.map((path) => (
                        <ProjectsWorkspaceFeedRow
                          key={path.id}
                          to={path.route}
                          eyebrow="Workflow path"
                          title={
                            <div className="row-title">
                              <strong>{path.label}</strong>
                              <Badge tone={getTristateTone(path.status)}>{path.status}</Badge>
                            </div>
                          }
                          detail={path.detail}
                          side={<PageTag tone={getTristateTone(path.status)}>{path.metric}</PageTag>}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No workflow paths are currently elevated"
                        detail="Additional cross-surface routes will appear here when the local workspace links more member-specific follow-through."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Recent Team Signals" subtitle="Latest company-side or member-specific movement tied back to the selected person.">
                  <ProjectsWorkspaceFeed>
                    {(relatedSignals.length ? relatedSignals : value.recentSignals.slice(0, 4)).map((signal) => (
                      <ProjectsWorkspaceFeedRow
                        key={signal.id}
                        eyebrow={formatCompactDate(signal.date)}
                        title={<strong>{signal.title}</strong>}
                        detail={signal.detail}
                        side={<Badge tone={signal.tone}>{signal.moduleLabel}</Badge>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Account And Access" subtitle="Current location, role, account type, and access posture for the selected member.">
              <div className="stack">
                <div className="row-title">
                  <strong>{selectedEmployee.employee.displayName}</strong>
                  <Badge tone={getRoleTone(selectedEmployee.employee.role)}>
                    {selectedEmployee.employee.role}
                  </Badge>
                  <PageTag tone={getStatusTone(selectedEmployee.employee.status)}>
                    {selectedEmployee.employee.status}
                  </PageTag>
                </div>

                <div className="detail-grid">
                  <div className="detail-item">
                    <span>Current location</span>
                    <strong>{selectedEmployee.currentLocation}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Account type</span>
                    <strong>
                      {selectedEmployee.userAccount?.accountType ?? 'Employee-only draft'}
                    </strong>
                  </div>
                  <div className="detail-item">
                    <span>Read rules</span>
                    <strong>{selectedEmployee.accessSummary.read}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Write rules</span>
                    <strong>{selectedEmployee.accessSummary.write}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Admin rules</span>
                    <strong>{selectedEmployee.accessSummary.admin}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Activity ready</span>
                    <strong>{selectedEmployee.activityVisibilityReady ? 'Yes' : 'Pending'}</strong>
                  </div>
                </div>

                <PageInlineState
                  tone={
                    selectedEmployee.employee.status === 'invited'
                      ? 'warning'
                      : selectedEmployee.openTaskCount > 4 ||
                          selectedEmployee.receivableWatchCount > 0
                        ? 'warning'
                        : 'success'
                  }
                  title={
                    selectedEmployee.employee.status === 'invited'
                      ? 'Invite still needs follow-through'
                      : selectedEmployee.openTaskCount > 4 ||
                          selectedEmployee.receivableWatchCount > 0
                        ? 'This member is carrying active pressure'
                        : 'Current workload looks stable'
                  }
                  detail={selectedEmployee.lastActivityDetail}
                />

                {selectedEmployee.userAccount?.featureScope.length ? (
                  <div className="page-pill-row">
                    {selectedEmployee.userAccount.featureScope.map((scope) => (
                      <span className="chip chip-static" key={scope}>
                        {scope}
                      </span>
                    ))}
                  </div>
                ) : null}

                {selectedDrilldown?.policyNotes.length ? (
                  <ProjectsWorkspaceFeed compact>
                    {selectedDrilldown.policyNotes.slice(0, 3).map((note) => (
                      <ProjectsWorkspaceFeedRow
                        key={note}
                        title={<strong>{note.split(':')[0]}</strong>}
                        detail={note.includes(':') ? note.slice(note.indexOf(':') + 1).trim() : note}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                ) : null}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Next Follow-Through" subtitle="The clearest next move for this member, plus direct continuity into billing, activity, and project coverage.">
              <ProjectsWorkspaceFeed compact>
                {selectedLeadAction ? (
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Next action"
                    title={
                      <div className="row-title">
                        <strong>{selectedLeadAction.title}</strong>
                        <Badge tone={getTristateTone(selectedLeadAction.status)}>
                          {selectedLeadAction.status}
                        </Badge>
                      </div>
                    }
                    detail={selectedLeadAction.detail}
                    side={
                      selectedLeadAction.route ? (
                        <Link className="button button-secondary" to={selectedLeadAction.route}>
                          Open
                        </Link>
                      ) : (
                        <PageTag tone="neutral">local only</PageTag>
                      )
                    }
                  />
                ) : (
                  <PageInlineState
                    tone="neutral"
                    title="No queued action is elevated"
                    detail="The local team workspace is not surfacing a single dominant next move for this member."
                  />
                )}

                <ProjectsWorkspaceFeedRow
                  to={getProjectScopedModulePath('/activity', projectScopeId)}
                  eyebrow="History"
                  title={<strong>Activity trail</strong>}
                  detail="Open the broader activity feed when access, audit, or workspace-level movement needs additional context."
                  side={<PageTag tone="info">activity</PageTag>}
                />
                <ProjectsWorkspaceFeedRow
                  to={getProjectScopedModulePath('/team', projectScopeId)}
                  eyebrow="Directory"
                  title={<strong>Return to team directory</strong>}
                  detail="Keep the broader roster in reach without losing the current people-layer context."
                  side={<PageTag tone="neutral">team</PageTag>}
                />
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
