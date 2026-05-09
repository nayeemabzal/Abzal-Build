import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  RfiSubmittalWorkspaceItem,
  RfiSubmittalWorkspaceView,
} from '../../lib/services/contracts'

export type RfiSubmittalActionId =
  | 'log-rfi'
  | 'stage-submittal'
  | 'request-response'
  | 'record-review'
  | 'link-change-order'

export type RfiSubmittalDraftStatus = 'staged' | 'saved-for-later'

export interface RfiSubmittalActionDraft {
  actionId: RfiSubmittalActionId
  values: Record<string, string>
  status: RfiSubmittalDraftStatus
  capturedAt: string
}

function buildInitialValues(
  actionId: RfiSubmittalActionId,
  primaryItem: RfiSubmittalWorkspaceItem | null,
  primaryProject: RfiSubmittalWorkspaceView['projectCoverage'][number] | undefined,
): Record<string, string> {
  switch (actionId) {
    case 'log-rfi':
      return {
        project: primaryItem?.record.projectName ?? primaryProject?.projectName ?? '',
        phase: primaryItem?.record.phase ?? '',
        rfiNumber:
          primaryItem?.record.kind === 'rfi' ? primaryItem.record.itemNumber : 'RFI-NEW',
        responseTarget: primaryItem?.record.targetResponseDate ?? '2026-03-28',
        clarification:
          primaryItem?.record.questionSummary ??
          'Capture the field question, what record or spec triggered it, and what downstream work is blocked until the answer lands.',
      }
    case 'stage-submittal':
      return {
        project: primaryItem?.record.projectName ?? primaryProject?.projectName ?? '',
        submittalNumber:
          primaryItem?.record.kind === 'submittal' ? primaryItem.record.itemNumber : 'SUB-NEW',
        specSection: primaryItem?.record.specSection ?? '',
        packetStatus: primaryItem?.record.packetStatus ?? 'watch',
        submittalScope:
          primaryItem?.record.questionSummary ??
          'Capture the product, finish, or technical package being routed for review, plus what project movement depends on release.',
      }
    case 'request-response':
      return {
        project: primaryItem?.record.projectName ?? '',
        responsibleOwner: primaryItem?.record.responsibleOwner ?? '',
        requestedBy: primaryItem?.record.requestedBy ?? '',
        nextResponseDate: primaryItem?.record.targetResponseDate ?? '2026-03-28',
        responseNote:
          primaryItem?.record.nextAction ??
          'Capture who needs to respond, what record should go with the request, and whether the owner, vendor, or field lead needs to stay looped in.',
      }
    case 'record-review':
      return {
        status: primaryItem?.record.status ?? 'approved',
        responseDate: primaryItem?.record.responseDate ?? '2026-03-25',
        costImpact: primaryItem?.record.costImpact ?? 'none',
        scheduleImpact: primaryItem?.record.scheduleImpact ?? 'none',
        reviewComments:
          primaryItem?.record.responseSummary ??
          'Capture approval notes, returned comments, or release conditions so the next downstream move stays project-visible.',
      }
    case 'link-change-order':
      return {
        project: primaryItem?.record.projectName ?? primaryProject?.projectName ?? '',
        linkedRecord: primaryItem?.record.itemNumber ?? '',
        coReference: primaryItem?.record.linkedChangeOrderTitle ?? 'None linked yet',
        impactWatch: primaryItem
          ? `${primaryItem.record.costImpact} cost / ${primaryItem.record.scheduleImpact} schedule`
          : 'watch',
        scopeNote:
          'Capture whether the answer changes scope, procurement, or install timing, and whether the next move belongs in change orders or project budget review.',
      }
  }
}

function isFormReady(actionId: RfiSubmittalActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'log-rfi':
      return Boolean(values.project?.trim() && values.clarification?.trim())
    case 'stage-submittal':
      return Boolean(values.project?.trim() && values.submittalScope?.trim())
    case 'request-response':
      return Boolean(values.project?.trim() && values.responseNote?.trim())
    case 'record-review':
      return Boolean(values.status?.trim() && values.reviewComments?.trim())
    case 'link-change-order':
      return Boolean(values.project?.trim() && values.scopeNote?.trim())
  }
}

function describeDraft(actionId: RfiSubmittalActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'log-rfi':
      return `RFI draft for “${project}” captured locally.`
    case 'stage-submittal':
      return `Submittal draft for “${project}” captured locally.`
    case 'request-response':
      return `Response request for “${project}” captured locally.`
    case 'record-review':
      return `Review outcome captured locally.`
    case 'link-change-order':
      return `Scope link for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: RfiSubmittalDraftStatus) => void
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

export default function RfiSubmittalActionWorkspace({
  actionId,
  selectedItem,
  view,
  onCommitDraft,
}: {
  actionId: RfiSubmittalActionId
  selectedItem: RfiSubmittalWorkspaceItem | null
  view: RfiSubmittalWorkspaceView
  onCommitDraft?: (draft: RfiSubmittalActionDraft) => void
}) {
  const primaryItem = selectedItem ?? view.items[0] ?? null
  const primaryProject = view.projectCoverage[0]

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, primaryItem, primaryProject),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, primaryItem, primaryProject))
  }, [actionId, primaryItem, primaryProject])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: RfiSubmittalDraftStatus) => {
    if (!ready) return
    const draft: RfiSubmittalActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'log-rfi') {
    return (
      <Card title="Stage RFI" subtitle="Clarification in project record.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Phase</span>
              <input value={values.phase ?? ''} onChange={updateValue('phase')} />
            </label>
            <label className="module-field">
              <span>RFI number</span>
              <input value={values.rfiNumber ?? ''} onChange={updateValue('rfiNumber')} />
            </label>
            <label className="module-field">
              <span>Response target</span>
              <input
                value={values.responseTarget ?? ''}
                onChange={updateValue('responseTarget')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Clarification</span>
              <textarea
                className="module-textarea"
                value={values.clarification ?? ''}
                onChange={updateValue('clarification')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="info"
              title="RFIs stay project-linked"
              detail="Clarification tied to project."
            />
            {successState}
            <div className="module-side-note">
              <strong>Visible response watch</strong>
              <p>
                {view.summary.awaitingResponseCount} visible item
                {view.summary.awaitingResponseCount === 1 ? '' : 's'} are currently waiting on a response.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Local RFI"
          secondaryLabel="Save For Project Review"
        />
      </Card>
    )
  }

  if (actionId === 'stage-submittal') {
    return (
      <Card title="Stage Submittal" subtitle="Spec review and release control.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Submittal number</span>
              <input
                value={values.submittalNumber ?? ''}
                onChange={updateValue('submittalNumber')}
              />
            </label>
            <label className="module-field">
              <span>Spec section</span>
              <input value={values.specSection ?? ''} onChange={updateValue('specSection')} />
            </label>
            <label className="module-field">
              <span>Packet status</span>
              <input value={values.packetStatus ?? ''} onChange={updateValue('packetStatus')} />
            </label>
            <label className="module-field module-field-span-two">
              <span>Submittal scope</span>
              <textarea
                className="module-textarea"
                value={values.submittalScope ?? ''}
                onChange={updateValue('submittalScope')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="warning"
              title="Packet-backed review stays visible"
              detail="Submittals tied to approvals."
            />
            {successState}
            <div className="module-side-note">
              <strong>Packet watch</strong>
              <p>
                {view.summary.packetWatchCount} visible item
                {view.summary.packetWatchCount === 1 ? '' : 's'} still need cleaner support docs or release posture.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Local Submittal"
          secondaryLabel="Keep In Review Lane"
        />
      </Card>
    )
  }

  if (actionId === 'request-response') {
    return (
      <Card title="Request Response" subtitle="Answer requests stay contextual.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Responsible owner</span>
              <input
                value={values.responsibleOwner ?? ''}
                onChange={updateValue('responsibleOwner')}
              />
            </label>
            <label className="module-field">
              <span>Requested by</span>
              <input value={values.requestedBy ?? ''} onChange={updateValue('requestedBy')} />
            </label>
            <label className="module-field">
              <span>Next response date</span>
              <input
                value={values.nextResponseDate ?? ''}
                onChange={updateValue('nextResponseDate')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Response note</span>
              <textarea
                className="module-textarea"
                value={values.responseNote ?? ''}
                onChange={updateValue('responseNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="warning"
              title="Response watch stays operational"
              detail="Requests tied to cost and schedule."
            />
            {successState}
            <div className="module-side-note">
              <strong>Overdue items</strong>
              <p>
                {view.summary.overdueCount} visible item
                {view.summary.overdueCount === 1 ? '' : 's'} are already past the current response window.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Response Request"
          secondaryLabel="Keep In Watch Lane"
        />
      </Card>
    )
  }

  if (actionId === 'record-review') {
    return (
      <Card title="Record Review Outcome" subtitle="Comments and approval tracking.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Status</span>
              <input value={values.status ?? ''} onChange={updateValue('status')} />
            </label>
            <label className="module-field">
              <span>Response date</span>
              <input value={values.responseDate ?? ''} onChange={updateValue('responseDate')} />
            </label>
            <label className="module-field">
              <span>Cost impact</span>
              <input value={values.costImpact ?? ''} onChange={updateValue('costImpact')} />
            </label>
            <label className="module-field">
              <span>Schedule impact</span>
              <input
                value={values.scheduleImpact ?? ''}
                onChange={updateValue('scheduleImpact')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Review comments</span>
              <textarea
                className="module-textarea"
                value={values.reviewComments ?? ''}
                onChange={updateValue('reviewComments')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="success"
              title="Review outcomes stay tied to the job"
              detail="Records route to project work."
            />
            {successState}
            <div className="module-side-note">
              <strong>Review lane</strong>
              <p>
                {view.reviewLane.length} visible item
                {view.reviewLane.length === 1 ? '' : 's'} currently need packet cleanup or returned-comment follow-through.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Review Update"
          secondaryLabel="Keep In Review Lane"
        />
      </Card>
    )
  }

  // link-change-order
  return (
    <Card title="Link To Scope / Cost Watch" subtitle="Decisions tied to change orders.">
      <div className="module-action-layout">
        <div className="module-form-grid">
          <label className="module-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="module-field">
            <span>Linked record</span>
            <input value={values.linkedRecord ?? ''} onChange={updateValue('linkedRecord')} />
          </label>
          <label className="module-field">
            <span>CO reference</span>
            <input value={values.coReference ?? ''} onChange={updateValue('coReference')} />
          </label>
          <label className="module-field">
            <span>Impact watch</span>
            <input value={values.impactWatch ?? ''} onChange={updateValue('impactWatch')} />
          </label>
          <label className="module-field module-field-span-two">
            <span>Scope note</span>
            <textarea
              className="module-textarea"
              value={values.scopeNote ?? ''}
              onChange={updateValue('scopeNote')}
            />
          </label>
        </div>

        <aside className="module-action-side">
          <PageInlineState
            tone="danger"
            title="Impact watch should not get lost"
            detail="Changes route to project lanes."
          />
          {successState}
          <div className="module-side-note">
            <strong>Impact watch</strong>
            <p>
              {view.summary.costImpactWatchCount} visible item
              {view.summary.costImpactWatchCount === 1 ? '' : 's'} currently carry cost or schedule implications.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.items
          .filter((item) => item.costImpactWatch || item.scheduleImpactWatch)
          .slice(0, 3)
          .map((item) => (
            <PageDataRow
              key={item.record.id}
              eyebrow={item.record.projectName}
              title={
                <div className="row-title">
                  <strong>{item.record.title}</strong>
                  <PageTag tone={item.attentionTone}>{item.record.kind}</PageTag>
                </div>
              }
              detail={item.attentionNote}
              meta={
                <>
                  <span>{item.record.itemNumber}</span>
                  <span>{item.record.costImpact} cost</span>
                  <span>{item.record.scheduleImpact} schedule</span>
                </>
              }
            />
          ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Scope Link"
        secondaryLabel="Keep In Watch Lane"
      />
    </Card>
  )
}
