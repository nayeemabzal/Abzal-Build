import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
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
import type { BuildPunchFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { PunchWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate } from '../utils/format'
import { getProjectDetailPath, getProjectScopedModulePath } from '../utils/projectDetailRouting'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const PunchActionWorkspace = lazy(() => import('../components/punch/PunchActionWorkspace'))

const focusFilters: Array<{ id: BuildPunchFocus; label: string }> = [
  { id: 'all', label: 'All Punch' },
  { id: 'open', label: 'Open' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'needs-review', label: 'Needs Review' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'photo-watch', label: 'Photo Watch' },
  { id: 'closeout-ready', label: 'Closeout Ready' },
]

const viewModes = [
  { id: 'queue', label: 'Punch Queue' },
  { id: 'area', label: 'By Area' },
  { id: 'trade', label: 'By Trade' },
  { id: 'walkthrough', label: 'Walkthrough' },
] as const

type PunchViewMode = (typeof viewModes)[number]['id']
type PunchActionId = React.ComponentProps<typeof PunchActionWorkspace>['actionId']

function getDueLabel(dueInDays: number) {
  if (dueInDays < 0) return `${Math.abs(dueInDays)} day overdue`
  if (dueInDays === 0) return 'Due today'
  return `${dueInDays} day${dueInDays === 1 ? '' : 's'} out`
}

function getFocusCount(items: PunchWorkspaceItem[], focus: BuildPunchFocus) {
  switch (focus) {
    case 'open':
      return items.filter((item) => item.punch.status !== 'Closed').length
    case 'scheduled':
      return items.filter((item) => item.scheduled).length
    case 'needs-review':
      return items.filter((item) => item.needsReview).length
    case 'overdue':
      return items.filter((item) => item.overdue).length
    case 'photo-watch':
      return items.filter((item) => !item.photoReady).length
    case 'closeout-ready':
      return items.filter((item) => item.closeoutReady).length
    default:
      return items.length
  }
}

function getAttentionLabel(item: PunchWorkspaceItem) {
  if (item.overdue) return 'overdue'
  if (item.needsReview) return 'needs review'
  if (item.waitingOnMaterials) return 'materials hold'
  if (!item.photoReady) return 'photo watch'
  if (item.closeoutReady) return 'closeout ready'
  if (item.scheduled) return 'scheduled'
  return 'steady'
}

function getNextMove(item: PunchWorkspaceItem) {
  if (item.overdue) return 'recover date'
  if (item.needsReview) return 'verify completion'
  if (item.waitingOnMaterials) return 'release materials'
  if (!item.photoReady) return 'review proof'
  if (item.scheduled) return 'hold return visit'
  return 'project follow-through'
}

function groupPunchItems(items: PunchWorkspaceItem[], key: 'area' | 'trade') {
  const groups = new Map<string, PunchWorkspaceItem[]>()
  items.forEach((item) => {
    const label = key === 'area' ? item.punch.area : item.punch.responsibleTrade
    groups.set(label, [...(groups.get(label) ?? []), item])
  })
  return [...groups.entries()]
    .map(([label, entries]) => ({
      label,
      entries,
      overdueCount: entries.filter((entry) => entry.overdue).length,
      reviewCount: entries.filter((entry) => entry.needsReview).length,
    }))
    .sort((left, right) => right.overdueCount + right.reviewCount - (left.overdueCount + left.reviewCount))
}

export default function PunchListPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildPunchFocus>('all')
  const [viewMode, setViewMode] = useState<PunchViewMode>('queue')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<PunchActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const setProjectScope = (projectId?: string) => {
    const next = new URLSearchParams(searchParams)
    if (projectId) next.set('project', projectId)
    else next.delete('project')
    setSearchParams(next)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.punch.getPunchWorkspace({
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
    if (!selectedId || !value.items.some((entry) => entry.punch.id === selectedId)) {
      setSelectedId(value.items[0].punch.id)
    }
  }, [selectedId, value])

  const groupedByArea = useMemo(() => (value ? groupPunchItems(value.items, 'area') : []), [value])
  const groupedByTrade = useMemo(() => (value ? groupPunchItems(value.items, 'trade') : []), [value])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading punch list" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Punch data is not available"
          detail={
            error ??
            'The punch workspace could not be prepared in the current provider mode. Keep Build in mock mode until a dedicated backend exists.'
          }
          actions={
            <div className="projects-inline-actions">
              <button className="button" onClick={refresh} type="button">
                Retry Local View
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const selectedItem = value.items.find((entry) => entry.punch.id === selectedId) ?? value.items[0] ?? null
  const selectedProjectSnapshot =
    value.projectSnapshots.find((project) => project.projectId === selectedItem?.punch.projectId) ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId) ??
    null
  const scopedProjectName =
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId)?.projectName ??
    selectedItem?.punch.projectName ??
    null
  const focusCounts = Object.fromEntries(
    focusFilters.map((filter) => [filter.id, getFocusCount(value.items, filter.id)]),
  ) as Record<BuildPunchFocus, number>
  const noResults = !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'

  const statusItems: ProjectsStatusItem[] = [
    { id: 'visible', label: 'Visible', value: String(value.summary.totalItems), detail: 'Current punch rows', tone: value.summary.totalItems ? 'info' : 'neutral' },
    { id: 'open', label: 'Open', value: String(value.summary.openItems), detail: 'Still unresolved', tone: value.summary.openItems ? 'warning' : 'success' },
    { id: 'scheduled', label: 'Scheduled', value: String(value.summary.scheduledItems), detail: 'Return visits staged', tone: value.summary.scheduledItems ? 'info' : 'neutral' },
    { id: 'review', label: 'Needs Review', value: String(value.summary.needsReviewItems), detail: 'Waiting on signoff', tone: value.summary.needsReviewItems ? 'warning' : 'success' },
    { id: 'overdue', label: 'Overdue', value: String(value.summary.overdueItems), detail: 'Past target date', tone: value.summary.overdueItems ? 'danger' : 'success' },
    { id: 'proof', label: 'Photo Watch', value: String(value.summary.photoWatchItems), detail: 'Proof still weak', tone: value.summary.photoWatchItems ? 'warning' : 'success' },
    { id: 'closeout', label: 'Closeout Ready', value: String(value.summary.closeoutReadyItems), detail: 'On turnover-stage jobs', tone: value.summary.closeoutReadyItems ? 'success' : 'neutral' },
    { id: 'trades', label: 'Trades', value: String(value.summary.tradesInRotation), detail: `${value.summary.activeProjects} active project${value.summary.activeProjects === 1 ? '' : 's'}`, tone: 'neutral' },
  ]

  const projectPath = selectedItem ? getProjectDetailPath(selectedItem.punch.projectId, 'Punch List') : '/projects'
  const documentsPath = selectedItem ? getProjectScopedModulePath('/documents', selectedItem.punch.projectId) : '/documents'
  const logsPath = selectedItem ? getProjectScopedModulePath('/logs', selectedItem.punch.projectId) : '/logs'
  const closeoutPath = selectedItem ? getProjectDetailPath(selectedItem.punch.projectId, 'Closeout') : '/closeout'

  const renderItemRow = (entry: PunchWorkspaceItem, compact = false) => (
    <ProjectsWorkspaceFeedRow
      key={entry.punch.id}
      eyebrow={compact ? formatCompactDate(entry.punch.dueDate) : `${entry.punch.projectName} · ${entry.currentPhase}`}
      title={
        <span className="row-title">
          <span>{entry.punch.title}</span>
          <Badge tone={entry.attentionTone}>{getAttentionLabel(entry)}</Badge>
          {!compact ? <PageTag tone="neutral">{entry.punch.responsibleTrade}</PageTag> : null}
        </span>
      }
      detail={compact ? `${entry.punch.projectName} · ${entry.punch.area}` : entry.punch.notes}
      meta={compact ? undefined : <><span>{entry.clientName}</span><span>{entry.punch.area}</span><span>{formatCompactDate(entry.punch.dueDate)}</span><span>{entry.linkedTasks.length} tasks</span></>}
      side={<button className={entry.punch.id === selectedId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(entry.punch.id)} type="button">{entry.punch.id === selectedId ? 'Previewing' : compact ? 'Open' : 'Preview'}</button>}
    />
  )

  const renderProjectRow = (project: (typeof value.projectSnapshots)[number], compact = false) => (
    <ProjectsWorkspaceFeedRow
      key={project.projectId}
      eyebrow={project.currentPhase}
      title={<strong>{project.projectName}</strong>}
      detail={`${project.clientName} · ${project.openItems} open item${project.openItems === 1 ? '' : 's'}`}
      meta={
        compact
          ? undefined
          : (
              <>
                <span>{project.overdueItems} overdue</span>
                <span>{project.needsReviewItems} review</span>
                <span>{project.photoWatchItems} photo watch</span>
              </>
            )
      }
      to={`/punch-list?project=${project.projectId}`}
      side={
        <div className="punch-feed-side">
          <strong>{project.openItems} open</strong>
          <span>
            {project.overdueItems
              ? 'urgent'
              : project.needsReviewItems || project.photoWatchItems
                ? 'watch'
                : 'steady'}
          </span>
          {!compact ? (
            <Link className="button button-secondary" to={getProjectDetailPath(project.projectId, 'Punch List')}>
              Project Lane
            </Link>
          ) : null}
        </div>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Punch List"
          subtitle={scopedProjectId && scopedProjectName ? `${scopedProjectName} is scoped here, so closeout issues, proof gaps, and return-visit pressure stay tied to one job.` : fieldModeActive ? 'Execution-first closeout lane for punch items, walkthrough pressure, and proof follow-through.' : 'Project-linked closeout-quality workspace for punch items, return visits, walkthrough posture, and turnover readiness.'}
          meta={<><span className="shell-status-chip shell-status-chip-light">{getBuildProviderLabel(provider)}</span><span className="shell-status-chip shell-status-chip-light">{getBuildProviderDetail(provider)}</span>{scopedProjectId ? <span className="shell-status-chip shell-status-chip-light">Project scoped</span> : null}</>}
          actions={<><button className="button" onClick={() => { setActiveAction('stage-punch-item'); setFocus('all'); setViewMode('queue') }} type="button">Add Punch Item</button><button className="button button-secondary" onClick={() => { setActiveAction('schedule-return'); setFocus('scheduled') }} type="button">Schedule Return</button><button className="button button-secondary" onClick={() => { setActiveAction('log-walkthrough'); setFocus('closeout-ready'); setViewMode('walkthrough') }} type="button">Log Walkthrough</button><button className="button button-secondary" onClick={() => { setActiveAction('review-photos'); setFocus('photo-watch') }} type="button">Review Photos</button></>}
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              <div className="projects-mode-list">
                {viewModes.map((view) => (
                  <button
                    key={view.id}
                    className={view.id === viewMode ? 'projects-mode-button active' : 'projects-mode-button'}
                    onClick={() => setViewMode(view.id)}
                    type="button"
                  >
                    <span>{view.label}</span>
                    <Badge tone="neutral">
                      {view.id === 'walkthrough' ? value.projectSnapshots.length : value.items.length}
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
                    className={filter.id === focus ? 'projects-mode-button active' : 'projects-mode-button'}
                    onClick={() => setFocus(filter.id)}
                    type="button"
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
                  onClick={() => setProjectScope(undefined)}
                  type="button"
                >
                  <span>All Projects</span>
                  <Badge tone="neutral">{value.projectSnapshots.length}</Badge>
                </button>
                {value.projectSnapshots.slice(0, 6).map((project) => (
                  <button
                    key={project.projectId}
                    className={
                      scopedProjectId === project.projectId ? 'projects-mode-button active' : 'projects-mode-button'
                    }
                    onClick={() => setProjectScope(project.projectId)}
                    type="button"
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
              viewMode === 'area'
                ? 'Area Watch'
                : viewMode === 'trade'
                  ? 'Trade Watch'
                  : viewMode === 'walkthrough'
                    ? 'Walkthrough Watch'
                    : 'Active Workspace'
            }
            title={
              viewMode === 'area'
                ? 'Punch By Area'
                : viewMode === 'trade'
                  ? 'Punch By Trade'
                  : viewMode === 'walkthrough'
                    ? 'Project Walkthrough Watch'
                    : 'Punch Queue'
            }
            subtitle={
              viewMode === 'area'
                ? 'Group closeout issues by area so return work and proof review stay physically readable.'
                : viewMode === 'trade'
                  ? 'Keep trade ownership obvious before punch items disappear into generic task lists.'
                  : viewMode === 'walkthrough'
                    ? 'Use project grouping when walkthrough timing matters more than individual item order.'
                    : 'Keep the live punch queue row-first so field fixes, due pressure, and closeout proof stay operational.'
            }
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search punch items"
                    className="projects-search-input"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, area, trade, title, or proof reference"
                    type="search"
                    value={query}
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? (
                    <Link className="button button-secondary" to="/punch-list">
                      Clear Scope
                    </Link>
                  ) : null}
                  <button className="button button-secondary" onClick={refresh} type="button">
                    Refresh
                  </button>
                </div>
              </>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep punch intake, walkthrough notes, return scheduling, verification, and proof review inside the live closeout pane."
                actions={
                  <button className="button button-secondary" onClick={() => setActiveAction(null)} type="button">
                    Close Action
                  </button>
                }
              >
                <div className="punch-action-surface">
                  <Suspense
                    fallback={
                      <PageInlineState
                        tone="info"
                        title="Loading punch action workspace"
                        detail="The local action surface is loading the next closeout-quality workflow."
                      />
                    }
                  >
                    <PunchActionWorkspace actionId={activeAction} selectedItem={selectedItem} view={value} />
                  </Suspense>
                </div>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection
              title={
                viewMode === 'area'
                  ? 'Area Grouping'
                  : viewMode === 'trade'
                    ? 'Trade Grouping'
                    : viewMode === 'walkthrough'
                      ? 'Project Walkthrough Watch'
                      : 'Active Punch Queue'
              }
              subtitle={
                viewMode === 'area'
                  ? 'See which rooms still carry visible deficiencies, photo gaps, or review pressure.'
                  : viewMode === 'trade'
                    ? 'Keep return-work ownership obvious before turnover timing slips.'
                    : viewMode === 'walkthrough'
                      ? 'Use project grouping when walkthrough posture matters more than row order.'
                      : 'Review the live punch queue with the next move, due pressure, and active proof posture still visible.'
              }
              actions={
                selectedItem ? (
                  <>
                    <Link className="button button-secondary" to={projectPath}>
                      Open Project
                    </Link>
                    <Link className="button button-secondary" to={closeoutPath}>
                      Open Closeout
                    </Link>
                  </>
                ) : undefined
              }
            >
              {loading ? (
                <PageInlineState
                  tone="info"
                  title="Refreshing punch queue"
                  detail="The local provider is recalculating due pressure, proof posture, and project grouping."
                />
              ) : noResults ? (
                <div className="projects-empty-pane">
                  <PageInlineState
                    tone="warning"
                    title="No punch rows match the current controls"
                    detail="Adjust the search term, widen the focus lane, or clear the project scope to restore visible rows."
                  />
                  <div className="projects-inline-actions">
                    <button
                      className="button"
                      onClick={() => {
                        setQuery('')
                        setFocus('all')
                        setViewMode('queue')
                        setProjectScope(undefined)
                      }}
                      type="button"
                    >
                      Reset Punch Filters
                    </button>
                  </div>
                </div>
              ) : emptyState ? (
                <PageInlineState
                  tone="neutral"
                  title="No punch records are staged yet"
                  detail="Add local punch rows with area, trade, due date, photo reference, and walkthrough posture to bring this route to life."
                />
              ) : viewMode === 'area' ? (
                <div className="punch-group-shell">
                  {groupedByArea.map((group) => (
                    <section className="punch-group-section" key={group.label}>
                      <div className="punch-group-section-head">
                        <div className="punch-group-section-copy">
                          <strong>{group.label}</strong>
                          <p>
                            {group.entries.length} item{group.entries.length === 1 ? '' : 's'} · {group.overdueCount} overdue · {group.reviewCount} review
                          </p>
                        </div>
                        <Badge tone={group.overdueCount ? 'danger' : group.reviewCount ? 'warning' : 'success'}>
                          {group.entries.length} rows
                        </Badge>
                      </div>
                      <ProjectsWorkspaceFeed compact>
                        {group.entries.map((entry) => renderItemRow(entry, true))}
                      </ProjectsWorkspaceFeed>
                    </section>
                  ))}
                </div>
              ) : viewMode === 'trade' ? (
                <div className="punch-group-shell">
                  {groupedByTrade.map((group) => (
                    <section className="punch-group-section" key={group.label}>
                      <div className="punch-group-section-head">
                        <div className="punch-group-section-copy">
                          <strong>{group.label}</strong>
                          <p>
                            {group.entries.length} item{group.entries.length === 1 ? '' : 's'} · {group.overdueCount} overdue · {group.reviewCount} review
                          </p>
                        </div>
                        <Badge tone={group.overdueCount ? 'danger' : group.reviewCount ? 'warning' : 'success'}>
                          {group.entries.length} rows
                        </Badge>
                      </div>
                      <ProjectsWorkspaceFeed compact>
                        {group.entries.map((entry) => renderItemRow(entry, true))}
                      </ProjectsWorkspaceFeed>
                    </section>
                  ))}
                </div>
              ) : viewMode === 'walkthrough' ? (
                value.projectSnapshots.length ? (
                  <ProjectsWorkspaceFeed>{value.projectSnapshots.map((project) => renderProjectRow(project))}</ProjectsWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone="neutral"
                    title="No project walkthrough rows are visible"
                    detail="Project snapshots will appear here once punch items are visible in the current scope."
                  />
                )
              ) : value.items.length ? (
                <ProjectsWorkspaceFeed>{value.items.map((entry) => renderItemRow(entry))}</ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No punch rows are visible"
                  detail="The current punch scope does not have any closeout items to show in the active lane."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Overdue, Review, And Project Watch"
              subtitle="Keep the strongest supporting closeout lanes close without turning the route back into a stack of boxes."
            >
              <div className="punch-watch-grid">
                <div className="punch-watch-column">
                  <span className="projects-mode-group-title">Overdue Lane</span>
                  {value.overdueLane.length ? (
                    <ProjectsWorkspaceFeed compact>
                      {value.overdueLane.slice(0, 4).map((entry) => renderItemRow(entry, true))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState tone="success" title="No overdue punch rows" detail="The visible queue is not currently carrying past-due pressure." />
                  )}
                </div>
                <div className="punch-watch-column">
                  <span className="projects-mode-group-title">Review Lane</span>
                  {value.reviewLane.length ? (
                    <ProjectsWorkspaceFeed compact>
                      {value.reviewLane.slice(0, 4).map((entry) => renderItemRow(entry, true))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState tone="success" title="No review-watch rows" detail="The visible queue is not currently carrying verification or proof-watch pressure." />
                  )}
                </div>
                <div className="punch-watch-column">
                  <span className="projects-mode-group-title">{viewMode === 'walkthrough' ? 'Closeout Ready' : 'Project Watch'}</span>
                  {viewMode === 'walkthrough' ? (
                    value.items.some((entry) => entry.closeoutReady) ? (
                      <ProjectsWorkspaceFeed compact>
                        {value.items.filter((entry) => entry.closeoutReady).slice(0, 4).map((entry) => renderItemRow(entry, true))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState tone="neutral" title="No closeout-ready rows" detail="Closeout-ready items will surface here once the queue reaches turnover-stage jobs." />
                    )
                  ) : value.projectSnapshots.length ? (
                    <ProjectsWorkspaceFeed compact>
                      {value.projectSnapshots.slice(0, 4).map((project) => renderProjectRow(project, true))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState tone="neutral" title="No project watch rows" detail="Project snapshots will appear here once visible punch items exist." />
                  )}
                </div>
              </div>
            </ProjectsPanelSection>
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Selected Punch Item" subtitle="Keep the active closeout issue tied to area, trade, proof posture, and next follow-through.">
              {selectedItem ? (
                <div className="punch-selected-summary">
                  <div className="row-title">
                    <strong>{selectedItem.punch.title}</strong>
                    <Badge tone={selectedItem.attentionTone}>{getAttentionLabel(selectedItem)}</Badge>
                    <PageTag tone="neutral">{selectedItem.punch.status}</PageTag>
                  </div>
                  <div className="punch-metric-grid">
                    <div><span className="project-micro-label">Trade</span><strong>{selectedItem.punch.responsibleTrade}</strong></div>
                    <div><span className="project-micro-label">Area</span><strong>{selectedItem.punch.area}</strong></div>
                    <div><span className="project-micro-label">Priority</span><strong>{selectedItem.punch.priority}</strong></div>
                    <div><span className="project-micro-label">Due</span><strong>{getDueLabel(selectedItem.dueInDays)}</strong></div>
                    <div><span className="project-micro-label">Photo</span><strong>{selectedItem.photoReady ? 'Ready' : 'Watch'}</strong></div>
                    <div><span className="project-micro-label">Tasks</span><strong>{selectedItem.linkedTasks.length}</strong></div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedItem.punch.projectName} · {selectedItem.currentPhase} · {formatCompactDate(selectedItem.punch.dueDate)} · {selectedItem.punch.notes}
                  </p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={projectPath}>Open Project</Link>
                    <Link className="button button-secondary" to={documentsPath}>Review Docs</Link>
                    <Link className="button button-secondary" to={closeoutPath}>Review Closeout</Link>
                  </div>
                </div>
              ) : (
                <PageInlineState tone="neutral" title="No punch item selected" detail="Pick a punch row to restore its project, proof, and closeout context." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Linked Docs / Proof" subtitle="Keep the current issue tied to proof, packet support, and document visibility.">
              {selectedItem?.linkedDocuments.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedDocuments.slice(0, 6).map((document) => (
                    <ProjectsWorkspaceFeedRow
                      key={document.id}
                      eyebrow={document.bucketKey}
                      title={<span className="row-title"><span>{document.name}</span><PageTag tone={document.readiness === 'ready' ? 'success' : 'warning'}>{document.readiness}</PageTag></span>}
                      detail={`${document.category} · ${document.sourceLabel}`}
                      meta={<><span>{formatCompactDate(document.uploadedOn)}</span><span>{document.projectLevelVisible ? 'project hub visible' : 'record only'}</span></>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone={selectedItem && !selectedItem.photoReady ? 'warning' : 'neutral'} title={selectedItem && !selectedItem.photoReady ? 'Punch proof still needs stronger metadata' : 'No linked document rows yet'} detail="Proof and packet support will appear here as documents map more directly to the selected punch record." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Linked Tasks" subtitle="Return visits and verification tasks should stay attached to the selected item.">
              {selectedItem?.linkedTasks.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedTasks.slice(0, 6).map((task) => (
                    <ProjectsWorkspaceFeedRow
                      key={task.id}
                      eyebrow={task.phase}
                      title={<span className="row-title"><span>{task.title}</span><PageTag tone={task.status === 'Done' ? 'success' : task.blocked ? 'danger' : 'info'}>{task.status}</PageTag></span>}
                      detail={`${task.assignee} · ${task.priority}`}
                      meta={<><span>{formatCompactDate(task.dueDate)}</span><span>{task.dependency ?? 'No dependency'}</span></>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone="neutral" title="No linked task context was inferred" detail="Return-visit and verification tasks will appear here as the task layer maps more directly to this punch record." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Recent Field Context" subtitle="Keep related walkthrough notes and field history close to the active closeout issue.">
              {selectedItem?.linkedLogs.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedLogs.slice(0, 6).map((log) => (
                    <ProjectsWorkspaceFeedRow
                      key={log.id}
                      eyebrow={log.linkedPhase}
                      title={<strong>{formatCompactDate(log.date)}</strong>}
                      detail={log.clientConversations}
                      meta={<><span>{log.projectName}</span><span>{log.linkedTask}</span></>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone="neutral" title="No related field history was inferred" detail="Daily-log and walkthrough context will surface here as the field and closeout model becomes more explicit." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Project Closeout Watch" subtitle="Keep the selected job's turnover posture visible without leaving the queue.">
              {selectedProjectSnapshot || selectedItem?.closeoutPackage ? (
                <div className="punch-selected-summary">
                  {selectedProjectSnapshot ? (
                    <div className="punch-metric-grid">
                      <div><span className="project-micro-label">Project</span><strong>{selectedProjectSnapshot.projectName}</strong></div>
                      <div><span className="project-micro-label">Open</span><strong>{selectedProjectSnapshot.openItems}</strong></div>
                      <div><span className="project-micro-label">Overdue</span><strong>{selectedProjectSnapshot.overdueItems}</strong></div>
                      <div><span className="project-micro-label">Review</span><strong>{selectedProjectSnapshot.needsReviewItems}</strong></div>
                      <div><span className="project-micro-label">Photo Watch</span><strong>{selectedProjectSnapshot.photoWatchItems}</strong></div>
                      <div><span className="project-micro-label">Phase</span><strong>{selectedProjectSnapshot.currentPhase}</strong></div>
                    </div>
                  ) : null}
                  <p className="projects-workspace-feed-row-detail">
                    {selectedItem?.closeoutPackage ? selectedItem.closeoutPackage.snapshot.punchListComplete : 'This project still carries punch pressure that should remain visible in closeout readiness.'}
                  </p>
                </div>
              ) : (
                <PageInlineState tone="neutral" title="No closeout watch is loaded" detail="Apply a project scope or pick a punch row to restore focused turnover posture." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Execution Posture" subtitle="Keep the newer shell honest about what stays local versus what still waits on a Build backend.">
              <PageInlineState
                tone={value.summary.overdueItems ? 'danger' : value.summary.needsReviewItems || value.summary.photoWatchItems ? 'warning' : 'info'}
                title={value.summary.overdueItems ? 'Punch pressure is active' : 'Local punch routing is steady'}
                detail="This route keeps punch, walkthrough, and proof work project-linked, but live uploads, owner-share delivery, closeout writes, and remote notifications remain intentionally blocked."
              />
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
