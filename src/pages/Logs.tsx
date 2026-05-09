import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import DailyLogActionWorkspace, {
  type DailyLogActionId,
} from '../components/logs/DailyLogActionWorkspace'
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
import type { BuildDailyLogFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { DailyLogWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate, formatLongDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'

const focusFilters: Array<{ id: BuildDailyLogFocus; label: string }> = [
  { id: 'all', label: 'All Logs' },
  { id: 'this-week', label: 'This Week' },
  { id: 'blockers', label: 'Blockers' },
  { id: 'deliveries', label: 'Deliveries' },
  { id: 'inspections', label: 'Inspection Touch' },
  { id: 'owner-follow-up', label: 'Owner Follow-Up' },
  { id: 'photo-watch', label: 'Photo Watch' },
]

const logViews = [
  { id: 'journal', label: 'Journal' },
  { id: 'project', label: 'By Project' },
  { id: 'phase', label: 'By Phase' },
  { id: 'attention', label: 'Attention' },
] as const

type LogViewMode = (typeof logViews)[number]['id']

function groupLogs(
  logs: DailyLogWorkspaceItem[],
  keySelector: (entry: DailyLogWorkspaceItem) => string,
) {
  const groups = new Map<string, DailyLogWorkspaceItem[]>()

  logs.forEach((entry) => {
    const key = keySelector(entry)
    groups.set(key, [...(groups.get(key) ?? []), entry])
  })

  return [...groups.entries()]
    .map(([label, items]) => ({
      label,
      items,
      blockers: items.filter((entry) => entry.blockerActive).length,
      inspectionTouches: items.filter((entry) => entry.inspectionTouch).length,
    }))
    .sort((left, right) => {
      if (left.blockers !== right.blockers) {
        return right.blockers - left.blockers
      }

      if (left.items.length !== right.items.length) {
        return right.items.length - left.items.length
      }

      return left.label.localeCompare(right.label)
    })
}

function getAttentionLabel(entry: DailyLogWorkspaceItem) {
  if (entry.blockerActive) return 'blocker watch'
  if (entry.inspectionTouch) return 'inspection touch'
  if (entry.ownerFollowUp) return 'owner follow-up'
  if (entry.deliveryActive) return 'delivery note'
  return 'field record'
}

export default function Logs() {
  const [searchParams, setSearchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildDailyLogFocus>('all')
  const [viewMode, setViewMode] = useState<LogViewMode>('journal')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<DailyLogActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const setProjectScope = (projectId?: string) => {
    const nextParams = new URLSearchParams(searchParams)

    if (projectId) {
      nextParams.set('project', projectId)
    } else {
      nextParams.delete('project')
    }

    setSearchParams(nextParams)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.dailyLogs.getDailyLogWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  useEffect(() => {
    if (!value?.logs.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !value.logs.some((entry) => entry.log.id === selectedId)) {
      setSelectedId(value.logs[0].log.id)
    }
  }, [selectedId, value])

  useEffect(() => {
    if (fieldModeActive && viewMode === 'phase') {
      setViewMode('journal')
    }

    if (scopedProjectId && viewMode === 'project') {
      setViewMode('journal')
    }
  }, [fieldModeActive, scopedProjectId, viewMode])

  const groupedByProject = useMemo(
    () => (value ? groupLogs(value.logs, (entry) => entry.log.projectName) : []),
    [value],
  )
  const groupedByPhase = useMemo(
    () => (value ? groupLogs(value.logs, (entry) => entry.log.linkedPhase) : []),
    [value],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading daily logs" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Daily log data is not available in the current provider mode"
          detail={
            error ??
            'The daily-log service could not return a local field-history workspace. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedLog =
    value.logs.find((entry) => entry.log.id === selectedId) ?? value.logs[0] ?? null
  const noResults =
    !loading && value.logs.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.logs.length === 0 && !deferredQuery.trim() && focus === 'all'
  const scopedProjectName =
    selectedLog?.log.projectName ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId)?.projectName ??
    null
  const visibleLogViews =
    fieldModeActive || scopedProjectId
      ? logViews.filter((entry) => entry.id !== 'phase' && entry.id !== 'project')
      : fieldModeActive
        ? logViews.filter((entry) => entry.id !== 'phase')
        : logViews

  const attentionGroups = [
    {
      label: 'Blockers',
      items: value.logs.filter((entry) => entry.blockerActive),
      tone: 'danger' as const,
    },
    {
      label: 'Deliveries',
      items: value.logs.filter((entry) => entry.deliveryActive),
      tone: 'info' as const,
    },
    {
      label: 'Inspection Touch',
      items: value.logs.filter((entry) => entry.inspectionTouch),
      tone: 'warning' as const,
    },
    {
      label: 'Owner Follow-Up',
      items: value.logs.filter((entry) => entry.ownerFollowUp),
      tone: 'warning' as const,
    },
  ]

  const focusCounts: Record<BuildDailyLogFocus, number> = {
    all: value.summary.totalLogs,
    'this-week': value.summary.logsThisWeek,
    blockers: value.summary.blockerDays,
    deliveries: value.summary.deliveryDays,
    inspections: value.summary.inspectionDays,
    'owner-follow-up': value.summary.ownerFollowUps,
    'photo-watch': value.summary.photoReadyLogs,
  }

  const statusItems: ProjectsStatusItem[] = [
    { id: 'logs', label: 'Visible', value: String(value.summary.totalLogs), detail: 'Current log rows', tone: value.summary.totalLogs ? 'info' : 'neutral' },
    { id: 'week', label: 'This Week', value: String(value.summary.logsThisWeek), detail: 'Recent field memory', tone: 'neutral' },
    { id: 'projects', label: 'Projects', value: String(value.summary.activeProjects), detail: 'Jobs represented', tone: 'neutral' },
    { id: 'blockers', label: 'Blockers', value: String(value.summary.blockerDays), detail: 'Stalled field days', tone: value.summary.blockerDays ? 'danger' : 'success' },
    { id: 'deliveries', label: 'Deliveries', value: String(value.summary.deliveryDays), detail: 'Receiving movement', tone: value.summary.deliveryDays ? 'warning' : 'success' },
    { id: 'inspection', label: 'Inspection Touch', value: String(value.summary.inspectionDays), detail: 'Permit / AHJ movement', tone: value.summary.inspectionDays ? 'warning' : 'success' },
    { id: 'photos', label: 'Photo Ready', value: String(value.summary.photoReadyLogs), detail: 'Proof-linked logs', tone: value.summary.photoReadyLogs ? 'success' : 'neutral' },
  ]

  const viewMeta = {
    journal: {
      eyebrow: 'Active Workspace',
      title: scopedProjectId ? 'Project Journal' : 'Field Journal',
      subtitle: scopedProjectId
        ? 'Field history, blockers, deliveries, and inspection movement stay centered on one project.'
        : 'Project-linked field history, blockers, deliveries, inspection touches, and photo proof in one contractor-first journal lane.',
      sectionTitle: scopedProjectId ? 'Scoped Journal' : 'Field Journal',
      sectionSubtitle: scopedProjectId
        ? 'This queue is narrowed to one project so the field story is easier to manage.'
        : 'The main journal stays dense and operational instead of scattering the field story across separate cards.',
    },
    project: {
      eyebrow: 'Project Coverage',
      title: 'Project Journal Coverage',
      subtitle:
        'Review field-history pressure by project so blocker days, delivery movement, and inspection touches stay attached to the job.',
      sectionTitle: 'Project Coverage',
      sectionSubtitle:
        'This lane groups field-history pressure by project instead of blending daily logs into one flat list.',
    },
    phase: {
      eyebrow: 'Phase Coverage',
      title: 'Phase Journal Coverage',
      subtitle:
        'Review field movement by phase so crews, deliveries, and inspection-touch history still map back to execution sequence.',
      sectionTitle: 'Phase Coverage',
      sectionSubtitle:
        'This lane groups field-history pressure by phase so the journal stays operational instead of purely chronological.',
    },
    attention: {
      eyebrow: 'Attention Watch',
      title: 'Field Attention Lanes',
      subtitle:
        'Focus blocker, delivery, inspection, and owner-touch records that still need immediate follow-through.',
      sectionTitle: 'Attention Watch',
      sectionSubtitle:
        'These grouped lanes keep the most operationally meaningful field notes visible without turning the route into a tile wall.',
    },
  }[viewMode]

  const selectedProjectPath = selectedLog
    ? getProjectDetailPath(selectedLog.log.projectId, 'Logs')
    : '/projects'
  const selectedDocumentsPath = selectedLog
    ? getProjectScopedModulePath('/documents', selectedLog.log.projectId)
    : '/documents'
  const selectedSchedulePath = selectedLog
    ? getProjectScopedModulePath('/schedule', selectedLog.log.projectId)
    : '/schedule'

  const renderLogRow = (entry: DailyLogWorkspaceItem) => (
    <ProjectsWorkspaceFeedRow
      key={entry.log.id}
      eyebrow={`${entry.log.projectName} · ${entry.log.linkedPhase}`}
      title={
        <span className="row-title">
          <span>{formatCompactDate(entry.log.date)}</span>
          <Badge tone={entry.attentionTone}>{getAttentionLabel(entry)}</Badge>
          {entry.safetyWatch ? <PageTag tone="warning">safety note</PageTag> : null}
          {entry.ownerFollowUp ? <PageTag tone="warning">owner touch</PageTag> : null}
        </span>
      }
      detail={`${entry.clientName} · ${entry.log.weather} · ${entry.log.crewOnSite} · ${entry.log.workCompleted}`}
      meta={
        <>
          <span>{entry.log.hoursWorked} hrs</span>
          <span>{entry.crewCount} crew</span>
          <span>{entry.log.photos} photos</span>
          <span>{entry.photoReady ? 'photo/doc ready' : 'no field docs'}</span>
        </>
      }
      side={
        <div className="logs-feed-side">
          <strong>{entry.blockerActive ? 'unblock next move' : 'field record ready'}</strong>
          <span>{entry.log.projectName}</span>
          <div className="logs-feed-actions">
            <button
              className={entry.log.id === selectedId ? 'button' : 'button button-secondary'}
              onClick={() => setSelectedId(entry.log.id)}
              type="button"
            >
              {entry.log.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderCompactLogRow = (entry: DailyLogWorkspaceItem, label: string, tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger') => (
    <ProjectsWorkspaceFeedRow
      key={`${label}-${entry.log.id}`}
      eyebrow={formatCompactDate(entry.log.date)}
      title={
        <span className="row-title">
          <span>{entry.log.projectName}</span>
          <PageTag tone={tone}>{label}</PageTag>
        </span>
      }
      detail={entry.log.linkedPhase}
      side={
        <button
          className={entry.log.id === selectedId ? 'button' : 'button button-secondary'}
          onClick={() => setSelectedId(entry.log.id)}
          type="button"
        >
          {entry.log.id === selectedId ? 'Previewing' : 'Preview'}
        </button>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Daily Logs / Site Journal"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} is scoped here, so field history, blockers, deliveries, inspection notes, and owner follow-up stay centered on one project instead of the full journal queue.`
              : fieldModeActive
                ? 'Execution-first field journal for weather, crew, blockers, inspections, owner follow-up, and photo proof across active jobs.'
                : 'Project-linked field history, completed work, blockers, deliveries, inspection movement, owner follow-up, and photo/doc linkage across active construction and rehab jobs.'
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
                  setActiveAction('new-log')
                  setFocus('this-week')
                  setViewMode('journal')
                }}
              >
                New Daily Log
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('capture-blocker')
                  setFocus('blockers')
                  setViewMode('attention')
                }}
              >
                Capture Blocker
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('inspection-note')
                  setFocus('inspections')
                  setViewMode('journal')
                }}
              >
                Inspection Note
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  if (fieldModeActive) {
                    setFocus('photo-watch')
                    setViewMode('journal')
                  } else {
                    setActiveAction('delivery-note')
                    setFocus('deliveries')
                    setViewMode('attention')
                  }
                }}
              >
                {fieldModeActive ? 'Photo Proof' : 'Log Delivery'}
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
                {visibleLogViews.map((entry) => {
                  const count =
                    entry.id === 'project'
                      ? value.projectSnapshots.length
                      : entry.id === 'phase'
                        ? groupedByPhase.length
                        : entry.id === 'attention'
                          ? attentionGroups.reduce((total, group) => total + group.items.length, 0)
                          : value.logs.length

                  return (
                    <button
                      key={entry.id}
                      className={
                        entry.id === viewMode
                          ? 'projects-mode-button active'
                          : 'projects-mode-button'
                      }
                      onClick={() => setViewMode(entry.id)}
                      type="button"
                    >
                      <span>{entry.label}</span>
                      <Badge tone="neutral">{count}</Badge>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {focusFilters.map((entry) => (
                  <button
                    key={entry.id}
                    className={
                      entry.id === focus ? 'projects-mode-button active' : 'projects-mode-button'
                    }
                    onClick={() => setFocus(entry.id)}
                    type="button"
                  >
                    <span>{entry.label}</span>
                    <Badge tone="neutral">{focusCounts[entry.id]}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Projects</span>
              <div className="projects-mode-list">
                <button
                  className={
                    !scopedProjectId ? 'projects-mode-button active' : 'projects-mode-button'
                  }
                  onClick={() => setProjectScope(undefined)}
                  type="button"
                >
                  <span>All Projects</span>
                  <Badge tone="neutral">{value.projectSnapshots.length}</Badge>
                </button>
                {value.projectSnapshots.map((project) => (
                  <button
                    key={project.projectId}
                    className={
                      project.projectId === scopedProjectId
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    onClick={() => {
                      setProjectScope(project.projectId)
                      if (viewMode === 'project') {
                        setViewMode('journal')
                      }
                    }}
                    type="button"
                  >
                    <span>{project.projectName}</span>
                    <Badge tone="neutral">{project.logsThisWeek + project.blockerDays}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Workflow</span>
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Scope"
                  title={
                    <strong>
                      {scopedProjectId ? scopedProjectName ?? 'Project scoped' : 'All projects'}
                    </strong>
                  }
                  detail={
                    scopedProjectId
                      ? 'Field history is narrowed to one project so blockers and inspection notes stay easier to manage.'
                      : 'Use project scoping when the field story needs to stay attached to one job instead of the full journal queue.'
                  }
                  side={
                    scopedProjectId ? (
                      <Link
                        className="button button-secondary"
                        to={getProjectDetailPath(scopedProjectId, 'Logs')}
                      >
                        Back To Project
                      </Link>
                    ) : (
                      <PageTag tone="neutral">{value.summary.totalLogs} rows</PageTag>
                    )
                  }
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Mode"
                  title={<strong>{fieldModeActive ? 'Field compact mode' : 'Office mode'}</strong>}
                  detail="The same daily-log service stays active, but the route can lean toward field capture or office follow-through."
                />
              </ProjectsWorkspaceFeed>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={viewMeta.eyebrow}
            title={viewMeta.title}
            subtitle={viewMeta.subtitle}
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search daily logs"
                    className="projects-search-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, weather, crew, completed work, blockers, deliveries, inspection notes, owner updates, phase, or linked task"
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? (
                    <button
                      className="button button-secondary"
                      onClick={() => setProjectScope(undefined)}
                      type="button"
                    >
                      Clear Scope
                    </button>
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
                subtitle="Keep new field logs, blockers, deliveries, inspection notes, and owner updates compact until you explicitly open the next journal move."
                actions={
                  <button
                    className="button button-secondary"
                    onClick={() => setActiveAction(null)}
                    type="button"
                  >
                    Close Action
                  </button>
                }
              >
                <div className="logs-action-surface">
                  <DailyLogActionWorkspace actionId={activeAction} selectedLog={selectedLog} view={value} />
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No visible field records"
                subtitle="The current search and focus controls returned no journal rows."
              >
                <PageInlineState
                  tone="neutral"
                  title="Reset the active workbench controls"
                  detail="Clear the search term, widen the focus lane, or remove the current project scope to restore visible daily-log rows."
                />
              </ProjectsPanelSection>
            ) : emptyState ? (
              <ProjectsPanelSection
                title="No daily logs are staged yet"
                subtitle="This workspace does not currently have any field-history rows to manage."
              >
                <PageInlineState
                  tone="neutral"
                  title="Stage the first field record"
                  detail="Add a local daily-log row with crew, blocker, delivery, inspection, or photo context so the journal workspace has a real queue to operate from."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={viewMeta.sectionTitle}
                  subtitle={viewMeta.sectionSubtitle}
                  actions={
                    selectedLog ? (
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={selectedProjectPath}>
                          Open Project
                        </Link>
                        <Link className="button button-secondary" to={selectedSchedulePath}>
                          Project Schedule
                        </Link>
                      </div>
                    ) : undefined
                  }
                >
                  {viewMode === 'project' ? (
                    value.projectSnapshots.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.projectSnapshots.map((project) => (
                          <ProjectsWorkspaceFeedRow
                            key={project.projectId}
                            eyebrow={project.currentPhase}
                            title={<strong>{project.projectName}</strong>}
                            detail={`${project.clientName} · ${project.logsThisWeek} log entries this week · latest ${formatCompactDate(project.lastLogDate)}`}
                            meta={
                              <>
                                <span>{project.blockerDays} blockers</span>
                                <span>{project.deliveryDays} deliveries</span>
                                <span>{project.inspectionDays} inspection touch</span>
                              </>
                            }
                            to={`/logs?project=${project.projectId}`}
                            side={
                              <div className="logs-feed-side">
                                <strong>{project.logsThisWeek} this week</strong>
                                <span>{project.photoReadyLogs} photo ready</span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDetailPath(project.projectId, 'Logs')}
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
                        title="No project-level journal coverage is visible"
                        detail="Project rollups will appear here once daily-log rows exist in the current scope."
                      />
                    )
                  ) : viewMode === 'phase' ? (
                    groupedByPhase.length ? (
                      <div className="logs-group-stack">
                        {groupedByPhase.map((group) => (
                          <div className="logs-group-section" key={group.label}>
                            <div className="logs-group-section-head">
                              <div>
                                <strong>{group.label}</strong>
                                <p>
                                  {group.items.length} log entr{group.items.length === 1 ? 'y' : 'ies'} · {group.blockers} blocker days · {group.inspectionTouches} inspection touches
                                </p>
                              </div>
                            </div>
                            <ProjectsWorkspaceFeed compact>
                              {group.items.map((entry) => renderLogRow(entry))}
                            </ProjectsWorkspaceFeed>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No phase-grouped rows are visible"
                        detail="There are no field-history rows in scope for phase grouping."
                      />
                    )
                  ) : viewMode === 'attention' ? (
                    <div className="logs-watch-grid">
                      {attentionGroups.map((group) => (
                        <div className="logs-watch-column" key={group.label}>
                          <span className="projects-mode-group-title">{group.label}</span>
                          {group.items.length ? (
                            <ProjectsWorkspaceFeed compact>
                              {group.items.map((entry) =>
                                renderCompactLogRow(entry, group.label, group.tone),
                              )}
                            </ProjectsWorkspaceFeed>
                          ) : (
                            <PageInlineState
                              tone="neutral"
                              title={`No ${group.label.toLowerCase()} rows`}
                              detail="This journal lane is currently clear in the visible result set."
                            />
                          )}
                        </div>
                      ))}
                    </div>
                  ) : value.logs.length ? (
                    <ProjectsWorkspaceFeed>
                      {value.logs.map((entry) => renderLogRow(entry))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No journal rows are visible"
                      detail="The current scope does not have any daily-log rows to show in the active journal lane."
                    />
                  )}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title={viewMode === 'journal' ? 'Blocker, Movement, And Coverage Watch' : 'Journal Support'}
                  subtitle={viewMode === 'journal'
                    ? 'Keep the strongest support lanes close without turning the journal back into a stack of cards.'
                    : 'Keep cross-project field-history pressure readable while the active lane stays dominant.'}
                >
                  {viewMode === 'journal' ? (
                    <div className="logs-watch-grid">
                      <div className="logs-watch-column">
                        <span className="projects-mode-group-title">Recent Logs</span>
                        {value.recentLogs.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.recentLogs.slice(0, 4).map((entry) =>
                              renderCompactLogRow(entry, 'recent', 'neutral'),
                            )}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No recent log rows"
                            detail="Recent field history will surface here once the journal has more than one record."
                          />
                        )}
                      </div>

                      <div className="logs-watch-column">
                        <span className="projects-mode-group-title">Blocker Lane</span>
                        {value.blockerLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.blockerLane.slice(0, 4).map((entry) =>
                              renderCompactLogRow(entry, 'blocker', 'danger'),
                            )}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="success"
                            title="No blocker-watch rows"
                            detail="There are no blocker-marked daily logs in the current visible result set."
                          />
                        )}
                      </div>

                      <div className="logs-watch-column">
                        <span className="projects-mode-group-title">Movement Watch</span>
                        {value.deliveryLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.deliveryLane.slice(0, 4).map((entry) =>
                              renderCompactLogRow(
                                entry,
                                entry.inspectionTouch
                                  ? 'inspection'
                                  : entry.ownerFollowUp
                                    ? 'owner'
                                    : 'delivery',
                                entry.inspectionTouch || entry.ownerFollowUp
                                  ? 'warning'
                                  : 'info',
                              ),
                            )}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No delivery or inspection watch rows"
                            detail="The current result set does not include delivery, inspection, or owner-follow-up pressure."
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <ProjectsWorkspaceFeed>
                      {value.projectSnapshots.map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={`coverage-${project.projectId}`}
                          eyebrow={project.currentPhase}
                          title={<strong>{project.projectName}</strong>}
                          detail={`${project.clientName} · latest ${formatCompactDate(project.lastLogDate)}`}
                          meta={
                            <>
                              <span>{project.logsThisWeek} this week</span>
                              <span>{project.blockerDays} blocker days</span>
                              <span>{project.photoReadyLogs} photo ready</span>
                            </>
                          }
                          to={getProjectDetailPath(project.projectId, 'Logs')}
                          side={
                            <PageTag
                              tone={
                                project.blockerDays > 0 || project.inspectionDays > 0
                                  ? 'warning'
                                  : 'success'
                              }
                            >
                              {project.blockerDays > 0 || project.inspectionDays > 0
                                ? 'watch'
                                : 'steady'}
                            </PageTag>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  )}
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Field Record"
              subtitle="Field history, project context, and next follow-through for the active journal row."
            >
              {selectedLog ? (
                <div className="logs-selected-summary">
                  <div className="row-title">
                    <strong>{selectedLog.log.projectName}</strong>
                    <Badge tone={selectedLog.attentionTone}>
                      {formatLongDate(selectedLog.log.date)}
                    </Badge>
                    <PageTag tone={selectedLog.attentionTone}>{getAttentionLabel(selectedLog)}</PageTag>
                    {selectedLog.safetyWatch ? <PageTag tone="warning">safety note</PageTag> : null}
                  </div>
                  <div className="logs-metric-grid">
                    <div>
                      <span className="project-micro-label">Crew count</span>
                      <strong>{selectedLog.crewCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Hours worked</span>
                      <strong>{selectedLog.log.hoursWorked}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Phase</span>
                      <strong>{selectedLog.log.linkedPhase}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Weather</span>
                      <strong>{selectedLog.log.weather}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedLog.clientName} · {selectedLog.log.crewOnSite} · {selectedLog.log.workCompleted}
                  </p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={selectedProjectPath}>
                      Open Project
                    </Link>
                    <Link className="button button-secondary" to={selectedDocumentsPath}>
                      Project Docs
                    </Link>
                    <Link className="button button-secondary" to={selectedSchedulePath}>
                      Project Schedule
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No field record selected"
                  detail="Choose a daily log row to restore the selected record context."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Field Notes"
              subtitle="Blockers, deliveries, inspection activity, and client conversations on the selected record."
            >
              {selectedLog ? (
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Blockers"
                    title={<strong>{selectedLog.log.blockers || 'No blockers noted'}</strong>}
                    detail="Current field blocker detail captured on this journal row."
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Deliveries"
                    title={<strong>{selectedLog.log.deliveries || 'No deliveries noted'}</strong>}
                    detail="Receiving, staging, or supplier movement logged for this day."
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Inspection Activity"
                    title={<strong>{selectedLog.log.inspectionActivity || 'No inspection activity noted'}</strong>}
                    detail="Permit, inspection, or correction movement tied to the field day."
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Client Conversations"
                    title={<strong>{selectedLog.log.clientConversations || 'No client or owner follow-up noted'}</strong>}
                    detail="Owner, client, or investor follow-through captured on the journal row."
                  />
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No field notes loaded"
                  detail="Select a log row to review blockers, deliveries, inspection activity, and client conversations."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Linked Proof"
              subtitle="Records and photo/doc linkage should stay close to the field note, not drift into separate admin surfaces."
            >
              {selectedLog ? (
                selectedLog.linkedRecords.length || selectedLog.linkedDocuments.length ? (
                  <ProjectsWorkspaceFeed compact>
                    {selectedLog.linkedRecords.slice(0, 3).map((record) => (
                      <ProjectsWorkspaceFeedRow
                        key={`${record.linkedRecordType}-${record.id}`}
                        eyebrow={record.linkedRecordType}
                        title={<strong>{record.label}</strong>}
                        detail={record.detail}
                        side={<PageTag tone="info">{record.linkedRecordType}</PageTag>}
                      />
                    ))}
                    {selectedLog.linkedDocuments.slice(0, 2).map((document) => (
                      <ProjectsWorkspaceFeedRow
                        key={document.id}
                        eyebrow={document.bucketKey}
                        title={<strong>{document.name}</strong>}
                        detail={`${document.category} · ${document.sourceLabel}`}
                        side={
                          <PageTag tone={document.isPhoto ? 'info' : 'neutral'}>
                            {document.isPhoto ? 'photo' : document.fileType}
                          </PageTag>
                        }
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                ) : (
                  <PageInlineState
                    tone={selectedLog.photoReady ? 'warning' : 'neutral'}
                    title={
                      selectedLog.photoReady
                        ? 'Photos are counted but not yet linked'
                        : 'No linked records or field proof'
                    }
                    detail={
                      selectedLog.photoReady
                        ? 'The log shows field-photo count, but matching document metadata is not staged yet.'
                        : 'Linked phase, task, inspection, and document records will surface here as the local journal model grows.'
                    }
                  />
                )
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No linked proof loaded"
                  detail="Select a field record to review linked records and photo/doc posture."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Execution Posture"
              subtitle="The route is real, but field-log writes, uploads, and notifications still stay local-only."
            >
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Writes"
                  title={<strong>Live log writes remain blocked</strong>}
                  detail="Daily-log submissions, remote reminders, and cross-role notifications were not activated in this pass."
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Files"
                  title={<strong>Photo and document linkage stays metadata-first</strong>}
                  detail="Field proof remains local-only until Build has its own storage backend."
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Backend"
                  title={<strong>Build-only backend later</strong>}
                  detail="Future field-history storage and access control must use Build resources only, never Volt reuse."
                />
                {error ? (
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Warning"
                    title={<strong>Provider warning returned</strong>}
                    detail={error}
                  />
                ) : null}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
