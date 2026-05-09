import React, { useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import Badge from '../components/Badge'
import ClientActionWorkspace from '../components/clients/ClientActionWorkspace'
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
import type { CompanyWorkspaceView, PresetCoverageLaneView } from '../lib/services/contracts'
import { buildClientInsights } from '../utils/clientInsights'
import {
  clientQuickActions,
  getClientStatusTone,
  getClientTypeTone,
  type ClientQuickActionId,
} from '../utils/clientPresentation'
import {
  formatCompactDate,
  formatCurrency,
  formatLongDate,
  sortByDateDesc,
} from '../utils/format'
import { getProjectDetailPath } from '../utils/projectDetailRouting'
import { getFilteredPresetWatchRows } from '../utils/presetWatch'
import { getLifecycleTone, getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

type ClientDetailViewId = 'overview' | 'projects' | 'finance' | 'documents'

function getActivityTone(source: 'client-note' | 'project-task' | 'project-doc') {
  if (source === 'project-task') return 'warning' as const
  if (source === 'client-note') return 'info' as const
  return 'neutral' as const
}

function getActivitySourceLabel(source: 'client-note' | 'project-task' | 'project-doc') {
  if (source === 'client-note') return 'Client note'
  if (source === 'project-task') return 'Project activity'
  return 'Project document'
}

function getDocumentStatus(
  readiness: string,
  attachmentStatus: 'draft' | 'ready' | 'archived',
) {
  if (readiness === 'missing-signature') return 'Pending Signature'
  if (attachmentStatus === 'draft') return 'Draft'
  return 'Current'
}

function getClientPresetWatchRows(
  clientName: string,
  linkedProjectNames: string[],
  companyWorkspace: CompanyWorkspaceView,
): PresetCoverageLaneView[] {
  return getFilteredPresetWatchRows([clientName, ...linkedProjectNames], companyWorkspace)
}

export default function ClientDetail() {
  const { id } = useParams()
  const [activeAction, setActiveAction] = useState<ClientQuickActionId>('add-note')
  const [activeView, setActiveView] = useState<ClientDetailViewId>('overview')

  const { value, loading, error, refresh } = useBuildView(
    async (buildProvider) => {
      if (!id) {
        return {
          workspace: null,
          directory: await buildProvider.services.clients.getClientDirectory(),
          projects: (await buildProvider.services.projects.getProjectQueue()).items,
          companyWorkspace: await buildProvider.services.workspace.getCompanyWorkspaceView(),
        }
      }

      const [workspace, directory, projectQueue, companyWorkspace] = await Promise.all([
        buildProvider.services.clients.getClientWorkspace(id),
        buildProvider.services.clients.getClientDirectory(),
        buildProvider.services.projects.getProjectQueue(),
        buildProvider.services.workspace.getCompanyWorkspaceView(),
      ])

      return {
        workspace,
        directory,
        projects: projectQueue.items,
        companyWorkspace,
      }
    },
    [id],
  )

  const directoryRows = value?.directory.rows ?? []
  const projectRows = value?.projects ?? []
  const workspace = value?.workspace ?? null
  const companyWorkspace = value?.companyWorkspace ?? null
  const insights = useMemo(
    () => buildClientInsights(directoryRows, projectRows),
    [directoryRows, projectRows],
  )
  const selectedClient = insights.find((entry) => entry.client.id === id)
  const relationshipStartDate = useMemo(() => {
    if (!selectedClient) {
      return undefined
    }

    const noteDates = selectedClient.client.notes.map((note) => note.date)
    const projectDates = selectedClient.linkedProjects.map((project) => project.startDate)
    const dates = [...noteDates, ...projectDates].filter(Boolean)

    return dates.length ? [...dates].sort((left, right) => left.localeCompare(right))[0] : undefined
  }, [selectedClient])

  const activityTimeline = useMemo(() => {
    if (!workspace) {
      return []
    }

    return sortByDateDesc(
      workspace.recentActivity.map((item) => ({
        ...item,
        tone: getActivityTone(item.source),
        sourceLabel: getActivitySourceLabel(item.source),
      })),
      (item) => item.date,
    ).slice(0, 8)
  }, [workspace])

  const approvalQueue = useMemo(() => {
    if (!selectedClient) {
      return []
    }

    const clientApprovals = selectedClient.client.approvals.map((approval) => ({
      id: approval.id,
      title: approval.title,
      detail: approval.detail,
      dueDate: approval.dueDate,
      status: approval.status,
      projectId: approval.projectId,
      projectName: selectedClient.linkedProjects.find((project) => project.id === approval.projectId)
        ?.name,
    }))

    const changeOrderApprovals = selectedClient.linkedProjects.flatMap((project) =>
      project.changeOrders
        .filter((changeOrder) => changeOrder.approvalStatus !== 'Approved')
        .map((changeOrder) => ({
          id: changeOrder.id,
          title: changeOrder.title,
          detail: changeOrder.description,
          dueDate: project.nextMilestoneDate,
          status: 'Pending' as const,
          projectId: project.id,
          projectName: project.name,
        })),
    )

    return sortByDateDesc(
      [...clientApprovals, ...changeOrderApprovals],
      (item) => item.dueDate,
    )
  }, [selectedClient])

  const documentRows = useMemo(() => {
    if (!workspace) {
      return []
    }

    return sortByDateDesc(
      workspace.documents.map((document) => ({
        id: document.id,
        name: document.name,
        category: document.category,
        status: getDocumentStatus(document.readiness, document.attachmentStatus),
        uploadedOn: document.uploadedOn,
        projectId: document.projectId,
        projectName: document.projectName,
      })),
      (item) => item.uploadedOn,
    ).slice(0, 10)
  }, [workspace])

  const presetWatchRows = useMemo(() => {
    if (!selectedClient || !companyWorkspace) {
      return []
    }

    return getClientPresetWatchRows(
      selectedClient.client.name,
      selectedClient.linkedProjects.map((project) => project.name),
      companyWorkspace,
    )
  }, [companyWorkspace, selectedClient])

  const statusItems: ProjectsStatusItem[] = useMemo(() => {
    if (!selectedClient) {
      return []
    }

    return [
      { id: 'active-jobs', label: 'Active Jobs', value: String(selectedClient.activeProjects), detail: 'Current linked projects still in active construction flow', tone: 'info' },
      { id: 'pending-approvals', label: 'Pending Approvals', value: String(selectedClient.pendingApprovals), detail: 'Owner decisions still needed across this relationship', tone: selectedClient.pendingApprovals ? 'warning' : 'neutral' },
      { id: 'outstanding-balance', label: 'Outstanding Balance', value: formatCurrency(selectedClient.outstandingBalance), detail: 'Current unpaid balance tied to linked projects', tone: selectedClient.outstandingBalance ? 'warning' : 'success' },
      { id: 'linked-docs', label: 'Linked Docs', value: String(selectedClient.documentCount), detail: 'Client and project-facing records currently visible', tone: 'neutral' },
      { id: 'last-touch', label: 'Last Touch', value: formatCompactDate(selectedClient.client.lastTouchDate), detail: 'Most recent relationship movement in the local workspace', tone: 'success' },
      { id: 'next-follow-up', label: 'Next Follow-Up', value: selectedClient.client.nextFollowUpDate ? formatCompactDate(selectedClient.client.nextFollowUpDate) : 'Not set', detail: 'The next owner-facing move currently staged for this record', tone: 'info' },
    ]
  }, [selectedClient])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading client details" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Client workspace data is not available"
          detail={
            error ??
            'The local provider could not prepare the client workspace. Keep Build in mock mode until a dedicated backend exists.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to="/clients">
                Back To Clients
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  if (!selectedClient || !workspace) {
    return (
      <PageShell>
        <PageStatePanel
          kind="empty"
          eyebrow="Missing Client"
          title="This client record is not available in the current local dataset"
          detail="Return to the client queue and choose one of the mocked owner records that exists in this workspace."
          actions={
            <PageActionBar compact>
              <Link className="button" to="/clients">
                Back To Clients
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const views = [
    { id: 'overview', label: 'Overview' },
    { id: 'projects', label: 'Projects' },
    { id: 'finance', label: 'Finance' },
    { id: 'documents', label: 'Documents' },
  ] as const

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title={selectedClient.client.name}
          subtitle={selectedClient.client.lastTouchSummary}
          meta={
            <>
              <Badge tone={getClientStatusTone(selectedClient.client.status)}>
                {selectedClient.client.status}
              </Badge>
              <PageTag tone={getClientTypeTone(selectedClient.client.type)}>
                {selectedClient.client.type}
              </PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <Link className="button button-secondary" to="/clients">
                Back To Clients
              </Link>
              <button
                className="button button-secondary"
                onClick={() => setActiveAction('create-project')}
                type="button"
              >
                Create Project
              </button>
              <button className="button" onClick={() => setActiveAction('add-note')} type="button">
                Add Note
              </button>
              <button
                className="button button-secondary"
                onClick={() => setActiveAction('upload-doc')}
                type="button"
              >
                Upload Doc
              </button>
              <button
                className="button button-secondary"
                onClick={() => setActiveAction('request-approval')}
                type="button"
              >
                Request Approval
              </button>
              <Link className="button button-secondary" to="/finance">
                Review Finance
              </Link>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Workspace" subtitle="Keep one view active.">
              <div className="projects-mode-list">
                {views.map((view) => (
                  <button
                    key={view.id}
                    className={`projects-mode-button${view.id === activeView ? ' active' : ''}`}
                    onClick={() => setActiveView(view.id)}
                    type="button"
                  >
                    {view.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Actions" subtitle="Launch client-facing moves.">
              <div className="projects-mode-list">
                {clientQuickActions.map((action) => (
                  <button
                    key={action.id}
                    className={`projects-mode-button${action.id === activeAction ? ' active' : ''}`}
                    onClick={() => setActiveAction(action.id)}
                    type="button"
                  >
                    {action.title}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Client Workspace"
            title={
              activeView === 'overview'
                ? 'Relationship Overview'
                : activeView === 'projects'
                  ? 'Linked Projects'
                  : activeView === 'finance'
                    ? 'Finance & Approvals'
                    : 'Documents & Activity'
            }
            subtitle={
              activeView === 'overview'
                ? 'Core profile, recent activity, and next moves.'
                : activeView === 'projects'
                  ? 'All jobs currently tied to this relationship.'
                  : activeView === 'finance'
                    ? 'Money posture and owner decisions.'
                    : 'Client records and relationship history.'
            }
          >
            {activeAction && (
              <ProjectsPanelSection title="Action Workspace" subtitle="Local-only client intake, documents, notes, and project staging.">
                <ClientActionWorkspace
                  actionId={activeAction}
                  selectedClient={selectedClient}
                  insights={insights}
                />
              </ProjectsPanelSection>
            )}

            {activeView === 'overview' && (
              <>
                <ProjectsPanelSection
                  title="Core Profile"
                  subtitle="Operational details that should stay visible whenever the relationship is active."
                >
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span>Relationship owner</span>
                      <strong>{selectedClient.client.relationshipOwner}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Lifecycle stage</span>
                      <strong>{selectedClient.client.lifecycleStage}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Billing contact</span>
                      <strong>{selectedClient.client.billingContact}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Preferred contact</span>
                      <strong>{selectedClient.client.preferredContactMethod}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Phone</span>
                      <strong>{selectedClient.client.phone}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Email</span>
                      <strong>{selectedClient.client.email}</strong>
                    </div>
                  </div>
                  <p className="helper-text">{selectedClient.client.communicationNotes}</p>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Jobsites + Tags"
                  subtitle="Property and site context only where it supports active construction work."
                >
                  <div className="chip-row">
                    {selectedClient.client.propertyList.map((jobsite) => (
                      <span className="chip chip-static" key={jobsite}>
                        {jobsite}
                      </span>
                    ))}
                    {selectedClient.client.tags.map((tag) => (
                      <PageTag key={tag} tone={getLifecycleTone(selectedClient.client.lifecycleStage)}>
                        {tag}
                      </PageTag>
                    ))}
                  </div>
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span>Client since</span>
                      <strong>
                        {relationshipStartDate
                          ? formatLongDate(relationshipStartDate)
                          : formatLongDate(selectedClient.client.lastTouchDate)}
                      </strong>
                    </div>
                    <div className="detail-item">
                      <span>Last touch</span>
                      <strong>{formatLongDate(selectedClient.client.lastTouchDate)}</strong>
                    </div>
                  </div>
                </ProjectsPanelSection>

                {selectedClient.linkedProjects.length > 0 && (
                  <ProjectsPanelSection
                    title="Recent Projects"
                    subtitle="Quick view of the most active linked jobs."
                  >
                    <ProjectsWorkspaceFeed>
                      {selectedClient.linkedProjects.slice(0, 3).map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.id}
                          to={getProjectDetailPath(project.id)}
                          eyebrow={project.address}
                          title={project.name}
                          detail={`${project.currentPhase} · ${project.projectType}`}
                          meta={
                            <>
                              <span>{formatCompactDate(project.nextMilestoneDate)}</span>
                              <span>{project.percentComplete}% complete</span>
                            </>
                          }
                          side={
                            <Badge tone={project.health === 'At Risk' ? 'danger' : project.health === 'Watch' ? 'warning' : 'success'}>
                              {project.health}
                            </Badge>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  </ProjectsPanelSection>
                )}

                {activityTimeline.length > 0 && (
                  <ProjectsPanelSection
                    title="Recent Activity"
                    subtitle="Latest notes and project-linked movement."
                  >
                    <ProjectsWorkspaceFeed>
                      {activityTimeline.slice(0, 3).map((item) => (
                        <ProjectsWorkspaceFeedRow
                          key={item.id}
                          eyebrow={item.sourceLabel}
                          title={item.title}
                          detail={item.detail}
                          meta={<span>{formatCompactDate(item.date)}</span>}
                          side={<PageTag tone={item.tone}>{formatCompactDate(item.date)}</PageTag>}
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  </ProjectsPanelSection>
                )}
              </>
            )}

            {activeView === 'projects' && (
              <ProjectsPanelSection
                title="Linked Projects"
                subtitle="Every linked job stays visible from the relationship surface so the owner context and the job context do not drift apart."
              >
                {selectedClient.linkedProjects.length ? (
                  <ProjectsWorkspaceFeed>
                    {selectedClient.linkedProjects.map((project) => (
                      <ProjectsWorkspaceFeedRow
                        key={project.id}
                        to={getProjectDetailPath(project.id)}
                        eyebrow={project.address}
                        title={project.name}
                        detail={`${project.currentPhase} · ${project.projectType}`}
                        meta={
                          <>
                            <span>{formatCompactDate(project.nextMilestoneDate)}</span>
                            <span>{project.percentComplete}% complete</span>
                            <span>{project.finance.outstandingReceivables > 0 ? `${formatCurrency(project.finance.outstandingReceivables)} receivable` : 'No receivable pressure'}</span>
                          </>
                        }
                        side={
                          <div className="stack">
                            <strong>{formatCurrency(project.finance.contractValue)}</strong>
                            <Badge tone={project.health === 'At Risk' ? 'danger' : project.health === 'Watch' ? 'warning' : 'success'}>
                              {project.health}
                            </Badge>
                          </div>
                        }
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                ) : (
                  <PageStatePanel
                    kind="empty"
                    eyebrow="Empty State"
                    title="No active projects are linked to this client"
                    detail="Project creation can still be staged locally from the action workspace when a new rehab or renovation scope is ready."
                  />
                )}
              </ProjectsPanelSection>
            )}

            {activeView === 'finance' && (
              <>
                <ProjectsPanelSection
                  title="Finance Snapshot"
                  subtitle="The fast billing and contract read for this relationship."
                >
                  <div className="metric-grid-compact">
                    <div className="metric">
                      <span>Contract value</span>
                      <strong>{formatCurrency(selectedClient.totalContractValue)}</strong>
                    </div>
                    <div className="metric">
                      <span>Billed to date</span>
                      <strong>{formatCurrency(selectedClient.totalBilled)}</strong>
                    </div>
                    <div className="metric">
                      <span>Received</span>
                      <strong>{formatCurrency(selectedClient.totalReceived)}</strong>
                    </div>
                    <div className="metric">
                      <span>Outstanding</span>
                      <strong>{formatCurrency(selectedClient.outstandingBalance)}</strong>
                    </div>
                  </div>
                  <PageInlineState
                    tone={selectedClient.outstandingBalance ? 'warning' : 'success'}
                    title="Invoice posture"
                    detail={selectedClient.client.invoiceHistory}
                  />
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Approvals Queue"
                  subtitle="Owner decisions and change-order pressure currently attached to this record."
                >
                  {approvalQueue.length ? (
                    <ProjectsWorkspaceFeed>
                      {approvalQueue.map((approval) => (
                        <ProjectsWorkspaceFeedRow
                          key={approval.id}
                          to={approval.projectId ? getProjectDetailPath(approval.projectId) : undefined}
                          eyebrow={approval.projectName ?? 'Client-level request'}
                          title={approval.title}
                          detail={approval.detail}
                          meta={<span>{formatCompactDate(approval.dueDate)}</span>}
                          side={
                            <Badge
                              tone={
                                approval.status === 'Approved'
                                  ? 'success'
                                  : approval.status === 'Needs Review'
                                    ? 'warning'
                                    : 'danger'
                              }
                            >
                              {approval.status}
                            </Badge>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageStatePanel
                      kind="empty"
                      eyebrow="Empty State"
                      title="No approvals are currently queued"
                      detail="This lane will hold owner signoff for scope, money, selections, and closeout items."
                    />
                  )}
                </ProjectsPanelSection>
              </>
            )}

            {activeView === 'documents' && (
              <>
                <ProjectsPanelSection
                  title="Recent Activity"
                  subtitle="The latest notes and project-linked movement for this relationship."
                >
                  {activityTimeline.length ? (
                    <ProjectsWorkspaceFeed>
                      {activityTimeline.map((item) => (
                        <ProjectsWorkspaceFeedRow
                          key={item.id}
                          eyebrow={item.sourceLabel}
                          title={item.title}
                          detail={item.detail}
                          meta={<span>{formatCompactDate(item.date)}</span>}
                          side={<PageTag tone={item.tone}>{item.sourceLabel}</PageTag>}
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageStatePanel
                      kind="empty"
                      eyebrow="Empty State"
                      title="No recent activity"
                      detail="Activity records will appear here as notes and project events occur."
                    />
                  )}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Documents"
                  subtitle="Client-level and project-linked files already visible in the local model."
                >
                  {documentRows.length ? (
                    <ProjectsWorkspaceFeed>
                      {documentRows.map((document) => (
                        <ProjectsWorkspaceFeedRow
                          key={document.id}
                          to={document.projectId ? getProjectDetailPath(document.projectId, 'Docs') : undefined}
                          eyebrow={document.projectName ?? 'Client record'}
                          title={document.name}
                          detail={document.category}
                          meta={<span>{formatCompactDate(document.uploadedOn)}</span>}
                          side={
                            <PageTag tone={document.status === 'Pending Signature' ? 'warning' : document.status === 'Draft' ? 'neutral' : 'success'}>
                              {document.status}
                            </PageTag>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageStatePanel
                      kind="empty"
                      eyebrow="Empty State"
                      title="No documents are currently visible"
                      detail="Contracts, approvals, and client-facing records will appear here once they are staged locally."
                    />
                  )}
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Lifecycle Controls" subtitle="Edit, inactive, archive, and follow-up structure for this relationship.">
              <div className="stack">
                <div className="client-card-head">
                  <Badge tone={getClientStatusTone(selectedClient.client.status)}>
                    {selectedClient.client.status}
                  </Badge>
                  <PageTag tone={getLifecycleTone(selectedClient.client.lifecycleStage)}>
                    {selectedClient.client.lifecycleStage}
                  </PageTag>
                </div>

                <div className="client-lifecycle-grid">
                  <button className="button" type="button">
                    Edit Client
                  </button>
                  <button className="button button-secondary" type="button">
                    Make Inactive
                  </button>
                  <button className="button button-secondary" type="button">
                    Archive Ready
                  </button>
                  <button
                    className="button button-secondary"
                    onClick={() => setActiveAction('add-note')}
                    type="button"
                  >
                    Follow-Up Action
                  </button>
                </div>

                <PageInlineState
                  tone={selectedClient.atRiskAccount ? 'warning' : 'success'}
                  title={
                    selectedClient.atRiskAccount
                      ? 'Relationship pressure is visible'
                      : 'Relationship posture is stable'
                  }
                  detail={
                    selectedClient.atRiskAccount
                      ? 'Use the finance and approval lanes to clear the next owner-facing blocker.'
                      : 'This record is in good shape, with no urgent approval or billing escalation right now.'
                  }
                />
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Next Move" subtitle="The fastest follow-up read before you leave the client workspace.">
              <div className="detail-grid">
                <div className="detail-item">
                  <span>Next follow-up</span>
                  <strong>
                    {selectedClient.client.nextFollowUpDate
                      ? formatCompactDate(selectedClient.client.nextFollowUpDate)
                      : 'Not scheduled'}
                  </strong>
                </div>
                <div className="detail-item">
                  <span>Primary project</span>
                  <strong>{selectedClient.primaryProject?.name ?? 'No linked project'}</strong>
                </div>
                <div className="detail-item">
                  <span>Pending approvals</span>
                  <strong>{selectedClient.pendingApprovals}</strong>
                </div>
                <div className="detail-item">
                  <span>Linked docs</span>
                  <strong>{selectedClient.documentCount}</strong>
                </div>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Workspace Defaults Watch"
              subtitle="Shared finance, document, schedule, and communication presets that are currently surfacing pressure against this relationship."
            >
              {presetWatchRows.length ? (
                <ProjectsWorkspaceFeed compact>
                  {presetWatchRows.map((lane) => (
                    <ProjectsWorkspaceFeedRow
                      key={lane.id}
                      to={lane.route}
                      title={lane.title}
                      detail={lane.detail}
                      meta={
                        lane.previewItems.length ? (
                          <>
                            {lane.previewItems.slice(0, 2).map((item) => (
                              <span key={item}>{item}</span>
                            ))}
                          </>
                        ) : (
                          <span>No active client-linked preset previews</span>
                        )
                      }
                      side={
                        <PageTag tone={lane.metricValue > 0 ? 'warning' : 'neutral'}>
                          {lane.metricValue} {lane.metricLabel.toLowerCase()}
                        </PageTag>
                      }
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageStatePanel
                  kind="empty"
                  eyebrow="Defaults Watch"
                  title="No shared defaults are currently surfacing pressure against this client"
                  detail="Company-level finance, schedule, document, and communication presets are staged, but none are currently surfacing a client-linked watch item for this relationship."
                />
              )}
            </ProjectsPanelSection>

            <PageStatePanel
              kind="upgrade"
              eyebrow="Upgrade State"
              title="Audit-ready history and live lifecycle persistence still come later"
              detail="This route now frames the deeper owner workspace, but true edit persistence, audit timelines, and destructive lifecycle handling remain intentionally out of scope until the broader business-platform pages catch up."
            >
              <ul className="page-state-list">
                <li>All actions remain local-only and non-destructive.</li>
                <li>Company Workspace and Team now exist, but audit/admin maturity still needs its own parity pass.</li>
                <li>No backend, remote storage, or live auth wiring has been introduced.</li>
              </ul>
            </PageStatePanel>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
