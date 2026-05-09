import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type { PurchaseOrderWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'

export type PurchaseOrderActionId =
  | 'stage-po'
  | 'issue-po'
  | 'log-receipt'
  | 'close-commitment'

export type PurchaseOrderDraftStatus = 'staged' | 'saved-for-later'

export interface PurchaseOrderActionDraft {
  actionId: PurchaseOrderActionId
  values: Record<string, string>
  status: PurchaseOrderDraftStatus
  capturedAt: string
}

function getPrimaryLabel(item: PurchaseOrderWorkspaceItem | null) {
  return item?.purchaseOrder.title ?? 'No active PO selected'
}

function buildInitialValues(
  actionId: PurchaseOrderActionId,
  item: PurchaseOrderWorkspaceItem | null,
): Record<string, string> {
  switch (actionId) {
    case 'stage-po':
      return {
        project: item?.purchaseOrder.projectName ?? 'Select project',
        vendor: item?.purchaseOrder.vendorName ?? 'Select vendor',
        budgetCategory: item?.purchaseOrder.budgetCategory ?? 'Materials',
        targetDelivery: item?.purchaseOrder.targetDeliveryDate ?? '2026-03-31',
        scopeNote:
          item?.purchaseOrder.nextAction ??
          'Capture scope, quote posture, approvals, delivery timing, and what should carry into committed cost once the PO is released.',
      }
    case 'issue-po':
      return {
        approvalOwner: item?.purchaseOrder.approvalOwner ?? 'Approval owner',
        packetStatus: item?.purchaseOrder.packetStatus ?? 'ready',
        lienWaiver: item?.purchaseOrder.lienWaiverStatus ?? 'needed',
        deliveryStatus: item?.purchaseOrder.deliveryStatus ?? 'scheduled',
      }
    case 'log-receipt':
      return {
        po: item?.purchaseOrder.poNumber ?? 'PO number',
        receivedValue: formatCurrency(item?.purchaseOrder.receivedValue ?? 0),
        deliveryStatus: item?.purchaseOrder.deliveryStatus ?? 'partial',
        invoiceStatus: item?.purchaseOrder.invoiceStatus ?? 'waiting-vendor',
        receivingNote:
          item?.attentionNote ??
          'Capture partial receipt, damaged items, reschedule notes, and what still needs to land before the project can move forward.',
      }
    case 'close-commitment':
      return {
        invoicePosture: item?.purchaseOrder.invoiceStatus ?? 'posted',
        waiverPosture: item?.purchaseOrder.lienWaiverStatus ?? 'received',
        closeStatus: item?.purchaseOrder.status ?? 'closed',
        linkedProjectLane: item?.linkedProject?.name ?? 'Project detail',
      }
  }
}

function isFormReady(actionId: PurchaseOrderActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'stage-po':
      return Boolean(values.project?.trim() && values.vendor?.trim() && values.scopeNote?.trim())
    case 'issue-po':
      return Boolean(values.approvalOwner?.trim() && values.packetStatus?.trim())
    case 'log-receipt':
      return Boolean(values.po?.trim() && values.receivingNote?.trim())
    case 'close-commitment':
      return Boolean(values.closeStatus?.trim())
  }
}

function describeDraft(actionId: PurchaseOrderActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'stage-po':
      return `PO draft for “${values.project || 'project'}” captured locally.`
    case 'issue-po':
      return `PO release packet captured locally.`
    case 'log-receipt':
      return `Receipt note for PO ${values.po || ''} captured locally.`
    case 'close-commitment':
      return `Close-commitment note captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: PurchaseOrderDraftStatus) => void
  primaryLabel: string
  secondaryLabel: string
}

function CommitButtons({ ready, onCommit, primaryLabel, secondaryLabel }: CommitButtonsProps) {
  return (
    <PageActionBar>
      <button
        className="button"
        type="button"
        disabled={!ready}
        onClick={() => onCommit('staged')}
      >
        {primaryLabel}
      </button>
      <button
        className="button button-secondary"
        type="button"
        disabled={!ready}
        onClick={() => onCommit('saved-for-later')}
      >
        {secondaryLabel}
      </button>
    </PageActionBar>
  )
}

export default function PurchaseOrderActionWorkspace({
  actionId,
  item,
  onCommitDraft,
}: {
  actionId: PurchaseOrderActionId
  item: PurchaseOrderWorkspaceItem | null
  onCommitDraft?: (draft: PurchaseOrderActionDraft) => void
}) {
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, item),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, item))
  }, [actionId, item])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: PurchaseOrderDraftStatus) => {
    if (!ready) return
    const draft: PurchaseOrderActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'stage-po') {
    return (
      <div className="stack">
        <Card title="Stage Purchase Order Draft" subtitle="PO prep and vendor posture.">
          <div className="settings-editor-grid">
            <label>
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label>
              <span>Vendor / trade partner</span>
              <input value={values.vendor ?? ''} onChange={updateValue('vendor')} />
            </label>
            <label>
              <span>Budget category</span>
              <input
                value={values.budgetCategory ?? ''}
                onChange={updateValue('budgetCategory')}
              />
            </label>
            <label>
              <span>Target delivery</span>
              <input
                value={values.targetDelivery ?? ''}
                onChange={updateValue('targetDelivery')}
              />
            </label>
            <label className="settings-editor-span-full">
              <span>Scope and buyout note</span>
              <textarea
                rows={5}
                value={values.scopeNote ?? ''}
                onChange={updateValue('scopeNote')}
              />
            </label>
          </div>
        </Card>

        <Card title="Why This Matters" subtitle="Committed cost visibility.">
          <PageInlineState
            tone="info"
            title="Builder-grade cost control starts at buyout, not after-the-fact expense posting"
            detail="PO layer connects to budget."
          />
          {successState}
        </Card>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage PO Draft"
          secondaryLabel="Save Buyout Note"
        />
      </div>
    )
  }

  if (actionId === 'issue-po') {
    return (
      <div className="stack">
        <Card title="Issue Purchase Order" subtitle="Release and packet posture.">
          <div className="finance-linked-context-grid">
            <div>
              <span className="helper-text">PO</span>
              <strong>{item?.purchaseOrder.poNumber ?? 'Draft PO'}</strong>
            </div>
            <div>
              <span className="helper-text">Committed value</span>
              <strong>{formatCurrency(item?.purchaseOrder.amount ?? 0)}</strong>
            </div>
            <div>
              <span className="helper-text">Vendor</span>
              <strong>{item?.purchaseOrder.vendorName ?? 'Vendor'}</strong>
            </div>
            <div>
              <span className="helper-text">Issue target</span>
              <strong>
                {item?.purchaseOrder.nextActionDate
                  ? formatCompactDate(item.purchaseOrder.nextActionDate)
                  : 'TBD'}
              </strong>
            </div>
          </div>

          <div className="settings-editor-grid">
            <label>
              <span>Approval owner</span>
              <input
                value={values.approvalOwner ?? ''}
                onChange={updateValue('approvalOwner')}
              />
            </label>
            <label>
              <span>Packet status</span>
              <input value={values.packetStatus ?? ''} onChange={updateValue('packetStatus')} />
            </label>
            <label>
              <span>Lien waiver</span>
              <input value={values.lienWaiver ?? ''} onChange={updateValue('lienWaiver')} />
            </label>
            <label>
              <span>Delivery status</span>
              <input
                value={values.deliveryStatus ?? ''}
                onChange={updateValue('deliveryStatus')}
              />
            </label>
          </div>
        </Card>

        <Card title="Release Checklist" subtitle="Release posture visibility.">
          <div className="page-pill-row">
            {(item?.packetChecklist ?? []).map((entry) => (
              <PageTag
                key={entry.id}
                tone={
                  entry.status === 'ready'
                    ? 'success'
                    : entry.status === 'watch'
                      ? 'warning'
                      : 'danger'
                }
              >
                {entry.label}
              </PageTag>
            ))}
          </div>
          {successState}
        </Card>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Issue Packet"
          secondaryLabel="Save Release Note"
        />
      </div>
    )
  }

  if (actionId === 'log-receipt') {
    return (
      <div className="stack">
        <Card title="Log Delivery / Receipt" subtitle="Receipt and invoice timing.">
          <div className="settings-editor-grid">
            <label>
              <span>PO</span>
              <input value={values.po ?? ''} onChange={updateValue('po')} />
            </label>
            <label>
              <span>Received value</span>
              <input
                value={values.receivedValue ?? ''}
                onChange={updateValue('receivedValue')}
              />
            </label>
            <label>
              <span>Delivery status</span>
              <input
                value={values.deliveryStatus ?? ''}
                onChange={updateValue('deliveryStatus')}
              />
            </label>
            <label>
              <span>Invoice status</span>
              <input
                value={values.invoiceStatus ?? ''}
                onChange={updateValue('invoiceStatus')}
              />
            </label>
            <label className="settings-editor-span-full">
              <span>Receiving note</span>
              <textarea
                rows={5}
                value={values.receivingNote ?? ''}
                onChange={updateValue('receivingNote')}
              />
            </label>
          </div>
          {successState}
        </Card>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Receipt Note"
          secondaryLabel="Save Delivery Watch"
        />
      </div>
    )
  }

  // close-commitment
  return (
    <div className="stack">
      <Card title="Close Commitment" subtitle="Closeout and budget carryover.">
        <div className="finance-linked-context-grid">
          <div>
            <span className="helper-text">PO</span>
            <strong>{getPrimaryLabel(item)}</strong>
          </div>
          <div>
            <span className="helper-text">Committed</span>
            <strong>{formatCurrency(item?.purchaseOrder.amount ?? 0)}</strong>
          </div>
          <div>
            <span className="helper-text">Received</span>
            <strong>{formatCurrency(item?.purchaseOrder.receivedValue ?? 0)}</strong>
          </div>
          <div>
            <span className="helper-text">Billed</span>
            <strong>{formatCurrency(item?.purchaseOrder.billedValue ?? 0)}</strong>
          </div>
        </div>

        <div className="settings-editor-grid">
          <label>
            <span>Invoice posture</span>
            <input
              value={values.invoicePosture ?? ''}
              onChange={updateValue('invoicePosture')}
            />
          </label>
          <label>
            <span>Waiver posture</span>
            <input value={values.waiverPosture ?? ''} onChange={updateValue('waiverPosture')} />
          </label>
          <label>
            <span>Close status</span>
            <input value={values.closeStatus ?? ''} onChange={updateValue('closeStatus')} />
          </label>
          <label>
            <span>Linked project lane</span>
            <input
              value={values.linkedProjectLane ?? ''}
              onChange={updateValue('linkedProjectLane')}
            />
          </label>
        </div>
        {successState}
      </Card>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Close Note"
        secondaryLabel="Save Carryover Watch"
      />
    </div>
  )
}
