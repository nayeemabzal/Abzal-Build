import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  PunchWorkspaceItem,
  PunchWorkspaceView,
} from '../../lib/services/contracts'

export type PunchActionId =
  | 'stage-punch-item'
  | 'schedule-return'
  | 'log-walkthrough'
  | 'verify-completion'
  | 'review-photos'

export type PunchDraftStatus = 'staged' | 'saved-for-later'

export interface PunchActionDraft {
  actionId: PunchActionId
  values: Record<string, string>
  status: PunchDraftStatus
  capturedAt: string
}

function buildInitialValues(
  actionId: PunchActionId,
  primaryItem: PunchWorkspaceItem | null,
  primaryProject: PunchWorkspaceView['projectSnapshots'][number] | undefined,
): Record<string, string> {
  switch (actionId) {
    case 'stage-punch-item':
      return {
        project: primaryItem?.punch.projectName ?? primaryProject?.projectName ?? '',
        area: primaryItem?.punch.area ?? 'Kitchen / hall / exterior',
        responsibleTrade: primaryItem?.punch.responsibleTrade ?? 'Finish carpentry',
        dueDate: primaryItem?.punch.dueDate ?? '2026-03-24',
        status: primaryItem?.punch.status ?? 'Open',
        priority: primaryItem?.punch.priority ?? 'Medium',
        fieldNote:
          primaryItem?.punch.notes ??
          'Capture the visible deficiency, trade responsibility, photo reference, and whether the item belongs in the owner walkthrough or turnover checklist.',
      }
    case 'schedule-return':
      return {
        project: primaryItem?.punch.projectName ?? '',
        item: primaryItem?.punch.title ?? '',
        trade: primaryItem?.punch.responsibleTrade ?? '',
        returnWindow: primaryItem?.punch.dueDate ?? '2026-03-24',
        coordinationNote:
          'Capture who is returning, whether materials are in hand, whether owner walkthrough timing is affected, and what still needs photo confirmation.',
      }
    case 'log-walkthrough':
      return {
        project: primaryItem?.punch.projectName ?? '',
        area: primaryItem?.punch.area ?? '',
        walkthroughDate: '2026-03-22',
        ownerLead: primaryItem?.clientName ?? 'Owner / PM',
        walkthroughNote:
          'Capture what was reviewed, what still needs trade return work, whether the item is accepted pending touch-up, and whether closeout timing changes.',
      }
    case 'verify-completion':
      return {
        project: primaryItem?.punch.projectName ?? '',
        item: primaryItem?.punch.title ?? '',
        verificationStatus: primaryItem?.needsReview ? 'Needs review' : 'Ready to verify',
        photoProof: primaryItem?.photoReady ? 'Available' : 'Missing',
        verificationNote:
          'Capture what was corrected, who verified it, whether owner approval is still needed, and whether the item can leave the visible punch lane.',
      }
    case 'review-photos':
      return {
        project: primaryItem?.punch.projectName ?? '',
        item: primaryItem?.punch.title ?? '',
        photoRef: primaryItem?.punch.photo ?? 'No local photo ref yet',
        linkedDocs: String(primaryItem?.linkedDocuments.length ?? 0),
        photoReviewNote:
          'Capture whether the field photo is good enough for owner walkthrough, trade verification, and closeout packet visibility.',
      }
  }
}

function isFormReady(actionId: PunchActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'stage-punch-item':
      return Boolean(values.fieldNote?.trim())
    case 'schedule-return':
      return Boolean(values.coordinationNote?.trim())
    case 'log-walkthrough':
      return Boolean(values.walkthroughNote?.trim())
    case 'verify-completion':
      return Boolean(values.verificationNote?.trim())
    case 'review-photos':
      return Boolean(values.photoReviewNote?.trim())
  }
}

function describeDraft(actionId: PunchActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'stage-punch-item':
      return `Punch item draft for “${project}” captured locally.`
    case 'schedule-return':
      return `Return-visit plan for “${project}” captured locally.`
    case 'log-walkthrough':
      return `Walkthrough note for “${project}” captured locally.`
    case 'verify-completion':
      return `Verification note for “${project}” captured locally.`
    case 'review-photos':
      return `Photo review for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: PunchDraftStatus) => void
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

export default function PunchActionWorkspace({
  actionId,
  selectedItem,
  view,
  onCommitDraft,
}: {
  actionId: PunchActionId
  selectedItem: PunchWorkspaceItem | null
  view: PunchWorkspaceView
  onCommitDraft?: (draft: PunchActionDraft) => void
}) {
  const primaryItem = selectedItem ?? view.items[0] ?? null
  const primaryProject = view.projectSnapshots[0]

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

  const commit = (status: PunchDraftStatus) => {
    if (!ready) return
    const draft: PunchActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'stage-punch-item') {
    return (
      <Card
        className="punch-action-workspace"
        title="Stage Punch Item"
        subtitle="Punch intake and closeout prep."
      >
        <div className="punch-action-layout">
          <div className="punch-form-grid">
            <label className="punch-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="punch-field">
              <span>Area</span>
              <input value={values.area ?? ''} onChange={updateValue('area')} />
            </label>
            <label className="punch-field">
              <span>Responsible trade</span>
              <input
                value={values.responsibleTrade ?? ''}
                onChange={updateValue('responsibleTrade')}
              />
            </label>
            <label className="punch-field">
              <span>Due date</span>
              <input value={values.dueDate ?? ''} onChange={updateValue('dueDate')} />
            </label>
            <label className="punch-field">
              <span>Status</span>
              <input value={values.status ?? ''} onChange={updateValue('status')} />
            </label>
            <label className="punch-field">
              <span>Priority</span>
              <input value={values.priority ?? ''} onChange={updateValue('priority')} />
            </label>
            <label className="punch-field punch-field-span-two">
              <span>Field note</span>
              <textarea
                className="punch-textarea"
                value={values.fieldNote ?? ''}
                onChange={updateValue('fieldNote')}
              />
            </label>
          </div>

          <aside className="punch-action-side">
            <PageInlineState
              tone="info"
              title="Punch items stay source-record first"
              detail="Punch record primary for closeout."
            />
            {successState}
            <div className="punch-side-note">
              <strong>Why this matters</strong>
              <p>
                Punch capture, return visits, verification, and closeout readiness can move to a
                real backend later without changing the page structure or data boundary.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Punch Draft"
          secondaryLabel="Hold For Walkthrough"
        />
      </Card>
    )
  }

  if (actionId === 'schedule-return') {
    return (
      <Card
        className="punch-action-workspace"
        title="Schedule Return Visit"
        subtitle="Trade return timing visible."
      >
        <div className="punch-action-layout">
          <div className="punch-form-grid">
            <label className="punch-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="punch-field">
              <span>Item</span>
              <input value={values.item ?? ''} onChange={updateValue('item')} />
            </label>
            <label className="punch-field">
              <span>Trade</span>
              <input value={values.trade ?? ''} onChange={updateValue('trade')} />
            </label>
            <label className="punch-field">
              <span>Return window</span>
              <input value={values.returnWindow ?? ''} onChange={updateValue('returnWindow')} />
            </label>
            <label className="punch-field punch-field-span-two">
              <span>Coordination note</span>
              <textarea
                className="punch-textarea"
                value={values.coordinationNote ?? ''}
                onChange={updateValue('coordinationNote')}
              />
            </label>
          </div>

          <aside className="punch-action-side">
            <PageInlineState
              tone="warning"
              title="Return visits should stay visible until resolved"
              detail="Punch quality lane tracked."
            />
            {successState}
            <div className="punch-side-note">
              <strong>Current scheduled watch</strong>
              <p>
                {view.summary.scheduledItems} visible punch item
                {view.summary.scheduledItems === 1 ? '' : 's'} are already staged for a return
                visit.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Return Visit"
          secondaryLabel="Keep In Scheduling Lane"
        />
      </Card>
    )
  }

  if (actionId === 'log-walkthrough') {
    return (
      <Card
        className="punch-action-workspace"
        title="Log Walkthrough"
        subtitle="Walkthrough notes tied to punch."
      >
        <div className="punch-action-layout">
          <div className="punch-form-grid">
            <label className="punch-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="punch-field">
              <span>Area</span>
              <input value={values.area ?? ''} onChange={updateValue('area')} />
            </label>
            <label className="punch-field">
              <span>Walkthrough date</span>
              <input
                value={values.walkthroughDate ?? ''}
                onChange={updateValue('walkthroughDate')}
              />
            </label>
            <label className="punch-field">
              <span>Owner / lead</span>
              <input value={values.ownerLead ?? ''} onChange={updateValue('ownerLead')} />
            </label>
            <label className="punch-field punch-field-span-two">
              <span>Walkthrough note</span>
              <textarea
                className="punch-textarea"
                value={values.walkthroughNote ?? ''}
                onChange={updateValue('walkthroughNote')}
              />
            </label>
          </div>

          <aside className="punch-action-side">
            <PageInlineState
              tone="info"
              title="Walkthrough history should stay tied to closeout quality"
              detail="Walkthrough on punch first."
            />
            {successState}
            <div className="punch-side-note">
              <strong>Closeout-ready projects</strong>
              <p>
                {view.summary.closeoutReadyItems} visible punch item
                {view.summary.closeoutReadyItems === 1 ? '' : 's'} are already sitting on
                closeout-ready projects.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Walkthrough Note"
          secondaryLabel="Save Owner Follow-Up"
        />
      </Card>
    )
  }

  if (actionId === 'verify-completion') {
    return (
      <Card
        className="punch-action-workspace"
        title="Verify Completion"
        subtitle="Completion and acceptance."
      >
        <div className="punch-action-layout">
          <div className="punch-form-grid">
            <label className="punch-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="punch-field">
              <span>Item</span>
              <input value={values.item ?? ''} onChange={updateValue('item')} />
            </label>
            <label className="punch-field">
              <span>Verification status</span>
              <input
                value={values.verificationStatus ?? ''}
                onChange={updateValue('verificationStatus')}
              />
            </label>
            <label className="punch-field">
              <span>Photo proof</span>
              <input value={values.photoProof ?? ''} onChange={updateValue('photoProof')} />
            </label>
            <label className="punch-field punch-field-span-two">
              <span>Verification note</span>
              <textarea
                className="punch-textarea"
                value={values.verificationNote ?? ''}
                onChange={updateValue('verificationNote')}
              />
            </label>
          </div>

          <aside className="punch-action-side">
            <PageInlineState
              tone="success"
              title="Verification should stay explicit"
              detail="Verification visible on punch."
            />
            {successState}
            <div className="punch-side-note">
              <strong>Review watch</strong>
              <p>
                {view.summary.needsReviewItems} visible punch item
                {view.summary.needsReviewItems === 1 ? '' : 's'} still need explicit review
                posture.
              </p>
            </div>
          </aside>
        </div>

        <div className="stack">
          {view.reviewLane.slice(0, 3).map((entry) => (
            <PageDataRow
              key={entry.punch.id}
              eyebrow={entry.punch.projectName}
              title={
                <div className="row-title">
                  <strong>{entry.punch.title}</strong>
                  <PageTag tone={entry.needsReview ? 'warning' : 'info'}>
                    {entry.needsReview ? 'needs review' : 'verify'}
                  </PageTag>
                </div>
              }
              detail={`${entry.punch.area} · ${entry.punch.responsibleTrade}`}
              meta={
                <>
                  <span>{entry.punch.status}</span>
                  <span>{entry.photoReady ? 'photo ready' : 'photo watch'}</span>
                </>
              }
            />
          ))}
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Verification Note"
          secondaryLabel="Save For Closeout Review"
        />
      </Card>
    )
  }

  // review-photos
  return (
    <Card
      className="punch-action-workspace"
      title="Review Photo Context"
      subtitle="Punch photos and references."
    >
      <div className="punch-action-layout">
        <div className="punch-form-grid">
          <label className="punch-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="punch-field">
            <span>Item</span>
            <input value={values.item ?? ''} onChange={updateValue('item')} />
          </label>
          <label className="punch-field">
            <span>Photo ref</span>
            <input value={values.photoRef ?? ''} onChange={updateValue('photoRef')} />
          </label>
          <label className="punch-field">
            <span>Linked docs</span>
            <input value={values.linkedDocs ?? ''} onChange={updateValue('linkedDocs')} />
          </label>
          <label className="punch-field punch-field-span-two">
            <span>Photo review note</span>
            <textarea
              className="punch-textarea"
              value={values.photoReviewNote ?? ''}
              onChange={updateValue('photoReviewNote')}
            />
          </label>
        </div>

        <aside className="punch-action-side">
          <PageInlineState
            tone="info"
            title="Photo posture stays metadata-first"
            detail="Photo references drive UI."
          />
          {successState}
          <div className="punch-side-note">
            <strong>Photo watch</strong>
            <p>
              {view.summary.photoWatchItems} visible punch item
              {view.summary.photoWatchItems === 1 ? '' : 's'} still need stronger photo context in
              the current result set.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.items.slice(0, 3).map((entry) => (
          <PageDataRow
            key={entry.punch.id}
            eyebrow={entry.punch.projectName}
            title={
              <div className="row-title">
                <strong>{entry.punch.title}</strong>
                <PageTag tone={entry.photoReady ? 'success' : 'warning'}>
                  {entry.photoReady ? 'photo ready' : 'photo watch'}
                </PageTag>
              </div>
            }
            detail={`${entry.punch.area} · ${entry.punch.photo}`}
            meta={
              <>
                <span>{entry.linkedDocuments.length} docs</span>
                <span>{entry.linkedLogs.length} logs</span>
              </>
            }
          />
        ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Photo Review"
        secondaryLabel="Save Field Proof Note"
      />
    </Card>
  )
}
