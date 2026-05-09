import React, { Suspense, lazy, useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import type { RfiSubmittalActionId } from '../components/rfiSubmittals/RfiSubmittalActionWorkspace'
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
import type { BuildRfiSubmittalFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { RfiSubmittalWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'

const RfiSubmittalActionWorkspace = lazy(
  () => import('../components/rfiSubmittals/RfiSubmittalActionWorkspace'),
)

const focusFilters: Array<{ id: BuildRfiSubmittalFocus; label: string }> = [
  { id: 'all', label: 'All Items' },
  { id: 'rfis', label: 'RFIs' },
  { id: 'submittals', label: 'Submittals' },
  { id: 'awaiting-response', label: 'Awaiting Response' },
  { id: 'returned', label: 'Returned / Packet Watch' },
  { id: 'approval-watch', label: 'Approval Watch' },
  { id: 'cost-impact', label: 'Impact Watch' },
  { id: 'closed', label: 'Approved / Closed' },
]

const viewModes = [
  { id: 'queue', label: 'Queue' },
  { id: 'response', label: 'Response Watch' },
  { id: 'approval', label: 'Approval Lane' },
  { id: 'project', label: 'By Project' },
] as const

type RfiSubmittalViewMode = (typeof viewModes)[number]['id']

function getAttentionLabel(item: RfiSubmittalWorkspaceItem) {
  if (item.overdueResponse) return 'overdue'
  if (item.costImpactWatch || item.scheduleImpactWatch) return 'impact watch'
  if (item.approvalWatch) return 'approval watch'
  if (item.returnedWithComments) return 'returned'
  if (item.awaitingResponse) return 'awaiting response'
  return 'steady'
}

function getNextMove(item: RfiSubmittalWorkspaceItem) {
  if (item.overdueResponse) return 'recover response'
  if (item.returnedWithComments) return 'clean packet'
  if (item.costImpactWatch || item.scheduleImpactWatch) return 'route scope impact'
  if (item.approvalWatch) return 'record review'
  if (item.awaitingResponse) return 'request response'
  return 'project follow-through'
}

export default function RfiSubmittals() {
  const [searchParams, setSearchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [focus, setFocus] = useState<BuildRfiSubmittalFocus>('all')
  const [viewMode, setViewMode] = useState<RfiSubmittalViewMode>('queue')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<RfiSubmittalActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const setProjectScope = (projectId?: string) => {
    const next = new URLSearchParams(searchParams)
    if (projectId) {
      next.set('project', projectId)
    } else {
      next.delete('project')
    }
    setSearchParams(next)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.rfiSubmittals.getRfiSubmittalWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  useEffect(() => {
    if (!value?.items.length) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !value.items.some((item) => item.record.id === selectedId)) {
      setSelectedId(value.items[0].record.id)
    }
  }, [selectedId, value])

  useEffect(() => {
    if (!fieldModeActive) return
    if (viewMode === 'project') setViewMode('queue')
  }, [fieldModeActive, viewMode])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading RFI / submittals" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="RFI / submittal data is not available"
          detail={
            error ??
            'The RFI / submittal service could not return a local project-linked workspace. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedItem =
    value.items.find((item) => item.record.id === selectedId) ?? value.items[0] ?? null
  const noResults =
    !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'
  const scopedProjectName =
    value.projectCoverage.find((project) => project.projectId === scopedProjectId)?.projectName ??
    selectedItem?.record.projectName ??
    null
  const visibleViewModes = fieldModeActive
    ? viewModes.filter((view) => view.id !== 'project')
    : viewModes
  const focusCounts = Object.fromEntries(value.focusSummary.map((row) => [row.id, row.count])) as Record<
    BuildRfiSubmittalFocus,
    number
  >
  const selectedProjectCoverage =
    value.projectCoverage.find((project) => project.projectId === selectedItem?.record.projectId) ??
    value.projectCoverage.find((project) => project.projectId === scopedProjectId) ??
    null

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'visible',
      label: 'Visible',
      value: String(value.summary.totalItems),
      detail: 'Current clarification rows',
      tone: value.summary.totalItems ? 'info' : 'neutral',
    },
    {
      id: 'awaiting',
      label: 'Awaiting',
      value: String(value.summary.awaitingResponseCount),
      detail: 'Waiting on answers',
      tone: value.summary.awaitingResponseCount ? 'warning' : 'success',
    },
    {
      id: 'approval',
      label: 'Approval Watch',
      value: String(value.summary.approvalWatchCount),
      detail: 'Submittals still in review',
      tone: value.summary.approvalWatchCount ? 'warning' : 'success',
    },
    {
      id: 'packet',
      label: 'Packet Watch',
      value: String(value.summary.packetWatchCount),
      detail: 'Support docs still loose',
      tone: value.summary.packetWatchCount ? 'warning' : 'success',
    },
    {
      id: 'impact',
      label: 'Impact Watch',
      value: String(value.summary.costImpactWatchCount + value.summary.scheduleImpactWatchCount),
      detail: 'Budget or timing pressure',
      tone:
        value.summary.costImpactWatchCount + value.summary.scheduleImpactWatchCount
          ? 'danger'
          : 'success',
    },
    {
      id: 'projects',
      label: 'Projects',
      value: String(value.summary.activeProjects),
      detail: 'Jobs carrying movement',
      tone: 'neutral',
    },
  ]

  const selectedProjectPath = selectedItem
    ? getProjectDetailPath(
        selectedItem.record.projectId,
        selectedItem.costImpactWatch || selectedItem.linkedChangeOrders.length
          ? 'Change Orders'
          : selectedItem.record.kind === 'submittal'
            ? 'Docs'
            : 'Logs',
      )
    : '/projects'
  const selectedDocumentsPath = selectedItem
    ? getProjectScopedModulePath('/documents', selectedItem.record.projectId)
    : '/documents'
  const selectedCommunicationsPath = selectedItem
    ? getProjectScopedModulePath('/communications', selectedItem.record.projectId)
    : '/communications'

  const renderItemRow = (item: RfiSubmittalWorkspaceItem) => (
    <ProjectsWorkspaceFeedRow
      key={item.record.id}
      eyebrow={`${item.record.projectName} · ${item.record.phase}`}
      title={
        <span className="row-title">
          <span>{item.record.itemNumber}</span>
          <Badge tone={item.attentionTone}>{getAttentionLabel(item)}</Badge>
          <PageTag tone={item.record.kind === 'submittal' ? 'info' : 'neutral'}>
            {item.record.kind}
          </PageTag>
        </span>
      }
      detail={item.attentionNote}
      meta={
        <>
          <span>{formatCompactDate(item.record.submittedDate)}</span>
          <span>{item.record.targetResponseDate ?? 'No target set'}</span>
          <span>{item.record.responsibleOwner}</span>
        </>
      }
      side={
        <div className="rfi-feed-side">
          <strong>{getNextMove(item)}</strong>
          <span>{item.record.status}</span>
          <div className="rfi-feed-actions">
            <button
              className={item.record.id === selectedId ? 'button' : 'button button-secondary'}
              type="button"
              onClick={() => setSelectedId(item.record.id)}
            >
              {item.record.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderCompactItemRow = (
    item: RfiSubmittalWorkspaceItem,
    label: string,
    tone: 'neutral' | 'warning' | 'danger',
  ) => (
    <ProjectsWorkspaceFeedRow
      key={`${label}-${item.record.id}`}
      eyebrow={formatCompactDate(item.record.submittedDate)}
      title={
        <span className="row-title">
          <span>{item.record.itemNumber}</span>
          <PageTag tone={tone}>{label}</PageTag>
        </span>
      }
      detail={`${item.record.projectName} · ${item.record.questionSummary}`}
      side={
        <button
          className={item.record.id === selectedId ? 'button' : 'button button-secondary'}
          type="button"
          onClick={() => setSelectedId(item.record.id)}
        >
          {item.record.id === selectedId ? 'Previewing' : 'Preview'}
        </button>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="RFI / Submittals"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} is scoped here, so clarifications, packet-backed approvals, and response watch stay centered on one project instead of the full company queue.`
              : fieldModeActive
                ? 'Execution-first clarification workspace for RFIs, approvals, packet readiness, and response timing across active contractor and renovation work.'
                : 'Project-linked clarification and approval workspace for RFIs, submittals, packet readiness, response timing, and scope-impact follow-through.'
          }
          meta={
            <>
              <span className="shell-status-chip shell-status-chip-light">
                {getBuildProviderLabel(provider)}
              </span>
              <span className="shell-status-chip shell-status-chip-light">
                {getBuildProviderDetail(provider)}
              </span>
              {scopedProjectId ? (
                <span className="shell-status-chip shell-status-chip-light">Project scoped</span>
              ) : null}
            </>
          }
          actions={
            <>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setActiveAction('log-rfi')
                  setFocus('rfis')
                  setViewMode('queue')
                }}
              >
                Stage RFI
              </button>
              {!fieldModeActive ? (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    setActiveAction('stage-submittal')
                    setFocus('submittals')
                    setViewMode('queue')
                  }}
                >
                  Stage Submittal
                </button>
              ) : null}
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('request-response')
                  setFocus('awaiting-response')
                  setViewMode('response')
                }}
              >
                Request Response
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('record-review')
                  setFocus('approval-watch')
                  setViewMode('approval')
                }}
              >
                Record Review
              </button>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              <div className="projects-mode-list">
                {visibleViewModes.map((view) => (
                  <button
                    key={view.id}
                    className={
                      view.id === viewMode ? 'projects-mode-button active' : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setViewMode(view.id)}
                  >
                    <span>{view.label}</span>
                    <Badge tone="neutral">
                      {view.id === 'response'
                        ? value.responseLane.length
                        : view.id === 'approval'
                          ? value.approvalLane.length
                          : view.id === 'project'
                            ? value.projectCoverage.length
                            : value.items.length}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {focusFilters.map((filter) => (
                  <button
                    key={filter.id}
                    className={
                      filter.id === focus
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setFocus(filter.id)}
                  >
                    <span>{filter.label}</span>
                    <Badge tone="neutral">{focusCounts[filter.id] ?? 0}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Projects</span>
              <div className="projects-mode-list">
                <button
                  className={!scopedProjectId ? 'projects-mode-button active' : 'projects-mode-button'}
                  type="button"
                  onClick={() => setProjectScope(undefined)}
                >
                  <span>All Projects</span>
                  <Badge tone="neutral">{value.projectCoverage.length}</Badge>
                </button>
                {value.projectCoverage.slice(0, 5).map((project) => (
                  <button
                    key={project.projectId}
                    className={
                      scopedProjectId === project.projectId
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setProjectScope(project.projectId)}
                  >
                    <span>{project.projectName}</span>
                    <Badge tone="neutral">{project.openItems}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={
              viewMode === 'response'
                ? 'Response Watch'
                : viewMode === 'approval'
                  ? 'Approval Lane'
                  : viewMode === 'project'
                    ? 'Project Coverage'
                    : 'Active Workspace'
            }
            title={
              viewMode === 'response'
                ? 'Awaiting Response'
                : viewMode === 'approval'
                  ? 'Approval Review'
                  : viewMode === 'project'
                    ? 'Project Clarification Coverage'
                    : 'Clarification Queue'
            }
            subtitle={
              viewMode === 'response'
                ? 'Items still waiting on the next answer, release, or due-date recovery.'
                : viewMode === 'approval'
                  ? 'Submittal-driven review items that still need approval follow-through or packet cleanup.'
                  : viewMode === 'project'
                    ? 'Project-first grouping so clarification work still reads like part of the job, not a detached review inbox.'
                    : 'Keep RFIs and submittals row-first so response timing, packet posture, and scope impact stay operational.'
            }
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search RFIs and submittals"
                    className="projects-search-input"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, number, title, phase, owner, vendor, or packet note"
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? (
                    <Link className="button button-secondary" to="/rfi-submittals">
                      Clear Scope
                    </Link>
                  ) : null}
                  <button className="button button-secondary" type="button" onClick={refresh}>
                    Refresh
                  </button>
                </div>
              </>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep RFI staging, submittal review, response requests, and linked scope follow-through inside the active clarification workbench."
                actions={
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setActiveAction(null)}
                  >
                    Close Action
                  </button>
                }
              >
                <div className="rfi-action-surface">
                  <Suspense
                    fallback={
                      <PageInlineState
                        tone="info"
                        title="Loading RFI / submittal action workspace"
                        detail="The local-only clarification action lane is being prepared without leaving the active queue."
                      />
                    }
                  >
                    <RfiSubmittalActionWorkspace
                      actionId={activeAction}
                      selectedItem={selectedItem}
                      view={value}
                    />
                  </Suspense>
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No matching clarification rows"
                subtitle="Adjust search, focus, or project scope to reopen the visible queue."
              >
                <PageInlineState
                  tone="warning"
                  title="No RFIs or submittals matched the current filters"
                  detail="The current search and focus combination hides every clarification row. Clear scope or widen the queue to continue review."
                />
              </ProjectsPanelSection>
            ) : emptyState ? (
              <ProjectsPanelSection
                title="Clarification queue is empty"
                subtitle="The newer shell is ready, but there are no local RFI or submittal rows in the current scope yet."
              >
                <PageInlineState
                  tone="neutral"
                  title="No clarification rows are available yet"
                  detail="Once RFIs and submittals exist, this route will separate response watch, approval review, packet cleanup, and project coverage from one active workbench."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={
                    viewMode === 'response'
                      ? 'Response Queue'
                      : viewMode === 'approval'
                        ? 'Approval Queue'
                        : viewMode === 'project'
                          ? 'Project Coverage'
                          : 'Visible Clarification Queue'
                  }
                  subtitle={
                    viewMode === 'response'
                      ? 'Review the rows still waiting on the next answer, release, or due-date recovery.'
                      : viewMode === 'approval'
                        ? 'Keep packet-backed review items in one approval lane instead of scattering them across finance, docs, and messages.'
                        : viewMode === 'project'
                          ? 'Manage clarification work by job so RFIs, submittals, and impact watch stay naturally separated by project.'
                          : 'Compact row-first queue for project clarifications, approval packets, response timing, and scope-impact follow-through.'
                  }
                  actions={
                    selectedItem ? (
                      <>
                        <Link className="button button-secondary" to={selectedProjectPath}>
                          Open Project
                        </Link>
                        <Link className="button button-secondary" to={selectedDocumentsPath}>
                          Review Docs
                        </Link>
                      </>
                    ) : undefined
                  }
                >
                  {viewMode === 'response' ? (
                    value.responseLane.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.responseLane.map((item) =>
                          renderCompactItemRow(item, 'awaiting response', 'warning'),
                        )}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No response-watch rows"
                        detail="The visible clarification set is not currently waiting on any open answer or release."
                      />
                    )
                  ) : viewMode === 'approval' ? (
                    value.approvalLane.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.approvalLane.map((item) =>
                          renderCompactItemRow(item, 'approval watch', 'warning'),
                        )}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No approval-watch rows"
                        detail="The visible queue is not currently carrying any active approval pressure."
                      />
                    )
                  ) : viewMode === 'project' ? (
                    value.projectCoverage.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.projectCoverage.map((project) => (
                          <ProjectsWorkspaceFeedRow
                            key={project.projectId}
                            eyebrow={project.currentPhase}
                            title={<strong>{project.projectName}</strong>}
                            detail={`${project.clientName} · ${project.openItems} open item${project.openItems === 1 ? '' : 's'}`}
                            meta={
                              <>
                                <span>{project.awaitingResponseCount} awaiting</span>
                                <span>{project.approvalWatchCount} approvals</span>
                                <span>{project.packetWatchCount} packet watch</span>
                              </>
                            }
                            to={`/rfi-submittals?project=${project.projectId}`}
                            side={
                              <div className="rfi-feed-side">
                                <strong>{project.openItems} open</strong>
                                <span>
                                  {project.overdueCount
                                    ? 'overdue'
                                    : project.costImpactWatchCount || project.packetWatchCount
                                      ? 'watch'
                                      : 'steady'}
                                </span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDetailPath(
                                    project.projectId,
                                    project.costImpactWatchCount ? 'Change Orders' : 'Docs',
                                  )}
                                >
                                  Project Lane
                                </Link>
                              </div>
                            }
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No project clarification coverage is visible"
                        detail="Project-grouped clarification rows will appear here once the visible scope has RFI or submittal movement."
                      />
                    )
                  ) : value.items.length ? (
                    <ProjectsWorkspaceFeed>{value.items.map((item) => renderItemRow(item))}</ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No clarification rows are visible"
                      detail="The current queue scope does not have any RFI or submittal rows to show in the active lane."
                    />
                  )}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Response, Review, And Project Watch"
                  subtitle="Keep the strongest supporting clarification lanes visible without turning the route back into stacked cards."
                >
                  <div className="rfi-watch-grid">
                    <div className="rfi-watch-column">
                      <span className="projects-mode-group-title">Response Watch</span>
                      {value.responseLane.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.responseLane
                            .slice(0, 4)
                            .map((item) =>
                              renderCompactItemRow(item, 'awaiting response', 'warning'),
                            )}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="success"
                          title="No response-watch rows"
                          detail="The current clarification scope does not have any open response pressure."
                        />
                      )}
                    </div>

                    <div className="rfi-watch-column">
                      <span className="projects-mode-group-title">Returned / Packet Watch</span>
                      {value.reviewLane.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.reviewLane
                            .slice(0, 4)
                            .map((item) => renderCompactItemRow(item, 'packet watch', 'danger'))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="success"
                          title="No returned or packet-watch rows"
                          detail="The visible clarification set is not currently carrying returned comments or support-packet pressure."
                        />
                      )}
                    </div>

                    <div className="rfi-watch-column">
                      <span className="projects-mode-group-title">
                        {viewMode === 'project' ? 'Approval Lane' : 'Project Coverage'}
                      </span>
                      {viewMode === 'project' ? (
                        value.approvalLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.approvalLane
                              .slice(0, 4)
                              .map((item) =>
                                renderCompactItemRow(item, 'approval watch', 'warning'),
                              )}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="success"
                            title="No approval-watch rows"
                            detail="The current scope is not carrying active submittal approval pressure."
                          />
                        )
                      ) : value.projectCoverage.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.projectCoverage.slice(0, 4).map((project) => (
                            <ProjectsWorkspaceFeedRow
                              key={`coverage-${project.projectId}`}
                              eyebrow={project.currentPhase}
                              title={<strong>{project.projectName}</strong>}
                              detail={`${project.openItems} open · ${project.awaitingResponseCount} awaiting`}
                              side={
                                <PageTag
                                  tone={
                                    project.overdueCount
                                      ? 'danger'
                                      : project.costImpactWatchCount || project.packetWatchCount
                                        ? 'warning'
                                        : 'success'
                                  }
                                >
                                  {project.overdueCount
                                    ? 'overdue'
                                    : project.costImpactWatchCount || project.packetWatchCount
                                      ? 'watch'
                                      : 'steady'}
                                </PageTag>
                              }
                            />
                          ))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="neutral"
                          title="No project coverage rows"
                          detail="Project clarification coverage will surface here once visible rows exist in the current scope."
                        />
                      )}
                    </div>
                  </div>
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Clarification"
              subtitle="Keep the active RFI or submittal tied to project, packet posture, and the next owner move."
            >
              {selectedItem ? (
                <div className="rfi-selected-summary">
                  <div className="row-title">
                    <strong>{selectedItem.record.itemNumber}</strong>
                    <Badge tone={selectedItem.attentionTone}>
                      {getAttentionLabel(selectedItem)}
                    </Badge>
                    <PageTag tone={selectedItem.record.kind === 'submittal' ? 'info' : 'neutral'}>
                      {selectedItem.record.kind}
                    </PageTag>
                  </div>
                  <div className="rfi-metric-grid">
                    <div>
                      <span className="project-micro-label">Priority</span>
                      <strong>{selectedItem.record.priority}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Status</span>
                      <strong>{selectedItem.record.status}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Response target</span>
                      <strong>{selectedItem.record.targetResponseDate ?? 'Not set'}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Packet</span>
                      <strong>{selectedItem.record.packetStatus}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Cost impact</span>
                      <strong>{selectedItem.record.costImpact}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Schedule impact</span>
                      <strong>{selectedItem.record.scheduleImpact}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedItem.record.projectName} · {selectedItem.record.phase} ·{' '}
                    {selectedItem.record.questionSummary}
                  </p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={selectedProjectPath}>
                      Open Project
                    </Link>
                    <Link className="button button-secondary" to={selectedDocumentsPath}>
                      Review Docs
                    </Link>
                    <Link className="button button-secondary" to={selectedCommunicationsPath}>
                      Review Comms
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No clarification row selected"
                  detail="Pick an RFI or submittal row to restore packet posture, linked records, and project follow-through."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Linked Records"
              subtitle="Clarifications should stay near the project, docs, communications, vendors, and change orders they affect."
            >
              {selectedItem?.linkedRecords.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedRecords.map((record) => (
                    <ProjectsWorkspaceFeedRow
                      key={`${record.linkedRecordType}-${record.id}`}
                      eyebrow={record.linkedRecordType}
                      title={<strong>{record.label}</strong>}
                      detail={record.detail}
                      to={record.route}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No linked records resolved"
                  detail="Project, document, communication, vendor, and change-order context will surface here as the selected row carries it."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Workflow Paths"
              subtitle="Keep the next document, communication, and project move close to the active clarification row."
            >
              {selectedItem?.workflowPaths.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.workflowPaths.map((path) => (
                    <ProjectsWorkspaceFeedRow
                      key={path.id}
                      eyebrow={path.status}
                      title={
                        <span className="row-title">
                          <span>{path.label}</span>
                          <PageTag
                            tone={
                              path.status === 'blocked'
                                ? 'danger'
                                : path.status === 'watch'
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {path.status}
                          </PageTag>
                        </span>
                      }
                      detail={path.detail}
                      to={path.route}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No workflow paths loaded"
                  detail="Related project, document, communication, vendor, and scope-control handoffs will appear here when the active row carries them."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Project Clarification Watch"
              subtitle="Keep the active job's response, approval, and packet posture visible without leaving the queue."
            >
              {selectedProjectCoverage ? (
                <div className="rfi-selected-summary">
                  <div className="rfi-metric-grid">
                    <div>
                      <span className="project-micro-label">Project</span>
                      <strong>{selectedProjectCoverage.projectName}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Phase</span>
                      <strong>{selectedProjectCoverage.currentPhase}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Open</span>
                      <strong>{selectedProjectCoverage.openItems}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Awaiting</span>
                      <strong>{selectedProjectCoverage.awaitingResponseCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Approval</span>
                      <strong>{selectedProjectCoverage.approvalWatchCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Packet Watch</span>
                      <strong>{selectedProjectCoverage.packetWatchCount}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedProjectCoverage.clientName} · clarification work stays grouped by job so answer timing, packet cleanup, and cost watch do not drift into a detached admin queue.
                  </p>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No project watch is loaded"
                  detail="Apply a project scope or pick a clarification row to restore focused project response and approval posture."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Execution Posture"
              subtitle="Keep the newer route shell honest about what is local review versus future backend execution."
            >
              <PageInlineState
                tone={
                  value.summary.overdueCount
                    ? 'danger'
                    : value.summary.packetWatchCount || value.summary.approvalWatchCount
                      ? 'warning'
                      : 'info'
                }
                title={
                  value.summary.overdueCount
                    ? 'Clarification response pressure is active'
                    : 'Local clarification routing is steady'
                }
                detail="This route keeps RFIs and submittals project-linked and queue-first, but it still does not activate live outbound delivery, remote approvals, uploads, or backend-backed audit retention."
              />
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
