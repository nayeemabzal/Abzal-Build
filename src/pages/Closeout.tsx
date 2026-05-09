import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import type { CloseoutActionId } from '../components/closeout/CloseoutActionWorkspace'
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
import type { BuildCloseoutFocus } from '../lib/data/backendTypes'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { CloseoutWarrantyIssueView, CloseoutWorkspaceItem } from '../lib/services/contracts'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { formatCompactDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'

const CloseoutActionWorkspace = lazy(() => import('../components/closeout/CloseoutActionWorkspace'))

const focusFilters: Array<{ id: BuildCloseoutFocus; label: string }> = [
  { id: 'all', label: 'All Closeout' },
  { id: 'turnover-ready', label: 'Turnover Ready' },
  { id: 'signoff-pending', label: 'Signoff Pending' },
  { id: 'invoice-watch', label: 'Invoice Watch' },
  { id: 'inspection-watch', label: 'Inspection Watch' },
  { id: 'punch-watch', label: 'Punch Watch' },
  { id: 'warranty-watch', label: 'Warranty Watch' },
  { id: 'owner-share', label: 'Owner Share' },
]

const viewModes = [
  { id: 'queue', label: 'Closeout Queue' },
  { id: 'turnover', label: 'Turnover Lane' },
  { id: 'warranty', label: 'Warranty Watch' },
  { id: 'project', label: 'By Project' },
] as const

type CloseoutViewMode = (typeof viewModes)[number]['id']

function getPacketLabel(entry: CloseoutWorkspaceItem) {
  if (entry.ownerShareReady) return 'owner-share ready'
  if (entry.packetReady) return 'packet ready'
  return 'packet watch'
}

function getNextMove(entry: CloseoutWorkspaceItem) {
  if (entry.signoffPending) return 'request signoff'
  if (entry.inspectionPending) return 'clear inspection'
  if (entry.punchOpen) return 'close punch'
  if (!entry.finalInvoiceReady) return 'final billing'
  if (!entry.packetReady) return 'finish packet'
  if (entry.openWarrantyIssues) return 'warranty follow-up'
  return 'owner handoff'
}

function getIssueDueLabel(issue: CloseoutWarrantyIssueView) {
  if (!issue.issue.targetResolutionDate) return 'No target set'
  if (issue.overdue) return `${Math.abs(issue.dueInDays)} day overdue`
  if (issue.dueInDays === 0) return 'Due today'
  return `${issue.dueInDays} days out`
}

function groupByProject(items: CloseoutWorkspaceItem[]) {
  const groups = new Map<string, CloseoutWorkspaceItem[]>()
  items.forEach((entry) => {
    groups.set(entry.closeout.projectId, [...(groups.get(entry.closeout.projectId) ?? []), entry])
  })

  return [...groups.entries()].map(([projectId, entries]) => ({
    projectId,
    projectName: entries[0]?.closeout.projectName ?? '',
    clientName: entries[0]?.closeout.clientName ?? '',
    currentPhase: entries[0]?.currentPhase ?? '',
    entries,
    signoffPending: entries.filter((entry) => entry.signoffPending).length,
    inspectionPending: entries.filter((entry) => entry.inspectionPending).length,
    punchOpen: entries.filter((entry) => entry.punchOpen).length,
    openWarrantyIssues: entries.reduce((total, entry) => total + entry.openWarrantyIssues, 0),
  }))
}

export default function Closeout() {
  const [searchParams, setSearchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildCloseoutFocus>('all')
  const [viewMode, setViewMode] = useState<CloseoutViewMode>('queue')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<CloseoutActionId | null>(null)
  const { active: fieldModeActive } = useBuildFieldMode()
  const deferredQuery = useDeferredValue(query)

  const setProjectScope = (projectId?: string) => {
    const next = new URLSearchParams(searchParams)
    if (projectId) next.set('project', projectId)
    else next.delete('project')
    setSearchParams(next)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.closeout.getCloseoutWorkspace({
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
    if (!selectedId || !value.items.some((entry) => entry.closeout.id === selectedId)) {
      setSelectedId(value.items[0].closeout.id)
    }
  }, [selectedId, value])

  const groupedProjects = useMemo(() => (value ? groupByProject(value.items) : []), [value])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading closeout" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Closeout data is not available"
          detail={
            error ??
            'Closeout workspace could not be prepared in the current provider mode.'
          }
          actions={
            <button className="button" onClick={refresh} type="button">
              Retry Local View
            </button>
          }
        />
      </PageShell>
    )
  }

  const selectedItem =
    value.items.find((entry) => entry.closeout.id === selectedId) ?? value.items[0] ?? null
  const selectedProjectSnapshot =
    value.projectSnapshots.find((project) => project.projectId === selectedItem?.closeout.projectId) ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId) ??
    null
  const scopedProjectName = selectedProjectSnapshot?.projectName ?? selectedItem?.closeout.projectName ?? null
  const noResults =
    !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState =
    !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'
  const focusCounts = Object.fromEntries(value.focusSummary.map((row) => [row.id, row.count])) as Record<BuildCloseoutFocus, number>
  const statusItems: ProjectsStatusItem[] = [
    { id: 'packages', label: 'Packages', value: String(value.summary.totalPackages), detail: 'Visible rows', tone: value.summary.totalPackages ? 'info' : 'neutral' },
    { id: 'ready', label: 'Turnover Ready', value: String(value.summary.turnoverReady), detail: 'Clear to hand off', tone: value.summary.turnoverReady ? 'success' : 'neutral' },
    { id: 'signoff', label: 'Signoff', value: String(value.summary.signoffPending), detail: 'Still pending', tone: value.summary.signoffPending ? 'danger' : 'success' },
    { id: 'invoice', label: 'Invoice Watch', value: String(value.summary.invoiceWatch), detail: 'Final billing', tone: value.summary.invoiceWatch ? 'warning' : 'success' },
    { id: 'inspection', label: 'Inspection Watch', value: String(value.summary.inspectionWatch), detail: 'Final approvals', tone: value.summary.inspectionWatch ? 'warning' : 'success' },
    { id: 'punch', label: 'Punch Watch', value: String(value.summary.punchWatch), detail: 'Carryover open', tone: value.summary.punchWatch ? 'warning' : 'success' },
    { id: 'warranty', label: 'Warranty', value: String(value.summary.openWarrantyIssues), detail: 'Open issues', tone: value.summary.openWarrantyIssues ? 'danger' : 'neutral' },
    { id: 'owner', label: 'Owner Share', value: String(value.summary.ownerShareReady), detail: 'Packet later', tone: value.summary.ownerShareReady ? 'success' : 'neutral' },
  ]

  const projectPath = selectedItem ? getProjectDetailPath(selectedItem.closeout.projectId, 'Closeout') : '/projects'
  const docsPath = selectedItem ? getProjectScopedModulePath('/documents', selectedItem.closeout.projectId) : '/documents'
  const invoicesPath = selectedItem ? getProjectScopedModulePath('/invoices', selectedItem.closeout.projectId) : '/invoices'
  const permitsPath = selectedItem ? getProjectScopedModulePath('/permits', selectedItem.closeout.projectId) : '/permits'
  const punchPath = selectedItem ? getProjectScopedModulePath('/punch-list', selectedItem.closeout.projectId) : '/punch-list'

  const renderCloseoutRow = (entry: CloseoutWorkspaceItem, compact = false) => (
    <ProjectsWorkspaceFeedRow
      key={entry.closeout.id}
      eyebrow={compact ? `${entry.closeout.projectName} · ${entry.currentPhase}` : `${entry.closeout.clientName} · ${entry.currentPhase}`}
      title={
        <span className="row-title">
          <span>{compact ? entry.closeout.projectName : entry.closeout.snapshot.finalInvoice}</span>
          <Badge tone={entry.attentionTone}>{getPacketLabel(entry)}</Badge>
          {!compact && entry.signoffPending ? <PageTag tone="danger">signoff</PageTag> : null}
          {!compact && entry.inspectionPending ? <PageTag tone="warning">inspection</PageTag> : null}
          {!compact && entry.punchOpen ? <PageTag tone="warning">punch</PageTag> : null}
        </span>
      }
      detail={compact ? `${entry.percentComplete}% complete` : `${entry.percentComplete}% complete · ${entry.closeout.snapshot.signedCompletion}`}
      meta={compact ? undefined : <><span>{entry.closeout.snapshot.inspectionApprovals}</span><span>{entry.linkedDocuments.length} docs</span><span>{entry.openWarrantyIssues} open issues</span></>}
      side={
        <div className="closeout-feed-side">
          <strong>{getNextMove(entry)}</strong>
          <span>{entry.ownerType}</span>
          <div className="closeout-feed-actions">
            <button className={entry.closeout.id === selectedId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(entry.closeout.id)} type="button">
              {entry.closeout.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderWarrantyRow = (issue: CloseoutWarrantyIssueView, compact = false) => (
    <ProjectsWorkspaceFeedRow
      key={issue.issue.id}
      eyebrow={compact ? issue.issue.projectName : issue.issue.source}
      title={<span className="row-title"><span>{issue.issue.itemCovered}</span><Badge tone={issue.attentionTone}>{issue.issue.status}</Badge></span>}
      detail={compact ? getIssueDueLabel(issue) : issue.issue.note}
      meta={compact ? undefined : <><span>{issue.issue.projectName}</span><span>{issue.issue.owner}</span><span>{issue.issue.targetResolutionDate ?? 'No target set'}</span></>}
      side={
        <div className="closeout-feed-side">
          <strong>{getIssueDueLabel(issue)}</strong>
          <span>{issue.issue.owner}</span>
          <div className="closeout-feed-actions">
            <button className={issue.issue.projectId === selectedItem?.closeout.projectId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(`closeout-${issue.issue.projectId}`)} type="button">
              {issue.issue.projectId === selectedItem?.closeout.projectId ? 'Previewing' : 'Open'}
            </button>
          </div>
        </div>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Closeout / Warranty"
          subtitle={scopedProjectId && scopedProjectName ? `${scopedProjectName} scoped — turnover, signoff, billing, and warranty centered on one project.` : fieldModeActive ? 'Quick warranty callbacks, signoff confirmations, and punch closeout from the field.' : 'Turnover workspace for packet readiness, signoff, final billing, and warranty follow-through.'}
          meta={<><span className="shell-status-chip shell-status-chip-light">{getBuildProviderLabel(provider)}</span><span className="shell-status-chip shell-status-chip-light">{getBuildProviderDetail(provider)}</span>{fieldModeActive ? <span className="shell-status-chip shell-status-chip-light">field mode</span> : null}{scopedProjectId ? <span className="shell-status-chip shell-status-chip-light">Project scoped</span> : null}</>}
          actions={<><button className="button" onClick={() => { setActiveAction('stage-closeout'); setFocus('all'); setViewMode('queue') }} type="button">Stage Closeout</button><button className="button button-secondary" onClick={() => { setActiveAction('request-signoff'); setFocus('signoff-pending'); setViewMode('turnover') }} type="button">Request Signoff</button><button className="button button-secondary" onClick={() => { setActiveAction('prep-warranty-packet'); setFocus('owner-share') }} type="button">Prep Packet</button><button className="button button-secondary" onClick={() => { setActiveAction('log-warranty-issue'); setFocus('warranty-watch'); setViewMode('warranty') }} type="button">Log Warranty</button></>}
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              <div className="projects-mode-list">
                {viewModes.map((view) => (
                  <button key={view.id} className={view.id === viewMode ? 'projects-mode-button active' : 'projects-mode-button'} onClick={() => setViewMode(view.id)} type="button">
                    <span>{view.label}</span>
                    <Badge tone="neutral">{view.id === 'turnover' ? value.turnoverLane.length : view.id === 'warranty' ? value.warrantyLane.length : view.id === 'project' ? value.projectSnapshots.length : value.items.length}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {focusFilters.map((filter) => (
                  <button key={filter.id} className={filter.id === focus ? 'projects-mode-button active' : 'projects-mode-button'} onClick={() => setFocus(filter.id)} type="button">
                    <span>{filter.label}</span>
                    <Badge tone="neutral">{focusCounts[filter.id] ?? 0}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Projects</span>
              <div className="projects-mode-list">
                <button className={!scopedProjectId ? 'projects-mode-button active' : 'projects-mode-button'} onClick={() => setProjectScope(undefined)} type="button">
                  <span>All Projects</span>
                  <Badge tone="neutral">{value.projectSnapshots.length}</Badge>
                </button>
                {value.projectSnapshots.slice(0, 6).map((project) => (
                  <button key={project.projectId} className={scopedProjectId === project.projectId ? 'projects-mode-button active' : 'projects-mode-button'} onClick={() => setProjectScope(project.projectId)} type="button">
                    <span>{project.projectName}</span>
                    <Badge tone="neutral">{project.openPunchItems + project.openWarrantyIssues}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={viewMode === 'turnover' ? 'Turnover Lane' : viewMode === 'warranty' ? 'Warranty Watch' : viewMode === 'project' ? 'Project Coverage' : 'Active Workspace'}
            title={viewMode === 'turnover' ? 'Turnover Watch' : viewMode === 'warranty' ? 'Warranty Issue Lane' : viewMode === 'project' ? 'Project Turnover Coverage' : scopedProjectId ? 'Project Closeout Queue' : 'Closeout Queue'}
            subtitle={viewMode === 'turnover' ? 'Signoff, billing, inspection, punch, and packet pressure in one handoff lane.' : viewMode === 'warranty' ? 'Keep callbacks visible without turning Build into a generic service board.' : viewMode === 'project' ? 'Group closeout posture by job so handoff work stays naturally separated.' : scopedProjectId ? 'Turnover posture stays tied to one project here.' : 'Review live turnover packages with signoff, billing, packet, and warranty posture still attached.'}
            actions={<><div className="projects-search-shell"><span>Search</span><input aria-label="Search closeout packages" className="projects-search-input" onChange={(event) => setQuery(event.target.value)} placeholder="Search project, client, signoff, invoice, warranty item, or packet note" type="search" value={query} /></div><div className="projects-pane-toolbar-controls">{scopedProjectId ? <Link className="button button-secondary" to="/closeout">Clear Scope</Link> : null}<button className="button button-secondary" onClick={refresh} type="button">Refresh</button></div></>}
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep packet staging, signoff, and warranty follow-through inside the live turnover pane."
                actions={<button className="button button-secondary" onClick={() => setActiveAction(null)} type="button">Close Action</button>}
              >
                <div className="closeout-action-surface">
                  <Suspense fallback={<PageInlineState tone="info" title="Loading closeout action workspace" detail="The local action surface is loading the next turnover workflow." />}>
                    <CloseoutActionWorkspace actionId={activeAction} selectedItem={selectedItem} view={value} />
                  </Suspense>
                </div>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection
              title={viewMode === 'turnover' ? 'Turnover Lane' : viewMode === 'warranty' ? 'Warranty Watch' : viewMode === 'project' ? 'Project Coverage' : scopedProjectId ? 'Scoped Closeout Queue' : 'Active Closeout Queue'}
              subtitle={viewMode === 'turnover' ? 'Packages still needing signoff, inspection, punch cleanup, packet work, or final billing.' : viewMode === 'warranty' ? 'Issue rows stay tied to the project closeout package.' : viewMode === 'project' ? 'Use job grouping when the handoff story matters more than one package at a time.' : scopedProjectId ? 'This queue is narrowed to one project so handoff posture is easier to manage.' : 'Keep the finish-side queue project-linked so turnover does not collapse into a checklist wall.'}
              actions={selectedItem ? <><Link className="button button-secondary" to={projectPath}>Open Project</Link><Link className="button button-secondary" to={docsPath}>Review Docs</Link></> : undefined}
            >
              {loading ? (
                <PageInlineState tone="info" title="Refreshing closeout workspace" detail="Recalculating turnover readiness, packet posture, and warranty issue coverage." />
              ) : noResults ? (
                <div className="projects-empty-pane">
                  <PageInlineState tone="warning" title="No closeout rows match the current controls" detail="Adjust the search term, widen the focus lane, or clear the project scope to restore visible turnover packages." />
                  <div className="projects-inline-actions">
                    <button className="button" onClick={() => { setQuery(''); setFocus('all'); setViewMode('queue'); setProjectScope(undefined) }} type="button">Reset Closeout Filters</button>
                  </div>
                </div>
              ) : emptyState ? (
                <PageInlineState tone="neutral" title="No closeout records are staged yet" detail="Add local turnover records with invoice, signoff, warranty, waiver, photo, and inspection posture to bring this route to life." />
              ) : viewMode === 'turnover' ? (
                value.turnoverLane.length ? <ProjectsWorkspaceFeed>{value.turnoverLane.map((entry) => renderCloseoutRow(entry))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No turnover-watch packages" detail="The visible closeout scope is not currently carrying major handoff pressure." />
              ) : viewMode === 'warranty' ? (
                value.warrantyLane.length ? <ProjectsWorkspaceFeed>{value.warrantyLane.map((issue) => renderWarrantyRow(issue))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No open warranty-watch issues" detail="No unresolved warranty follow-through is visible in the current closeout scope." />
              ) : viewMode === 'project' ? (
                groupedProjects.length ? (
                  <div className="closeout-group-shell">
                    {groupedProjects.map((group) => (
                      <section className="closeout-group-section" key={group.projectId}>
                        <div className="closeout-group-section-head">
                          <div className="closeout-group-section-copy">
                            <strong>{group.projectName}</strong>
                            <p>{group.clientName} · {group.currentPhase}</p>
                          </div>
                          <div className="closeout-feed-actions">
                            <Link className="button button-secondary" to={`/closeout?project=${group.projectId}`}>Scope Queue</Link>
                            <Link className="button button-secondary" to={getProjectDetailPath(group.projectId, 'Closeout')}>Open Project</Link>
                          </div>
                        </div>
                        <div className="closeout-group-metrics closeout-metric-grid">
                          <div><span className="project-micro-label">Packages</span><strong>{group.entries.length}</strong></div>
                          <div><span className="project-micro-label">Signoff</span><strong>{group.signoffPending}</strong></div>
                          <div><span className="project-micro-label">Inspection</span><strong>{group.inspectionPending}</strong></div>
                          <div><span className="project-micro-label">Punch</span><strong>{group.punchOpen}</strong></div>
                          <div><span className="project-micro-label">Warranty</span><strong>{group.openWarrantyIssues}</strong></div>
                        </div>
                        <ProjectsWorkspaceFeed compact>{group.entries.map((entry) => renderCloseoutRow(entry, true))}</ProjectsWorkspaceFeed>
                      </section>
                    ))}
                  </div>
                ) : (
                  <PageInlineState tone="neutral" title="No project closeout coverage is visible" detail="Project-grouped turnover posture will appear here once visible closeout rows exist." />
                )
              ) : (
                <ProjectsWorkspaceFeed>{value.items.map((entry) => renderCloseoutRow(entry))}</ProjectsWorkspaceFeed>
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Turnover, Warranty, And Project Watch"
              subtitle="Keep the strongest support lanes visible without turning closeout review back into a card wall."
            >
              <div className="closeout-watch-grid">
                <div className="closeout-watch-column">
                  <span className="projects-mode-group-title">Turnover Watch</span>
                  {value.turnoverLane.length ? <ProjectsWorkspaceFeed compact>{value.turnoverLane.slice(0, 4).map((entry) => renderCloseoutRow(entry, true))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No turnover-watch rows" detail="The visible closeout set is not currently carrying significant handoff pressure." />}
                </div>
                <div className="closeout-watch-column">
                  <span className="projects-mode-group-title">Warranty Watch</span>
                  {value.warrantyLane.length ? <ProjectsWorkspaceFeed compact>{value.warrantyLane.slice(0, 4).map((issue) => renderWarrantyRow(issue, true))}</ProjectsWorkspaceFeed> : <PageInlineState tone="success" title="No warranty-watch rows" detail="The visible closeout scope is not currently carrying unresolved callback pressure." />}
                </div>
                <div className="closeout-watch-column">
                  <span className="projects-mode-group-title">{viewMode === 'project' ? 'Packet Ready' : 'Project Watch'}</span>
                  {value.projectSnapshots.length ? (
                    <ProjectsWorkspaceFeed compact>
                      {value.projectSnapshots.slice(0, 4).map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.projectId}
                          eyebrow={project.currentPhase}
                          title={<strong>{project.projectName}</strong>}
                          detail={`${project.clientName} · ${project.openPunchItems} open punch · ${project.openWarrantyIssues} open warranty`}
                          side={<PageTag tone={project.signoffPending || project.openWarrantyIssues || project.openPunchItems ? 'warning' : 'success'}>{project.signoffPending || project.openWarrantyIssues || project.openPunchItems ? 'watch' : 'steady'}</PageTag>}
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState tone="neutral" title="No project watch rows" detail="Project turnover snapshots will appear here once visible closeout rows exist." />
                  )}
                </div>
              </div>
            </ProjectsPanelSection>
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Selected Closeout Package" subtitle="Keep the active turnover package tied to billing, signoff, packet readiness, and next follow-through.">
              {selectedItem ? (
                <div className="closeout-selected-summary">
                  <div className="row-title">
                    <strong>{selectedItem.closeout.projectName}</strong>
                    <Badge tone={selectedItem.attentionTone}>{selectedItem.projectStatus}</Badge>
                    <PageTag tone={selectedItem.packetReady ? 'success' : 'warning'}>{getPacketLabel(selectedItem)}</PageTag>
                  </div>
                  <div className="closeout-metric-grid">
                    <div><span className="project-micro-label">Completion</span><strong>{selectedItem.percentComplete}%</strong></div>
                    <div><span className="project-micro-label">Final invoice</span><strong>{selectedItem.finalInvoiceReady ? 'Ready' : 'Watch'}</strong></div>
                    <div><span className="project-micro-label">Warranty items</span><strong>{selectedItem.activeWarrantyItems}</strong></div>
                    <div><span className="project-micro-label">Open issues</span><strong>{selectedItem.openWarrantyIssues}</strong></div>
                    <div><span className="project-micro-label">Permits</span><strong>{selectedItem.linkedPermits.length}</strong></div>
                    <div><span className="project-micro-label">Open punch</span><strong>{selectedItem.linkedPunchItems.filter((item) => item.status !== 'Closed').length}</strong></div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">{selectedItem.closeout.clientName} · {selectedItem.currentPhase} · {selectedItem.closeout.snapshot.finalInvoice} · {selectedItem.closeout.snapshot.signedCompletion}</p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={projectPath}>Open Project</Link>
                    <Link className="button button-secondary" to={invoicesPath}>Billing</Link>
                    <Link className="button button-secondary" to={docsPath}>Docs</Link>
                  </div>
                </div>
              ) : (
                <PageInlineState tone="neutral" title="No closeout package selected" detail="Pick a turnover row to restore its packet, billing, and warranty context." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Linked Records" subtitle="Final billing, packet files, permits, and punch carryover stay attached to the active package.">
              {selectedItem && (selectedItem.linkedDocuments.length || selectedItem.linkedInvoices.length || selectedItem.linkedPermits.length || selectedItem.linkedPunchItems.length) ? (
                <>
                  <ProjectsWorkspaceFeed compact>
                    {selectedItem.linkedDocuments.slice(0, 2).map((document) => (
                      <ProjectsWorkspaceFeedRow key={document.id} eyebrow={document.bucketKey} title={<span className="row-title"><span>{document.name}</span><PageTag tone={document.readiness === 'ready' ? 'success' : 'warning'}>{document.readiness}</PageTag></span>} detail={`${document.category} · ${document.sourceLabel}`} />
                    ))}
                    {selectedItem.linkedInvoices.slice(0, 2).map((invoice) => (
                      <ProjectsWorkspaceFeedRow key={invoice.id} eyebrow={invoice.invoiceNumber} title={<span className="row-title"><span>{invoice.title}</span><PageTag tone={invoice.status === 'paid' ? 'success' : invoice.status === 'draft' ? 'warning' : 'info'}>{invoice.status}</PageTag></span>} detail={invoice.note} />
                    ))}
                    {selectedItem.linkedPermits.slice(0, 1).map((permit) => (
                      <ProjectsWorkspaceFeedRow key={permit.id} eyebrow={permit.permitNumber} title={<span className="row-title"><span>{permit.permitType}</span><PageTag tone={permit.status === 'Approved' ? 'success' : 'warning'}>{permit.status}</PageTag></span>} detail={permit.issuedBy} />
                    ))}
                    {selectedItem.linkedPunchItems.filter((item) => item.status !== 'Closed').slice(0, 1).map((item) => (
                      <ProjectsWorkspaceFeedRow key={item.id} eyebrow={item.area} title={<span className="row-title"><span>{item.title}</span><PageTag tone="warning">{item.status}</PageTag></span>} detail={item.responsibleTrade} />
                    ))}
                  </ProjectsWorkspaceFeed>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={docsPath}>Project Docs</Link>
                    <Link className="button button-secondary" to={permitsPath}>Permits</Link>
                    <Link className="button button-secondary" to={punchPath}>Punch List</Link>
                  </div>
                </>
              ) : (
                <PageInlineState tone="neutral" title="No linked record rows were resolved" detail="Packet files, final billing, permits, and punch carryover will appear here as the active closeout package grows richer." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Checklist / Signoff Watch" subtitle="Keep the turnover checklist and explicit signoff posture visible inside the active package.">
              {selectedItem?.checklist.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.checklist.map((entry) => (
                    <ProjectsWorkspaceFeedRow key={entry.id} eyebrow={entry.status} title={<span className="row-title"><span>{entry.label}</span><PageTag tone={entry.status === 'ready' ? 'success' : entry.status === 'blocked' ? 'danger' : 'warning'}>{entry.status}</PageTag></span>} detail={entry.detail} />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState tone={selectedItem?.signoffPending ? 'warning' : 'neutral'} title={selectedItem?.signoffPending ? 'Signoff still needs explicit follow-through' : 'No checklist entries were resolved'} detail="Turnover checklist and approval posture will surface here as the closeout package gets richer local records." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Project Turnover Watch" subtitle="Keep the active job's handoff posture visible without leaving the queue.">
              {selectedProjectSnapshot ? (
                <div className="closeout-selected-summary">
                  <div className="closeout-metric-grid">
                    <div><span className="project-micro-label">Project</span><strong>{selectedProjectSnapshot.projectName}</strong></div>
                    <div><span className="project-micro-label">Packet</span><strong>{selectedProjectSnapshot.packetReady ? 'Ready' : 'Watch'}</strong></div>
                    <div><span className="project-micro-label">Owner share</span><strong>{selectedProjectSnapshot.ownerShareReady ? 'Ready' : 'Later'}</strong></div>
                    <div><span className="project-micro-label">Signoff</span><strong>{selectedProjectSnapshot.signoffPending ? 'Pending' : 'Clear'}</strong></div>
                    <div><span className="project-micro-label">Open punch</span><strong>{selectedProjectSnapshot.openPunchItems}</strong></div>
                    <div><span className="project-micro-label">Warranty</span><strong>{selectedProjectSnapshot.openWarrantyIssues}</strong></div>
                  </div>
                </div>
              ) : (
                <PageInlineState tone="neutral" title="No project turnover watch is loaded" detail="Apply a project scope or pick a closeout package to restore focused handoff posture." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Warranty Severity Breakdown" subtitle="See issue distribution by severity to prioritize callback scheduling.">
              {selectedItem && selectedItem.warrantyIssueViews.length ? (() => {
                const issues = selectedItem.warrantyIssueViews
                const bySeverity = { high: 0, medium: 0, low: 0 } as Record<string, number>
                const byStatus = { open: 0, 'in-progress': 0, resolved: 0, disputed: 0 } as Record<string, number>
                let overdueCount = 0
                issues.forEach((iv) => {
                  bySeverity[iv.issue.severity] = (bySeverity[iv.issue.severity] ?? 0) + 1
                  byStatus[iv.issue.status] = (byStatus[iv.issue.status] ?? 0) + 1
                  if (iv.overdue) overdueCount++
                })
                return (
                  <div className="closeout-selected-summary">
                    <div className="closeout-metric-grid">
                      <div><span className="project-micro-label">High</span><strong style={bySeverity.high ? { color: 'var(--color-danger)' } : undefined}>{bySeverity.high ?? 0}</strong></div>
                      <div><span className="project-micro-label">Medium</span><strong>{bySeverity.medium ?? 0}</strong></div>
                      <div><span className="project-micro-label">Low</span><strong>{bySeverity.low ?? 0}</strong></div>
                      <div><span className="project-micro-label">Overdue</span><strong style={overdueCount ? { color: 'var(--color-danger)' } : undefined}>{overdueCount}</strong></div>
                      <div><span className="project-micro-label">In progress</span><strong>{byStatus['in-progress'] ?? 0}</strong></div>
                    </div>
                    {overdueCount > 0 ? (
                      <PageInlineState tone="danger" title={`${overdueCount} overdue warranty issue${overdueCount === 1 ? '' : 's'}`} detail="Schedule callbacks or escalate to subcontractor warranty contacts before the issue ages further." />
                    ) : null}
                    <ProjectsWorkspaceFeed compact>
                      {issues.filter((iv) => iv.overdue || iv.issue.severity === 'high').slice(0, 3).map((iv) => (
                        <ProjectsWorkspaceFeedRow
                          key={iv.issue.id}
                          eyebrow={`${iv.issue.severity} · ${iv.issue.owner}`}
                          title={<span className="row-title"><span>{iv.issue.itemCovered}</span><Badge tone={iv.attentionTone}>{iv.issue.status}</Badge></span>}
                          detail={iv.overdue ? `${Math.abs(iv.dueInDays)} days overdue` : iv.dueInDays === 0 ? 'Due today' : `${iv.dueInDays} days remaining`}
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  </div>
                )
              })() : (
                <PageInlineState tone="neutral" title="No warranty issues on the active package" detail="Warranty severity breakdown will appear here when the selected closeout package has open warranty issue records." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Turnover Document Checklist" subtitle="Required closeout document categories with received vs missing status.">
              {selectedItem ? (() => {
                const requiredCategories = [
                  { key: 'as-built', label: 'As-Built Drawings', required: true },
                  { key: 'warranty', label: 'Warranty Letters', required: true },
                  { key: 'manuals', label: 'O&M Manuals', required: true },
                  { key: 'lien-waiver', label: 'Lien Waivers', required: true },
                  { key: 'final-inspection', label: 'Final Inspection Report', required: true },
                  { key: 'certificate', label: 'Certificate of Completion', required: true },
                  { key: 'attic-stock', label: 'Attic Stock / Spare Parts Log', required: false },
                  { key: 'training', label: 'Training Records', required: false },
                  { key: 'test-balance', label: 'Test & Balance Reports', required: false },
                  { key: 'commissioning', label: 'Commissioning Records', required: false },
                ]
                const docsByCategory = new Map<string, number>()
                selectedItem.linkedDocuments.forEach((d) => {
                  const key = d.bucketKey?.toLowerCase().replace(/\s+/g, '-') ?? d.category?.toLowerCase().replace(/\s+/g, '-') ?? 'other'
                  docsByCategory.set(key, (docsByCategory.get(key) ?? 0) + 1)
                })
                const receivedCount = requiredCategories.filter((c) => c.required && docsByCategory.has(c.key)).length
                const requiredCount = requiredCategories.filter((c) => c.required).length
                return (
                  <div className="closeout-selected-summary">
                    <div className="closeout-metric-grid">
                      <div><span className="project-micro-label">Required</span><strong>{requiredCount}</strong></div>
                      <div><span className="project-micro-label">Received</span><strong style={receivedCount < requiredCount ? { color: 'var(--color-warning)' } : { color: 'var(--color-success)' }}>{receivedCount}</strong></div>
                      <div><span className="project-micro-label">Missing</span><strong style={requiredCount - receivedCount > 0 ? { color: 'var(--color-danger)' } : undefined}>{requiredCount - receivedCount}</strong></div>
                      <div><span className="project-micro-label">Total docs</span><strong>{selectedItem.linkedDocuments.length}</strong></div>
                    </div>
                    <ProjectsWorkspaceFeed compact>
                      {requiredCategories.map((cat) => {
                        const count = docsByCategory.get(cat.key) ?? 0
                        const received = count > 0
                        return (
                          <ProjectsWorkspaceFeedRow
                            key={cat.key}
                            eyebrow={cat.required ? 'Required' : 'Optional'}
                            title={<span className="row-title"><span>{cat.label}</span><PageTag tone={received ? 'success' : cat.required ? 'danger' : 'neutral'}>{received ? `${count} received` : 'missing'}</PageTag></span>}
                            detail={received ? `${count} document${count === 1 ? '' : 's'} on file` : cat.required ? 'Follow up with responsible party' : 'Optional for this project type'}
                          />
                        )
                      })}
                    </ProjectsWorkspaceFeed>
                  </div>
                )
              })() : (
                <PageInlineState tone="neutral" title="No package selected for document review" detail="Pick a turnover row to see its required vs received closeout documents." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Final Inspection & Completion" subtitle="Inspection readiness and certificate of completion status for the active package.">
              {selectedItem ? (
                <div className="closeout-selected-summary">
                  <div className="closeout-metric-grid">
                    <div><span className="project-micro-label">Inspection</span><strong style={selectedItem.inspectionPending ? { color: 'var(--color-warning)' } : { color: 'var(--color-success)' }}>{selectedItem.inspectionPending ? 'Pending' : 'Cleared'}</strong></div>
                    <div><span className="project-micro-label">Punch items</span><strong style={selectedItem.punchOpen ? { color: 'var(--color-warning)' } : undefined}>{selectedItem.linkedPunchItems.filter((p) => p.status !== 'Closed').length} open</strong></div>
                    <div><span className="project-micro-label">Final invoice</span><strong>{selectedItem.finalInvoiceReady ? 'Ready' : 'Watch'}</strong></div>
                    <div><span className="project-micro-label">Signoff</span><strong style={selectedItem.signoffPending ? { color: 'var(--color-danger)' } : undefined}>{selectedItem.signoffPending ? 'Pending' : 'Clear'}</strong></div>
                  </div>
                  {(() => {
                    const blockers: string[] = []
                    if (selectedItem.inspectionPending) blockers.push('final inspection not cleared')
                    if (selectedItem.punchOpen) blockers.push(`${selectedItem.linkedPunchItems.filter((p) => p.status !== 'Closed').length} open punch items`)
                    if (!selectedItem.finalInvoiceReady) blockers.push('final invoice not ready')
                    if (selectedItem.signoffPending) blockers.push('owner signoff pending')
                    if (selectedItem.openWarrantyIssues > 0) blockers.push(`${selectedItem.openWarrantyIssues} open warranty issues`)
                    const certReady = blockers.length === 0
                    return (
                      <>
                        <div className="closeout-cert-status" style={{ padding: 'var(--space-3) 0', borderTop: '1px solid var(--color-border)' }}>
                          <div className="row-title">
                            <strong>Certificate of Completion</strong>
                            <Badge tone={certReady ? 'success' : 'warning'}>{certReady ? 'Ready to issue' : `${blockers.length} blocker${blockers.length === 1 ? '' : 's'}`}</Badge>
                          </div>
                          {!certReady ? (
                            <div style={{ marginTop: 'var(--space-2)' }}>
                              {blockers.map((b) => (
                                <PageInlineState key={b} tone="warning" title={b} detail="" />
                              ))}
                            </div>
                          ) : (
                            <PageInlineState tone="success" title="All completion prerequisites are met" detail="The closeout package is structurally ready for certificate issuance and owner handoff." />
                          )}
                        </div>
                        <div className="project-context-actions">
                          <button className="button button-secondary" onClick={() => setActiveAction('stage-closeout')} type="button">{certReady ? 'Issue Certificate' : 'Review Blockers'}</button>
                          <Link className="button button-secondary" to={punchPath}>Punch List</Link>
                          <Link className="button button-secondary" to={permitsPath}>Inspections</Link>
                        </div>
                      </>
                    )
                  })()}
                </div>
              ) : (
                <PageInlineState tone="neutral" title="No package selected" detail="Pick a closeout row to see inspection readiness and certificate of completion status." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Execution Posture" subtitle="What stays local versus what still waits on a Build backend.">
              <PageInlineState tone={value.summary.signoffPending || value.summary.invoiceWatch || value.summary.openWarrantyIssues ? 'warning' : 'info'} title={value.summary.signoffPending || value.summary.invoiceWatch || value.summary.openWarrantyIssues ? 'Turnover still needs explicit follow-through' : 'Local closeout routing is steady'} detail="This route keeps packet, signoff, final billing, and warranty work project-linked, but live signatures, owner-share delivery, remote uploads, and closeout writes remain intentionally blocked." />
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
