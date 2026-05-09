import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import { PageInlineState, PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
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
import ScheduleActionWorkspace, {
  type ScheduleActionId,
} from '../components/schedule/ScheduleActionWorkspace'
import type { BuildScheduleFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { ScheduleWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate } from '../utils/format'
import { getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDeliveryWatchPath,
  getProjectDetailPath,
  getProjectScopedModulePath,
  getVendorDetailPath,
} from '../utils/projectDetailRouting'

const focusFilters: Array<{ id: BuildScheduleFocus; label: string }> = [
  { id: 'all', label: 'All Events' },
  { id: 'inspections', label: 'Inspections' },
  { id: 'deliveries', label: 'Deliveries' },
  { id: 'milestones', label: 'Milestones' },
  { id: 'subs', label: 'Sub Visits' },
  { id: 'deadlines', label: 'Deadlines' },
  { id: 'conflicts', label: 'Conflicts' },
  { id: 'overdue', label: 'Overdue' },
]

const viewModes = [
  { id: 'timeline', label: 'Event Queue' },
  { id: 'calendar', label: 'Date Lanes' },
  { id: 'project', label: 'By Project' },
  { id: 'coordination', label: 'Coordination' },
] as const

type ScheduleViewMode = (typeof viewModes)[number]['id']

function isScheduleFocus(value: string | null): value is BuildScheduleFocus {
  return focusFilters.some((entry) => entry.id === value)
}

function normalizeScheduleViewParam(value: string | null): ScheduleViewMode | null {
  if (!value) return null

  const normalized = value.trim().toLowerCase()

  if (normalized === 'timeline') return 'timeline'
  if (normalized === 'calendar') return 'calendar'
  if (normalized === 'project' || normalized === 'by-project' || normalized === 'by project') {
    return 'project'
  }
  if (normalized === 'coordination') return 'coordination'

  return null
}

function groupByDate(items: ScheduleWorkspaceItem[]) {
  const groups = new Map<string, ScheduleWorkspaceItem[]>()

  items.forEach((item) => {
    groups.set(item.event.eventDate, [...(groups.get(item.event.eventDate) ?? []), item])
  })

  return [...groups.entries()]
    .map(([date, entries]) => ({
      date,
      entries,
      conflicts: entries.filter((entry) => entry.conflictWatch).length,
    }))
    .sort((left, right) => left.date.localeCompare(right.date))
}


function getAttentionBadges(entry: ScheduleWorkspaceItem) {
  const tags: Array<{
    label: string
    tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  }> = []

  if (entry.overdue) tags.push({ label: 'overdue', tone: 'danger' })
  if (entry.delayed) tags.push({ label: 'delayed', tone: 'danger' })
  if (entry.needsConfirmation) tags.push({ label: 'confirm', tone: 'warning' })
  if (entry.conflictWatch) tags.push({ label: 'conflict', tone: 'warning' })
  if (entry.deliveryWatch && !entry.conflictWatch) tags.push({ label: 'delivery', tone: 'info' })
  if (entry.inspectionWatch && !entry.conflictWatch) tags.push({ label: 'inspection', tone: 'warning' })

  return tags.slice(0, 2)
}

function getEventActionLabel(entry: ScheduleWorkspaceItem) {
  if (entry.conflictWatch) return 'Resolve conflict'
  if (entry.needsConfirmation) return 'Confirm window'
  if (entry.deliveryWatch) return 'Confirm delivery'
  if (entry.inspectionWatch) return 'Prep inspection'
  if (entry.overdue || entry.delayed) return 'Recover timing'
  return 'Keep current'
}

export default function Schedule() {
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const requestedFocusParam = searchParams.get('focus')
  const requestedViewParam = searchParams.get('view')
  const requestedFocus: BuildScheduleFocus | null = isScheduleFocus(requestedFocusParam)
    ? requestedFocusParam
    : null
  const requestedViewMode = normalizeScheduleViewParam(requestedViewParam)
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildScheduleFocus>(requestedFocus ?? 'all')
  const [viewMode, setViewMode] = useState<ScheduleViewMode>(requestedViewMode ?? 'timeline')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<ScheduleActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.schedule.getScheduleWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  useEffect(() => {
    if (requestedFocus) {
      setFocus(requestedFocus)
    }
  }, [requestedFocus])

  useEffect(() => {
    if (requestedViewMode) {
      setViewMode(requestedViewMode)
    }
  }, [requestedViewMode])

  useEffect(() => {
    if (!value?.items.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !value.items.some((entry) => entry.event.id === selectedId)) {
      setSelectedId(value.items[0].event.id)
    }
  }, [selectedId, value])

  useEffect(() => {
    if (fieldModeActive && viewMode === 'project') {
      setViewMode('timeline')
    }
  }, [fieldModeActive, viewMode])

  const groupedByDate = useMemo(() => (value ? groupByDate(value.items) : []), [value])
  const deliveryLane = useMemo(
    () =>
      value
        ? value.items
            .filter((item) => item.deliveryWatch || item.event.eventType === 'Delivery')
            .slice(0, 6)
        : [],
    [value],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading schedule" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Schedule data is not available in the current provider mode"
          detail={
            error ??
            'Schedule workspace could not be prepared in the current provider mode.'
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

  const visibleViewModes = fieldModeActive
    ? viewModes.filter((entry) => entry.id !== 'project')
    : viewModes
  const selectedItem =
    value.items.find((entry) => entry.event.id === selectedId) ?? value.items[0] ?? null
  const scopedProjectName =
    selectedItem?.event.projectName ??
    value.projectSnapshots[0]?.projectName ??
    'Selected project'
  const noResults =
    !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState =
    !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'
  const projectSchedulePath = selectedItem
    ? getProjectScopedModulePath('/schedule', selectedItem.event.projectId)
    : '/schedule'
  const projectPermitPath = selectedItem
    ? getProjectScopedModulePath('/permits', selectedItem.event.projectId)
    : '/permits'
  const projectVendorPath = selectedItem
    ? getProjectScopedModulePath('/vendors', selectedItem.event.projectId)
    : '/vendors'
  const deliveryWatchPath = selectedItem
    ? getProjectDeliveryWatchPath(selectedItem.event.projectId)
    : '/purchase-orders'
  const projectDetailPath = selectedItem
    ? getProjectDetailPath(selectedItem.event.projectId, 'Schedule')
    : '/projects'

  const statusItems: ProjectsStatusItem[] = [
    { id: 'events', label: 'Visible', value: String(value.summary.totalEvents), detail: 'Current schedule rows', tone: value.summary.totalEvents ? 'info' : 'neutral' },
    { id: 'inspections', label: 'Inspections', value: String(value.summary.inspections), detail: 'Permit + approval windows', tone: value.summary.inspections ? 'warning' : 'neutral' },
    { id: 'deliveries', label: 'Deliveries', value: String(value.summary.deliveries), detail: 'Arrival timing watch', tone: value.summary.deliveries ? 'info' : 'neutral' },
    { id: 'subs', label: 'Trade Visits', value: String(value.summary.subVisits), detail: 'Partner field windows', tone: 'neutral' },
    { id: 'conflicts', label: 'Conflicts', value: String(value.summary.conflictEvents), detail: 'Timing pressure', tone: value.summary.conflictEvents ? 'danger' : 'success' },
    { id: 'overdue', label: 'Overdue', value: String(value.summary.overdueEvents), detail: 'Already past target', tone: value.summary.overdueEvents ? 'danger' : 'success' },
  ]

  const viewMeta = {
    timeline: {
      eyebrow: 'Active Workspace',
      title: fieldModeActive ? 'Field Coordination Queue' : 'Coordination Queue',
      subtitle: fieldModeActive
        ? 'Inspection timing, deliveries, and same-day crew pressure in one field-first active lane.'
        : 'Inspection timing, deliveries, milestones, trade visits, and blockers in one contractor-first active lane.',
      sectionTitle: 'Event Queue',
      sectionSubtitle: 'This is the working schedule lane for the current focus, search, and project scope.',
    },
    calendar: {
      eyebrow: 'Date Lanes',
      title: 'Calendar Timing Lanes',
      subtitle: 'Review the schedule by date so same-day load, permit windows, and delivery timing are visible before the project slips.',
      sectionTitle: 'Date Lanes',
      sectionSubtitle: 'Grouped by day to keep collisions, inspection windows, and delivery timing easy to scan.',
    },
    project: {
      eyebrow: 'Project Coverage',
      title: 'Project Schedule Coverage',
      subtitle: 'Keep timing pressure tied to each job so schedule review still reads like part of project control instead of a detached calendar board.',
      sectionTitle: 'Project Coverage',
      sectionSubtitle: 'This lane groups schedule pressure by project so field timing stays attached to the job.',
    },
    coordination: {
      eyebrow: 'Conflict Watch',
      title: 'Conflict And Recovery Watch',
      subtitle: 'Focus the rows where blockers, delay, confirmation gaps, or overloaded days are already affecting project movement.',
      sectionTitle: 'Conflict Watch',
      sectionSubtitle: 'These rows still need direct coordination follow-through before the schedule settles down again.',
    },
  }[viewMode]

  const renderEventRow = (entry: ScheduleWorkspaceItem) => (
    <ProjectsWorkspaceFeedRow
      key={entry.event.id}
      eyebrow={`${entry.event.projectName} · ${entry.currentPhase}`}
      title={
        <span className="row-title">
          <span>{entry.event.title}</span>
          <Badge tone={entry.attentionTone}>{entry.event.eventType}</Badge>
          {getAttentionBadges(entry).map((tag) => (
            <PageTag key={`${entry.event.id}-${tag.label}`} tone={tag.tone}>{tag.label}</PageTag>
          ))}
        </span>
      }
      detail={`${entry.event.responsible} · ${entry.event.window} · ${entry.event.note}`}
      meta={
        <>
          <span>{formatCompactDate(entry.event.eventDate)}</span>
          <span>{entry.event.status}</span>
          <span>{entry.overloadedSameDayEvents} same-day</span>
          <span>{entry.blockerNotes.length} blocker notes</span>
        </>
      }
      side={
        <div className="schedule-feed-side">
          <strong>{getEventActionLabel(entry)}</strong>
          <span>{formatCompactDate(entry.event.eventDate)}</span>
          <div className="schedule-feed-actions">
            <button
              className={entry.event.id === selectedId ? 'button' : 'button button-secondary'}
              onClick={() => setSelectedId(entry.event.id)}
              type="button"
            >
              {entry.event.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderCompactEventRow = (entry: ScheduleWorkspaceItem, label: string) => (
    <ProjectsWorkspaceFeedRow
      key={`${label}-${entry.event.id}`}
      eyebrow={formatCompactDate(entry.event.eventDate)}
      title={
        <span className="row-title">
          <span>{entry.event.title}</span>
          <PageTag tone={entry.attentionTone}>{label}</PageTag>
        </span>
      }
      detail={`${entry.event.projectName} · ${entry.event.window}`}
      side={
        <button
          className={entry.event.id === selectedId ? 'button' : 'button button-secondary'}
          onClick={() => setSelectedId(entry.event.id)}
          type="button"
        >
          {entry.event.id === selectedId ? 'Previewing' : 'Preview'}
        </button>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Schedule Coordination"
          subtitle={
            fieldModeActive
              ? 'Field-first inspection timing, deliveries, trade visits, and blocker recovery without dropping into a generic calendar app.'
              : 'Project-linked inspection timing, deliveries, milestones, trade visits, and conflict recovery in one contractor-first coordination board.'
          }
          meta={
            <>
              <span className="shell-status-chip shell-status-chip-light">{getBuildProviderLabel(provider)}</span>
              <span className="shell-status-chip shell-status-chip-light">{getBuildProviderDetail(provider)}</span>
              {scopedProjectId ? <span className="shell-status-chip shell-status-chip-light">Project scoped</span> : null}
            </>
          }
          actions={
            <>
              <button className="button" onClick={() => { setActiveAction('stage-event'); setFocus('all'); setViewMode('timeline') }} type="button">Stage Event</button>
              <button className="button button-secondary" onClick={() => { setActiveAction('schedule-inspection'); setFocus('inspections'); setViewMode('timeline') }} type="button">Schedule Inspection</button>
              <button className="button button-secondary" onClick={() => { setActiveAction('confirm-delivery'); setFocus('deliveries'); setViewMode('timeline') }} type="button">Confirm Delivery</button>
              <button className="button button-secondary" onClick={() => { setActiveAction('log-conflict'); setFocus('conflicts'); setViewMode('coordination') }} type="button">Log Conflict</button>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              <div className="projects-mode-list">
                {visibleViewModes.map((entry) => {
                  const count = entry.id === 'calendar'
                    ? groupedByDate.length
                    : entry.id === 'project'
                      ? value.projectSnapshots.length
                      : entry.id === 'coordination'
                        ? value.conflictLane.length || deliveryLane.length
                        : value.items.length

                  return (
                    <button
                      key={entry.id}
                      className={entry.id === viewMode ? 'projects-mode-button active' : 'projects-mode-button'}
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
                    className={entry.id === focus ? 'projects-mode-button active' : 'projects-mode-button'}
                    onClick={() => setFocus(entry.id)}
                    type="button"
                  >
                    <span>{entry.label}</span>
                    <Badge tone="neutral">{value.focusSummary.find((row) => row.id === entry.id)?.count ?? 0}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Workflow</span>
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Upcoming"
                  title={<strong>{scopedProjectName}</strong>}
                  detail={scopedProjectId ? 'Scoped coordination is active for one job.' : 'Project scope opens from any queue row or project workspace.'}
                  side={
                    scopedProjectId
                      ? <Link className="button button-secondary" to={getProjectDetailPath(scopedProjectId, 'Schedule')}>Back To Project</Link>
                      : <PageTag tone="neutral">{value.summary.activeProjects} jobs</PageTag>
                  }
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Field"
                  title={<strong>{fieldModeActive ? 'Compact mode on' : 'Office mode on'}</strong>}
                  detail="The route keeps the same schedule service but swaps the visible workspace posture."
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
                    aria-label="Search schedule events"
                    className="projects-search-input"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, event, permit, partner, blocker, or delivery context"
                    value={query}
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? <Link className="button button-secondary" to="/schedule">Clear Scope</Link> : null}
                  <button className="button button-secondary" onClick={refresh} type="button">Refresh</button>
                </div>
              </>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep event staging, inspection timing, delivery confirmation, and conflict logging compact until you explicitly open a coordination move."
                actions={<button className="button button-secondary" onClick={() => setActiveAction(null)} type="button">Close Action</button>}
              >
                <div className="schedule-action-surface">
                  <ScheduleActionWorkspace actionId={activeAction} selectedItem={selectedItem} view={value} />
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection title="No visible schedule rows" subtitle="The current search and focus controls returned no events.">
                <PageInlineState tone="neutral" title="Reset the active workbench controls" detail="Clear the search term, widen the focus lane, or remove the current project scope to restore visible schedule rows." />
              </ProjectsPanelSection>
            ) : emptyState ? (
              <ProjectsPanelSection title="No schedule rows are staged yet" subtitle="This project set does not currently have any local schedule rows to coordinate.">
                <PageInlineState tone="neutral" title="Stage the first event" detail="Add a milestone, inspection window, delivery, or trade visit so the coordination board has a real timeline to operate from." />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={viewMeta.sectionTitle}
                  subtitle={viewMeta.sectionSubtitle}
                  actions={selectedItem ? (
                    <div className="projects-inline-actions">
                      <Link className="button button-secondary" to={projectDetailPath}>Open Project</Link>
                      <Link className="button button-secondary" to={projectSchedulePath}>Project Schedule</Link>
                    </div>
                  ) : undefined}
                >
                  {viewMode === 'timeline' ? (value.items.length ? <ProjectsWorkspaceFeed>{value.items.map((entry) => renderEventRow(entry))}</ProjectsWorkspaceFeed> : <PageInlineState tone="neutral" title="No timeline rows are visible" detail="The current scope does not have any schedule rows to show in the active queue." />) : null}
                  {viewMode === 'calendar' ? (groupedByDate.length ? <div className="schedule-date-stack">{groupedByDate.map((group) => (
                    <div className="schedule-date-group" key={group.date}>
                      <div className="schedule-date-group-header">
                        <div>
                          <strong>{formatCompactDate(group.date)}</strong>
                          <span>{group.entries.length} event{group.entries.length === 1 ? '' : 's'}</span>
                        </div>
                        {group.conflicts ? <PageTag tone="warning">{group.conflicts} conflict</PageTag> : <PageTag tone="success">steady</PageTag>}
                      </div>
                      <ProjectsWorkspaceFeed compact>{group.entries.map((entry) => renderEventRow(entry))}</ProjectsWorkspaceFeed>
                    </div>
                  ))}</div> : <PageInlineState tone="neutral" title="No date lanes are visible" detail="There are no schedule rows staged for the current controls." />) : null}
                  {viewMode === 'project' ? (value.projectSnapshots.length ? <ProjectsWorkspaceFeed>{value.projectSnapshots.map((project) => (
                    <ProjectsWorkspaceFeedRow
                      key={project.projectId}
                      eyebrow={project.currentPhase}
                      title={<strong>{project.projectName}</strong>}
                      detail={`${project.clientName} · next ${project.nextEventLabel.toLowerCase()} on ${formatCompactDate(project.nextEventDate)}`}
                      meta={<><span>{project.conflictEvents} conflict watch</span><span>{project.overdueEvents} overdue</span></>}
                      to={`/schedule?project=${project.projectId}`}
                      side={<div className="schedule-feed-side"><strong>{project.nextEventLabel}</strong><span>{formatCompactDate(project.nextEventDate)}</span><Link className="button button-secondary" to={getProjectDetailPath(project.projectId, 'Schedule')}>Project Lane</Link></div>}
                    />
                  ))}</ProjectsWorkspaceFeed> : <PageInlineState tone="neutral" title="No project coverage is visible" detail="Project rollups will appear here once schedule rows exist in the current scope." />) : null}
                  {viewMode === 'coordination' ? (value.conflictLane.length ? <ProjectsWorkspaceFeed>{value.conflictLane.map((entry) => renderEventRow(entry))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No active conflict rows" detail="The visible schedule set is not currently carrying meaningful conflict pressure." />) : null}
                </ProjectsPanelSection>

                <ProjectsPanelSection title={viewMode === 'coordination' ? 'Delivery + Inspection Pressure' : 'Operational Watch Lanes'} subtitle="Keep the strongest supporting timing lanes close without turning the route back into a stack of cards.">
                  <div className="schedule-workbench-grid">
                    <div className="schedule-workbench-column">
                      <span className="projects-mode-group-title">Inspection Watch</span>
                      {value.upcomingInspections.length ? <ProjectsWorkspaceFeed compact>{value.upcomingInspections.slice(0, 4).map((entry) => renderCompactEventRow(entry, 'inspection'))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No visible inspection rows" detail="No inspection event is currently visible in the active result set." />}
                    </div>
                    <div className="schedule-workbench-column">
                      <span className="projects-mode-group-title">Delivery Watch</span>
                      {deliveryLane.length ? <ProjectsWorkspaceFeed compact>{deliveryLane.slice(0, 4).map((entry) => renderCompactEventRow(entry, 'delivery'))}</ProjectsWorkspaceFeed> : <PageInlineState tone="neutral" title="No visible delivery rows" detail="No delivery events are currently visible in the active schedule result set." />}
                    </div>
                    <div className="schedule-workbench-column">
                      <span className="projects-mode-group-title">Conflict Lane</span>
                      {value.conflictLane.length ? <ProjectsWorkspaceFeed compact>{value.conflictLane.slice(0, 4).map((entry) => renderCompactEventRow(entry, 'conflict'))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No conflict lane pressure" detail="The visible schedule set is not currently carrying blocker-driven conflict pressure." />}
                    </div>
                  </div>
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Event"
              subtitle="Timing, ownership, and next-move posture for the active schedule row."
            >
              {selectedItem ? (
                <div className="schedule-highlight">
                  <div className="row-title">
                    <strong>{selectedItem.event.title}</strong>
                    <Badge tone={selectedItem.attentionTone}>{selectedItem.event.eventType}</Badge>
                    {getAttentionBadges(selectedItem).map((tag) => (
                      <PageTag key={`selected-${tag.label}`} tone={tag.tone}>{tag.label}</PageTag>
                    ))}
                  </div>
                  <div className="schedule-detail-grid">
                    <div><span>Date</span><strong>{formatCompactDate(selectedItem.event.eventDate)}</strong></div>
                    <div><span>Window</span><strong>{selectedItem.event.window}</strong></div>
                    <div><span>Owner</span><strong>{selectedItem.event.responsible}</strong></div>
                    <div><span>Load</span><strong>{selectedItem.overloadedSameDayEvents} same-day</strong></div>
                  </div>
                  <p>{selectedItem.event.note}</p>
                  <div className="schedule-feed-actions">
                    <Link className="button button-secondary" to={projectDetailPath}>Open Project</Link>
                    {selectedItem.event.eventType === 'Delivery'
                      ? <Link className="button button-secondary" to={deliveryWatchPath}>Delivery Watch</Link>
                      : <Link className="button button-secondary" to={projectPermitPath}>Review Permits</Link>}
                    <Link className="button button-secondary" to={projectVendorPath}>Review Partners</Link>
                  </div>
                </div>
              ) : (
                <PageInlineState tone="neutral" title="No schedule row selected" detail="Choose an event from the coordination board to restore selected-event context." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Permit + AHJ Context" subtitle="Permit coverage, issued-by context, and inspection-linked reminders should stay close to the selected event.">
              {selectedItem?.linkedPermits.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedPermits.map((permit) => (
                    <ProjectsWorkspaceFeedRow
                      key={permit.id}
                      eyebrow={permit.permitNumber}
                      title={<span className="row-title"><span>{permit.permitType}</span><Badge tone={permit.status === 'Active' ? 'info' : 'warning'}>{permit.status}</Badge></span>}
                      detail={`${permit.issuedBy} · ${permit.inspections.length} inspections`}
                      side={<PageTag tone="neutral">{formatCompactDate(permit.expirationDate)}</PageTag>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone="neutral" title="No direct permit context is linked" detail="Inspection-linked permit detail will surface here once the selected event maps to a permit record." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Partner Coordination" subtitle="Trade assignments and partner posture tied directly to the selected schedule row.">
              {selectedItem?.linkedAssignments.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedAssignments.map((assignment) => (
                    <ProjectsWorkspaceFeedRow
                      key={assignment.id}
                      eyebrow={assignment.phase}
                      title={<span className="row-title"><span>{assignment.vendorName}</span><Badge tone={assignment.status === 'onsite' ? 'success' : assignment.status === 'needs-confirmation' ? 'warning' : 'info'}>{assignment.status}</Badge></span>}
                      detail={`${assignment.window} · ${assignment.note}`}
                      to={getVendorDetailPath(assignment.vendorId, assignment.projectId)}
                      side={<PageTag tone="neutral">{assignment.linkedRecordLabel}</PageTag>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : selectedItem?.linkedVendors.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedVendors.map((vendor) => (
                    <ProjectsWorkspaceFeedRow
                      key={vendor.id}
                      eyebrow={vendor.trade}
                      title={<span className="row-title"><span>{vendor.company}</span><Badge tone={vendor.complianceStatus === 'current' ? 'success' : 'warning'}>{vendor.complianceStatus}</Badge></span>}
                      detail={`${vendor.coordinationOwner} · ${vendor.lastActivityDetail}`}
                      to={getVendorDetailPath(vendor.id, selectedItem.event.projectId)}
                      side={<PageTag tone="neutral">{vendor.paymentWatchStatus}</PageTag>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone="neutral" title="No partner row is linked" detail="Vendor and sub context will surface here when the selected event ties directly to a partner assignment." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Milestone Dependencies" subtitle="Upstream and downstream events linked to the selected row.">
              {selectedItem ? (() => {
                const allItems = value.items
                const sameDateItems = allItems.filter((i) => i.event.eventDate === selectedItem.event.eventDate && i.event.id !== selectedItem.event.id && i.event.projectId === selectedItem.event.projectId)
                const sameProjectItems = allItems.filter((i) => i.event.projectId === selectedItem.event.projectId && i.event.id !== selectedItem.event.id)
                const upstreamItems = sameProjectItems.filter((i) => i.event.eventDate < selectedItem.event.eventDate).sort((a, b) => b.event.eventDate.localeCompare(a.event.eventDate)).slice(0, 3)
                const downstreamItems = sameProjectItems.filter((i) => i.event.eventDate > selectedItem.event.eventDate).sort((a, b) => a.event.eventDate.localeCompare(b.event.eventDate)).slice(0, 3)
                return (
                  <div className="stack">
                    <div className="schedule-detail-grid">
                      <div><span>Upstream</span><strong>{upstreamItems.length}</strong></div>
                      <div><span>Downstream</span><strong>{downstreamItems.length}</strong></div>
                      <div><span>Same-day</span><strong>{sameDateItems.length}</strong></div>
                      <div><span>Project total</span><strong>{sameProjectItems.length + 1}</strong></div>
                    </div>
                    {upstreamItems.length ? (
                      <>
                        <span className="projects-mode-group-title">Predecessors</span>
                        <ProjectsWorkspaceFeed compact>
                          {upstreamItems.map((i) => (
                            <ProjectsWorkspaceFeedRow
                              key={`up-${i.event.id}`}
                              eyebrow={formatCompactDate(i.event.eventDate)}
                              title={<span className="row-title"><span>{i.event.title}</span><Badge tone={i.attentionTone}>{i.event.eventType}</Badge></span>}
                              detail={`${i.event.responsible} · ${i.event.status}`}
                              side={<button className={i.event.id === selectedId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(i.event.id)} type="button">Select</button>}
                            />
                          ))}
                        </ProjectsWorkspaceFeed>
                      </>
                    ) : null}
                    {downstreamItems.length ? (
                      <>
                        <span className="projects-mode-group-title">Successors</span>
                        <ProjectsWorkspaceFeed compact>
                          {downstreamItems.map((i) => (
                            <ProjectsWorkspaceFeedRow
                              key={`down-${i.event.id}`}
                              eyebrow={formatCompactDate(i.event.eventDate)}
                              title={<span className="row-title"><span>{i.event.title}</span><Badge tone={i.attentionTone}>{i.event.eventType}</Badge></span>}
                              detail={`${i.event.responsible} · ${i.event.status}`}
                              side={<button className={i.event.id === selectedId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(i.event.id)} type="button">Select</button>}
                            />
                          ))}
                        </ProjectsWorkspaceFeed>
                      </>
                    ) : null}
                    {sameDateItems.length ? (
                      <PageInlineState tone="warning" title={`${sameDateItems.length} same-day event${sameDateItems.length === 1 ? '' : 's'} on this project`} detail="Check for crew conflicts, inspection overlap, or delivery coordination." />
                    ) : null}
                  </div>
                )
              })() : (
                <PageInlineState tone="neutral" title="No event selected" detail="Select a schedule row to see upstream and downstream dependencies." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Critical Path Watch" subtitle="Events with the tightest timing pressure on the selected project.">
              {selectedItem ? (() => {
                const projectItems = value.items.filter((i) => i.event.projectId === selectedItem.event.projectId)
                const criticalItems = projectItems
                  .filter((i) => i.overdue || i.delayed || i.conflictWatch || i.inspectionWatch)
                  .sort((a, b) => {
                    const aScore = (a.overdue ? 4 : 0) + (a.delayed ? 3 : 0) + (a.conflictWatch ? 2 : 0) + (a.inspectionWatch ? 1 : 0)
                    const bScore = (b.overdue ? 4 : 0) + (b.delayed ? 3 : 0) + (b.conflictWatch ? 2 : 0) + (b.inspectionWatch ? 1 : 0)
                    return bScore - aScore
                  })
                  .slice(0, 5)
                const overdueCount = projectItems.filter((i) => i.overdue).length
                const delayedCount = projectItems.filter((i) => i.delayed).length
                const conflictCount = projectItems.filter((i) => i.conflictWatch).length
                return criticalItems.length ? (
                  <div className="stack">
                    <div className="schedule-detail-grid">
                      <div><span>Overdue</span><strong style={overdueCount ? { color: 'var(--color-danger)' } : undefined}>{overdueCount}</strong></div>
                      <div><span>Delayed</span><strong style={delayedCount ? { color: 'var(--color-danger)' } : undefined}>{delayedCount}</strong></div>
                      <div><span>Conflicts</span><strong style={conflictCount ? { color: 'var(--color-warning)' } : undefined}>{conflictCount}</strong></div>
                      <div><span>Total events</span><strong>{projectItems.length}</strong></div>
                    </div>
                    <ProjectsWorkspaceFeed compact>
                      {criticalItems.map((i) => (
                        <ProjectsWorkspaceFeedRow
                          key={`crit-${i.event.id}`}
                          eyebrow={formatCompactDate(i.event.eventDate)}
                          title={<span className="row-title"><span>{i.event.title}</span>{i.overdue ? <PageTag tone="danger">overdue</PageTag> : i.delayed ? <PageTag tone="danger">delayed</PageTag> : i.conflictWatch ? <PageTag tone="warning">conflict</PageTag> : <PageTag tone="warning">inspection</PageTag>}</span>}
                          detail={`${i.event.responsible} · ${getEventActionLabel(i)}`}
                          side={<button className={i.event.id === selectedId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(i.event.id)} type="button">Select</button>}
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  </div>
                ) : (
                  <PageInlineState tone="success" title="No critical path pressure" detail="No overdue, delayed, or conflict events on this project. The schedule is steady." />
                )
              })() : (
                <PageInlineState tone="neutral" title="No event selected" detail="Select a schedule row to see critical path analysis." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Blocker Watch" subtitle="Recent notes pushing against the selected event.">
              {selectedItem?.blockerNotes.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.blockerNotes.map((note) => (
                    <ProjectsWorkspaceFeedRow key={note} title={<strong>{note.split(' · ')[0]}</strong>} detail={note.split(' · ').slice(1).join(' · ')} />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone="success" title="No recent blocker notes" detail="No recent field blocker note is pushing against this event in the current local schedule model." />
              )}
            </ProjectsPanelSection>

            {!fieldModeActive ? (
              <ProjectsPanelSection title="Preset Coverage" subtitle="Shared schedule defaults are shaping coordination watch without turning the route back into a tile wall.">
                <ProjectsWorkspaceFeed compact>
                  {value.presetLanes.map((lane) => (
                    <ProjectsWorkspaceFeedRow
                      key={lane.id}
                      eyebrow={lane.metricLabel}
                      title={<span className="row-title"><span>{lane.title}</span><Badge tone={getTristateTone(lane.status)}>{lane.status}</Badge></span>}
                      detail={lane.detail}
                      side={<Link className="button button-secondary" to={lane.route}>Open</Link>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>

      {error ? (
        <PageStatePanel
          kind="locked"
          eyebrow="Provider Warning"
          title="The schedule service returned a runtime warning"
          detail={error}
          actions={<div className="projects-inline-actions"><button className="button button-secondary" onClick={refresh} type="button">Try Again</button></div>}
        />
      ) : null}
    </PageShell>
  )
}
