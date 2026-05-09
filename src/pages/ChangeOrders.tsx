import React, { useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import ChangeOrderActionWorkspace, {
  type ChangeOrderActionId,
} from '../components/changeOrders/ChangeOrderActionWorkspace'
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
import type { BuildChangeOrderFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { ChangeOrderWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'
import { getApprovalTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const focusFilters: Array<{ id: BuildChangeOrderFocus; label: string }> = [
  { id: 'all', label: 'All COs' },
  { id: 'awaiting-approval', label: 'Approval Watch' },
  { id: 'approved', label: 'Approved' },
  { id: 'time-impact', label: 'Time Impact' },
  { id: 'cost-watch', label: 'Cost Watch' },
  { id: 'packet-watch', label: 'Packet Watch' },
]

const changeOrderViews = [
  { id: 'queue', label: 'CO Queue' },
  { id: 'approval', label: 'Approval Watch' },
  { id: 'risk', label: 'Risk Watch' },
  { id: 'project', label: 'By Project' },
] as const

type ChangeOrderViewMode = (typeof changeOrderViews)[number]['id']

function isChangeOrderFocus(value: string | null): value is BuildChangeOrderFocus {
  return focusFilters.some((entry) => entry.id === value)
}

function isChangeOrderViewMode(value: string | null): value is ChangeOrderViewMode {
  return changeOrderViews.some((entry) => entry.id === value)
}

function getAttentionTag(entry: ChangeOrderWorkspaceItem) {
  if (!entry.packetReady) return { label: 'packet', tone: 'warning' as const }
  if (entry.marginRisk) return { label: 'cost', tone: 'danger' as const }
  if (entry.scheduleRisk) return { label: 'time', tone: 'warning' as const }
  if (entry.invoicingReady) return { label: 'invoice', tone: 'info' as const }
  return { label: 'ready', tone: 'success' as const }
}

function getSelectedSupportingRows(entry: ChangeOrderWorkspaceItem | null) {
  if (!entry) return []

  const documentRows = entry.linkedDocuments.slice(0, 3).map((document) => ({
    id: `doc-${document.id}`,
    eyebrow: 'Document',
    title: document.name,
    detail: `${document.category} · ${document.sourceLabel}`,
    side: <PageTag tone={document.readiness === 'ready' ? 'success' : 'warning'}>{document.readiness}</PageTag>,
  }))

  const taskRows = entry.linkedTasks.slice(0, 2).map((task) => ({
    id: `task-${task.id}`,
    eyebrow: 'Task',
    title: task.title,
    detail: `${task.assignee} · ${task.priority}`,
    side: (
      <PageTag tone={task.status === 'Done' ? 'success' : task.blocked ? 'danger' : 'info'}>
        {task.status}
      </PageTag>
    ),
  }))

  const logRows = entry.linkedLogs.slice(0, 2).map((log) => ({
    id: `log-${log.id}`,
    eyebrow: 'Field Note',
    title: formatCompactDate(log.date),
    detail: log.clientConversations || log.workCompleted,
    side: <PageTag tone="neutral">{log.linkedPhase}</PageTag>,
  }))

  return [...documentRows, ...taskRows, ...logRows]
}

export default function ChangeOrders() {
  const { active: fieldModeActive } = useBuildFieldMode()
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const scopedRecordId = searchParams.get('record') ?? undefined
  const requestedFocusParam = searchParams.get('focus')
  const requestedViewParam = searchParams.get('view')
  const requestedFocus = isChangeOrderFocus(requestedFocusParam) ? requestedFocusParam : null
  const requestedViewMode = isChangeOrderViewMode(requestedViewParam) ? requestedViewParam : null
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildChangeOrderFocus>(requestedFocus ?? 'all')
  const [viewMode, setViewMode] = useState<ChangeOrderViewMode>(requestedViewMode ?? 'queue')
  const [selectedId, setSelectedId] = useState<string | null>(scopedRecordId ?? null)
  const [activeAction, setActiveAction] = useState<ChangeOrderActionId | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.changeOrders.getChangeOrderWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  const items = value?.changeOrders ?? []
  const laneRows =
    viewMode === 'approval'
      ? value?.approvalLane ?? []
      : viewMode === 'risk'
        ? value?.riskLane ?? []
        : viewMode === 'queue'
          ? items
          : []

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
    const activeItems = laneRows.length ? laneRows : items
    if (!activeItems.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !items.some((entry) => entry.changeOrder.id === selectedId)) {
      setSelectedId(scopedRecordId ?? activeItems[0].changeOrder.id)
    }
  }, [items, laneRows, scopedRecordId, selectedId])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading change orders" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Change-order data is not available in the current provider mode"
          detail={
            error ??
            'The change-order service could not return a local scope-control workspace. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedChangeOrder =
    laneRows.find((entry) => entry.changeOrder.id === selectedId) ??
    items.find((entry) => entry.changeOrder.id === selectedId) ??
    laneRows[0] ??
    items[0] ??
    null

  const supportingRows = getSelectedSupportingRows(selectedChangeOrder)
  const noResults = !loading && value !== undefined && items.length === 0
  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'visible',
      label: 'Visible',
      value: String(value.summary.totalChangeOrders),
      detail: 'Current scope rows',
      tone: value.summary.totalChangeOrders ? 'info' : 'neutral',
    },
    {
      id: 'approval',
      label: 'Approval',
      value: String(value.summary.awaitingApproval),
      detail: 'Still awaiting decision',
      tone: value.summary.awaitingApproval ? 'warning' : 'success',
    },
    {
      id: 'pending',
      label: 'Pending Value',
      value: formatCurrency(value.summary.pendingValue),
      detail: 'Unapproved movement',
      tone: value.summary.pendingValue ? 'warning' : 'neutral',
    },
    {
      id: 'time',
      label: 'Time Impact',
      value: `${value.summary.timeImpactDays} days`,
      detail: 'Schedule pressure',
      tone: value.summary.timeImpactDays ? 'warning' : 'success',
    },
    {
      id: 'invoice',
      label: 'Invoice Ready',
      value: String(value.summary.invoiceReady),
      detail: 'Ready for billing',
      tone: value.summary.invoiceReady ? 'info' : 'neutral',
    },
    {
      id: 'risk',
      label: 'Risk Watch',
      value: String(value.summary.riskWatch),
      detail: 'Cost or time watch',
      tone: value.summary.riskWatch ? 'danger' : 'success',
    },
  ]

  const viewMeta = {
    queue: {
      eyebrow: 'Active Workspace',
      title: 'Scope Change Queue',
      subtitle:
        'Keep pricing shifts, approval movement, packet posture, and billing carryover in one contractor-first lane.',
      sectionTitle: 'Queue',
      sectionSubtitle:
        'This is the working scope-change lane for draft, sent, and approved change orders.',
    },
    approval: {
      eyebrow: 'Approval Watch',
      title: 'Decision And Packet Lane',
      subtitle:
        'Focus the rows where owner approval, signed backup, or packet posture is still blocking field and billing follow-through.',
      sectionTitle: 'Approval Watch',
      sectionSubtitle:
        'These rows still need a decision, stronger packet support, or a cleaner approval handoff.',
    },
    risk: {
      eyebrow: 'Risk Watch',
      title: 'Cost And Schedule Exposure',
      subtitle:
        'Review scope changes that are moving margin, extension timing, or owner expectations enough to matter operationally.',
      sectionTitle: 'Risk Watch',
      sectionSubtitle:
        'These rows still carry cost or time exposure and should stay close to project and finance review.',
    },
    project: {
      eyebrow: 'Project Coverage',
      title: 'Project-Level Scope Movement',
      subtitle:
        'Review change-order pressure by job so scope movement still reads like part of the project instead of a detached admin queue.',
      sectionTitle: 'Project Coverage',
      sectionSubtitle:
        'This lane groups change-order pressure by project so approvals, time impact, and billing carryover stay tied to the job.',
    },
  }[viewMode]

  const selectedProjectPath = selectedChangeOrder
    ? getProjectDetailPath(selectedChangeOrder.changeOrder.projectId, 'Change Orders')
    : '/projects'
  const selectedFinancePath = selectedChangeOrder
    ? getProjectScopedModulePath('/finance', selectedChangeOrder.changeOrder.projectId)
    : '/finance'
  const selectedDocumentsPath = selectedChangeOrder
    ? getProjectScopedModulePath('/documents', selectedChangeOrder.changeOrder.projectId)
    : '/documents'

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Change Order Control"
          subtitle={fieldModeActive ? 'Scope changes, approvals, and field-initiated COs.' : 'Scope shifts, approvals, billing carryover, and schedule impact.'}
          meta={
            <>
              <span className="shell-status-chip shell-status-chip-light">
                {fieldModeActive ? 'field mode' : getBuildProviderLabel(provider)}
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
                onClick={() => {
                  setActiveAction('stage-change-order')
                  setFocus('all')
                  setViewMode('queue')
                }}
                type="button"
              >
                Stage CO
              </button>
              <button
                className="button button-secondary"
                onClick={() => {
                  setActiveAction('request-approval')
                  setFocus('awaiting-approval')
                  setViewMode('approval')
                }}
                type="button"
              >
                Request Approval
              </button>
              <button
                className="button button-secondary"
                onClick={() => {
                  setActiveAction('update-impact')
                  setFocus('cost-watch')
                  setViewMode('risk')
                }}
                type="button"
              >
                Update Impact
              </button>
              <Link className="button button-secondary" to="/finance">
                Finance
              </Link>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              <div className="projects-mode-list">
                {changeOrderViews.map((entry) => {
                  const count =
                    entry.id === 'approval'
                      ? value.approvalLane.length
                      : entry.id === 'risk'
                        ? value.riskLane.length
                        : entry.id === 'project'
                          ? value.projectSnapshots.length
                          : items.length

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
                {focusFilters.map((entry) => {
                  const count =
                    entry.id === 'all'
                      ? items.length
                      : entry.id === 'awaiting-approval'
                        ? value.summary.awaitingApproval
                        : entry.id === 'approved'
                          ? value.summary.approved
                          : entry.id === 'time-impact'
                            ? items.filter((item) => item.scheduleRisk).length
                            : entry.id === 'cost-watch'
                              ? items.filter((item) => item.marginRisk).length
                              : value.summary.packetWatch

                  return (
                    <button
                      key={entry.id}
                      className={entry.id === focus ? 'projects-mode-button active' : 'projects-mode-button'}
                      onClick={() => setFocus(entry.id)}
                      type="button"
                    >
                      <span>{entry.label}</span>
                      <Badge tone="neutral">{count}</Badge>
                    </button>
                  )
                })}
              </div>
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
                    aria-label="Search change orders"
                    className="projects-search-input"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, title, scope reference, requestor, signature, or invoice note"
                    value={query}
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? (
                    <Link className="button button-secondary" to="/change-orders">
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
                subtitle="Keep approval, impact, and packet work compact until you explicitly open a scope-control move."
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
                <div className="change-orders-action-surface">
                  <ChangeOrderActionWorkspace
                    actionId={activeAction}
                    selectedChangeOrder={selectedChangeOrder}
                    view={value}
                  />
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No visible change orders"
                subtitle="The current search and focus controls returned no scope-change rows."
              >
                <PageInlineState
                  tone="neutral"
                  title="Reset the current workbench controls"
                  detail="Clear the search term, widen the focus lane, or remove the current project scope to restore visible change-order rows."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={viewMeta.sectionTitle}
                  subtitle={viewMeta.sectionSubtitle}
                  actions={
                    selectedChangeOrder ? (
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={selectedProjectPath}>
                          Open Project
                        </Link>
                        <Link className="button button-secondary" to={selectedFinancePath}>
                          Open Finance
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
                            detail={`${project.clientName} · ${project.openChangeOrders} open CO${project.openChangeOrders === 1 ? '' : 's'} · ${formatCurrency(project.pendingValue)} pending`}
                            meta={
                              <>
                                <span>{formatCurrency(project.approvedValue)} approved</span>
                                <span>{project.timeImpactDays} day impact</span>
                              </>
                            }
                            to={`/change-orders?project=${project.projectId}`}
                            side={
                              <div className="change-orders-feed-side">
                                <strong>{formatCurrency(project.pendingValue)}</strong>
                                <span>{project.openChangeOrders} open rows</span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDetailPath(project.projectId, 'Change Orders')}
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
                        title="No project-level CO coverage is visible"
                        detail="Project rollups will appear here once change-order rows exist in the current scope."
                      />
                    )
                  ) : laneRows.length ? (
                    <ProjectsWorkspaceFeed>
                      {laneRows.map((entry) => {
                        const attention = getAttentionTag(entry)
                        return (
                          <ProjectsWorkspaceFeedRow
                            key={entry.changeOrder.id}
                            eyebrow={`${entry.changeOrder.projectName} · ${entry.currentPhase}`}
                            title={
                              <span className="row-title">
                                <span>{entry.changeOrder.title}</span>
                                <Badge tone={getApprovalTone(entry.changeOrder.approvalStatus)}>
                                  {entry.changeOrder.approvalStatus}
                                </Badge>
                                <PageTag tone={attention.tone}>{attention.label}</PageTag>
                              </span>
                            }
                            detail={`${entry.clientName} · ${entry.changeOrder.requestedBy} · ${entry.changeOrder.originalScopeReference}`}
                            meta={
                              <>
                                <span>{formatCurrency(entry.netValue)}</span>
                                <span>{entry.changeOrder.timeExtensionDays} day impact</span>
                                <span>{entry.changeOrder.invoiceImpact}</span>
                              </>
                            }
                            side={
                              <div className="change-orders-feed-side">
                                <strong>{formatCurrency(entry.netValue)}</strong>
                                <span>{entry.approvalAgingDays} day aging</span>
                                <div className="change-orders-feed-actions">
                                  {entry.invoicingReady ? (
                                    <PageTag tone="info">invoice ready</PageTag>
                                  ) : null}
                                  <button
                                    className={
                                      entry.changeOrder.id === selectedId
                                        ? 'button'
                                        : 'button button-secondary'
                                    }
                                    onClick={() => setSelectedId(entry.changeOrder.id)}
                                    type="button"
                                  >
                                    {entry.changeOrder.id === selectedId ? 'Previewing' : 'Preview'}
                                  </button>
                                </div>
                              </div>
                            }
                          />
                        )
                      })}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No change-order rows are visible"
                      detail="The current scope does not have any scope-change rows in this lane yet."
                    />
                  )}
                </ProjectsPanelSection>

                {viewMode === 'queue' ? (
                  <ProjectsPanelSection
                    title="Approval + Risk Watch"
                    subtitle="Keep the two strongest support lanes close without turning the route back into a tile wall."
                  >
                    <div className="change-orders-watch-grid">
                      <div className="change-orders-watch-column">
                        <span className="projects-mode-group-title">Approval Watch</span>
                        {value.approvalLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.approvalLane.slice(0, 4).map((entry) => (
                              <ProjectsWorkspaceFeedRow
                                key={entry.changeOrder.id}
                                title={<strong>{entry.changeOrder.title}</strong>}
                                detail={`${entry.changeOrder.projectName} · ${entry.changeOrder.invoiceImpact}`}
                                side={<PageTag tone="warning">approval</PageTag>}
                              />
                            ))}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="success"
                            title="No approval-watch rows"
                            detail="Nothing in the current result set still needs owner decision or packet cleanup."
                          />
                        )}
                      </div>

                      <div className="change-orders-watch-column">
                        <span className="projects-mode-group-title">Risk Watch</span>
                        {value.riskLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.riskLane.slice(0, 4).map((entry) => (
                              <ProjectsWorkspaceFeedRow
                                key={entry.changeOrder.id}
                                title={<strong>{entry.changeOrder.title}</strong>}
                                detail={`${entry.changeOrder.projectName} · ${entry.changeOrder.timeExtensionDays} day impact`}
                                side={
                                  <PageTag tone={entry.marginRisk ? 'danger' : 'warning'}>
                                    {entry.marginRisk ? 'cost' : 'time'}
                                  </PageTag>
                                }
                              />
                            ))}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="success"
                            title="No risk-watch rows"
                            detail="Visible change orders are not carrying elevated cost or time pressure right now."
                          />
                        )}
                      </div>
                    </div>
                  </ProjectsPanelSection>
                ) : (
                  <ProjectsPanelSection
                    title="Project Exposure"
                    subtitle="Keep scope movement attached to jobs so decisions do not drift away from project control."
                  >
                    <ProjectsWorkspaceFeed>
                      {value.projectSnapshots.map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={project.projectId}
                          title={<strong>{project.projectName}</strong>}
                          detail={`${project.clientName} · ${project.currentPhase}`}
                          meta={
                            <>
                              <span>{project.openChangeOrders} open COs</span>
                              <span>{formatCurrency(project.pendingValue)} pending</span>
                              <span>{project.timeImpactDays} day impact</span>
                            </>
                          }
                          to={getProjectDetailPath(project.projectId, 'Change Orders')}
                          side={
                            <PageTag tone={project.openChangeOrders > 0 ? 'warning' : 'success'}>
                              project
                            </PageTag>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  </ProjectsPanelSection>
                )}
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Change"
              subtitle="Scope, approval, and billing posture for the active change-order record."
            >
              {selectedChangeOrder ? (
                <div className="change-orders-highlight">
                  <div className="row-title">
                    <strong>{selectedChangeOrder.changeOrder.title}</strong>
                    <Badge tone={getApprovalTone(selectedChangeOrder.changeOrder.approvalStatus)}>
                      {selectedChangeOrder.changeOrder.approvalStatus}
                    </Badge>
                    {!selectedChangeOrder.packetReady ? (
                      <PageTag tone="warning">packet watch</PageTag>
                    ) : null}
                    {selectedChangeOrder.marginRisk ? (
                      <PageTag tone="danger">cost watch</PageTag>
                    ) : null}
                    {selectedChangeOrder.scheduleRisk ? (
                      <PageTag tone="warning">time impact</PageTag>
                    ) : null}
                  </div>
                  <div className="change-orders-detail-grid">
                    <div>
                      <span>Net value</span>
                      <strong>{formatCurrency(selectedChangeOrder.netValue)}</strong>
                    </div>
                    <div>
                      <span>Added cost</span>
                      <strong>{formatCurrency(selectedChangeOrder.changeOrder.addedCost)}</strong>
                    </div>
                    <div>
                      <span>Credit</span>
                      <strong>{formatCurrency(selectedChangeOrder.changeOrder.creditAmount)}</strong>
                    </div>
                    <div>
                      <span>Time impact</span>
                      <strong>{selectedChangeOrder.changeOrder.timeExtensionDays} days</strong>
                    </div>
                  </div>
                  <p>{selectedChangeOrder.changeOrder.description}</p>
                  <div className="change-orders-feed-actions">
                    <Link className="button button-secondary" to={selectedProjectPath}>
                      Project Lane
                    </Link>
                    <Link className="button button-secondary" to={selectedFinancePath}>
                      Finance
                    </Link>
                    <Link className="button button-secondary" to={selectedDocumentsPath}>
                      Documents
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No change order selected"
                  detail="Pick a scope-change row to restore approval, packet, and billing context."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Approval And Billing Watch"
              subtitle="Packet support, signed backup, and invoice carryover should stay readable before the job loses the scope story."
            >
              {selectedChangeOrder ? (
                <div className="change-orders-detail-grid">
                  <div>
                    <span>Signed doc</span>
                    <strong>{selectedChangeOrder.changeOrder.signedDoc}</strong>
                  </div>
                  <div>
                    <span>Approval aging</span>
                    <strong>{selectedChangeOrder.approvalAgingDays} days</strong>
                  </div>
                  <div>
                    <span>Invoice impact</span>
                    <strong>{selectedChangeOrder.changeOrder.invoiceImpact}</strong>
                  </div>
                  <div>
                    <span>Packet state</span>
                    <strong>{selectedChangeOrder.packetReady ? 'Ready' : 'Watch'}</strong>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No approval posture loaded"
                  detail="Select a change order to review signoff, invoice carryover, and packet readiness."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Linked Proof And Follow-Through"
              subtitle="Document, task, and field context should stay close to the selected scope record."
            >
              {supportingRows.length ? (
                <ProjectsWorkspaceFeed compact>
                  {supportingRows.map((row) => (
                    <ProjectsWorkspaceFeedRow
                      key={row.id}
                      eyebrow={row.eyebrow}
                      title={<strong>{row.title}</strong>}
                      detail={row.detail}
                      side={row.side}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No linked proof or follow-through is staged"
                  detail="Related documents, tasks, and field notes will surface here when the shared local records connect directly to the selected change order."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Execution Posture"
              subtitle="The workspace is real, but execution still stays local-only until Build has its own backend."
            >
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Approval"
                  title={<strong>Live sends remain blocked</strong>}
                  detail="Approval emails, signature flows, and remote notifications are still intentionally disabled."
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Billing"
                  title={<strong>Invoice writes remain blocked</strong>}
                  detail="Invoice carryover is visible here, but no live finance writeback was introduced."
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Backend"
                  title={<strong>Build-only backend later</strong>}
                  detail="Future scope-control persistence should use Build resources only, never Volt reuse."
                />
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
