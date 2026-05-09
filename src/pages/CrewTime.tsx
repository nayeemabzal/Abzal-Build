import React, { useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import CrewTimeActionWorkspace, {
  type CrewTimeActionId,
} from '../components/crewTime/CrewTimeActionWorkspace'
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
import type { BuildLaborFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { CrewTimeWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
  getTeamMemberDetailPath,
} from '../utils/projectDetailRouting'

const focusFilters: Array<{ id: BuildLaborFocus; label: string }> = [
  { id: 'all', label: 'All Entries' },
  { id: 'this-week', label: 'This Week' },
  { id: 'overtime', label: 'Overtime' },
  { id: 'uncosted', label: 'Cost Watch' },
  { id: 'field-crew', label: 'Field Crew' },
  { id: 'project-managers', label: 'Project Managers' },
  { id: 'budget-watch', label: 'Budget Watch' },
]

const viewModes = [
  { id: 'journal', label: 'Journal' },
  { id: 'project', label: 'By Project' },
  { id: 'crew', label: 'By Crew' },
  { id: 'cost', label: 'Cost Watch' },
] as const

type CrewTimeViewMode = (typeof viewModes)[number]['id']

function getAttentionLabel(item: CrewTimeWorkspaceItem) {
  if (item.uncosted) return 'cost watch'
  if (item.budgetWatch) return 'budget watch'
  if (item.overtime) return 'overtime'
  if (item.entry.laborType === 'field') return 'field labor'
  return 'steady'
}

function getNextMove(item: CrewTimeWorkspaceItem, fieldModeActive: boolean) {
  if (item.uncosted) return 'cost labor'
  if (item.budgetWatch) return 'review budget'
  if (item.overtime) return 'review overtime'
  return fieldModeActive ? 'keep moving' : 'steady'
}

export default function CrewTime() {
  const [searchParams, setSearchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const scopedEmployeeId = searchParams.get('employee') ?? undefined
  const [focus, setFocus] = useState<BuildLaborFocus>('all')
  const [viewMode, setViewMode] = useState<CrewTimeViewMode>('journal')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<CrewTimeActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const setProjectScope = (projectId?: string) => {
    const next = new URLSearchParams(searchParams)
    if (projectId) {
      next.set('project', projectId)
      next.delete('employee')
    } else {
      next.delete('project')
    }
    setSearchParams(next)
  }

  const setEmployeeScope = (employeeId?: string) => {
    const next = new URLSearchParams(searchParams)
    if (employeeId) {
      next.set('employee', employeeId)
      next.delete('project')
    } else {
      next.delete('employee')
    }
    setSearchParams(next)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.labor.getCrewTimeWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
        employeeId: scopedEmployeeId,
      }),
    [deferredQuery, focus, scopedProjectId, scopedEmployeeId],
  )

  useEffect(() => {
    if (!value?.items.length) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !value.items.some((item) => item.entry.id === selectedId)) {
      setSelectedId(value.items[0].entry.id)
    }
  }, [selectedId, value])

  useEffect(() => {
    if (!fieldModeActive) return
    if (focus === 'uncosted' || focus === 'budget-watch') setFocus('all')
    else if (focus === 'project-managers') setFocus('field-crew')
    if (viewMode === 'cost') setViewMode('journal')
  }, [fieldModeActive, focus, viewMode])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading crew time" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Crew time data is not available"
          detail={
            error ??
            'The crew-time service could not return a local labor workspace. Keep Build in mock mode until a dedicated backend exists.'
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
    value.items.find((item) => item.entry.id === selectedId) ?? value.items[0] ?? null
  const noResults =
    !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'
  const visibleFocusFilters = fieldModeActive
    ? focusFilters.filter(
        (filter) =>
          filter.id !== 'uncosted' &&
          filter.id !== 'budget-watch' &&
          filter.id !== 'project-managers',
      )
    : focusFilters
  const visibleViewModes = fieldModeActive
    ? viewModes.filter((view) => view.id !== 'cost')
    : viewModes
  const focusCounts = Object.fromEntries(value.focusSummary.map((row) => [row.id, row.count])) as Record<
    BuildLaborFocus,
    number
  >
  const selectedProjectCoverage =
    value.projectCoverage.find((project) => project.projectId === selectedItem?.entry.projectId) ??
    null
  const selectedCrewCoverage =
    value.crewCoverage.find((crew) => crew.employeeId === selectedItem?.entry.employeeId) ?? null

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'rows',
      label: 'Visible',
      value: String(value.summary.totalEntries),
      detail: 'Current labor rows',
      tone: value.summary.totalEntries ? 'info' : 'neutral',
    },
    {
      id: 'hours',
      label: 'Week Hours',
      value: String(value.summary.weekHours),
      detail: 'Visible labor hours',
      tone: 'info',
    },
    {
      id: 'overtime',
      label: 'Overtime',
      value: String(value.summary.overtimeHours),
      detail: 'Extended labor days',
      tone: value.summary.overtimeHours ? 'warning' : 'success',
    },
    ...(fieldModeActive
      ? [
          {
            id: 'crew',
            label: 'Crew',
            value: String(value.summary.crewMembers),
            detail: 'Visible members',
            tone: 'neutral' as const,
          },
        ]
      : [
          {
            id: 'cost',
            label: 'Week Cost',
            value: formatCurrency(value.summary.weekLaborCost),
            detail: 'Labor carryover',
            tone: 'neutral' as const,
          },
        ]),
    {
      id: 'watch',
      label: fieldModeActive ? 'Office Review' : 'Cost Watch',
      value: String(
        value.summary.missingCostEntries + (fieldModeActive ? value.summary.budgetWatchEntries : 0),
      ),
      detail: fieldModeActive ? 'Office cleanup rows' : 'Missing rate / cost',
      tone: value.summary.missingCostEntries ? 'danger' : 'success',
    },
    {
      id: 'projects',
      label: 'Projects',
      value: String(value.summary.activeProjects),
      detail: 'Jobs covered',
      tone: 'neutral',
    },
  ]

  const selectedProjectPath = selectedItem
    ? getProjectDetailPath(
        selectedItem.entry.projectId,
        fieldModeActive || (!selectedItem.uncosted && !selectedItem.budgetWatch)
          ? 'Tasks'
          : 'Budget',
      )
    : '/projects'
  const selectedFinancePath = selectedItem
    ? getProjectScopedModulePath('/finance', selectedItem.entry.projectId)
    : '/finance'
  const selectedTeamPath = selectedItem
    ? getTeamMemberDetailPath(selectedItem.entry.employeeId, selectedItem.entry.projectId)
    : '/team'

  const renderEntryRow = (item: CrewTimeWorkspaceItem) => (
    <ProjectsWorkspaceFeedRow
      key={item.entry.id}
      eyebrow={`${item.entry.projectName} · ${item.entry.phase}`}
      title={
        <span className="row-title">
          <span>{item.entry.employeeName}</span>
          <Badge tone={item.attentionTone}>{getAttentionLabel(item)}</Badge>
          <PageTag tone={item.entry.laborType === 'field' ? 'info' : 'neutral'}>
            {item.entry.laborClass}
          </PageTag>
        </span>
      }
      detail={item.attentionNote}
      meta={
        <>
          <span>{formatCompactDate(item.entry.workDate)}</span>
          <span>{item.entry.hours} hrs</span>
          <span>{item.entry.overtimeHours} OT</span>
          <span>
            {fieldModeActive ? item.entry.laborType : formatCurrency(item.entry.laborCost)}
          </span>
        </>
      }
      side={
        <div className="crew-time-feed-side">
          <strong>{getNextMove(item, fieldModeActive)}</strong>
          <span>
            {item.entry.hourlyCostRate > 0
              ? `${formatCurrency(item.entry.hourlyCostRate)} / hr`
              : 'rate pending'}
          </span>
          <div className="crew-time-feed-actions">
            <button
              className={item.entry.id === selectedId ? 'button' : 'button button-secondary'}
              type="button"
              onClick={() => setSelectedId(item.entry.id)}
            >
              {item.entry.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderCompactEntryRow = (
    item: CrewTimeWorkspaceItem,
    label: string,
    tone: 'neutral' | 'warning' | 'danger',
  ) => (
    <ProjectsWorkspaceFeedRow
      key={`${label}-${item.entry.id}`}
      eyebrow={formatCompactDate(item.entry.workDate)}
      title={
        <span className="row-title">
          <span>{item.entry.employeeName}</span>
          <PageTag tone={tone}>{label}</PageTag>
        </span>
      }
      detail={`${item.entry.projectName} · ${item.entry.phase}`}
      side={
        <button
          className={item.entry.id === selectedId ? 'button' : 'button button-secondary'}
          type="button"
          onClick={() => setSelectedId(item.entry.id)}
        >
          {item.entry.id === selectedId ? 'Previewing' : 'Preview'}
        </button>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Crew Time / Labor Cost"
          subtitle={
            scopedProjectId
              ? 'Project-scoped labor review keeps hours, overtime, and labor carryover tied to one job.'
              : scopedEmployeeId
                ? "Crew-scoped labor view for one worker's load."
                : fieldModeActive
                  ? 'Execution-first labor lane for daily hours, overtime, and crew coverage.'
                  : 'Project-linked labor journal for hours, overtime, labor cost, and budget pressure.'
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
              {scopedEmployeeId ? (
                <span className="shell-status-chip shell-status-chip-light">Crew scoped</span>
              ) : null}
            </>
          }
          actions={
            <>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setActiveAction('capture-entry')
                  setFocus('this-week')
                  setViewMode('journal')
                }}
              >
                Capture Crew Time
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('review-overtime')
                  setFocus('overtime')
                  setViewMode('journal')
                }}
              >
                Review Overtime
              </button>
              {!fieldModeActive ? (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    setActiveAction('cost-labor')
                    setFocus('uncosted')
                    setViewMode('cost')
                  }}
                >
                  Cost Labor
                </button>
              ) : null}
              {!fieldModeActive ? (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    setActiveAction('sync-budget')
                    setFocus('budget-watch')
                    setViewMode('cost')
                  }}
                >
                  Sync Budget
                </button>
              ) : null}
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
                      {view.id === 'project'
                        ? value.projectCoverage.length
                        : view.id === 'crew'
                          ? value.crewCoverage.length
                          : view.id === 'cost'
                            ? value.costWatchLane.length
                            : value.items.length}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {visibleFocusFilters.map((filter) => (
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
                  className={
                    !scopedProjectId ? 'projects-mode-button active' : 'projects-mode-button'
                  }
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
                    <Badge tone="neutral">{project.weekHours}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Crew</span>
              <div className="projects-mode-list">
                <button
                  className={
                    !scopedEmployeeId ? 'projects-mode-button active' : 'projects-mode-button'
                  }
                  type="button"
                  onClick={() => setEmployeeScope(undefined)}
                >
                  <span>All Crew</span>
                  <Badge tone="neutral">{value.crewCoverage.length}</Badge>
                </button>
                {value.crewCoverage.slice(0, 5).map((crew) => (
                  <button
                    key={crew.employeeId}
                    className={
                      scopedEmployeeId === crew.employeeId
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setEmployeeScope(crew.employeeId)}
                  >
                    <span>{crew.displayName}</span>
                    <Badge tone="neutral">{crew.weekHours}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={
              viewMode === 'project'
                ? 'Project Coverage'
                : viewMode === 'crew'
                  ? 'Crew Coverage'
                  : viewMode === 'cost'
                    ? 'Cost Watch'
                    : 'Active Workspace'
            }
            title={
              viewMode === 'project'
                ? 'Project Labor Coverage'
                : viewMode === 'crew'
                  ? 'Crew Load Coverage'
                  : viewMode === 'cost'
                    ? 'Labor Cost Watch'
                    : 'Labor Journal'
            }
            subtitle={
              viewMode === 'project'
                ? 'Review hours, overtime, and labor watch by project.'
                : viewMode === 'crew'
                  ? 'Review hours, overtime, and project load by crew member.'
                  : viewMode === 'cost'
                    ? 'Focus missing-rate and budget-watch rows before labor carryover drifts.'
                    : 'Keep labor review row-first and project-linked so it feels like operations control.'
            }
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search crew time"
                    className="projects-search-input"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, crew member, labor class, phase, note, or cost watch"
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId || scopedEmployeeId ? (
                    <Link className="button button-secondary" to="/crew-time">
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
                subtitle="Keep labor review compact until someone explicitly opens capture, overtime, cost, or budget-sync posture."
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
                <div className="crew-time-action-surface">
                  <CrewTimeActionWorkspace
                    actionId={activeAction}
                    selectedEntry={selectedItem}
                    view={value}
                  />
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No visible labor rows"
                subtitle="The current search and focus controls returned no crew-time entries."
              >
                <PageInlineState
                  tone="neutral"
                  title="Reset the active workbench controls"
                  detail="Clear the search term, widen the focus lane, or remove the current project or crew scope to restore visible labor rows."
                />
              </ProjectsPanelSection>
            ) : emptyState ? (
              <ProjectsPanelSection
                title="No labor entries are staged yet"
                subtitle="This scope does not currently have any local crew-time rows to operate from."
              >
                <PageInlineState
                  tone="neutral"
                  title="Stage the first labor row"
                  detail="Add project-linked hours, phase, labor class, and cost posture so the labor workspace has a real queue."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={
                    viewMode === 'project'
                      ? 'By Project'
                      : viewMode === 'crew'
                        ? 'By Crew'
                        : viewMode === 'cost'
                          ? 'Cost Watch'
                          : 'Labor Journal'
                  }
                  subtitle={
                    viewMode === 'project'
                      ? 'Each project row keeps visible labor attached to one job.'
                      : viewMode === 'crew'
                        ? 'Crew rows stay compact so load and watch posture are easy to scan.'
                        : viewMode === 'cost'
                          ? 'Missing-rate and budget-watch rows stay visible without burying them in Finance.'
                          : 'The active lane stays row-first and operational.'
                  }
                  actions={
                    selectedItem ? (
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={selectedProjectPath}>
                          Open Project
                        </Link>
                        {!fieldModeActive ? (
                          <Link className="button button-secondary" to={selectedFinancePath}>
                            Open Finance
                          </Link>
                        ) : null}
                      </div>
                    ) : undefined
                  }
                >
                  {viewMode === 'project' ? (
                    value.projectCoverage.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.projectCoverage.map((project) => (
                          <ProjectsWorkspaceFeedRow
                            key={project.projectId}
                            eyebrow={project.currentPhase}
                            title={<strong>{project.projectName}</strong>}
                            detail={`${project.clientName} · ${project.weekHours} hrs · ${formatCurrency(project.weekLaborCost)}`}
                            meta={
                              <>
                                <span>{project.overtimeHours} OT</span>
                                <span>{project.budgetWatchCount} budget watch</span>
                                <span>{project.missingCostEntries} missing cost</span>
                              </>
                            }
                            to={`/crew-time?project=${project.projectId}`}
                            side={
                              <div className="crew-time-feed-side">
                                <strong>{project.weekHours} hrs</strong>
                                <span>
                                  {project.budgetWatchCount || project.missingCostEntries
                                    ? 'watch'
                                    : 'steady'}
                                </span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDetailPath(project.projectId, 'Budget')}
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
                        title="No project labor coverage is visible"
                        detail="Project coverage rows will appear here once labor entries exist in the current scope."
                      />
                    )
                  ) : viewMode === 'crew' ? (
                    value.crewCoverage.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.crewCoverage.map((crew) => (
                          <ProjectsWorkspaceFeedRow
                            key={crew.employeeId}
                            eyebrow={crew.role}
                            title={
                              <span className="row-title">
                                <span>{crew.displayName}</span>
                                <PageTag tone={crew.laborType === 'field' ? 'info' : 'neutral'}>
                                  {crew.laborClass}
                                </PageTag>
                              </span>
                            }
                            detail={`${crew.weekHours} hrs · ${formatCurrency(crew.weekLaborCost)} · ${crew.activeProjects} project${crew.activeProjects === 1 ? '' : 's'}`}
                            meta={
                              <>
                                <span>{crew.overtimeHours} OT</span>
                                <span>{crew.budgetWatchCount} watch</span>
                                <span>{crew.role}</span>
                              </>
                            }
                            to={`/crew-time?employee=${crew.employeeId}`}
                            side={
                              <div className="crew-time-feed-side">
                                <strong>{crew.weekHours} hrs</strong>
                                <span>{crew.laborType}</span>
                                <Link
                                  className="button button-secondary"
                                  to={getTeamMemberDetailPath(crew.employeeId)}
                                >
                                  Crew Lane
                                </Link>
                              </div>
                            }
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No crew rows are visible"
                        detail="Crew coverage rows will appear here once labor entries exist in the current scope."
                      />
                    )
                  ) : viewMode === 'cost' ? (
                    value.costWatchLane.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.costWatchLane.map((item) => renderEntryRow(item))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No cost-watch rows"
                        detail="The visible labor queue is fully costed and steady in the current scope."
                      />
                    )
                  ) : value.items.length ? (
                    <ProjectsWorkspaceFeed>
                      {value.items.map((item) => renderEntryRow(item))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No labor rows are visible"
                      detail="The current scope does not have any crew-time rows to show in the active journal lane."
                    />
                  )}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title={
                    viewMode === 'cost'
                      ? 'Overtime, Budget, And Project Watch'
                      : 'Overtime, Cost, And Coverage Watch'
                  }
                  subtitle="Keep the strongest supporting labor lanes close without turning the route back into a stack of cards."
                >
                  <div className="crew-time-watch-grid">
                    <div className="crew-time-watch-column">
                      <span className="projects-mode-group-title">Recent Entries</span>
                      {value.recentEntries.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.recentEntries
                            .slice(0, 4)
                            .map((item) => renderCompactEntryRow(item, 'recent', 'neutral'))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="neutral"
                          title="No recent labor rows"
                          detail="Recent crew-time movement will surface here once the queue has more than one visible entry."
                        />
                      )}
                    </div>

                    <div className="crew-time-watch-column">
                      <span className="projects-mode-group-title">Overtime Lane</span>
                      {value.overtimeLane.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.overtimeLane
                            .slice(0, 4)
                            .map((item) => renderCompactEntryRow(item, 'overtime', 'warning'))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="success"
                          title="No overtime watch rows"
                          detail="The visible labor set is not currently carrying overtime pressure."
                        />
                      )}
                    </div>

                    <div className="crew-time-watch-column">
                      <span className="projects-mode-group-title">
                        {fieldModeActive ? 'Project Coverage' : 'Cost Watch'}
                      </span>
                      {fieldModeActive ? (
                        value.projectCoverage.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.projectCoverage.slice(0, 4).map((project) => (
                              <ProjectsWorkspaceFeedRow
                                key={`coverage-${project.projectId}`}
                                eyebrow={project.currentPhase}
                                title={<strong>{project.projectName}</strong>}
                                detail={`${project.weekHours} hrs · ${project.overtimeHours} OT`}
                                side={
                                  <PageTag
                                    tone={
                                      project.budgetWatchCount || project.missingCostEntries
                                        ? 'warning'
                                        : 'success'
                                    }
                                  >
                                    {project.budgetWatchCount || project.missingCostEntries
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
                            detail="Project coverage will surface here once labor entries exist in the current scope."
                          />
                        )
                      ) : value.costWatchLane.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.costWatchLane.slice(0, 4).map((item) =>
                            renderCompactEntryRow(
                              item,
                              item.uncosted ? 'cost watch' : 'budget watch',
                              item.uncosted ? 'danger' : 'warning',
                            ),
                          )}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="success"
                          title="No cost-watch rows"
                          detail="The visible labor set is not currently carrying missing-rate or budget-watch pressure."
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
              title="Selected Labor Entry"
              subtitle="Hours, cost posture, and next follow-through for the active row."
            >
              {selectedItem ? (
                <div className="crew-time-selected-summary">
                  <div className="row-title">
                    <strong>{selectedItem.entry.employeeName}</strong>
                    <Badge tone={selectedItem.attentionTone}>
                      {getAttentionLabel(selectedItem)}
                    </Badge>
                    <PageTag tone={selectedItem.entry.laborType === 'field' ? 'info' : 'neutral'}>
                      {selectedItem.entry.laborClass}
                    </PageTag>
                  </div>
                  <div className="crew-time-metric-grid">
                    <div>
                      <span className="project-micro-label">Hours</span>
                      <strong>{selectedItem.entry.hours}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Overtime</span>
                      <strong>{selectedItem.entry.overtimeHours}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Rate</span>
                      <strong>
                        {selectedItem.entry.hourlyCostRate > 0
                          ? formatCurrency(selectedItem.entry.hourlyCostRate)
                          : 'Pending'}
                      </strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Labor cost</span>
                      <strong>{formatCurrency(selectedItem.entry.laborCost)}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedItem.entry.projectName} · {selectedItem.entry.phase} ·{' '}
                    {formatCompactDate(selectedItem.entry.workDate)} · {selectedItem.entry.note}
                  </p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={selectedProjectPath}>
                      Open Project
                    </Link>
                    {!fieldModeActive ? (
                      <Link className="button button-secondary" to={selectedFinancePath}>
                        Review Finance
                      </Link>
                    ) : null}
                    <Link className="button button-secondary" to={selectedTeamPath}>
                      Review Team
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No labor row selected"
                  detail="Pick a crew-time row to restore hours, cost posture, and project follow-through."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Linked Records"
              subtitle="Project, task, log, and expense context should stay attached to labor movement."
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
                  detail="Project, task, log, and expense context will surface here as the labor model grows."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Workflow Paths"
              subtitle="Keep the next project, finance, or team move close to the active labor row."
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
                  detail="Related project, team, and finance handoff paths will appear here when the selected row carries them."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Coverage Watch"
              subtitle="Keep the active project and crew posture visible without leaving the labor queue."
            >
              {selectedProjectCoverage || selectedCrewCoverage ? (
                <div className="crew-time-selected-summary">
                  {selectedProjectCoverage ? (
                    <div className="crew-time-metric-grid">
                      <div>
                        <span className="project-micro-label">Project</span>
                        <strong>{selectedProjectCoverage.projectName}</strong>
                      </div>
                      <div>
                        <span className="project-micro-label">Hours</span>
                        <strong>{selectedProjectCoverage.weekHours}</strong>
                      </div>
                      <div>
                        <span className="project-micro-label">OT</span>
                        <strong>{selectedProjectCoverage.overtimeHours}</strong>
                      </div>
                      <div>
                        <span className="project-micro-label">Watch</span>
                        <strong>
                          {selectedProjectCoverage.budgetWatchCount +
                            selectedProjectCoverage.missingCostEntries}
                        </strong>
                      </div>
                    </div>
                  ) : null}
                  {selectedCrewCoverage ? (
                    <div className="crew-time-metric-grid">
                      <div>
                        <span className="project-micro-label">Crew</span>
                        <strong>{selectedCrewCoverage.displayName}</strong>
                      </div>
                      <div>
                        <span className="project-micro-label">Hours</span>
                        <strong>{selectedCrewCoverage.weekHours}</strong>
                      </div>
                      <div>
                        <span className="project-micro-label">OT</span>
                        <strong>{selectedCrewCoverage.overtimeHours}</strong>
                      </div>
                      <div>
                        <span className="project-micro-label">Projects</span>
                        <strong>{selectedCrewCoverage.activeProjects}</strong>
                      </div>
                    </div>
                  ) : null}
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No coverage watch is loaded"
                  detail="Apply a project or crew scope to restore focused labor coverage posture."
                />
              )}
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
