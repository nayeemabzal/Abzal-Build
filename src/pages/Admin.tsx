import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import Card from '../components/Card'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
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
import { useFeatureGate } from '../lib/hooks/useFeatureGate'
import { FeatureGatePanel } from '../components/page/FeatureGatePanel'
import { formatCompactDate } from '../utils/format'
import { getTristateTone, getRouteTone, getOverrideTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

type InvestigationLaneId =
  | 'all'
  | 'blocked'
  | 'watch'
  | 'ready'
  | 'communications'
  | 'routes'
  | 'events'

function getLaneTone(status: 'ready' | 'watch' | 'locked') {
  if (status === 'ready') return 'success' as const
  if (status === 'watch') return 'warning' as const
  return 'danger' as const
}


export default function Admin() {
  const [query, setQuery] = useState('')
  const [lane, setLane] = useState<InvestigationLaneId>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const deferredQuery = useDeferredValue(query)

  // Plan-tier gate for Admin. Enterprise territory — short-circuit on
  // locked/disabled so non-entitled workspaces see an upgrade panel
  // instead of hitting the admin workspace service.
  const adminGate = useFeatureGate('admin')

  const { value, loading, error, refresh } = useBuildView(
    (provider) => provider.services.workspace.getAdminWorkspaceView(),
    [],
  )

  const filteredInvestigations = useMemo(() => {
    if (!value) {
      return []
    }

    const term = deferredQuery.trim().toLowerCase()

    return value.investigationQueue.filter((entry) => {
      if (lane === 'blocked' && entry.status !== 'blocked') return false
      if (lane === 'watch' && entry.status !== 'watch') return false
      if (lane === 'ready' && entry.status !== 'ready') return false
      if (lane === 'communications' && entry.moduleKey !== 'communications') return false
      if (lane === 'routes' && !entry.sourceLabel.toLowerCase().includes('route')) return false
      if (lane === 'events' && !entry.sourceLabel.toLowerCase().includes('event')) return false

      if (!term) {
        return true
      }

      return [
        entry.title,
        entry.detail,
        entry.sourceLabel,
        entry.ownerLabel,
        entry.moduleKey,
        entry.targetLabel,
      ]
        .filter(Boolean)
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [deferredQuery, lane, value])

  useEffect(() => {
    if (!filteredInvestigations.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !filteredInvestigations.some((entry) => entry.id === selectedId)) {
      setSelectedId(filteredInvestigations[0].id)
    }
  }, [filteredInvestigations, selectedId])

  if (adminGate.status === 'locked' || adminGate.status === 'disabled') {
    return <FeatureGatePanel gate={adminGate} moduleLabel="Admin" />
  }

  if (!value && loading) {
    return (
      <ProjectsWorkspaceShell>
        <SkeletonWorkspace label="Loading admin controls" />
      </ProjectsWorkspaceShell>
    )
  }

  if (!value) {
    return (
      <ProjectsWorkspaceShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Admin readiness is not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return a local admin readiness view in the current mode.'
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

  const adminEvents = value.activityEvents.filter((entry) => entry.visibility === 'admin')
  const selectedInvestigation =
    filteredInvestigations.find((entry) => entry.id === selectedId) ?? filteredInvestigations[0] ?? null
  const noResults = (Boolean(deferredQuery.trim()) || lane !== 'all') && filteredInvestigations.length === 0

  /* Feature flag impact — which modules have flags and their posture */
  const featureFlagImpact = useMemo(() => {
    const byModule = new Map<string, { enabled: number; locked: number; total: number }>()
    for (const flag of value.featureFlags) {
      const existing = byModule.get(flag.moduleKey)
      if (existing) {
        existing.total++
        if (flag.enabled) existing.enabled++
        if (flag.locked) existing.locked++
      } else {
        byModule.set(flag.moduleKey, { enabled: flag.enabled ? 1 : 0, locked: flag.locked ? 1 : 0, total: 1 })
      }
    }
    return Array.from(byModule.entries())
      .sort((a, b) => b[1].total - a[1].total)
      .map(([module, stats]) => ({ module, ...stats }))
  }, [value.featureFlags])

  /* Access policy matrix — coverage by role */
  const accessPolicyMatrix = useMemo(() => {
    const byRole = new Map<string, { modules: Set<string>; writeCount: number; adminCount: number; noneCount: number }>()
    for (const policy of value.accessPolicies) {
      const existing = byRole.get(policy.role)
      if (existing) {
        existing.modules.add(policy.moduleKey)
        if (policy.accessLevel === 'write') existing.writeCount++
        if (policy.accessLevel === 'admin') existing.adminCount++
        if (policy.accessLevel === 'none') existing.noneCount++
      } else {
        byRole.set(policy.role, {
          modules: new Set([policy.moduleKey]),
          writeCount: policy.accessLevel === 'write' ? 1 : 0,
          adminCount: policy.accessLevel === 'admin' ? 1 : 0,
          noneCount: policy.accessLevel === 'none' ? 1 : 0,
        })
      }
    }
    return Array.from(byRole.entries())
      .sort((a, b) => b[1].adminCount - a[1].adminCount || b[1].modules.size - a[1].modules.size)
      .map(([role, stats]) => ({ role, moduleCount: stats.modules.size, ...stats }))
  }, [value.accessPolicies])

  /* Route posture summary */
  const routePostureSummary = useMemo(() => {
    const visible = value.routeAccess.filter((r) => r.state === 'visible').length
    const guardReady = value.routeAccess.filter((r) => r.state === 'guard-ready').length
    const locked = value.routeAccess.filter((r) => r.state === 'locked').length
    return { visible, guardReady, locked, total: value.routeAccess.length }
  }, [value.routeAccess])

  /* User account type breakdown */
  const accountTypeBreakdown = useMemo(() => {
    const counts = new Map<string, number>()
    for (const acct of value.userAccounts) {
      counts.set(acct.accountType, (counts.get(acct.accountType) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }))
  }, [value.userAccounts])

  const investigationLanes = [
    { id: 'all' as const, label: 'All', count: value.investigationQueue.length },
    {
      id: 'blocked' as const,
      label: 'Blocked',
      count: value.investigationQueue.filter((entry) => entry.status === 'blocked').length,
    },
    {
      id: 'watch' as const,
      label: 'Watch',
      count: value.investigationQueue.filter((entry) => entry.status === 'watch').length,
    },
    {
      id: 'ready' as const,
      label: 'Ready',
      count: value.investigationQueue.filter((entry) => entry.status === 'ready').length,
    },
    {
      id: 'communications' as const,
      label: 'Communications',
      count: value.investigationQueue.filter((entry) => entry.moduleKey === 'communications').length,
    },
    {
      id: 'routes' as const,
      label: 'Routes',
      count: value.investigationQueue.filter((entry) => entry.sourceLabel.toLowerCase().includes('route')).length,
    },
    {
      id: 'events' as const,
      label: 'Events',
      count: value.investigationQueue.filter((entry) => entry.sourceLabel.toLowerCase().includes('event')).length,
    },
  ]

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'enabled-modules',
      label: 'Enabled Modules',
      value: String(value.summary.enabledModules),
      detail: 'Company-level modules currently visible in the shell',
      tone: 'info',
    },
    {
      id: 'override-ready',
      label: 'Override Ready',
      value: String(value.summary.overrideReadyControls),
      detail: 'Preview-ready controls staged for owner/admin review',
      tone: 'success',
    },
    {
      id: 'guard-ready-routes',
      label: 'Guard Ready Routes',
      value: String(value.summary.guardReadyRoutes),
      detail: 'Routes already structured for future gating',
      tone: 'warning',
    },
    {
      id: 'owner-only',
      label: 'Owner Only',
      value: String(value.summary.ownerOnlyRoutes),
      detail: 'Routes drafted for owner-only control posture',
      tone: 'warning',
    },
    {
      id: 'admin-users',
      label: 'Admin Users',
      value: String(value.summary.adminUsers),
      detail: 'Owner/admin or office-admin accounts staged locally',
      tone: 'neutral',
    },
    {
      id: 'investigations',
      label: 'Investigations',
      value: String(value.summary.investigationItems),
      detail: 'Company issues staged for admin review and follow-through',
      tone: value.summary.investigationItems > 0 ? 'warning' : 'success',
    },
    {
      id: 'blocked-comms',
      label: 'Blocked Comms',
      value: String(value.summary.blockedCommunicationItems),
      detail: 'Communication rows currently blocked or packet-light',
      tone: value.summary.blockedCommunicationItems > 0 ? 'danger' : 'success',
    },
    {
      id: 'admin-events',
      label: 'Admin Events',
      value: String(value.summary.adminVisibleEvents),
      detail: 'Company events already marked admin-visible',
      tone: 'danger',
    },
  ]

  return (
    <ProjectsWorkspaceShell>
      <ProjectsCommandHeader
        title="Admin"
        subtitle="Company-level feature posture, route gating structure, owner/admin controls, and investigation-ready oversight so Build feels like a full sibling platform instead of a project-only shell."
        actions={
          <PageActionBar>
            <Link className="button" to="/activity">
              Open Activity
            </Link>
            <Link className="button button-secondary" to="/communications">
              Communications
            </Link>
            <Link className="button button-secondary" to="/settings">
              Open Settings
            </Link>
            <Link className="button button-secondary" to="/company-workspace">
              Company Workspace
            </Link>
          </PageActionBar>
        }
      />

      <div className="projects-hero-section">
        <PageActionGrid>
          {value.controlLanes.map((laneItem) => (
            <PageActionTile
              key={laneItem.id}
              eyebrow="Admin Lane"
              title={<strong>{laneItem.title}</strong>}
              detail={laneItem.detail}
              context="Local-only structure now exists so the future backend can plug in without a company-layer rewrite."
              tone={getLaneTone(laneItem.status)}
            />
          ))}
        </PageActionGrid>

        <ProjectsStatusStrip items={statusItems} />
      </div>

      <div className="projects-mode-control-stack">
        <ProjectsModeRail>
          <div className="projects-toolbar-grid">
            <input
              aria-label="Search admin investigations"
              className="search-input search-input-strong"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search issue, route, owner, module, or source"
            />
          </div>
          <div className="page-filter-row">
            {investigationLanes.map((entry) => (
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
        </ProjectsModeRail>

        <div className="projects-workspace-grid">
          <ProjectsActivePane
            eyebrow="Investigation Controls"
            title="Filter admin follow-through posture"
            subtitle="This keeps blocked routes, communication issues, admin-visible events, and feature overrides visible in one company-management surface."
            actions={
              <PageActionBar compact>
                <button className="button button-secondary" onClick={refresh} type="button">
                  Refresh Local View
                </button>
              </PageActionBar>
            }
          >
            <div className="projects-active-pane-sections">
              <div className="projects-active-pane-section">
                <h3 className="projects-section-heading">Investigation Queue</h3>
                <p className="projects-section-description">Admin review and blocked-work watch</p>

                {noResults ? (
                  <PageStatePanel
                    kind="empty"
                    eyebrow="No Results"
                    title="No admin investigations match the current filters"
                    detail="Adjust the search or lane filter to bring blocked or watch items back into view."
                    actions={
                      <PageActionBar compact>
                        <button className="button" onClick={() => setQuery('')} type="button">
                          Clear Search
                        </button>
                        <button className="button button-secondary" onClick={() => setLane('all')} type="button">
                          Reset Filter
                        </button>
                      </PageActionBar>
                    }
                  />
                ) : (
                  <ProjectsWorkspaceFeed>
                    {filteredInvestigations.map((entry) => (
                      <button
                        className={`projects-workspace-feed-row-selectable${
                          entry.id === selectedInvestigation?.id ? ' active' : ''
                        }`}
                        key={entry.id}
                        onClick={() => setSelectedId(entry.id)}
                        type="button"
                      >
                        <div className="projects-workspace-feed-row-main">
                          <div className="projects-workspace-feed-row-copy">
                            <div className="row-title">
                              <strong>{entry.title}</strong>
                              <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                              <PageTag tone="neutral">{entry.moduleKey}</PageTag>
                            </div>
                            <p className="projects-workspace-feed-row-detail">{entry.detail}</p>
                          </div>
                          <div className="projects-workspace-feed-row-meta">
                            <span>{entry.sourceLabel}</span>
                            <span>{entry.ownerLabel}</span>
                            <span>{entry.targetLabel ?? 'Local only'}</span>
                          </div>
                        </div>
                        <div className="projects-workspace-feed-row-side">
                          <span>{formatCompactDate(entry.date)}</span>
                        </div>
                      </button>
                    ))}
                  </ProjectsWorkspaceFeed>
                )}
              </div>

              <div className="projects-active-pane-section">
                <h3 className="projects-section-heading">Feature Control</h3>
                <p className="projects-section-description">Feature overrides and route posture</p>

                <ProjectsWorkspaceFeed>
                  {value.featureOverrides.map((entry) => (
                    <article className="workspace-feature-card" key={entry.id}>
                      <div className="workspace-card-head">
                        <div className="row-title">
                          <strong>{entry.label}</strong>
                          <Badge tone={getOverrideTone(entry.state)}>{entry.state}</Badge>
                          <PageTag tone="neutral">{entry.moduleKey}</PageTag>
                        </div>
                      </div>
                      <p className="helper-text">{entry.note}</p>
                      {entry.previewWindow ? (
                        <p className="helper-text">Preview window: {entry.previewWindow}</p>
                      ) : null}
                    </article>
                  ))}
                </ProjectsWorkspaceFeed>

                <ProjectsWorkspaceFeed>
                  {value.routeAccess.map((entry) => (
                    <PageDataRow
                      key={entry.id}
                      title={
                        <div className="row-title">
                          <strong>{entry.label}</strong>
                          <Badge tone={getRouteTone(entry.state)}>{entry.state}</Badge>
                          <PageTag tone="neutral">{entry.minimumRole}</PageTag>
                        </div>
                      }
                      detail={entry.note}
                      meta={
                        <>
                          <span>{entry.route}</span>
                          <span>{entry.moduleKey}</span>
                        </>
                      }
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              </div>
            </div>
          </ProjectsActivePane>

          <ProjectsContextRail>
            {/* ── Selected Investigation ──────────────────────── */}
            <ProjectsPanelSection
              title="Selected Investigation"
              subtitle="Current issue detail and next route for review."
            >
              {selectedInvestigation ? (
                <div className="stack">
                  <div className="row-title">
                    <strong>{selectedInvestigation.title}</strong>
                    <Badge tone={getTristateTone(selectedInvestigation.status)}>
                      {selectedInvestigation.status}
                    </Badge>
                  </div>

                  <div className="finance-linked-context-grid">
                    <div>
                      <span className="helper-text">Source</span>
                      <strong>{selectedInvestigation.sourceLabel}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Owner</span>
                      <strong>{selectedInvestigation.ownerLabel}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Module</span>
                      <PageTag tone="neutral">{selectedInvestigation.moduleKey}</PageTag>
                    </div>
                    <div>
                      <span className="helper-text">Date</span>
                      <strong>{formatCompactDate(selectedInvestigation.date)}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Severity</span>
                      <PageTag tone={selectedInvestigation.severity}>{selectedInvestigation.severity}</PageTag>
                    </div>
                    {selectedInvestigation.targetLabel ? (
                      <div>
                        <span className="helper-text">Target</span>
                        <strong>{selectedInvestigation.targetLabel}</strong>
                      </div>
                    ) : null}
                  </div>

                  <p className="helper-text">{selectedInvestigation.detail}</p>

                  {/* Related investigations — same module */}
                  {(() => {
                    const related = filteredInvestigations.filter(
                      (inv) => inv.id !== selectedInvestigation.id && inv.moduleKey === selectedInvestigation.moduleKey
                    )
                    if (related.length === 0) return null
                    return (
                      <div style={{ marginTop: 'var(--space-sm)' }}>
                        <span className="helper-text" style={{ display: 'block', marginBottom: 'var(--space-xs)' }}>Related issues in {selectedInvestigation.moduleKey}</span>
                        <div className="workspace-card-list">
                          {related.slice(0, 3).map((inv) => (
                            <PageDataRow
                              key={inv.id}
                              onClick={() => setSelectedId(inv.id)}
                              eyebrow={inv.status}
                              title={inv.title}
                              detail={inv.sourceLabel}
                            />
                          ))}
                        </div>
                      </div>
                    )
                  })()}

                  <PageActionBar compact>
                    {selectedInvestigation.relatedRoute ? (
                      <Link className="button button-secondary" to={selectedInvestigation.relatedRoute}>
                        Open Related Surface
                      </Link>
                    ) : null}
                    <Link className="button button-secondary" to="/activity">
                      Review Activity
                    </Link>
                  </PageActionBar>
                </div>
              ) : (
                <PageInlineState
                  title="No investigation selected"
                  detail="Select an admin queue row to inspect the current blocked or watch posture."
                  tone="info"
                />
              )}
            </ProjectsPanelSection>

            {/* ── Feature Flag Impact ─────────────────────────── */}
            {featureFlagImpact.length > 0 ? (
              <ProjectsPanelSection
                title="Feature Flag Impact"
                subtitle="Flag posture by module."
              >
                <div className="workspace-card-list">
                  {featureFlagImpact.map(({ module, enabled, locked, total }) => (
                    <PageDataRow
                      key={module}
                      eyebrow={`${total} flag${total === 1 ? '' : 's'}`}
                      title={
                        <div className="row-title">
                          <span>{module}</span>
                          {enabled > 0 ? <Badge tone="success">{enabled} on</Badge> : null}
                          {locked > 0 ? <Badge tone="danger">{locked} locked</Badge> : null}
                        </div>
                      }
                      detail={
                        locked > 0 ? 'Has locked flags — requires plan change to unlock'
                        : enabled === total ? 'All flags enabled'
                        : `${total - enabled} disabled`
                      }
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Access Policy Matrix ────────────────────────── */}
            {accessPolicyMatrix.length > 0 ? (
              <ProjectsPanelSection
                title="Access Policy Matrix"
                subtitle="Role coverage across modules."
              >
                <div className="workspace-card-list">
                  {accessPolicyMatrix.map(({ role, moduleCount, writeCount, adminCount, noneCount }) => (
                    <PageDataRow
                      key={role}
                      eyebrow={`${moduleCount} module${moduleCount === 1 ? '' : 's'}`}
                      title={
                        <div className="row-title">
                          <span>{role}</span>
                          {adminCount > 0 ? <Badge tone="danger">{adminCount} admin</Badge> : null}
                          {writeCount > 0 ? <Badge tone="info">{writeCount} write</Badge> : null}
                          {noneCount > 0 ? <Badge tone="neutral">{noneCount} none</Badge> : null}
                        </div>
                      }
                      detail={
                        adminCount > 0 ? 'Has admin-level access to some modules'
                        : writeCount > 0 ? 'Write access — can modify records'
                        : 'Read-only or no access'
                      }
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Route Posture Summary ────────────────────────── */}
            <ProjectsPanelSection
              title="Route Posture"
              subtitle="Access gating readiness across routes."
            >
              <div className="finance-linked-context-grid">
                <div>
                  <span className="helper-text">Total Routes</span>
                  <strong>{routePostureSummary.total}</strong>
                </div>
                <div>
                  <span className="helper-text">Visible</span>
                  <strong style={{ color: 'var(--tone-success)' }}>{routePostureSummary.visible}</strong>
                </div>
                <div>
                  <span className="helper-text">Guard Ready</span>
                  <strong style={{ color: 'var(--tone-warning)' }}>{routePostureSummary.guardReady}</strong>
                </div>
                <div>
                  <span className="helper-text">Locked</span>
                  <strong style={{ color: 'var(--tone-danger)' }}>{routePostureSummary.locked}</strong>
                </div>
              </div>
            </ProjectsPanelSection>

            {/* ── Account Type Breakdown ──────────────────────── */}
            <ProjectsPanelSection
              title="User Accounts"
              subtitle={`${value.userAccounts.length} accounts by type.`}
            >
              <div className="finance-linked-context-grid" style={{ marginBottom: 'var(--space-sm)' }}>
                {accountTypeBreakdown.map(({ type, count }) => (
                  <div key={type}>
                    <span className="helper-text">{type}</span>
                    <strong>{count}</strong>
                  </div>
                ))}
              </div>
              <div className="workspace-card-list">
                {value.userAccounts
                  .filter((entry) => entry.accountType === 'owner-admin' || entry.accountType === 'office-admin')
                  .map((entry) => (
                    <PageDataRow
                      key={entry.id}
                      eyebrow={entry.accountType}
                      title={<strong>{entry.displayName}</strong>}
                      detail={entry.email}
                      side={
                        <Badge tone={entry.status === 'invited' ? 'warning' : 'success'}>
                          {entry.status}
                        </Badge>
                      }
                    />
                  ))}
              </div>
            </ProjectsPanelSection>

            {/* ── Recent Admin Signals ────────────────────────── */}
            <ProjectsPanelSection
              title="Recent Admin Signals"
              subtitle="Latest company-level controls and oversight movement."
            >
              <div className="workspace-card-list">
                {adminEvents.slice(0, 6).map((entry) => (
                  <PageDataRow
                    key={entry.id}
                    eyebrow={formatCompactDate(entry.eventDate)}
                    title={<strong>{entry.summary}</strong>}
                    detail={entry.detail}
                    side={<PageTag tone={entry.severity}>{entry.moduleKey}</PageTag>}
                  />
                ))}
                {adminEvents.length > 6 ? (
                  <PageInlineState title={`+${adminEvents.length - 6} more`} detail="View all in Activity page" />
                ) : null}
              </div>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </div>

      <PageStatePanel
        kind="locked"
        eyebrow="Locked State"
        title="Live admin execution is still intentionally blocked"
        detail="The admin surface now includes investigation posture and company controls, but live invites, plan overrides, backend-backed feature flips, and remote enforcement still remain blocked until Build gets its own authorized backend."
      >
        <ul className="page-state-list">
          <li>No live invite flow or auth-backed user execution was introduced.</li>
          <li>No plan override, billing override, or backend feature toggle was executed.</li>
          <li>Route gating is structurally ready but still not enforced by auth yet.</li>
        </ul>
      </PageStatePanel>
    </ProjectsWorkspaceShell>
  )
}
