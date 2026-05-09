import React, { useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import PurchaseOrderActionWorkspace, {
  type PurchaseOrderActionId,
} from '../components/purchaseOrders/PurchaseOrderActionWorkspace'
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
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { PurchaseOrderWorkspaceItem } from '../lib/services/contracts'
import { getPurchaseOrderProgressLabel } from '../lib/services/purchaseOrderWorkspace'
import { formatCompactDate, formatCurrency, formatPercent } from '../utils/format'
import {
  getProjectDeliveryWatchPath,
  getProjectDetailPath,
  getVendorDetailPath,
} from '../utils/projectDetailRouting'
import { getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const focusFilters = [
  { id: 'all', label: 'All' },
  { id: 'draft', label: 'Drafts' },
  { id: 'approval-watch', label: 'Approval Watch' },
  { id: 'ready-to-issue', label: 'Ready To Issue' },
  { id: 'delivery-watch', label: 'Delivery Watch' },
  { id: 'invoice-watch', label: 'Invoice Watch' },
  { id: 'materials', label: 'Materials' },
  { id: 'subcontractors', label: 'Subs' },
  { id: 'received', label: 'Received' },
] as const

const partnerFilters = [
  { id: 'all', label: 'All Partners' },
  { id: 'vendor', label: 'Suppliers' },
  { id: 'subcontractor', label: 'Subs' },
] as const

const purchaseOrderViews = [
  { id: 'overview', label: 'Committed Queue' },
  { id: 'delivery', label: 'Delivery Watch' },
  { id: 'project', label: 'By Project' },
] as const

type PurchaseOrderFocus = (typeof focusFilters)[number]['id']
type PurchaseOrderPartnerFilter = (typeof partnerFilters)[number]['id']
type PurchaseOrderView = (typeof purchaseOrderViews)[number]['id']

function isPurchaseOrderFocus(value: string | null): value is PurchaseOrderFocus {
  return focusFilters.some((entry) => entry.id === value)
}

function isPurchaseOrderView(value: string | null): value is PurchaseOrderView {
  return purchaseOrderViews.some((entry) => entry.id === value)
}

function getStatusTone(item: PurchaseOrderWorkspaceItem) {
  if (item.purchaseOrder.status === 'approval-watch') return 'warning' as const
  if (item.purchaseOrder.status === 'draft') return 'neutral' as const
  if (item.purchaseOrder.status === 'received' || item.purchaseOrder.status === 'closed') {
    return 'success' as const
  }
  return 'info' as const
}

export default function PurchaseOrders() {
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const scopedVendorId = searchParams.get('vendor') ?? undefined
  const scopedRecordId = searchParams.get('record') ?? undefined
  const requestedFocusParam = searchParams.get('focus')
  const requestedViewParam = searchParams.get('view')
  const requestedFocus: PurchaseOrderFocus | null = isPurchaseOrderFocus(requestedFocusParam)
    ? requestedFocusParam
    : null
  const requestedViewMode: PurchaseOrderView | null = isPurchaseOrderView(requestedViewParam)
    ? requestedViewParam
    : null
  const [focus, setFocus] = useState<PurchaseOrderFocus>(requestedFocus ?? 'all')
  const [partnerKind, setPartnerKind] = useState<PurchaseOrderPartnerFilter>('all')
  const [viewMode, setViewMode] = useState<PurchaseOrderView>(requestedViewMode ?? 'overview')
  const [query, setQuery] = useState('')
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(scopedRecordId ?? null)
  const [activeAction, setActiveAction] = useState<PurchaseOrderActionId | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.purchaseOrders.getPurchaseOrderWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        vendorKind: partnerKind,
        vendorId: scopedVendorId,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, partnerKind, scopedProjectId, scopedVendorId],
  )

  const items = value?.items ?? []
  const laneRows =
    viewMode === 'delivery'
      ? value?.deliveryLane ?? []
      : viewMode === 'overview'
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
      setSelectedRecordId(null)
      return
    }

    if (!selectedRecordId || !items.some((item) => item.purchaseOrder.id === selectedRecordId)) {
      setSelectedRecordId(scopedRecordId ?? activeItems[0].purchaseOrder.id)
    }
  }, [items, laneRows, scopedRecordId, selectedRecordId])

  const selectedItem =
    laneRows.find((item) => item.purchaseOrder.id === selectedRecordId) ??
    items.find((item) => item.purchaseOrder.id === selectedRecordId) ??
    laneRows[0] ??
    items[0] ??
    null

  const noResults = !loading && value !== undefined && items.length === 0

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading purchase orders" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Committed cost data is not available in the current provider mode"
          detail={
            error ??
            'The purchase-order service could not return a local committed-cost workspace. Keep Build in mock mode until a dedicated backend exists.'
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

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'drafts',
      label: 'Drafts',
      value: String(value.summary.draftCount),
      detail: 'Shaping',
      tone: value.summary.draftCount ? 'info' : 'neutral',
    },
    {
      id: 'approval',
      label: 'Approval',
      value: String(value.summary.approvalWatchCount),
      detail: 'Blockers',
      tone: value.summary.approvalWatchCount ? 'warning' : 'success',
    },
    {
      id: 'delivery',
      label: 'Delivery',
      value: String(value.summary.deliveryWatchCount),
      detail: 'Arrival watch',
      tone: value.summary.deliveryWatchCount ? 'warning' : 'neutral',
    },
    {
      id: 'invoice',
      label: 'Invoice',
      value: String(value.summary.invoiceWatchCount),
      detail: 'Carryover',
      tone: value.summary.invoiceWatchCount ? 'warning' : 'neutral',
    },
    {
      id: 'open',
      label: 'Open Commitment',
      value: formatCurrency(value.summary.openCommittedValue),
      detail: formatCurrency(value.summary.committedValue),
      tone: 'info',
    },
  ]

  const viewMeta = {
    overview: {
      eyebrow: 'Active Workspace',
      title: 'Committed Cost Queue',
      subtitle: 'Buyout, issue, vendor, invoice carryover.',
      sectionTitle: 'Queue',
      sectionSubtitle: 'Draft, issued, received orders.',
    },
    delivery: {
      eyebrow: 'Delivery Watch',
      title: 'Receiving And Arrival Lane',
      subtitle: 'Delivery watch and field readiness.',
      sectionTitle: 'Delivery Watch',
      sectionSubtitle: 'Arrival timing and receiving posture.',
    },
    project: {
      eyebrow: 'Project Coverage',
      title: 'Project Buyout Coverage',
      subtitle: 'Buyout by job, not detached table.',
      sectionTitle: 'Project Coverage',
      sectionSubtitle: 'POs grouped by project.',
    },
  }[viewMode]

  const selectedProjectPurchasePath = selectedItem
    ? `/purchase-orders?project=${selectedItem.purchaseOrder.projectId}`
    : '/purchase-orders'
  const selectedFinancePath = selectedItem
    ? `/finance?project=${selectedItem.purchaseOrder.projectId}`
    : '/finance'

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Committed Cost Control"
          subtitle="Buyout, issue, delivery, carryover."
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
              {scopedVendorId ? (
                <span className="shell-status-chip shell-status-chip-light">Vendor scoped</span>
              ) : null}
            </>
          }
          actions={
            <>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setFocus('approval-watch')
                  setViewMode('overview')
                  setActiveAction('issue-po')
                }}
              >
                Review PO Watch
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setFocus('all')
                  setViewMode('overview')
                  setActiveAction('stage-po')
                }}
              >
                Stage PO
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setFocus('delivery-watch')
                  setViewMode('delivery')
                  setActiveAction('log-receipt')
                }}
              >
                Log Receipt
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
                {purchaseOrderViews.map((entry) => {
                  const count =
                    entry.id === 'delivery'
                      ? value.deliveryLane.length
                      : entry.id === 'project'
                        ? value.projectCoverage.length
                        : items.length

                  return (
                    <button
                      key={entry.id}
                      className={entry.id === viewMode ? 'projects-mode-button active' : 'projects-mode-button'}
                      type="button"
                      onClick={() => setViewMode(entry.id)}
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
                    type="button"
                    onClick={() => setFocus(entry.id)}
                  >
                    <span>{entry.label}</span>
                    <Badge tone="neutral">
                      {value.focusSummary.find((row) => row.id === entry.id)?.count ?? 0}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Partners</span>
              <div className="projects-mode-list">
                {partnerFilters.map((entry) => {
                  const count =
                    entry.id === 'all'
                      ? items.length
                      : items.filter((item) => item.purchaseOrder.vendorKind === entry.id).length

                  return (
                    <button
                      key={entry.id}
                      className={
                        entry.id === partnerKind ? 'projects-mode-button active' : 'projects-mode-button'
                      }
                      type="button"
                      onClick={() => setPartnerKind(entry.id)}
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
                    aria-label="Search purchase orders"
                    className="projects-search-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, PO, vendor, packet, delivery, or change-order note"
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {(scopedProjectId || scopedVendorId) ? (
                    <Link className="button button-secondary" to="/purchase-orders">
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
                subtitle="Release, receiving, closeout."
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
                <div className="purchase-orders-action-surface">
                  <PurchaseOrderActionWorkspace actionId={activeAction} item={selectedItem} />
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No visible commitments"
                subtitle="The current search and filters returned no committed-cost rows."
              >
                <PageInlineState
                  tone="neutral"
                  title="Reset the current workbench controls"
                  detail="Clear the current view, focus, partner filter, or search terms to bring committed-cost rows back into view."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={viewMeta.sectionTitle}
                  subtitle={viewMeta.sectionSubtitle}
                  actions={
                    selectedItem ? (
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={selectedProjectPurchasePath}>
                          Project PO View
                        </Link>
                        <Link className="button button-secondary" to={selectedFinancePath}>
                          Open Finance
                        </Link>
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
                            detail={`${project.clientName} · ${project.totalOrders} PO${project.totalOrders === 1 ? '' : 's'} · ${formatCurrency(project.committedValue)} committed`}
                            meta={
                              <>
                                <span>{project.deliveryWatchCount} delivery watch</span>
                                <span>{project.invoiceWatchCount} invoice watch</span>
                                <span>{project.approvalWatchCount} approval watch</span>
                              </>
                            }
                            to={`/purchase-orders?project=${project.projectId}`}
                            side={
                              <div className="purchase-orders-feed-side">
                                <strong>{formatCurrency(project.committedValue)}</strong>
                                <span>{project.totalOrders} commitments</span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDeliveryWatchPath(project.projectId)}
                                >
                                  Delivery Board
                                </Link>
                              </div>
                            }
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No project coverage is visible"
                        detail="Project buyout coverage will appear here once committed-cost rows are available in the current scope."
                      />
                    )
                  ) : laneRows.length ? (
                    <ProjectsWorkspaceFeed>
                      {laneRows.map((item) => (
                        <ProjectsWorkspaceFeedRow
                          key={item.purchaseOrder.id}
                          eyebrow={`${item.purchaseOrder.projectName} · ${item.purchaseOrder.phase}`}
                          title={
                            <span className="row-title">
                              <span>{item.purchaseOrder.title}</span>
                              <Badge tone={getStatusTone(item)}>{item.purchaseOrder.status}</Badge>
                              <PageTag tone="neutral">{item.purchaseOrder.vendorKind}</PageTag>
                            </span>
                          }
                          detail={`${item.purchaseOrder.vendorName} · ${item.purchaseOrder.poNumber} · ${item.attentionNote}`}
                          meta={
                            <>
                              <span>{formatCurrency(item.purchaseOrder.amount)} committed</span>
                              <span>{getPurchaseOrderProgressLabel(item)}</span>
                              <span>{item.purchaseOrder.nextAction}</span>
                            </>
                          }
                          side={
                            <div className="purchase-orders-feed-side">
                              <strong>{formatCurrency(item.purchaseOrder.amount)}</strong>
                              <span>{getPurchaseOrderProgressLabel(item)}</span>
                              <div className="purchase-orders-feed-actions">
                                <PageTag tone={item.attentionTone}>
                                  {item.deliveryWatch
                                    ? 'delivery'
                                    : item.invoiceWatch
                                      ? 'invoice'
                                      : item.readyToIssue
                                        ? 'issue'
                                        : 'watch'}
                                </PageTag>
                                <button
                                  className={
                                    item.purchaseOrder.id === selectedRecordId
                                      ? 'button'
                                      : 'button button-secondary'
                                  }
                                  type="button"
                                  onClick={() => setSelectedRecordId(item.purchaseOrder.id)}
                                >
                                  {item.purchaseOrder.id === selectedRecordId
                                    ? 'Previewing'
                                    : 'Preview'}
                                </button>
                              </div>
                            </div>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No purchase-order rows are visible"
                      detail="The current scope does not have any committed-cost rows to display in this view yet."
                    />
                  )}
                </ProjectsPanelSection>

                {viewMode === 'overview' ? (
                  <ProjectsPanelSection
                    title="Watch Lanes"
                    subtitle="Keep release blockers and invoice carryover close without turning the page back into a card wall."
                  >
                    <div className="purchase-orders-watch-grid">
                      <div className="purchase-orders-watch-column">
                        <span className="projects-mode-group-title">Approval Watch</span>
                        {value.approvalLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.approvalLane.slice(0, 4).map((item) => (
                              <ProjectsWorkspaceFeedRow
                                key={item.purchaseOrder.id}
                                title={<strong>{item.purchaseOrder.title}</strong>}
                                detail={`${item.purchaseOrder.vendorName} · ${item.purchaseOrder.nextAction}`}
                                side={<PageTag tone="warning">approval</PageTag>}
                              />
                            ))}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No approval-watch POs"
                            detail="Release blockers will surface here when a packet is still incomplete before issue."
                          />
                        )}
                      </div>
                      <div className="purchase-orders-watch-column">
                        <span className="projects-mode-group-title">Invoice Carryover</span>
                        {value.invoiceLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.invoiceLane.slice(0, 4).map((item) => (
                              <ProjectsWorkspaceFeedRow
                                key={item.purchaseOrder.id}
                                title={<strong>{item.purchaseOrder.title}</strong>}
                                detail={`${item.purchaseOrder.vendorName} · ${formatCurrency(item.purchaseOrder.billedValue)} billed against ${formatCurrency(item.purchaseOrder.amount)}`}
                                side={
                                  <PageTag tone={item.invoiceWatch ? 'warning' : 'success'}>
                                    invoice
                                  </PageTag>
                                }
                              />
                            ))}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No invoice-watch commitments"
                            detail="Invoice carryover will show here when commitment value is ahead of vendor billing."
                          />
                        )}
                      </div>
                    </div>
                  </ProjectsPanelSection>
                ) : (
                  <ProjectsPanelSection
                    title="Vendor Coverage"
                    subtitle="Partner-level committed-cost posture tied back to issue, delivery, and invoice clarity."
                  >
                    <ProjectsWorkspaceFeed>
                      {value.vendorCoverage.map((vendor) => (
                        <ProjectsWorkspaceFeedRow
                          key={vendor.vendorId}
                          title={
                            <span className="row-title">
                              <span>{vendor.vendorName}</span>
                              <PageTag tone="neutral">{vendor.vendorKind}</PageTag>
                            </span>
                          }
                          detail={`${vendor.totalOrders} PO${vendor.totalOrders === 1 ? '' : 's'} · ${formatCurrency(vendor.committedValue)} committed`}
                          meta={
                            <>
                              <span>{vendor.deliveryWatchCount} delivery watch</span>
                              <span>{vendor.invoiceWatchCount} invoice watch</span>
                              <span>{vendor.paymentWatchStatus} payment posture</span>
                            </>
                          }
                          to={`/purchase-orders?vendor=${vendor.vendorId}`}
                          side={
                            <PageTag
                              tone={
                                !vendor.packetReady
                                  ? 'danger'
                                  : vendor.invoiceWatchCount || vendor.deliveryWatchCount
                                    ? 'warning'
                                    : 'success'
                              }
                            >
                              vendor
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
              title="Selected Commitment"
              subtitle="Packet, vendor, and project budget posture for the active committed-cost record."
            >
              {selectedItem ? (
                <div className="purchase-orders-highlight">
                  <div className="row-title">
                    <strong>{selectedItem.purchaseOrder.title}</strong>
                    <Badge tone={getStatusTone(selectedItem)}>
                      {selectedItem.purchaseOrder.status}
                    </Badge>
                    <PageTag tone="neutral">{selectedItem.purchaseOrder.vendorKind}</PageTag>
                  </div>
                  <div className="purchase-orders-detail-grid">
                    <div>
                      <span>PO</span>
                      <strong>{selectedItem.purchaseOrder.poNumber}</strong>
                    </div>
                    <div>
                      <span>Committed</span>
                      <strong>{formatCurrency(selectedItem.purchaseOrder.amount)}</strong>
                    </div>
                    <div>
                      <span>Received</span>
                      <strong>{formatCurrency(selectedItem.purchaseOrder.receivedValue)}</strong>
                    </div>
                    <div>
                      <span>Progress</span>
                      <strong>{formatPercent(selectedItem.receivedPercent)}</strong>
                    </div>
                  </div>
                  <p>{selectedItem.attentionNote}</p>
                  <div className="purchase-orders-feed-actions">
                    <Link
                      className="button button-secondary"
                      to={getProjectDetailPath(selectedItem.purchaseOrder.projectId, 'Budget')}
                    >
                      Project Budget
                    </Link>
                    {selectedItem.linkedVendor ? (
                      <Link
                        className="button button-secondary"
                        to={getVendorDetailPath(
                          selectedItem.linkedVendor.id,
                          selectedItem.purchaseOrder.projectId,
                        )}
                      >
                        Vendor Workspace
                      </Link>
                    ) : null}
                    <Link
                      className="button button-secondary"
                      to={getProjectDeliveryWatchPath(selectedItem.purchaseOrder.projectId)}
                    >
                      Delivery Board
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No purchase order selected"
                  detail="Pick a PO from the queue to restore packet, receiving, and project-budget context."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Packet Readiness"
              subtitle="The minimum release and downstream-finance posture that should exist before a commitment is treated as clean."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.packetChecklist.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.id}
                      title={
                        <span className="row-title">
                          <span>{entry.label}</span>
                          <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                        </span>
                      }
                      detail={entry.detail}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No packet checklist loaded"
                  detail="Select a PO to review release and document posture."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Line Rollup"
              subtitle="Compact line detail until the team explicitly opens a deeper committed-cost action."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.lineRollup.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.id}
                      title={
                        <span className="row-title">
                          <span>{entry.label}</span>
                          <PageTag tone="neutral">{entry.budgetCategory}</PageTag>
                        </span>
                      }
                      detail={entry.detail}
                      side={
                        <PageTag
                          tone={
                            entry.status === 'ready'
                              ? 'success'
                              : entry.status === 'watch'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {formatCurrency(entry.amount)}
                        </PageTag>
                      }
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No line rollup loaded"
                  detail="Select a PO to restore the current buyout line posture."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Receiving And Invoice Watch"
              subtitle="The project budget should keep showing where money is committed, received, and still waiting on vendor billing."
            >
              {selectedItem ? (
                <div className="purchase-orders-detail-grid">
                  <div>
                    <span>Target delivery</span>
                    <strong>
                      {selectedItem.purchaseOrder.targetDeliveryDate
                        ? formatCompactDate(selectedItem.purchaseOrder.targetDeliveryDate)
                        : 'TBD'}
                    </strong>
                  </div>
                  <div>
                    <span>Invoice status</span>
                    <strong>{selectedItem.purchaseOrder.invoiceStatus}</strong>
                  </div>
                  <div>
                    <span>Waiver</span>
                    <strong>{selectedItem.purchaseOrder.lienWaiverStatus}</strong>
                  </div>
                  <div>
                    <span>Remaining</span>
                    <strong>{formatCurrency(selectedItem.remainingValue)}</strong>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No receiving watch loaded"
                  detail="Select a PO to restore arrival timing, waiver posture, and invoice carryover detail."
                />
              )}
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
