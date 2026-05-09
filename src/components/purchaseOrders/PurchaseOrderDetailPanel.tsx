import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { PurchaseOrderWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency, formatPercent } from '../../utils/format'
import {
  getProjectDeliveryWatchPath,
  getProjectDetailPath,
  getVendorDetailPath,
} from '../../utils/projectDetailRouting'
import { getTristateTone } from '../../utils/toneMappers'


function getStatusTone(item: PurchaseOrderWorkspaceItem) {
  if (item.purchaseOrder.status === 'approval-watch') return 'warning' as const
  if (item.purchaseOrder.status === 'draft') return 'neutral' as const
  if (item.purchaseOrder.status === 'received' || item.purchaseOrder.status === 'closed') {
    return 'success' as const
  }
  return 'info' as const
}

export default function PurchaseOrderDetailPanel({
  item,
}: {
  item: PurchaseOrderWorkspaceItem | null
}) {
  if (!item) {
    return (
      <Card
        title="Selected Commitment"
        subtitle="Packet and receiving review."
      >
        <PageInlineState
          tone="neutral"
          title="No purchase order is selected yet"
          detail="PO review and budget."
        />
      </Card>
    )
  }

  return (
    <div className="page-rail-stack">
      <Card
        title="Selected Commitment"
        subtitle="Packet and budget posture."
      >
        <div className="stack">
          <div className="row-title">
            <strong>{item.purchaseOrder.title}</strong>
            <Badge tone={getStatusTone(item)}>{item.purchaseOrder.status}</Badge>
            <PageTag tone="neutral">{item.purchaseOrder.vendorKind}</PageTag>
          </div>

          <div className="detail-grid">
            <div className="detail-item">
              <span>PO</span>
              <strong>{item.purchaseOrder.poNumber}</strong>
            </div>
            <div className="detail-item">
              <span>Committed</span>
              <strong>{formatCurrency(item.purchaseOrder.amount)}</strong>
            </div>
            <div className="detail-item">
              <span>Received</span>
              <strong>{formatCurrency(item.purchaseOrder.receivedValue)}</strong>
            </div>
            <div className="detail-item">
              <span>Progress</span>
              <strong>{formatPercent(item.receivedPercent)}</strong>
            </div>
          </div>

          <PageInlineState
            tone={item.attentionTone}
            title={
              item.approvalsWaiting
                ? 'This PO is still waiting on approval'
                : item.deliveryWatch
                  ? 'This PO is affecting live delivery timing'
                  : item.invoiceWatch
                    ? 'This PO still needs invoice carryover'
                    : 'This PO is currently moving cleanly'
            }
            detail={item.attentionNote}
          />

          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(item.purchaseOrder.projectId, 'Budget')}>
              Project Budget
            </Link>
            {item.linkedVendor ? (
              <Link
                className="button button-secondary"
                to={getVendorDetailPath(item.linkedVendor.id, item.purchaseOrder.projectId)}
              >
                Vendor Workspace
              </Link>
            ) : null}
            <Link
              className="button button-secondary"
              to={getProjectDeliveryWatchPath(item.purchaseOrder.projectId)}
            >
              Delivery Board
            </Link>
            <Link
              className="button button-secondary"
              to={`/purchase-orders?project=${item.purchaseOrder.projectId}`}
            >
              Project PO View
            </Link>
          </PageActionBar>
        </div>
      </Card>

      <Card
        title="Packet Readiness"
        subtitle="Release posture minimum."
      >
        <div className="stack">
          {item.packetChecklist.map((entry) => (
            <PageDataRow
              key={entry.id}
              title={
                <div className="row-title">
                  <strong>{entry.label}</strong>
                  <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                </div>
              }
              detail={entry.detail}
            />
          ))}
        </div>
      </Card>

      <Card
        title="Line Rollup"
        subtitle="Compact PO detail."
      >
        <div className="stack">
          {item.lineRollup.map((entry) => (
            <PageDataRow
              key={entry.id}
              title={
                <div className="row-title">
                  <strong>{entry.label}</strong>
                  <PageTag tone="neutral">{entry.budgetCategory}</PageTag>
                </div>
              }
              detail={entry.detail}
              side={
                <PageTag tone={entry.status === 'ready' ? 'success' : entry.status === 'watch' ? 'warning' : 'danger'}>
                  {formatCurrency(entry.amount)}
                </PageTag>
              }
            />
          ))}
        </div>
      </Card>

      <Card
        title="Workflow Paths"
        subtitle="Control routed to lanes."
      >
        <div className="stack">
          {item.workflowPaths.map((entry) => (
            <PageDataRow
              key={entry.id}
              to={entry.route}
              title={
                <div className="row-title">
                  <strong>{entry.label}</strong>
                  <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                </div>
              }
              detail={entry.detail}
            />
          ))}
        </div>
      </Card>

      <Card
        title="Receiving And Invoice Watch"
        subtitle="Budget visibility ongoing."
      >
        <div className="detail-grid">
          <div className="detail-item">
            <span>Target delivery</span>
            <strong>
              {item.purchaseOrder.targetDeliveryDate
                ? formatCompactDate(item.purchaseOrder.targetDeliveryDate)
                : 'TBD'}
            </strong>
          </div>
          <div className="detail-item">
            <span>Invoice status</span>
            <strong>{item.purchaseOrder.invoiceStatus}</strong>
          </div>
          <div className="detail-item">
            <span>Waiver</span>
            <strong>{item.purchaseOrder.lienWaiverStatus}</strong>
          </div>
          <div className="detail-item">
            <span>Remaining</span>
            <strong>{formatCurrency(item.remainingValue)}</strong>
          </div>
        </div>
      </Card>
    </div>
  )
}
