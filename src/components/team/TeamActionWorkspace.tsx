import React, { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { useToast } from '../../lib/toast/ToastContext'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type {
  TeamActivityInvestigationView,
  TeamMemberLinkedProjectItem,
  TeamActionQueueItem,
  TeamGuardInvestigationView,
  TeamHandoffInvestigationView,
  TeamMemberDrilldownView,
  TeamMemberWorkspaceView,
  TeamRouteCoverageItem,
} from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

export type TeamActionMode = 'invite-member' | 'review-access' | 'lifecycle-review'

export type TeamDraftStatus = 'staged' | 'saved-for-later'

export interface TeamActionDraft {
  mode: TeamActionMode
  employeeId: string | null
  lifecycle: string
  note: string
  status: TeamDraftStatus
  capturedAt: string
}

interface TeamActionWorkspaceProps {
  mode: TeamActionMode
  selectedEmployee: TeamMemberWorkspaceView | null
  selectedDrilldown: TeamMemberDrilldownView | null
  actionQueue: TeamActionQueueItem[]
  activityInvestigations: TeamActivityInvestigationView[]
  handoffInvestigations: TeamHandoffInvestigationView[]
  routeCoverage: TeamRouteCoverageItem[]
  guardInvestigations: TeamGuardInvestigationView[]
  summary: {
    pendingInvites: number
    inactiveMembers: number
    accessExceptions: number
    activityWatchItems: number
    handoffItems: number
    guardReadyRoutes: number
  }
  onSelectEmployee: (employeeId: string | null) => void
  onClose: () => void
  onCommitDraft?: (draft: TeamActionDraft) => void
}

function getQueueTone(status: TeamActionQueueItem['status']) {
  if (status === 'blocked') return 'danger' as const
  if (status === 'watch') return 'warning' as const
  return 'success' as const
}

function getRouteTone(state: TeamRouteCoverageItem['state']) {
  if (state === 'locked') return 'danger' as const
  if (state === 'guard-ready') return 'warning' as const
  return 'success' as const
}

function getProjectTone(project: TeamMemberLinkedProjectItem) {
  if (project.receivableWatchAmount > 0 || project.openTaskCount > 4) return 'warning' as const
  if (project.projectStatus === 'Closeout') return 'info' as const
  return 'success' as const
}

export default function TeamActionWorkspace({
  mode,
  selectedEmployee,
  selectedDrilldown,
  actionQueue,
  activityInvestigations,
  handoffInvestigations,
  routeCoverage,
  guardInvestigations,
  summary,
  onSelectEmployee,
  onClose,
  onCommitDraft,
}: TeamActionWorkspaceProps) {
  const modeConfig = {
    'invite-member': {
      eyebrow: 'Invite Staging',
      title: 'Stage Invite And Seat Coverage',
      detail:
        'Prepare the local-only invite draft, seat type, and follow-through notes without introducing live auth or email delivery.',
      stateTitle: 'Invite execution remains local-only',
      stateDetail:
        'This workspace is for staging invite posture and ownership only. No auth-backed send, acceptance, or seat enforcement happens here yet.',
      queue: actionQueue.filter((item) => item.category === 'invite').slice(0, 5),
    },
    'review-access': {
      eyebrow: 'Access Review',
      title: 'Review Route And Policy Coverage',
      detail:
        'Audit who should see which route, where guard-ready posture exists, and which controls still need a stronger access structure.',
      stateTitle: 'Route coverage is visible, not enforced',
      stateDetail:
        'The route matrix and access notes are ready for the future backend, but runtime gating is still intentionally blocked.',
      queue: actionQueue.filter((item) => item.category === 'access').slice(0, 5),
    },
    'lifecycle-review': {
      eyebrow: 'Lifecycle Review',
      title: 'Handle Status, Handoffs, And Activity Readiness',
      detail:
        'Review inactive members, local-only handoff posture, and activity visibility gaps before deeper admin execution exists.',
      stateTitle: 'Lifecycle follow-through still needs backend maturity',
      stateDetail:
        'Status changes, handoff trails, and activity readiness are staged here so later execution does not require a page-family rewrite.',
      queue: actionQueue.filter((item) => item.category === 'lifecycle').slice(0, 5),
    },
  }[mode]
  const focusedInvestigations =
    mode === 'review-access'
      ? guardInvestigations.slice(0, 4)
      : guardInvestigations
          .filter((entry) =>
            selectedDrilldown?.watchRoutes.some((route) => route.id === entry.routeId) ||
            selectedDrilldown?.blockedRoutes.some((route) => route.id === entry.routeId),
          )
          .slice(0, 3)
  const focusedActivityInvestigations =
    mode === 'lifecycle-review'
      ? activityInvestigations
          .filter((entry) => entry.employeeId === selectedEmployee?.employee.id)
          .slice(0, 3)
      : []
  const selectedCoverageRecovery = selectedDrilldown?.coverageRecovery ?? []
  const selectedWorkflowPaths = selectedDrilldown?.workflowPaths ?? []

  const initialLifecycle = selectedEmployee?.employee.status ?? 'active'
  const initialNote = selectedEmployee
    ? `${selectedEmployee.employee.displayName} is being reviewed for ${modeConfig.eyebrow.toLowerCase()} in the local-only company layer.`
    : `Use this lane to stage ${modeConfig.eyebrow.toLowerCase()} notes without introducing live backend execution.`

  const toast = useToast()
  const [lifecycleValue, setLifecycleValue] = useState<string>(initialLifecycle)
  const [draftNote, setDraftNote] = useState<string>(initialNote)

  useEffect(() => {
    setLifecycleValue(initialLifecycle)
    setDraftNote(initialNote)
  }, [mode, selectedEmployee?.employee.id, initialLifecycle, initialNote])

  const ready = Boolean(draftNote.trim())

  const commit = (status: TeamDraftStatus) => {
    if (!ready) return
    onCommitDraft?.({
      mode,
      employeeId: selectedEmployee?.employee.id ?? null,
      lifecycle: lifecycleValue,
      note: draftNote,
      status,
      capturedAt: new Date().toISOString(),
    })
    toast.success(
      selectedEmployee
        ? `${modeConfig.eyebrow} note for ${selectedEmployee.employee.displayName} captured locally.`
        : `${modeConfig.eyebrow} note captured locally.`,
    )
  }

  return (
    <div className="team-action-workspace">
      <Card title={modeConfig.title} subtitle={modeConfig.detail}>
        <div className="stack">
          <div className="settings-form-grid">
            <label className="stack">
              <span className="project-micro-label">Selected team member</span>
              <input
                className="search-input search-input-strong"
                readOnly
                value={selectedEmployee?.employee.displayName ?? 'No member selected'}
              />
            </label>

            <label className="stack">
              <span className="project-micro-label">Primary seat or role</span>
              <input
                className="search-input search-input-strong"
                readOnly
                value={
                  selectedEmployee?.userAccount?.accountType ??
                  selectedEmployee?.employee.role ??
                  'Select a team member'
                }
              />
            </label>

            <label className="stack">
              <span className="project-micro-label">Lifecycle posture</span>
              <select
                className="shell-select"
                value={lifecycleValue}
                onChange={(event) => setLifecycleValue(event.target.value)}
              >
                <option value="active">active</option>
                <option value="invited">invited</option>
                <option value="inactive">inactive</option>
              </select>
            </label>

            <label className="stack">
              <span className="project-micro-label">Review lane</span>
              <input className="search-input search-input-strong" readOnly value={modeConfig.eyebrow} />
            </label>
          </div>

          <label className="stack">
            <span className="project-micro-label">Draft handoff or review note</span>
            <textarea
              className="settings-draft-textarea"
              value={draftNote}
              onChange={(event) => setDraftNote(event.target.value)}
              rows={5}
            />
          </label>

          <PageInlineState tone="warning" title={modeConfig.stateTitle} detail={modeConfig.stateDetail} />

          <PageActionBar compact>
            {selectedWorkflowPaths[0] ? (
              <Link className="button button-secondary" to={selectedWorkflowPaths[0].route}>
                {selectedWorkflowPaths[0].label}
              </Link>
            ) : null}
            <button
              className="button"
              type="button"
              disabled={!ready}
              onClick={() => commit('staged')}
            >
              Stage Local Draft
            </button>
            <button
              className="button button-secondary"
              type="button"
              disabled={!ready}
              onClick={() => commit('saved-for-later')}
            >
              Save For Later
            </button>
            <Link className="button button-secondary" to="/admin">
              Open Admin
            </Link>
            <button className="button button-secondary" onClick={onClose} type="button">
              Close Workspace
            </button>
          </PageActionBar>
        </div>
      </Card>

      <Card title="Execution Queue" subtitle="Invite and access watch.">
        <div className="workspace-card-list">
          {modeConfig.queue.length ? (
            modeConfig.queue.map((item) => (
              <PageDataRow
                key={item.id}
                eyebrow={item.ownerLabel}
                title={
                  <div className="row-title">
                    <strong>{item.title}</strong>
                    <Badge tone={getQueueTone(item.status)}>{item.status}</Badge>
                  </div>
                }
                detail={item.detail}
                side={
                  item.route ? <PageTag tone="neutral">{item.route}</PageTag> : <PageTag tone="neutral">local only</PageTag>
                }
              />
            ))
          ) : (
            <PageInlineState
              tone="success"
              title="No queue items in this lane"
              detail="No watch items currently."
            />
          )}
        </div>
      </Card>

      <Card title="Route And Team Context" subtitle="Access and member scope.">
        <div className="stack">
          <div className="mini-stat-grid">
            <div className="phase-mini-stat">
              <span>Pending invites</span>
              <strong>{summary.pendingInvites}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Inactive members</span>
              <strong>{summary.inactiveMembers}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Access exceptions</span>
              <strong>{summary.accessExceptions}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Activity watch</span>
              <strong>{summary.activityWatchItems}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Handoff watch</span>
              <strong>{summary.handoffItems}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Guard-ready routes</span>
              <strong>{summary.guardReadyRoutes}</strong>
            </div>
          </div>

          <div className="workspace-card-list">
            {routeCoverage.slice(0, 4).map((entry) => (
              <PageDataRow
                key={entry.id}
                eyebrow={entry.route}
                title={
                  <div className="row-title">
                    <strong>{entry.label}</strong>
                    <Badge tone={getRouteTone(entry.state)}>{entry.state}</Badge>
                  </div>
                }
                detail={entry.note}
                meta={
                  <>
                    <span>{entry.minimumRole}</span>
                    <span>{entry.eligibleMemberCount} eligible members</span>
                  </>
                }
              />
            ))}
          </div>

          {selectedDrilldown ? (
            <>
              {selectedWorkflowPaths.length ? (
                <div className="workspace-card-list">
                  {selectedWorkflowPaths.map((path) => (
                    <PageDataRow
                      key={path.id}
                      to={path.route}
                      eyebrow="Workflow path"
                      title={
                        <div className="row-title">
                          <strong>{path.label}</strong>
                          <Badge tone={getQueueTone(path.status)}>{path.status}</Badge>
                        </div>
                      }
                      detail={path.detail}
                      side={<PageTag tone={getQueueTone(path.status)}>{path.metric}</PageTag>}
                    />
                  ))}
                </div>
              ) : null}

              {selectedDrilldown.linkedProjects.length ? (
                <div className="workspace-card-list">
                  {selectedDrilldown.linkedProjects.map((project) => (
                    <PageDataRow
                      key={project.projectId}
                      to={getProjectDetailPath(project.projectId, 'Team / Vendors')}
                      eyebrow={project.roleLabel}
                      title={
                        <div className="row-title">
                          <strong>{project.projectName}</strong>
                          <Badge tone={getProjectTone(project)}>{project.projectStatus}</Badge>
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
                  ))}
                </div>
              ) : (
                <PageInlineState
                  tone="info"
                  title="No linked project handoff is currently staged"
                  detail="Invite and access focused."
                />
              )}

              <div className="stack">
                <span className="project-micro-label">Selected member route scope</span>
                <div className="page-pill-row">
                  {selectedDrilldown.watchRoutes.map((route) => (
                    <PageTag key={route.id} tone="warning">
                      {route.label}
                    </PageTag>
                  ))}
                  {selectedDrilldown.blockedRoutes.map((route) => (
                    <PageTag key={route.id} tone="danger">
                      {route.label}
                    </PageTag>
                  ))}
                  {!selectedDrilldown.watchRoutes.length && !selectedDrilldown.blockedRoutes.length ? (
                    <PageTag tone="success">No elevated route issues</PageTag>
                  ) : null}
                </div>
              </div>

              {selectedCoverageRecovery.length ? (
                <div className="workspace-card-list">
                  {selectedCoverageRecovery.map((item) => (
                    <PageDataRow
                      key={item.id}
                      eyebrow="Backup coverage"
                      title={
                        <div className="row-title">
                          <strong>{item.label}</strong>
                          <Badge tone={getQueueTone(item.status)}>{item.status}</Badge>
                        </div>
                      }
                      detail={item.detail}
                      meta={
                        <>
                          <span>{item.backupCount} backup options</span>
                          <span>{item.readyBackupCount} ready</span>
                          <span>{item.invitedBackupCount} invited</span>
                        </>
                      }
                      side={
                        item.recommendedMemberId ? (
                          <button
                            className="button button-secondary"
                            onClick={() => onSelectEmployee(item.recommendedMemberId ?? null)}
                            type="button"
                          >
                            Focus Backup
                          </button>
                        ) : (
                          <PageTag tone={getQueueTone(item.status)}>no backup</PageTag>
                        )
                      }
                    />
                  ))}
                </div>
              ) : null}

              {selectedDrilldown.nextActions.length ? (
                <div className="workspace-card-list">
                  {selectedDrilldown.nextActions.map((item) => (
                    <PageDataRow
                      key={item.id}
                      eyebrow={item.ownerLabel}
                      title={
                        <div className="row-title">
                          <strong>{item.title}</strong>
                          <Badge tone={getQueueTone(item.status)}>{item.status}</Badge>
                        </div>
                      }
                      detail={item.detail}
                      side={
                        item.route ? (
                          <PageTag tone="neutral">{item.route}</PageTag>
                        ) : (
                          <PageTag tone="neutral">local only</PageTag>
                        )
                      }
                    />
                  ))}
                </div>
              ) : null}

              {focusedActivityInvestigations.length ? (
                <div className="workspace-card-list">
                  {focusedActivityInvestigations.map((entry) => (
                    <PageDataRow
                      key={entry.id}
                      to={entry.route}
                      eyebrow={entry.accountLabel}
                      title={
                        <div className="row-title">
                          <strong>{entry.title}</strong>
                          <Badge tone={getQueueTone(entry.status)}>{entry.status}</Badge>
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
                          <PageTag tone="neutral">activity trail</PageTag>
                        )
                      }
                    />
                  ))}
                </div>
              ) : null}

              {handoffInvestigations.filter(
                (entry) => entry.employeeId === selectedEmployee?.employee.id,
              ).length ? (
                <div className="workspace-card-list">
                  {handoffInvestigations
                    .filter((entry) => entry.employeeId === selectedEmployee?.employee.id)
                    .slice(0, 3)
                    .map((entry) => (
                      <PageDataRow
                        key={entry.id}
                        to={entry.route}
                        eyebrow={entry.roleLabel}
                        title={
                          <div className="row-title">
                            <strong>{entry.title}</strong>
                            <Badge tone={getQueueTone(entry.status)}>{entry.status}</Badge>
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
                            <PageTag tone="neutral">handoff watch</PageTag>
                          )
                        }
                      />
                    ))}
                </div>
              ) : null}
            </>
          ) : null}

          {focusedInvestigations.length ? (
            <div className="workspace-card-list">
              {focusedInvestigations.map((entry) => (
                <PageDataRow
                  key={entry.id}
                  eyebrow={entry.route}
                  title={
                    <div className="row-title">
                      <strong>{entry.label}</strong>
                      <Badge tone={getRouteTone(entry.state)}>{entry.state}</Badge>
                    </div>
                  }
                  detail={entry.detail}
                  meta={
                    <>
                      <span>{entry.minimumRole}</span>
                      <span>{entry.readyEligibleCount} ready</span>
                      <span>{entry.eligibleMembers.length} eligible</span>
                      <span>{entry.missingAccountCount} missing account</span>
                    </>
                  }
                  side={
                    entry.recommendedEmployeeId ? (
                      <button
                        className="button button-secondary"
                        onClick={() => onSelectEmployee(entry.recommendedEmployeeId ?? null)}
                        type="button"
                      >
                        Focus Review
                      </button>
                    ) : (
                      <PageTag tone={getQueueTone(entry.status)}>no reviewer</PageTag>
                    )
                  }
                />
              ))}
            </div>
          ) : null}
        </div>
      </Card>
    </div>
  )
}
