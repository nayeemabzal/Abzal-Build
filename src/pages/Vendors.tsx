import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import VendorActionWorkspace, {
  type VendorActionId,
} from '../components/vendors/VendorActionWorkspace'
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
import type { BuildVendorFocus } from '../lib/data/backendTypes'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { VendorWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { getProjectDetailPath, getVendorDetailPath } from '../utils/projectDetailRouting'
import { getComplianceTone, getPaymentTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const focusFilters = [
  { id: 'all', label: 'All Partners' },
  { id: 'compliance-watch', label: 'Compliance Watch' },
  { id: 'payment-watch', label: 'Payment Watch' },
  { id: 'scheduled-this-week', label: 'Scheduled This Week' },
  { id: 'preferred', label: 'Preferred' },
] as const

const kindFilters = [
  { id: 'all', label: 'All Kinds' },
  { id: 'subcontractor', label: 'Subcontractors' },
  { id: 'vendor', label: 'Suppliers' },
] as const

const workspaceViews = [
  { id: 'directory', label: 'Directory' },
  { id: 'trade', label: 'By Trade' },
  { id: 'project', label: 'By Project' },
  { id: 'signals', label: 'Signals' },
] as const

type VendorWorkspaceMode = (typeof workspaceViews)[number]['id']
type PartnerKindFilter = (typeof kindFilters)[number]['id']

function groupPartnersByTrade(items: VendorWorkspaceItem[]) {
  const groups = new Map<string, VendorWorkspaceItem[]>()

  items.forEach((item) => {
    groups.set(item.vendor.trade, [...(groups.get(item.vendor.trade) ?? []), item])
  })

  return [...groups.entries()].map(([label, partners]) => ({
    label,
    partners,
    scheduled: partners.reduce((total, item) => total + item.scheduledThisWeekCount, 0),
    watch: partners.filter((item) => item.atRisk).length,
  }))
}

function groupPartnersByProject(items: VendorWorkspaceItem[]) {
  const groups = new Map<string, { label: string; partners: VendorWorkspaceItem[]; scheduled: number; watch: number }>()

  items.forEach((item) => {
    item.linkedProjects.forEach((project) => {
      const current = groups.get(project.id) ?? {
        label: project.name,
        partners: [],
        scheduled: 0,
        watch: 0,
      }

      current.partners = [...current.partners, item]
      current.scheduled += item.assignments.filter((assignment) => assignment.projectId === project.id).length
      current.watch += item.atRisk ? 1 : 0
      groups.set(project.id, current)
    })
  })

  return [...groups.values()]
}

function getWorkspaceCopy(view: VendorWorkspaceMode, scopedProjectName: string | null) {
  if (view === 'trade') {
    return {
      title: 'Trade Coverage',
      subtitle: 'By trade for schedule and compliance.',
    }
  }

  if (view === 'project') {
    return {
      title: scopedProjectName ? `${scopedProjectName} Partner Coverage` : 'Project Coverage',
      subtitle: 'Assignments by project.',
    }
  }

  if (view === 'signals') {
    return {
      title: 'Partner Signals',
      subtitle: 'Movement, changes, payout watch.',
    }
  }

  return {
    title: 'Partner Directory',
    subtitle: 'Suppliers and subs tied to assignments.',
  }
}

function renderPartnerButton(
  item: VendorWorkspaceItem,
  selectedId: string | null,
  setSelectedId: (id: string) => void,
) {
  return (
    <button
      className={`vendors-partner-row${
        item.vendor.id === selectedId ? ' vendors-partner-row-active' : ''
      }`}
      key={item.vendor.id}
      onClick={() => setSelectedId(item.vendor.id)}
      type="button"
    >
      <div className="vendors-partner-row-main">
        <div className="row-title">
          <strong>{item.vendor.company}</strong>
          <Badge tone={item.vendor.vendorKind === 'subcontractor' ? 'info' : 'neutral'}>
            {item.vendor.vendorKind}
          </Badge>
          <PageTag tone={getComplianceTone(item.vendor.complianceStatus)}>
            {item.vendor.complianceStatus}
          </PageTag>
          <PageTag tone={getPaymentTone(item.vendor.paymentWatchStatus)}>
            {item.vendor.paymentWatchStatus}
          </PageTag>
          {item.vendor.preferredPartner ? <PageTag tone="success">preferred</PageTag> : null}
        </div>
        <div className="vendors-partner-context">
          <span>{item.vendor.trade}</span>
          <span>{item.vendor.contact}</span>
          <span>{item.vendor.phone}</span>
          <span>{item.vendor.email}</span>
        </div>
        <p className="helper-text">{item.vendor.lastActivityDetail}</p>
        <div className="page-pill-row">
          {item.linkedProjects.map((project) => (
            <span className="chip chip-static" key={`${item.vendor.id}-${project.id}`}>
              {project.name}
            </span>
          ))}
        </div>
      </div>
      <div className="vendors-partner-row-side">
        <strong>{formatCurrency(item.vendor.currentBalance)}</strong>
        <span>{item.scheduledThisWeekCount} this week</span>
        <span>{item.openCoordinationCount} coordination</span>
        <span>{item.vendor.packetReady ? 'packet ready' : 'packet pending'}</span>
      </div>
    </button>
  )
}

export default function Vendors() {
  const [searchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildVendorFocus>('all')
  const [partnerKind, setPartnerKind] = useState<PartnerKindFilter>('all')
  const [workspaceView, setWorkspaceView] = useState<VendorWorkspaceMode>('directory')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<VendorActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const scopedProjectId = searchParams.get('project') ?? undefined

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.vendors.getVendorWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        partnerKind,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, partnerKind, scopedProjectId],
  )

  useEffect(() => {
    if (!value?.partners.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !value.partners.some((item) => item.vendor.id === selectedId)) {
      setSelectedId(value.partners[0].vendor.id)
    }
  }, [selectedId, value])

  const groupedByTrade = useMemo(() => (value ? groupPartnersByTrade(value.partners) : []), [value])
  const groupedByProject = useMemo(() => (value ? groupPartnersByProject(value.partners) : []), [value])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading vendor workspace" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Vendor data is not available in the current provider mode"
          detail={
            error ??
            'Vendor workspace could not be prepared in the current provider mode.'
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

  const selectedPartner = value.partners.find((item) => item.vendor.id === selectedId) ?? value.partners[0] ?? null
  const noResults =
    !loading &&
    value.partners.length === 0 &&
    Boolean(deferredQuery.trim() || focus !== 'all' || partnerKind !== 'all')
  const emptyState =
    !loading &&
    value.partners.length === 0 &&
    !deferredQuery.trim() &&
    focus === 'all' &&
    partnerKind === 'all'
  const scopedProjectName =
    value.projectCoverage.find((project) => project.projectId === scopedProjectId)?.projectName ??
    selectedPartner?.linkedProjects.find((project) => project.id === scopedProjectId)?.name ??
    null
  const statusItems: ProjectsStatusItem[] = [
    { id: 'total', label: 'Total Partners', value: String(value.summary.totalPartners), detail: 'visible rows', tone: 'info' },
    { id: 'active', label: 'Active This Week', value: String(value.summary.activeThisWeek), detail: 'site active', tone: value.summary.activeThisWeek ? 'warning' : 'success' },
    { id: 'compliance', label: 'Compliance Watch', value: String(value.summary.complianceWatch), detail: 'packet issues', tone: value.summary.complianceWatch ? 'warning' : 'success' },
    { id: 'payment', label: 'Payment Watch', value: String(value.summary.paymentWatch), detail: 'payout watch', tone: value.summary.paymentWatch ? 'danger' : 'success' },
    { id: 'projects', label: 'Projects Covered', value: String(value.summary.activeProjects), detail: 'jobs active', tone: 'neutral' },
  ]
  const workspaceCopy = getWorkspaceCopy(workspaceView, scopedProjectName)

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Vendors / Subs"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} partners and schedule.`
              : 'Trade partners, packets, payouts.'
          }
          meta={
            <>
              <PageTag tone="neutral">{getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
              {scopedProjectName ? <PageTag tone="info">{scopedProjectName}</PageTag> : null}
            </>
          }
          actions={
            <div className="button-row">
              <button className="button" onClick={() => setActiveAction('schedule-trade')} type="button">
                Schedule Trade
              </button>
              <button className="button button-secondary" onClick={() => setActiveAction('request-compliance')} type="button">
                Request COI
              </button>
              <button className="button button-secondary" onClick={() => setActiveAction('review-payment')} type="button">
                Review Payouts
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Workspace" subtitle="Switch lane.">
              <div className="projects-mode-list">
                {workspaceViews.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === workspaceView ? ' active' : ''}`}
                    onClick={() => setWorkspaceView(entry.id)}
                    type="button"
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Focus" subtitle="Filter by posture.">
              <div className="projects-mode-list">
                {focusFilters.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === focus ? ' active' : ''}`}
                    onClick={() => setFocus(entry.id)}
                    type="button"
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Kind" subtitle="Suppliers or subs.">
              <div className="projects-mode-list">
                {kindFilters.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === partnerKind ? ' active' : ''}`}
                    onClick={() => setPartnerKind(entry.id)}
                    type="button"
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Jumps" subtitle="Finance, projects.">
              <div className="projects-inline-actions">
                {scopedProjectId ? (
                  <>
                    <Link className="button button-secondary" to={getProjectDetailPath(scopedProjectId, 'Team / Vendors')}>
                      Back To Project
                    </Link>
                    <Link className="button button-secondary" to="/vendors">
                      All Projects
                    </Link>
                  </>
                ) : (
                  <Link className="button button-secondary" to="/projects">
                    Project Queue
                  </Link>
                )}
                <Link className="button button-secondary" to="/finance">
                  Finance
                </Link>
                <button className="button button-secondary" type="button" onClick={refresh}>
                  Refresh
                </button>
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Partner Workspace"
            title={workspaceCopy.title}
            subtitle={workspaceCopy.subtitle}
            actions={
              <div className="button-row">
                {selectedPartner ? (
                  <Link
                    className="button button-secondary"
                    to={getVendorDetailPath(selectedPartner.vendor.id, scopedProjectId ?? selectedPartner.linkedProjects[0]?.id)}
                  >
                    Open Vendor
                  </Link>
                ) : null}
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search partners</span>
                <input
                  aria-label="Search vendors and subs"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search partner, trade, project, assignment, compliance note, or payment posture"
                  type="search"
                />
              </label>
            </div>

            {loading ? (
              <PageInlineState
                tone="info"
                title="Refreshing partner workspace"
                detail="Recalculating partner data."
              />
            ) : null}

            {activeAction ? (
              <ProjectsPanelSection title="Action Workspace" subtitle="Intake, compliance, schedule.">
                <VendorActionWorkspace actionId={activeAction} selectedPartner={selectedPartner} view={value} />
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection title="No partners match the current controls" subtitle="Adjust filters.">
                <PageStatePanel
                  kind="no-results"
                  eyebrow="No Results"
                  title="The current partner controls returned no rows"
                  detail="Reset the search or widen the partner filters to bring the workspace back into view."
                />
              </ProjectsPanelSection>
            ) : null}

            {emptyState ? (
              <ProjectsPanelSection title="No partner records are staged yet" subtitle="No vendor records in view.">
                <PageStatePanel
                  kind="empty"
                  eyebrow="Empty State"
                  title="Partner records have not been staged"
                  detail="Add local supplier, subcontractor, assignment, and compliance draft rows to bring this workspace into view."
                />
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'directory' ? (
              <ProjectsPanelSection title="Partner Directory" subtitle="Suppliers and subs.">
                <div className="stack">{value.partners.map((item) => renderPartnerButton(item, selectedId, setSelectedId))}</div>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'trade' ? (
              <ProjectsPanelSection title="Trade Coverage" subtitle="By trade, coverage gaps.">
                <div className="vendors-group-grid">
                  {groupedByTrade.map((group) => (
                    <section className="projects-board-card" key={group.label}>
                      <div className="projects-board-card-header">
                        <span className="projects-board-card-eyebrow">{group.label}</span>
                        <strong>{group.partners.length} partners</strong>
                      </div>
                      <p className="helper-text">{group.scheduled} scheduled · {group.watch} watch</p>
                      <div className="stack">{group.partners.map((item) => renderPartnerButton(item, selectedId, setSelectedId))}</div>
                    </section>
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'project' ? (
              <ProjectsPanelSection title="Project Coverage" subtitle="By project.">
                <div className="vendors-group-grid">
                  {groupedByProject.map((group) => (
                    <section className="projects-board-card" key={group.label}>
                      <div className="projects-board-card-header">
                        <span className="projects-board-card-eyebrow">{group.label}</span>
                        <strong>{group.partners.length} partners</strong>
                      </div>
                      <p className="helper-text">{group.scheduled} assignments · {group.watch} watch</p>
                      <div className="stack">{group.partners.map((item) => renderPartnerButton(item, selectedId, setSelectedId))}</div>
                    </section>
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'signals' ? (
              <>
                <ProjectsPanelSection title="Recent Signals" subtitle="Movement and packet changes.">
                  <ProjectsWorkspaceFeed>
                    {value.recentSignals.map((signal) => (
                      <ProjectsWorkspaceFeedRow
                        key={signal.id}
                        eyebrow={signal.moduleLabel}
                        title={signal.title}
                        detail={signal.detail}
                        meta={<span>{formatCompactDate(signal.date)}</span>}
                        side={<Badge tone={signal.tone}>{signal.tone}</Badge>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Project Coverage Watch" subtitle="Project partner pressure.">
                  <ProjectsWorkspaceFeed>
                    {value.projectCoverage.map((project) => (
                      <ProjectsWorkspaceFeedRow
                        key={project.projectId}
                        to={getProjectDetailPath(project.projectId, 'Team / Vendors')}
                        eyebrow={project.projectStatus}
                        title={project.projectName}
                        detail={`${project.partnerCount} partners · ${project.scheduledThisWeekCount} scheduled`}
                        meta={
                          <>
                            <span>{project.complianceWatchCount} compliance watch</span>
                            <span>{project.paymentWatchCount} payment watch</span>
                          </>
                        }
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            {selectedPartner ? (
              <ProjectsPanelSection title={selectedPartner.vendor.company} subtitle="Partner detail and posture.">
                <div className="stack">
                  <div className="row-title">
                    <strong>{selectedPartner.vendor.company}</strong>
                    <Badge tone={selectedPartner.vendor.vendorKind === 'subcontractor' ? 'info' : 'neutral'}>
                      {selectedPartner.vendor.vendorKind}
                    </Badge>
                    <PageTag tone={getComplianceTone(selectedPartner.vendor.complianceStatus)}>
                      {selectedPartner.vendor.complianceStatus}
                    </PageTag>
                  </div>
                  <p className="helper-text">{selectedPartner.vendor.lastActivityDetail}</p>
                  <div className="detail-item"><span>Trade</span><strong>{selectedPartner.vendor.trade}</strong></div>
                  <div className="detail-item"><span>Balance</span><strong>{formatCurrency(selectedPartner.vendor.currentBalance)}</strong></div>
                  <div className="detail-item"><span>Assignments</span><strong>{selectedPartner.assignments.length}</strong></div>
                  <div className="detail-item"><span>Packet</span><strong>{selectedPartner.vendor.packetReady ? 'Ready' : 'Pending'}</strong></div>
                </div>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection title="Assignments" subtitle="Site visits, deliveries.">
              <ProjectsWorkspaceFeed compact>
                {(selectedPartner?.assignments ?? []).slice(0, 5).map((assignment) => (
                  <ProjectsWorkspaceFeedRow
                    key={assignment.id}
                    eyebrow={assignment.projectName}
                    title={assignment.phase}
                    detail={`${assignment.linkedRecordType} · ${assignment.linkedRecordLabel}`}
                    meta={
                      <>
                        <span>{formatCompactDate(assignment.scheduledDate)}</span>
                        <span>{assignment.window}</span>
                      </>
                    }
                    side={<PageTag tone={assignment.status === 'needs-confirmation' ? 'warning' : assignment.status === 'onsite' ? 'info' : 'success'}>{assignment.status}</PageTag>}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Compliance / Agreements" subtitle="Packet posture for COIs, waivers, and trade docs.">
              <ProjectsWorkspaceFeed compact>
                {(selectedPartner?.documents ?? []).slice(0, 5).map((document) => (
                  <ProjectsWorkspaceFeedRow
                    key={document.id}
                    title={document.label}
                    detail={`${document.category} · ${document.bucketKey}`}
                    meta={
                      <>
                        <span>{document.linkedProjectName ?? 'workspace packet'}</span>
                        <span>{document.expiresOn ? formatCompactDate(document.expiresOn) : 'no expiry'}</span>
                      </>
                    }
                    side={<PageTag tone={getComplianceTone(document.status)}>{document.status}</PageTag>}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Insurance & Expiration Watch" subtitle="COI and license expiration tracking for the selected partner.">
              {selectedPartner ? (() => {
                const docs = selectedPartner.documents
                const coiDocs = docs.filter((d) => d.category === 'coi')
                const licenseDocs = docs.filter((d) => d.category === 'license')
                const expiringDocs = docs.filter((d) => d.status === 'expiring-soon')
                const missingDocs = docs.filter((d) => d.status === 'missing')
                const requiredCategories: Array<{ key: string; label: string }> = [
                  { key: 'coi', label: 'Certificate of Insurance' },
                  { key: 'license', label: 'Trade License' },
                  { key: 'w9', label: 'W-9' },
                  { key: 'safety', label: 'Safety Certification' },
                  { key: 'waiver', label: 'Lien Waiver' },
                ]
                return (
                  <div className="stack">
                    <div className="detail-item"><span>COIs on file</span><strong style={coiDocs.length === 0 ? { color: 'var(--color-danger)' } : undefined}>{coiDocs.length}</strong></div>
                    <div className="detail-item"><span>Licenses</span><strong>{licenseDocs.length}</strong></div>
                    <div className="detail-item"><span>Expiring soon</span><strong style={expiringDocs.length ? { color: 'var(--color-warning)' } : undefined}>{expiringDocs.length}</strong></div>
                    <div className="detail-item"><span>Missing</span><strong style={missingDocs.length ? { color: 'var(--color-danger)' } : undefined}>{missingDocs.length}</strong></div>
                    {expiringDocs.length > 0 ? (
                      <ProjectsWorkspaceFeed compact>
                        {expiringDocs.map((d) => (
                          <ProjectsWorkspaceFeedRow
                            key={d.id}
                            eyebrow={d.category.toUpperCase()}
                            title={<span className="row-title"><span>{d.label}</span><PageTag tone="warning">expiring</PageTag></span>}
                            detail={d.expiresOn ? `Expires ${formatCompactDate(d.expiresOn)}` : 'Expiration date not set'}
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    ) : null}
                    <ProjectsWorkspaceFeed compact>
                      {requiredCategories.map((cat) => {
                        const found = docs.filter((d) => d.category === cat.key)
                        const hasValid = found.some((d) => d.status === 'current' || d.status === 'ready')
                        return (
                          <ProjectsWorkspaceFeedRow
                            key={cat.key}
                            title={<span className="row-title"><span>{cat.label}</span><PageTag tone={hasValid ? 'success' : found.length ? 'warning' : 'danger'}>{hasValid ? 'current' : found.length ? found[0].status : 'missing'}</PageTag></span>}
                            detail={found.length ? `${found.length} on file` : 'Not yet received'}
                          />
                        )
                      })}
                    </ProjectsWorkspaceFeed>
                  </div>
                )
              })() : (
                <PageInlineState tone="neutral" title="No partner selected" detail="Select a partner to see insurance and expiration tracking." />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Compliance Matrix" subtitle="Cross-partner compliance posture across visible vendors.">
              {(() => {
                const complianceWatch = value.partners.filter((p) => p.vendor.complianceStatus !== 'current')
                const paymentWatch = value.partners.filter((p) => p.vendor.paymentWatchStatus !== 'clear')
                const packetPending = value.partners.filter((p) => !p.vendor.packetReady)
                const atRiskPartners = value.partners.filter((p) => p.atRisk)
                return (
                  <div className="stack">
                    <div className="detail-item"><span>Compliance watch</span><strong style={complianceWatch.length ? { color: 'var(--color-warning)' } : { color: 'var(--color-success)' }}>{complianceWatch.length} of {value.partners.length}</strong></div>
                    <div className="detail-item"><span>Payment watch</span><strong style={paymentWatch.length ? { color: 'var(--color-danger)' } : { color: 'var(--color-success)' }}>{paymentWatch.length}</strong></div>
                    <div className="detail-item"><span>Packet pending</span><strong style={packetPending.length ? { color: 'var(--color-warning)' } : undefined}>{packetPending.length}</strong></div>
                    <div className="detail-item"><span>At risk</span><strong style={atRiskPartners.length ? { color: 'var(--color-danger)' } : undefined}>{atRiskPartners.length}</strong></div>
                    {atRiskPartners.length ? (
                      <>
                        <span className="projects-mode-group-title">At-Risk Partners</span>
                        <ProjectsWorkspaceFeed compact>
                          {atRiskPartners.slice(0, 4).map((p) => (
                            <ProjectsWorkspaceFeedRow
                              key={`risk-${p.vendor.id}`}
                              eyebrow={p.vendor.trade}
                              title={<span className="row-title"><span>{p.vendor.company}</span><PageTag tone="danger">{p.vendor.complianceStatus}</PageTag><PageTag tone={getPaymentTone(p.vendor.paymentWatchStatus)}>{p.vendor.paymentWatchStatus}</PageTag></span>}
                              detail={`${p.vendor.currentBalance > 0 ? formatCurrency(p.vendor.currentBalance) + ' balance · ' : ''}${p.linkedProjects.length} project${p.linkedProjects.length === 1 ? '' : 's'}`}
                              side={<button className={p.vendor.id === selectedId ? 'button' : 'button button-secondary'} onClick={() => setSelectedId(p.vendor.id)} type="button">Select</button>}
                            />
                          ))}
                        </ProjectsWorkspaceFeed>
                      </>
                    ) : (
                      <PageInlineState tone="success" title="No partners at risk" detail="All visible partners are current on compliance and payment posture." />
                    )}
                  </div>
                )
              })()}
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
