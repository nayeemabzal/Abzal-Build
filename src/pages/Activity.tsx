import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import Card from '../components/Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageStatePanel,
  PageTag,
} from '../components/page/PageKit'
import {
  ProjectsWorkspaceShell,
  ProjectsCommandHeader,
  ProjectsStatusStrip,
  ProjectsModeRail,
  ProjectsActivePane,
  ProjectsContextRail,
  ProjectsPanelSection,
  ProjectsWorkspaceFeed,
  ProjectsWorkspaceFeedRow,
} from '../components/projects/ProjectsWorkspaceLayout'
import type { ProjectsStatusItem } from '../components/projects/ProjectsWorkspaceLayout'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate } from '../utils/format'
import { getSeverityTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

function getWatchTone(status: 'ready' | 'watch' | 'blocked', severity: string) {
  if (status === 'blocked') return 'danger' as const
  if (status === 'watch' || severity === 'warning') return 'warning' as const
  return 'success' as const
}

type ActivityLaneId = 'all' | 'workspace' | 'access' | 'finance' | 'documents' | 'admin'

export default function Activity() {
  const [searchParams] = useSearchParams()
  const searchSignature = searchParams.toString()
  const companyEntry = searchParams.get('entry') === 'company'
  const requestedLane = (
    ['all', 'workspace', 'access', 'finance', 'documents', 'admin'] as ActivityLaneId[]
  ).includes((searchParams.get('lane') ?? 'all') as ActivityLaneId)
    ? ((searchParams.get('lane') ?? 'all') as ActivityLaneId)
    : 'all'
  const [lane, setLane] = useState<ActivityLaneId>(requestedLane)
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, refresh } = useBuildView(
    (provider) => provider.services.workspace.getActivityWorkspaceView(),
    [],
  )

  const filteredEvents = useMemo(() => {
    if (!value) {
      return []
    }

    const term = deferredQuery.trim().toLowerCase()

    return value.events.filter((entry) => {
      if (lane !== 'all') {
        if (lane === 'workspace' && !(entry.category === 'workspace' || entry.category === 'projects')) {
          return false
        }
        if (lane === 'access' && entry.category !== 'access') {
          return false
        }
        if (lane === 'finance' && entry.category !== 'finance') {
          return false
        }
        if (lane === 'documents' && entry.category !== 'documents') {
          return false
        }
        if (lane === 'admin' && !(entry.moduleKey === 'admin' || entry.visibility === 'admin')) {
          return false
        }
      }

      if (!term) {
        return true
      }

      return [
        entry.actorName,
        entry.actorRole,
        entry.summary,
        entry.detail,
        entry.targetLabel,
        entry.moduleKey,
        entry.category,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [deferredQuery, lane, value])

  useEffect(() => {
    setLane(requestedLane)
  }, [requestedLane, searchSignature])

  useEffect(() => {
    if (!filteredEvents.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !filteredEvents.some((entry) => entry.id === selectedId)) {
      setSelectedId(filteredEvents[0].id)
    }
  }, [filteredEvents, selectedId])

  if (!value && loading) {
    return (
      <ProjectsWorkspaceShell>
        <SkeletonWorkspace label="Loading activity" />
      </ProjectsWorkspaceShell>
    )
  }

  if (!value) {
    return (
      <ProjectsWorkspaceShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Company activity is not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return the local company activity feed.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" onClick={refresh} type="button">
                Retry Local View
              </button>
            </PageActionBar>
          }
        />
      </ProjectsWorkspaceShell>
    )
  }

  const selectedEvent =
    filteredEvents.find((entry) => entry.id === selectedId) ?? filteredEvents[0] ?? null
  const noResults = Boolean(deferredQuery.trim()) && filteredEvents.length === 0

  /* Day-grouped timeline */
  const dayGroups = useMemo(() => {
    const groups = new Map<string, typeof filteredEvents>()
    for (const ev of filteredEvents) {
      const day = ev.eventDate.slice(0, 10)
      const existing = groups.get(day)
      if (existing) existing.push(ev)
      else groups.set(day, [ev])
    }
    return Array.from(groups.entries())
      .sort((a, b) => b[0].localeCompare(a[0]))
  }, [filteredEvents])

  /* Module breakdown across all events */
  const moduleBreakdown = useMemo(() => {
    if (!value) return []
    const counts = new Map<string, { count: number; warnings: number }>()
    for (const ev of value.events) {
      const existing = counts.get(ev.moduleKey)
      const isWarn = ev.severity === 'warning' || ev.severity === 'danger'
      if (existing) {
        existing.count++
        if (isWarn) existing.warnings++
      } else {
        counts.set(ev.moduleKey, { count: 1, warnings: isWarn ? 1 : 0 })
      }
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1].count - a[1].count)
      .map(([module, stats]) => ({ module, ...stats }))
  }, [value])

  /* Actor attribution stats */
  const actorStats = useMemo(() => {
    if (!value) return []
    const counts = new Map<string, { name: string; role: string; count: number }>()
    for (const ev of value.events) {
      const existing = counts.get(ev.actorName)
      if (existing) {
        existing.count++
      } else {
        counts.set(ev.actorName, { name: ev.actorName, role: ev.actorRole, count: 1 })
      }
    }
    return Array.from(counts.values())
      .sort((a, b) => b.count - a.count)
      .slice(0, 8)
  }, [value])

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'total-events',
      label: 'Total Events',
      value: String(value.summary.totalEvents),
      detail: 'Visible local company events in the readiness timeline',
      tone: 'info',
    },
    {
      id: 'access-events',
      label: 'Access Events',
      value: String(value.summary.accessEvents),
      detail: 'Invites, roles, and route-gating readiness movement',
      tone: 'warning',
    },
    {
      id: 'finance-events',
      label: 'Finance Events',
      value: String(value.summary.financeEvents),
      detail: 'Collections and money-side operating signals',
      tone: 'warning',
    },
    {
      id: 'document-events',
      label: 'Document Events',
      value: String(value.summary.documentEvents),
      detail: 'Permit packets, visibility, and record movement',
      tone: 'info',
    },
    {
      id: 'admin-visible',
      label: 'Admin Visible',
      value: String(value.summary.adminVisibleEvents),
      detail: 'Signals already marked for admin-only review later',
      tone: 'danger',
    },
    {
      id: 'watch-events',
      label: 'Watch Events',
      value: String(value.summary.warningEvents),
      detail: 'Current warning or danger signals in the feed',
      tone: value.summary.warningEvents > 0 ? 'danger' : 'success',
    },
    {
      id: 'watch-queue',
      label: 'Watch Queue',
      value: String(value.watchQueue.length),
      detail: 'Current admin or module issues escalated for company review',
      tone: value.watchQueue.length > 0 ? 'warning' : 'success',
    },
  ]

  const headerSubtitle = companyEntry
    ? 'Opened from Company Workspace, this activity feed now keeps company-level records, admin watch, access events, and document movement tied to the business hub instead of acting like a detached audit page.'
    : 'Workspace-level activity and audit readiness across access, finance, documents, and admin signals so the company layer feels operational instead of static.'

  const headerActions = (
    <PageActionBar>
      <Link className="button" to="/admin">
        Open Admin
      </Link>
      {companyEntry ? (
        <Link className="button button-secondary" to="/settings?entry=company">
          Settings
        </Link>
      ) : null}
      <Link className="button button-secondary" to="/team">
        Open Team
      </Link>
      <Link
        className="button button-secondary"
        to={
          companyEntry
            ? '/communications?entry=company&view=templates&focus=owner-updates'
            : '/communications'
        }
      >
        Communications
      </Link>
      <Link className="button button-secondary" to="/company-workspace">
        Company Workspace
      </Link>
    </PageActionBar>
  )

  return (
    <ProjectsWorkspaceShell>
      <ProjectsCommandHeader
        title="Company Activity"
        subtitle={headerSubtitle}
        actions={headerActions}
      />

      <ProjectsStatusStrip items={statusItems} />

      <div className="projects-workspace-main">
        <ProjectsModeRail>
          <div className="projects-control-stack">
            <div className="projects-toolbar-grid">
              <input
                aria-label="Search company activity"
                className="search-input search-input-strong"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search actor, summary, target, module, or category"
              />
            </div>
            <div className="page-filter-row">
              {value.lanes.map((entry) => (
                <button
                  key={entry.id}
                  className={entry.id === lane ? 'chip chip-active' : 'chip'}
                  onClick={() => setLane(entry.id)}
                  type="button"
                >
                  {entry.label} ({entry.count})
                </button>
              ))}
            </div>
            <PageActionBar compact>
              <button className="button button-secondary" onClick={refresh} type="button">
                Refresh Local View
              </button>
            </PageActionBar>

            {companyEntry ? (
              <>
                <div style={{ borderTop: '1px solid var(--border-neutral)', marginTop: '1rem', paddingTop: '1rem' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                    Company-linked next moves
                  </h3>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                    Use routed surfaces for deeper follow-through after reviewing the activity feed.
                  </p>
                  <div className="workspace-card-list">
                    <PageDataRow
                      to="/company-workspace"
                      eyebrow="Workspace"
                      title={<strong>Return to Company Workspace</strong>}
                      detail="Go back to the company hub for setup posture, billing trust, and business-layer overview."
                      side={<PageTag tone="neutral">hub</PageTag>}
                    />
                    <PageDataRow
                      to="/documents?entry=company&focus=signed&view=List"
                      eyebrow="Documents"
                      title={<strong>Open business records</strong>}
                      detail="Use the document hub for company packets, record review, upload recovery, and storage posture."
                      side={<PageTag tone="info">records</PageTag>}
                    />
                    <PageDataRow
                      to="/settings?entry=company&editor=document-governance"
                      eyebrow="Settings"
                      title={<strong>Adjust company defaults</strong>}
                      detail="Open document governance and company-default editors when the feed points to policy or route posture issues."
                      side={<PageTag tone="warning">defaults</PageTag>}
                    />
                  </div>
                </div>

                <div style={{ borderTop: '1px solid var(--border-neutral)', marginTop: '1rem', paddingTop: '1rem' }}>
                  <h3 style={{ fontSize: '0.875rem', fontWeight: 600, marginBottom: '0.75rem' }}>
                    Suggested company lanes
                  </h3>
                  <p style={{ fontSize: '0.8125rem', color: 'var(--text-secondary)', marginBottom: '0.75rem' }}>
                    The feed can now open in the right company posture instead of always starting broad.
                  </p>
                  <div className="workspace-card-list">
                    {value.lanes
                      .filter((entry) =>
                        ['workspace', 'documents', 'admin'].includes(entry.id),
                      )
                      .map((entry) => (
                        <PageDataRow
                          key={entry.id}
                          to={`/activity?entry=company&lane=${entry.id}`}
                          title={<strong>{entry.label}</strong>}
                          detail={entry.detail}
                          side={
                            <PageTag tone={entry.id === 'admin' ? 'warning' : 'neutral'}>
                              {entry.count}
                            </PageTag>
                          }
                        />
                      ))}
                  </div>
                </div>
              </>
            ) : null}
          </div>
        </ProjectsModeRail>

        <ProjectsActivePane
          eyebrow="Timeline"
          title="Recent company movement"
          subtitle="Activity stays readable at a company level so role, access, document, and financial context are visible outside the project pages."
        >
          {noResults ? (
            <PageStatePanel
              kind="empty"
              eyebrow="No Results"
              title="No company activity matches the current search"
              detail="Adjust the search or lane filter to bring the local activity feed back into view."
              actions={
                <PageActionBar compact>
                  <button className="button" onClick={() => setQuery('')} type="button">
                    Clear Search
                  </button>
                </PageActionBar>
              }
            />
          ) : (
            <ProjectsWorkspaceFeed>
              {filteredEvents.map((entry) => (
                <button
                  className={`documents-list-row${
                    entry.id === selectedEvent?.id ? ' documents-list-row-active' : ''
                  }`}
                  key={entry.id}
                  onClick={() => setSelectedId(entry.id)}
                  type="button"
                >
                  <div className="documents-list-row-main">
                    <div className="row-title">
                      <strong>{entry.summary}</strong>
                      <Badge tone={getSeverityTone(entry.severity)}>{entry.severity}</Badge>
                      <PageTag tone="neutral">{entry.moduleKey}</PageTag>
                    </div>
                    <div className="documents-list-row-context">
                      <span>{entry.actorName}</span>
                      <span>{entry.actorRole}</span>
                      <span>{entry.targetLabel}</span>
                    </div>
                    <p className="helper-text">{entry.detail}</p>
                  </div>
                  <div className="documents-list-row-side">
                    <span>{formatCompactDate(entry.eventDate)}</span>
                    <span>{entry.visibility}</span>
                  </div>
                </button>
              ))}
            </ProjectsWorkspaceFeed>
          )}
        </ProjectsActivePane>

        <ProjectsContextRail>
          {/* ── Selected Event Detail ────────────────────────── */}
          <ProjectsPanelSection title="Selected Event" subtitle="Activity detail and audit-readiness context.">
            {selectedEvent ? (
              <div className="stack">
                <div className="row-title">
                  <strong>{selectedEvent.summary}</strong>
                  <Badge tone={getSeverityTone(selectedEvent.severity)}>
                    {selectedEvent.severity}
                  </Badge>
                </div>

                <div className="finance-linked-context-grid">
                  <div>
                    <span className="helper-text">Actor</span>
                    <strong>{selectedEvent.actorName}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Role</span>
                    <strong>{selectedEvent.actorRole}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Target</span>
                    <strong>{selectedEvent.targetLabel}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Date</span>
                    <strong>{formatCompactDate(selectedEvent.eventDate)}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Module</span>
                    <PageTag tone="neutral">{selectedEvent.moduleKey}</PageTag>
                  </div>
                  <div>
                    <span className="helper-text">Category</span>
                    <PageTag tone="neutral">{selectedEvent.category}</PageTag>
                  </div>
                  <div>
                    <span className="helper-text">Visibility</span>
                    <PageTag tone={selectedEvent.visibility === 'admin' ? 'warning' : 'neutral'}>{selectedEvent.visibility}</PageTag>
                  </div>
                </div>

                <p className="helper-text">{selectedEvent.detail}</p>

                {/* Related events — same actor, same day */}
                {(() => {
                  const sameActorSameDay = filteredEvents.filter(
                    (ev) => ev.id !== selectedEvent.id && ev.actorName === selectedEvent.actorName && ev.eventDate.slice(0, 10) === selectedEvent.eventDate.slice(0, 10)
                  )
                  if (sameActorSameDay.length === 0) return null
                  return (
                    <div style={{ marginTop: 'var(--space-sm)' }}>
                      <span className="helper-text" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>Related activity by {selectedEvent.actorName} that day</span>
                      <div className="workspace-card-list">
                        {sameActorSameDay.slice(0, 3).map((ev) => (
                          <PageDataRow
                            key={ev.id}
                            onClick={() => setSelectedId(ev.id)}
                            eyebrow={ev.moduleKey}
                            title={ev.summary}
                            detail={ev.targetLabel}
                          />
                        ))}
                        {sameActorSameDay.length > 3 ? (
                          <PageInlineState title={`+${sameActorSameDay.length - 3} more`} detail="Additional related events" />
                        ) : null}
                      </div>
                    </div>
                  )
                })()}
              </div>
            ) : (
              <PageInlineState
                title="No event selected"
                detail="Select a company activity row to inspect the current local event detail."
                tone="info"
              />
            )}
          </ProjectsPanelSection>

          {/* ── Module Breakdown ──────────────────────────────── */}
          {moduleBreakdown.length > 0 ? (
            <ProjectsPanelSection title="Module Breakdown" subtitle="Event volume and warning density by module.">
              <div className="workspace-card-list">
                {moduleBreakdown.map(({ module, count, warnings }) => (
                  <PageDataRow
                    key={module}
                    eyebrow={`${count} event${count === 1 ? '' : 's'}`}
                    title={
                      <div className="row-title">
                        <span>{module}</span>
                        {warnings > 0 ? <Badge tone="warning">{warnings} warn</Badge> : null}
                      </div>
                    }
                    detail={`${Math.round((count / value.events.length) * 100)}% of total activity`}
                  />
                ))}
              </div>
            </ProjectsPanelSection>
          ) : null}

          {/* ── Actor Attribution ─────────────────────────────── */}
          {actorStats.length > 0 ? (
            <ProjectsPanelSection title="Actor Attribution" subtitle="Most active contributors in the feed.">
              <div className="workspace-card-list">
                {actorStats.map((actor) => (
                  <PageDataRow
                    key={actor.name}
                    eyebrow={actor.role}
                    title={
                      <div className="row-title">
                        <span>{actor.name}</span>
                        <Badge tone="info">{actor.count}</Badge>
                      </div>
                    }
                    detail={`${Math.round((actor.count / value.events.length) * 100)}% of events`}
                  />
                ))}
              </div>
            </ProjectsPanelSection>
          ) : null}

          {/* ── Day Summary ───────────────────────────────────── */}
          {dayGroups.length > 1 ? (
            <ProjectsPanelSection title="Day Summary" subtitle="Event count by date.">
              <div className="workspace-card-list">
                {dayGroups.slice(0, 7).map(([day, events]) => {
                  const warnCount = events.filter((e) => e.severity === 'warning' || e.severity === 'danger').length
                  return (
                    <PageDataRow
                      key={day}
                      eyebrow={formatCompactDate(day)}
                      title={
                        <div className="row-title">
                          <span>{events.length} event{events.length === 1 ? '' : 's'}</span>
                          {warnCount > 0 ? <Badge tone="warning">{warnCount} alert{warnCount === 1 ? '' : 's'}</Badge> : null}
                        </div>
                      }
                      detail={`Modules: ${[...new Set(events.map((e) => e.moduleKey))].join(', ')}`}
                    />
                  )
                })}
              </div>
            </ProjectsPanelSection>
          ) : null}

          {/* ── Watch Queue ───────────────────────────────────── */}
          <ProjectsPanelSection title="Watch Queue" subtitle="Signals that currently need company-level follow-through.">
            <div className="workspace-card-list">
              {value.watchQueue.map((entry) => (
                <PageDataRow
                  key={entry.id}
                  eyebrow={formatCompactDate(entry.date)}
                  title={
                    <div className="row-title">
                      <strong>{entry.title}</strong>
                      <PageTag tone={getWatchTone(entry.status, entry.severity)}>{entry.status}</PageTag>
                    </div>
                  }
                  detail={`${entry.sourceLabel} · ${entry.ownerLabel}`}
                  side={
                    entry.relatedRoute ? (
                      <Link className="button button-secondary" to={entry.relatedRoute}>
                        Open
                      </Link>
                    ) : (
                      <PageTag tone="neutral">{entry.moduleKey}</PageTag>
                    )
                  }
                />
              ))}

              {value.watchQueue.length === 0 ? (
                <PageInlineState
                  tone="success"
                  title="No watch items are currently staged"
                  detail="Admin-visible issues and warning events will appear here when the company layer needs follow-through."
                />
              ) : null}
            </div>
          </ProjectsPanelSection>

          {/* ── Activity Lanes ────────────────────────────────── */}
          <ProjectsPanelSection title="Activity Lanes" subtitle="How the current feed is split for future audit views.">
            <div className="workspace-card-list">
              {value.lanes.map((entry) => (
                <PageDataRow
                  key={entry.id}
                  title={<strong>{entry.label}</strong>}
                  detail={entry.detail}
                  side={<PageTag tone={entry.id === 'admin' ? 'warning' : 'neutral'}>{entry.count}</PageTag>}
                />
              ))}
            </div>
          </ProjectsPanelSection>
        </ProjectsContextRail>
      </div>

      <PageStatePanel
        kind="upgrade"
        eyebrow="Upgrade State"
        title="This is activity and audit readiness, not live audit execution"
        detail="The company activity page now includes a watch queue and admin follow-through posture, but real exports, before-and-after change detail, remote event ingestion, and auth-backed investigations still remain for a future backend-authorized pass."
      >
        <ul className="page-state-list">
          <li>No live backend audit history was queried.</li>
          <li>No remote exports or investigation tooling were introduced.</li>
          <li>The page is structured so future audit detail can plug in without a company-layer redesign.</li>
        </ul>
      </PageStatePanel>
    </ProjectsWorkspaceShell>
  )
}
