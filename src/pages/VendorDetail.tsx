import React, { useMemo, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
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
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageShell,
  PageStatePanel,
  PageTag,
} from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency, formatLongDate } from '../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
  getVendorDetailPath,
} from '../utils/projectDetailRouting'
import { getComplianceTone, getPaymentTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

function getDocumentTone(status: string) {
  if (status === 'missing') return 'danger' as const
  if (status === 'expiring-soon') return 'warning' as const
  return 'success' as const
}

function getAssignmentTone(status: string) {
  if (status === 'needs-confirmation') return 'warning' as const
  if (status === 'onsite') return 'info' as const
  if (status === 'complete') return 'success' as const
  return 'neutral' as const
}

const views = [
  { id: 'overview', label: 'Overview' },
  { id: 'projects', label: 'Projects' },
  { id: 'compliance', label: 'Compliance' },
  { id: 'signals', label: 'Signals' },
] as const

type VendorDetailViewId = (typeof views)[number]['id']

export default function VendorDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const [activeAction, setActiveAction] = useState<VendorActionId | null>(null)
  const [viewId, setViewId] = useState<VendorDetailViewId>('overview')
  const scopedProjectId = searchParams.get('project') ?? undefined

  const { value, loading, error, refresh } = useBuildView(
    async (buildProvider) => {
      if (!id) {
        return null
      }

      return buildProvider.services.vendors.getVendorWorkspace({
        vendorId: id,
        projectId: scopedProjectId,
      })
    },
    [id, scopedProjectId],
  )

  if (!id) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Route State"
          title="Vendor workspace could not open"
          detail="A vendor id is required before the partner workspace can load."
          actions={
            <PageActionBar compact>
              <Link className="button" to="/vendors">
                Back To Vendors
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading vendor details" />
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
            'The vendor service could not return a local partner workspace. Keep Build in mock mode until a dedicated backend exists.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to="/vendors">
                Back To Vendors
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const selectedPartner = value.partners[0] ?? null

  if (!selectedPartner) {
    return (
      <PageShell>
        <PageStatePanel
          kind="no-results"
          eyebrow="Vendor Workspace"
          title="This vendor is not visible in the current scope"
          detail="The selected vendor may not be staged locally yet, or the current project scope is filtering it out."
          actions={
            <PageActionBar compact>
              <Link className="button" to="/vendors">
                Vendor Directory
              </Link>
              {scopedProjectId ? (
                <Link
                  className="button button-secondary"
                  to={getProjectDetailPath(scopedProjectId, 'Team / Vendors')}
                >
                  Back To Project
                </Link>
              ) : null}
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const vendor = selectedPartner.vendor
  const scopedProject =
    selectedPartner.linkedProjects.find((project) => project.id === scopedProjectId) ?? null
  const financeRoute = getProjectScopedModulePath(
    '/finance',
    scopedProjectId ?? selectedPartner.linkedProjects[0]?.id,
  )
  const documentsRoute = getProjectScopedModulePath(
    '/documents',
    scopedProjectId ?? selectedPartner.linkedProjects[0]?.id,
  )
  const relatedSignals = value.recentSignals.slice(0, 6)
  const vendorProjectCoverage = useMemo(
    () =>
      value.projectCoverage.filter((project) =>
        selectedPartner.linkedProjects.some((linkedProject) => linkedProject.id === project.projectId),
      ),
    [selectedPartner.linkedProjects, value.projectCoverage],
  )

  const statusItems: ProjectsStatusItem[] = [
    { id: 'linked-projects', label: 'Linked Projects', value: String(selectedPartner.linkedProjects.length), detail: 'Projects currently tied to this partner record', tone: 'info' },
    { id: 'assignments', label: 'Assignments', value: String(selectedPartner.assignments.length), detail: 'Scheduled or staged coordination rows', tone: 'neutral' },
    { id: 'this-week', label: 'This Week', value: String(selectedPartner.scheduledThisWeekCount), detail: 'Assignment windows still touching this week', tone: 'warning' },
    { id: 'coordination-watch', label: 'Coordination Watch', value: String(selectedPartner.openCoordinationCount), detail: 'Open coordination rows still needing a next move', tone: selectedPartner.openCoordinationCount > 0 ? 'warning' : 'success' },
    { id: 'permit-touch', label: 'Permit Touch', value: String(selectedPartner.permitTouchCount), detail: 'Permit or inspection-related vendor touch points', tone: 'info' },
    { id: 'punch-watch', label: 'Punch Watch', value: String(selectedPartner.punchWatchCount), detail: 'Punch or closeout rows still tied to this partner', tone: selectedPartner.punchWatchCount > 0 ? 'warning' : 'success' },
    { id: 'open-balance', label: 'Open Balance', value: formatCurrency(vendor.currentBalance), detail: 'Open balance still tied to this partner', tone: vendor.currentBalance > 0 ? 'warning' : 'success' },
    { id: 'packet-ready', label: 'Packet Ready', value: vendor.packetReady ? 'Ready' : 'Pending', detail: 'Current packet posture for a clean handoff', tone: vendor.packetReady ? 'success' : 'warning' },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title={vendor.company}
          subtitle={
            scopedProject
              ? `${scopedProject.name} is scoped here, so trade assignments, packet posture, and payout watch stay centered on one job while the broader vendor record still remains visible.`
              : `${vendor.trade} partner workspace for assignments, packet posture, payment watch, and project continuity without forcing everything through the vendor directory.`
          }
          meta={
            <>
              <PageTag tone={vendor.vendorKind === 'subcontractor' ? 'info' : 'neutral'}>
                {vendor.vendorKind}
              </PageTag>
              <PageTag tone={getComplianceTone(vendor.complianceStatus)}>
                {vendor.complianceStatus}
              </PageTag>
              <PageTag tone={getPaymentTone(vendor.paymentWatchStatus)}>
                {vendor.paymentWatchStatus}
              </PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <Link className="button" to={getVendorDetailPath(vendor.id)}>
                Vendor Directory
              </Link>
              {scopedProjectId ? (
                <Link
                  className="button button-secondary"
                  to={getProjectDetailPath(scopedProjectId, 'Team / Vendors')}
                >
                  Back To Project
                </Link>
              ) : (
                <Link className="button button-secondary" to="/vendors">
                  Back To Vendors
                </Link>
              )}
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('request-compliance')}
              >
                Request COI
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('review-payment')}
              >
                Review Payouts
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="View" subtitle="Switch between vendor views.">
              <div className="projects-mode-list">
                {views.map((view) => (
                  <button
                    key={view.id}
                    className={`projects-mode-button${view.id === viewId ? ' active' : ''}`}
                    onClick={() => setViewId(view.id)}
                    type="button"
                  >
                    {view.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Actions" subtitle="Partner workflow shortcuts.">
              <div className="projects-inline-actions">
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setActiveAction('schedule-trade')}
                >
                  Schedule Trade
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setActiveAction('request-compliance')}
                >
                  Request COI
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setActiveAction('review-payment')}
                >
                  Review Payouts
                </button>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Navigation" subtitle="Jump to related views.">
              <div className="projects-inline-actions">
                <Link className="button button-secondary" to="/vendors">
                  All Vendors
                </Link>
                <Link className="button button-secondary" to={financeRoute}>
                  Finance
                </Link>
                <Link className="button button-secondary" to={documentsRoute}>
                  Documents
                </Link>
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Partner Workspace"
            title={vendor.company}
            subtitle={vendor.trade}
            actions={
              activeAction ? (
                <PageActionBar compact>
                  <button
                    className="button button-secondary"
                    onClick={() => setActiveAction(null)}
                    type="button"
                  >
                    Close Workspace
                  </button>
                </PageActionBar>
              ) : undefined
            }
          >
            {activeAction ? (
              <ProjectsPanelSection title="Action Workspace" subtitle="Local-only partner intake, compliance, schedule, and payout staging.">
                <VendorActionWorkspace
                  actionId={activeAction}
                  selectedPartner={selectedPartner}
                  view={value}
                />
              </ProjectsPanelSection>
            ) : null}

            {viewId === 'overview' ? (
              <>
                <ProjectsPanelSection title="Active Assignments" subtitle="Scheduled visits, deliveries, and coordination rows that still need attention.">
                  <ProjectsWorkspaceFeed>
                    {selectedPartner.assignments.length ? (
                      selectedPartner.assignments.slice(0, 5).map((assignment) => (
                        <ProjectsWorkspaceFeedRow
                          key={assignment.id}
                          to={getProjectDetailPath(assignment.projectId, 'Team / Vendors')}
                          eyebrow={assignment.projectName}
                          title={assignment.phase}
                          detail={`${assignment.linkedRecordType} · ${assignment.linkedRecordLabel}`}
                          meta={
                            <>
                              <span>{formatCompactDate(assignment.scheduledDate)}</span>
                              <span>{assignment.window}</span>
                            </>
                          }
                          side={<PageTag tone={getAssignmentTone(assignment.status)}>{assignment.status}</PageTag>}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No assignment rows are staged"
                        detail="The selected partner does not have any local assignment drafts yet."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Linked Projects" subtitle="Projects currently relying on this trade partner or supplier record.">
                  <ProjectsWorkspaceFeed>
                    {selectedPartner.linkedProjects.length ? (
                      selectedPartner.linkedProjects.slice(0, 5).map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.id}
                          to={getProjectDetailPath(project.id, 'Team / Vendors')}
                          eyebrow={project.projectTypeDetail}
                          title={project.name}
                          detail={`${project.clientName} · ${project.currentPhase} · ${project.siteLead}`}
                          meta={
                            <>
                              <span>{formatCurrency(project.finance.contractValue)}</span>
                              <span>{project.percentComplete}% complete</span>
                            </>
                          }
                          side={
                            <>
                              <Badge tone="info">{project.status}</Badge>
                              <PageTag tone="neutral">{project.financialMode}</PageTag>
                            </>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No linked projects are staged"
                        detail="This vendor record is not currently tied to any local project rows."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Recent Signals" subtitle="Recent partner-related coordination, compliance, and payout watch rows.">
                  <ProjectsWorkspaceFeed>
                    {relatedSignals.length ? (
                      relatedSignals.map((signal) => (
                        <ProjectsWorkspaceFeedRow
                          key={signal.id}
                          eyebrow={signal.moduleLabel}
                          title={signal.title}
                          detail={signal.detail}
                          meta={<span>{formatCompactDate(signal.date)}</span>}
                          side={<Badge tone={signal.tone}>{signal.tone}</Badge>}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No vendor signals are staged"
                        detail="Partner activity and compliance changes will surface here as the local model grows."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}

            {viewId === 'projects' ? (
              <>
                <ProjectsPanelSection title="Linked Projects" subtitle="Projects currently relying on this trade partner or supplier record.">
                  <ProjectsWorkspaceFeed>
                    {selectedPartner.linkedProjects.length ? (
                      selectedPartner.linkedProjects.map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.id}
                          to={getProjectDetailPath(project.id, 'Team / Vendors')}
                          eyebrow={project.projectTypeDetail}
                          title={project.name}
                          detail={`${project.clientName} · ${project.currentPhase} · ${project.siteLead}`}
                          meta={
                            <>
                              <span>{formatCurrency(project.finance.contractValue)}</span>
                              <span>{project.percentComplete}% complete</span>
                              <span>{project.nextMilestone}</span>
                            </>
                          }
                          side={
                            <>
                              <Badge tone="info">{project.status}</Badge>
                              <PageTag tone="neutral">{project.financialMode}</PageTag>
                            </>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No linked projects are staged"
                        detail="This vendor record is not currently tied to any local project rows."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Active Assignments" subtitle="Scheduled visits, deliveries, and coordination rows that still need attention.">
                  <ProjectsWorkspaceFeed>
                    {selectedPartner.assignments.length ? (
                      selectedPartner.assignments.map((assignment) => (
                        <ProjectsWorkspaceFeedRow
                          key={assignment.id}
                          to={getProjectDetailPath(assignment.projectId, 'Team / Vendors')}
                          eyebrow={assignment.projectName}
                          title={assignment.phase}
                          detail={`${assignment.linkedRecordType} · ${assignment.linkedRecordLabel}`}
                          meta={
                            <>
                              <span>{formatCompactDate(assignment.scheduledDate)}</span>
                              <span>{assignment.window}</span>
                              <span>{assignment.coordinationOwner}</span>
                            </>
                          }
                          side={<PageTag tone={getAssignmentTone(assignment.status)}>{assignment.status}</PageTag>}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No assignment rows are staged"
                        detail="The selected partner does not have any local assignment drafts yet."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}

            {viewId === 'compliance' ? (
              <ProjectsPanelSection title="Partner Packet" subtitle="Document rows tied to the selected partner record across workspace and project scopes.">
                <ProjectsWorkspaceFeed>
                  {selectedPartner.documents.length ? (
                    selectedPartner.documents.map((document) => (
                      <ProjectsWorkspaceFeedRow
                        key={document.id}
                        to={
                          document.linkedProjectId
                            ? getProjectScopedModulePath('/documents', document.linkedProjectId)
                            : '/documents'
                        }
                        eyebrow={document.category}
                        title={document.label}
                        detail={document.note || `${document.vendorName} packet coverage`}
                        meta={
                          <>
                            <span>{document.linkedProjectName ?? 'Workspace packet'}</span>
                            <span>
                              {document.expiresOn
                                ? formatCompactDate(document.expiresOn)
                                : 'No expiry staged'}
                            </span>
                          </>
                        }
                        side={
                          <>
                            <Badge tone={getDocumentTone(document.status)}>{document.status}</Badge>
                            <PageTag tone="neutral">{document.bucketKey}</PageTag>
                          </>
                        }
                      />
                    ))
                  ) : (
                    <PageInlineState
                      title="No packet rows are staged"
                      detail="Vendor packet rows will appear here once local partner documents are expanded."
                      tone="warning"
                    />
                  )}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}

            {viewId === 'signals' ? (
              <>
                <ProjectsPanelSection title="Partner Signals" subtitle="Recent partner-related coordination, compliance, and payout watch rows.">
                  <ProjectsWorkspaceFeed>
                    {relatedSignals.length ? (
                      relatedSignals.map((signal) => (
                        <ProjectsWorkspaceFeedRow
                          key={signal.id}
                          eyebrow={signal.moduleLabel}
                          title={signal.title}
                          detail={signal.detail}
                          meta={<span>{formatCompactDate(signal.date)}</span>}
                          side={<Badge tone={signal.tone}>{signal.tone}</Badge>}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No vendor signals are staged"
                        detail="Partner activity and compliance changes will surface here as the local model grows."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Project Coverage" subtitle="How this partner is distributed across visible jobs.">
                  <ProjectsWorkspaceFeed>
                    {vendorProjectCoverage.length ? (
                      vendorProjectCoverage.map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.projectId}
                          to={getProjectDetailPath(project.projectId, 'Team / Vendors')}
                          title={project.projectName}
                          detail={project.projectStatus}
                          meta={
                            <>
                              <span>{project.partnerCount} partners</span>
                              <span>{project.scheduledThisWeekCount} scheduled</span>
                              <span>{project.paymentWatchCount} payment watch</span>
                            </>
                          }
                          side={
                            <Badge
                              tone={
                                project.complianceWatchCount > 0 || project.paymentWatchCount > 0
                                  ? 'warning'
                                  : 'success'
                              }
                            >
                              {project.complianceWatchCount > 0 || project.paymentWatchCount > 0
                                ? 'watch'
                                : 'healthy'}
                            </Badge>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        title="No project coverage is visible"
                        detail="Linked project coverage will appear here once the partner record is tied to active jobs."
                        tone="neutral"
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Partner Profile" subtitle="Relationship, contact, and agreement posture.">
              <div className="stack">
                <div className="row-title">
                  <strong>{vendor.company}</strong>
                  <Badge tone={vendor.vendorKind === 'subcontractor' ? 'info' : 'neutral'}>
                    {vendor.vendorKind}
                  </Badge>
                  <PageTag tone={getComplianceTone(vendor.complianceStatus)}>
                    {vendor.complianceStatus}
                  </PageTag>
                  <PageTag tone={getPaymentTone(vendor.paymentWatchStatus)}>
                    {vendor.paymentWatchStatus}
                  </PageTag>
                </div>
                <p className="helper-text">{vendor.lastActivityDetail}</p>
                <div className="detail-item"><span>Trade</span><strong>{vendor.trade}</strong></div>
                <div className="detail-item"><span>Contact</span><strong>{vendor.contact}</strong></div>
                <div className="detail-item"><span>Phone</span><strong>{vendor.phone}</strong></div>
                <div className="detail-item"><span>Email</span><strong>{vendor.email}</strong></div>
                <div className="detail-item"><span>Coordination Owner</span><strong>{vendor.coordinationOwner}</strong></div>
                <div className="detail-item"><span>Agreement</span><strong>{vendor.agreementStatus}</strong></div>
                <div className="detail-item"><span>Insurance</span><strong>{vendor.insuranceExpiresOn ? formatLongDate(vendor.insuranceExpiresOn) : 'No expiry staged'}</strong></div>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Finance & Packet Watch" subtitle="Open-balance and packet posture.">
              <div className="stack">
                <div className="detail-item"><span>Open Balance</span><strong>{formatCurrency(vendor.currentBalance)}</strong></div>
                <div className="detail-item"><span>Payment Status</span><strong>{vendor.paymentStatus}</strong></div>
                <div className="detail-item"><span>Preferred</span><strong>{vendor.preferredPartner ? 'Yes' : 'No'}</strong></div>
                <div className="detail-item"><span>Engagement</span><strong>{vendor.engagementStatus}</strong></div>
                <div className="detail-item"><span>Packet</span><strong>{vendor.packetReady ? 'Ready' : 'Pending'}</strong></div>
              </div>
              <PageActionBar compact>
                <Link className="button button-secondary" to={financeRoute}>
                  Review Finance
                </Link>
                <Link className="button button-secondary" to={documentsRoute}>
                  Review Docs
                </Link>
              </PageActionBar>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Execution Status" subtitle="Current limitations and future scope.">
              <PageStatePanel
                kind="upgrade"
                eyebrow="Execution Posture"
                title="Live vendor invites, uploads, and payout execution remain intentionally blocked"
                detail="This routed vendor workspace strengthens partner review and continuity, but live uploads, partner portal flows, waivers, and payout execution still wait on a dedicated Build backend."
              />
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
