import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  ChangeOrderWorkspaceItem,
  ChangeOrderWorkspaceView,
} from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'

export type ChangeOrderActionId =
  | 'stage-change-order'
  | 'request-approval'
  | 'log-decision'
  | 'update-impact'
  | 'review-packet'

export type ChangeOrderDraftStatus = 'staged' | 'saved-for-later'

export interface ChangeOrderActionDraft {
  actionId: ChangeOrderActionId
  values: Record<string, string>
  status: ChangeOrderDraftStatus
  capturedAt: string
}

function getTone(actionId: ChangeOrderActionId) {
  if (actionId === 'request-approval') return 'warning' as const
  if (actionId === 'update-impact') return 'danger' as const
  if (actionId === 'log-decision') return 'success' as const
  if (actionId === 'review-packet') return 'info' as const
  return 'neutral' as const
}

function buildInitialValues(
  actionId: ChangeOrderActionId,
  primaryChangeOrder: ChangeOrderWorkspaceItem | null,
  primaryProject: ChangeOrderWorkspaceView['projectSnapshots'][number] | undefined,
): Record<string, string> {
  switch (actionId) {
    case 'stage-change-order':
      return {
        project:
          primaryChangeOrder?.changeOrder.projectName ?? primaryProject?.projectName ?? '',
        requestedBy: primaryChangeOrder?.changeOrder.requestedBy ?? 'Owner / PM',
        scopeTitle:
          primaryChangeOrder?.changeOrder.title ?? 'Scope revision / alternate request',
        originalScopeReference:
          primaryChangeOrder?.changeOrder.originalScopeReference ?? 'Original contract scope',
        addedCost: String(primaryChangeOrder?.changeOrder.addedCost ?? 4500),
        timeExtensionDays: String(primaryChangeOrder?.changeOrder.timeExtensionDays ?? 2),
        scopeNote:
          primaryChangeOrder?.changeOrder.description ??
          'Capture the requested scope shift, who asked for it, what proof belongs with it, and how cost and schedule posture change.',
      }
    case 'request-approval':
      return {
        project: primaryChangeOrder?.changeOrder.projectName ?? '',
        changeOrder: primaryChangeOrder?.changeOrder.title ?? '',
        approvalOwner: primaryChangeOrder?.clientName ?? 'Owner / investor',
        decisionTargetDate: '2026-03-25',
        approvalNote:
          primaryChangeOrder?.changeOrder.invoiceImpact ??
          'Summarize the owner decision needed, packet contents, billing consequence, and whether schedule hold points exist.',
      }
    case 'log-decision':
      return {
        project: primaryChangeOrder?.changeOrder.projectName ?? '',
        decision: primaryChangeOrder?.changeOrder.approvalStatus ?? 'Approved',
        signedDoc: primaryChangeOrder?.changeOrder.signedDoc ?? 'CO-12 signed.pdf',
        invoiceImpact: primaryChangeOrder?.changeOrder.invoiceImpact ?? 'Included on next draw',
        decisionNote:
          'Capture approval result, signature posture, billing consequence, and whether schedule or scope sequencing changed because of the decision.',
      }
    case 'update-impact':
      return {
        project: primaryChangeOrder?.changeOrder.projectName ?? '',
        netChangeValue: String(primaryChangeOrder?.netValue ?? 0),
        addedCost: String(primaryChangeOrder?.changeOrder.addedCost ?? 0),
        timeImpact: String(primaryChangeOrder?.changeOrder.timeExtensionDays ?? 0),
        impactNote:
          primaryChangeOrder?.marginRisk || primaryChangeOrder?.scheduleRisk
            ? 'Capture why this CO changes margin, milestone timing, or owner expectations.'
            : 'Capture what changed in cost and schedule and whether downstream billing or procurement should react.',
      }
    case 'review-packet':
      return {
        project: primaryChangeOrder?.changeOrder.projectName ?? '',
        changeOrder: primaryChangeOrder?.changeOrder.title ?? '',
        packetStatus: primaryChangeOrder?.packetReady ? 'Ready' : 'Needs support docs',
        linkedDocs: String(primaryChangeOrder?.linkedDocuments.length ?? 0),
        packetReviewNote:
          'Capture whether proposal backup, signed owner approval, photos, or schedule proof are complete enough for approval and billing handoff.',
      }
  }
}

function isFormReady(actionId: ChangeOrderActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'stage-change-order':
      return Boolean(values.scopeTitle?.trim() && values.scopeNote?.trim())
    case 'request-approval':
      return Boolean(values.approvalNote?.trim())
    case 'log-decision':
      return Boolean(values.decisionNote?.trim())
    case 'update-impact':
      return Boolean(values.impactNote?.trim())
    case 'review-packet':
      return Boolean(values.packetReviewNote?.trim())
  }
}

function describeDraft(actionId: ChangeOrderActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'stage-change-order':
      return `Change order draft for “${project}” captured locally.`
    case 'request-approval':
      return `Approval request for “${project}” captured locally.`
    case 'log-decision':
      return `Decision note for “${project}” captured locally.`
    case 'update-impact':
      return `Impact update for “${project}” captured locally.`
    case 'review-packet':
      return `Packet review for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: ChangeOrderDraftStatus) => void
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

export default function ChangeOrderActionWorkspace({
  actionId,
  selectedChangeOrder,
  view,
  onCommitDraft,
}: {
  actionId: ChangeOrderActionId
  selectedChangeOrder: ChangeOrderWorkspaceItem | null
  view: ChangeOrderWorkspaceView
  onCommitDraft?: (draft: ChangeOrderActionDraft) => void
}) {
  const primaryChangeOrder = selectedChangeOrder ?? view.changeOrders[0] ?? null
  const primaryProject = view.projectSnapshots[0]

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, primaryChangeOrder, primaryProject),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, primaryChangeOrder, primaryProject))
  }, [actionId, primaryChangeOrder, primaryProject])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: ChangeOrderDraftStatus) => {
    if (!ready) return
    const draft: ChangeOrderActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'stage-change-order') {
    return (
      <Card
        className="change-orders-action-workspace"
        title="Stage Change Order Draft"
        subtitle="Scope-change intake and billing prep."
      >
        <div className="change-orders-action-layout">
          <div className="change-orders-form-grid">
            <label className="change-orders-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="change-orders-field">
              <span>Requested by</span>
              <input value={values.requestedBy ?? ''} onChange={updateValue('requestedBy')} />
            </label>
            <label className="change-orders-field">
              <span>Scope title</span>
              <input value={values.scopeTitle ?? ''} onChange={updateValue('scopeTitle')} />
            </label>
            <label className="change-orders-field">
              <span>Original scope reference</span>
              <input
                value={values.originalScopeReference ?? ''}
                onChange={updateValue('originalScopeReference')}
              />
            </label>
            <label className="change-orders-field">
              <span>Added cost</span>
              <input value={values.addedCost ?? ''} onChange={updateValue('addedCost')} />
            </label>
            <label className="change-orders-field">
              <span>Time extension days</span>
              <input
                value={values.timeExtensionDays ?? ''}
                onChange={updateValue('timeExtensionDays')}
              />
            </label>
            <label className="change-orders-field change-orders-field-span-two">
              <span>Scope note</span>
              <textarea
                className="change-orders-textarea"
                value={values.scopeNote ?? ''}
                onChange={updateValue('scopeNote')}
              />
            </label>
          </div>

          <aside className="change-orders-action-side">
            <PageInlineState
              tone="info"
              title="Change orders stay source-record first"
              detail="Scope, approval, billing, and documents belong in the CO record."
            />
            {successState}
            <div className="change-orders-side-note">
              <strong>Why this matters</strong>
              <p>
                Approval workflow, signed backup, and invoice impact can move to a real backend
                later without changing the page structure or data boundary.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage CO Draft"
          secondaryLabel="Hold For Scope Review"
        />
      </Card>
    )
  }

  if (actionId === 'request-approval') {
    return (
      <Card
        className="change-orders-action-workspace"
        title="Request Approval"
        subtitle="Scope, cost, and time impact approval."
      >
        <div className="change-orders-action-layout">
          <div className="change-orders-form-grid">
            <label className="change-orders-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="change-orders-field">
              <span>Change order</span>
              <input value={values.changeOrder ?? ''} onChange={updateValue('changeOrder')} />
            </label>
            <label className="change-orders-field">
              <span>Approval owner</span>
              <input value={values.approvalOwner ?? ''} onChange={updateValue('approvalOwner')} />
            </label>
            <label className="change-orders-field">
              <span>Decision target date</span>
              <input
                value={values.decisionTargetDate ?? ''}
                onChange={updateValue('decisionTargetDate')}
              />
            </label>
            <label className="change-orders-field change-orders-field-span-two">
              <span>Approval note</span>
              <textarea
                className="change-orders-textarea"
                value={values.approvalNote ?? ''}
                onChange={updateValue('approvalNote')}
              />
            </label>
          </div>

          <aside className="change-orders-action-side">
            <PageInlineState
              tone="warning"
              title="Approval watch should stay visible until resolved"
              detail="Approval request stays tied to the scope record."
            />
            {successState}
            <div className="change-orders-side-note">
              <strong>Current approval queue</strong>
              <p>
                {view.summary.awaitingApproval} change order
                {view.summary.awaitingApproval === 1 ? '' : 's'} still need approval in the
                visible set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Approval Request"
          secondaryLabel="Keep In Approval Lane"
        />
      </Card>
    )
  }

  if (actionId === 'log-decision') {
    return (
      <Card
        className="change-orders-action-workspace"
        title="Log Approval Decision"
        subtitle="Decision, signature, and billing posture."
      >
        <div className="change-orders-action-layout">
          <div className="change-orders-form-grid">
            <label className="change-orders-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="change-orders-field">
              <span>Decision</span>
              <input value={values.decision ?? ''} onChange={updateValue('decision')} />
            </label>
            <label className="change-orders-field">
              <span>Signed doc</span>
              <input value={values.signedDoc ?? ''} onChange={updateValue('signedDoc')} />
            </label>
            <label className="change-orders-field">
              <span>Invoice impact</span>
              <input
                value={values.invoiceImpact ?? ''}
                onChange={updateValue('invoiceImpact')}
              />
            </label>
            <label className="change-orders-field change-orders-field-span-two">
              <span>Decision note</span>
              <textarea
                className="change-orders-textarea"
                value={values.decisionNote ?? ''}
                onChange={updateValue('decisionNote')}
              />
            </label>
          </div>

          <aside className="change-orders-action-side">
            <PageInlineState
              tone="success"
              title="Decision history should stay tied to the CO record"
              detail="Outcome, signature, and invoice posture on the CO first."
            />
            {successState}
            <div className="change-orders-side-note">
              <strong>Approved value</strong>
              <p>{formatCurrency(view.summary.approvedValue)} is already approved in the visible set.</p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Decision Note"
          secondaryLabel="Save Billing Handoff"
        />
      </Card>
    )
  }

  if (actionId === 'update-impact') {
    return (
      <Card
        className="change-orders-action-workspace"
        title="Update Cost And Schedule Impact"
        subtitle="Cost and schedule impact visibility."
      >
        <div className="change-orders-action-layout">
          <div className="change-orders-form-grid">
            <label className="change-orders-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="change-orders-field">
              <span>Net change value</span>
              <input
                value={values.netChangeValue ?? ''}
                onChange={updateValue('netChangeValue')}
              />
            </label>
            <label className="change-orders-field">
              <span>Added cost</span>
              <input value={values.addedCost ?? ''} onChange={updateValue('addedCost')} />
            </label>
            <label className="change-orders-field">
              <span>Time impact</span>
              <input value={values.timeImpact ?? ''} onChange={updateValue('timeImpact')} />
            </label>
            <label className="change-orders-field change-orders-field-span-two">
              <span>Impact note</span>
              <textarea
                className="change-orders-textarea"
                value={values.impactNote ?? ''}
                onChange={updateValue('impactNote')}
              />
            </label>
          </div>

          <aside className="change-orders-action-side">
            <PageInlineState
              tone="danger"
              title="Impact should stay readable across project and finance"
              detail="Cost and schedule stay explicit on CO record."
            />
            {successState}
            <div className="change-orders-side-note">
              <strong>Time impact watch</strong>
              <p>
                {view.summary.timeImpactDays} total extension day
                {view.summary.timeImpactDays === 1 ? '' : 's'} are visible across the current CO
                set.
              </p>
            </div>
          </aside>
        </div>

        <div className="stack">
          {view.riskLane.slice(0, 3).map((item) => (
            <PageDataRow
              key={item.changeOrder.id}
              eyebrow={item.changeOrder.projectName}
              title={
                <div className="row-title">
                  <strong>{item.changeOrder.title}</strong>
                  <PageTag tone="danger">risk watch</PageTag>
                </div>
              }
              detail={`${formatCurrency(item.netValue)} · ${item.changeOrder.timeExtensionDays} day impact`}
              meta={
                <>
                  <span>{item.currentPhase}</span>
                  <span>{item.changeOrder.approvalStatus}</span>
                </>
              }
            />
          ))}
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Impact Update"
          secondaryLabel="Save Cost Watch"
        />
      </Card>
    )
  }

  // review-packet
  return (
    <Card
      className="change-orders-action-workspace"
      title="Review Approval Packet"
      subtitle="Signed docs and billing handoff review."
    >
      <div className="change-orders-action-layout">
        <div className="change-orders-form-grid">
          <label className="change-orders-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="change-orders-field">
            <span>Change order</span>
            <input value={values.changeOrder ?? ''} onChange={updateValue('changeOrder')} />
          </label>
          <label className="change-orders-field">
            <span>Packet status</span>
            <input value={values.packetStatus ?? ''} onChange={updateValue('packetStatus')} />
          </label>
          <label className="change-orders-field">
            <span>Linked docs</span>
            <input value={values.linkedDocs ?? ''} onChange={updateValue('linkedDocs')} />
          </label>
          <label className="change-orders-field change-orders-field-span-two">
            <span>Packet review note</span>
            <textarea
              className="change-orders-textarea"
              value={values.packetReviewNote ?? ''}
              onChange={updateValue('packetReviewNote')}
            />
          </label>
        </div>

        <aside className="change-orders-action-side">
          <PageInlineState
            tone="info"
            title="Packets should stay metadata-first"
            detail="Packet review now, real files and export later."
          />
          {successState}
          <div className="change-orders-side-note">
            <strong>Packet watch</strong>
            <p>
              {view.summary.packetWatch} change order
              {view.summary.packetWatch === 1 ? '' : 's'} still need packet attention in the
              visible set.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.approvalLane.slice(0, 3).map((item) => (
          <PageDataRow
            key={item.changeOrder.id}
            eyebrow={item.changeOrder.projectName}
            title={
              <div className="row-title">
                <strong>{item.changeOrder.title}</strong>
                <PageTag tone={getTone(actionId)}>
                  {item.packetReady ? 'reviewed' : 'packet watch'}
                </PageTag>
              </div>
            }
            detail={item.changeOrder.signedDoc}
            meta={
              <>
                <span>{item.linkedDocuments.length} docs</span>
                <span>{item.changeOrder.invoiceImpact}</span>
              </>
            }
          />
        ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Packet Review"
        secondaryLabel="Save Approval Packet Note"
      />
    </Card>
  )
}
