import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  FieldCaptureWorkspaceItem,
  FieldCaptureWorkspaceView,
} from '../../lib/services/contracts'

export type FieldCaptureActionId =
  | 'stage-offline-kit'
  | 'markup-photo-set'
  | 'review-sync'
  | 'link-proof'

export type FieldCaptureDraftStatus = 'staged' | 'saved-for-later'

export interface FieldCaptureActionDraft {
  actionId: FieldCaptureActionId
  values: Record<string, string>
  status: FieldCaptureDraftStatus
  capturedAt: string
}

function describeOwnerLane(item: FieldCaptureWorkspaceItem | null): string {
  if (item?.linkedPermit) return 'Permit / inspection'
  if (item?.linkedPunch) return 'Punch / closeout'
  if (item?.linkedLog) return 'Daily log'
  return 'Project record'
}

function describeProofOwner(item: FieldCaptureWorkspaceItem | null): string {
  if (item?.linkedPermit) return 'Permit packet'
  if (item?.linkedPunch) return 'Punch proof'
  if (item?.linkedLog) return 'Daily log'
  return 'Project record'
}

function buildInitialValues(
  actionId: FieldCaptureActionId,
  primaryItem: FieldCaptureWorkspaceItem | null,
): Record<string, string> {
  switch (actionId) {
    case 'stage-offline-kit':
      return {
        project: primaryItem?.capture.projectName ?? '',
        captureType: primaryItem?.capture.captureType ?? 'progress-photos',
        phase: primaryItem?.capture.phase ?? '',
        device: primaryItem?.capture.deviceLabel ?? 'Field iPhone 01',
        syncTarget: primaryItem?.capture.syncTargetDate ?? '2026-03-26',
        photoTarget: String(primaryItem?.capture.photoCount ?? 12),
        offlineNote:
          primaryItem?.capture.note ??
          'Capture what proof matters most onsite, which record should own it, and what still needs markup before sync.',
      }
    case 'markup-photo-set':
      return {
        project: primaryItem?.capture.projectName ?? '',
        photoSet: primaryItem?.capture.title ?? '',
        markupStatus: primaryItem?.capture.markupStatus ?? 'in-progress',
        markupCount: String(primaryItem?.capture.markupCount ?? 0),
        proofOwner: describeProofOwner(primaryItem),
        nextReview: primaryItem?.capture.nextActionDate ?? '2026-03-26',
        markupNote:
          'Capture what still needs arrows, labels, or detail notes before the packet is ready for log, permit, punch, or owner review.',
      }
    case 'review-sync':
      return {
        project: primaryItem?.capture.projectName ?? '',
        currentStatus: primaryItem?.capture.status ?? 'sync-watch',
        syncTarget: primaryItem?.capture.syncTargetDate ?? '2026-03-26',
        documentsLinked: String(primaryItem?.capture.documentCoverageCount ?? 0),
        syncBlocked: primaryItem?.capture.syncBlocked ? 'Yes' : 'No',
        nextMove: primaryItem?.capture.nextAction ?? 'Resolve proof packet before sync',
        syncNote:
          'Record what is blocking sync, what module should receive the proof next, and whether the issue is record coverage or packet quality.',
      }
    case 'link-proof':
      return {
        project: primaryItem?.capture.projectName ?? '',
        primaryRecordLane: describeOwnerLane(primaryItem),
        documentCoverage: String(primaryItem?.capture.documentCoverageCount ?? 0),
        photoCount: String(primaryItem?.capture.photoCount ?? 0),
        linkingNote:
          'Capture which record should own the proof next, whether it belongs in logs, permits, punch, or closeout, and what still needs document coverage.',
      }
  }
}

function isFormReady(actionId: FieldCaptureActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'stage-offline-kit':
      return Boolean(values.offlineNote?.trim())
    case 'markup-photo-set':
      return Boolean(values.markupNote?.trim())
    case 'review-sync':
      return Boolean(values.syncNote?.trim())
    case 'link-proof':
      return Boolean(values.linkingNote?.trim())
  }
}

function describeDraft(actionId: FieldCaptureActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'stage-offline-kit':
      return `Offline kit for “${project}” captured locally.`
    case 'markup-photo-set':
      return `Markup review for “${project}” captured locally.`
    case 'review-sync':
      return `Sync review for “${project}” captured locally.`
    case 'link-proof':
      return `Proof linking for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: FieldCaptureDraftStatus) => void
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

export default function FieldCaptureActionWorkspace({
  actionId,
  selectedItem,
  view,
  onCommitDraft,
}: {
  actionId: FieldCaptureActionId
  selectedItem: FieldCaptureWorkspaceItem | null
  view: FieldCaptureWorkspaceView
  onCommitDraft?: (draft: FieldCaptureActionDraft) => void
}) {
  const primaryItem = selectedItem ?? view.readyLane[0] ?? view.items[0] ?? null

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, primaryItem),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, primaryItem))
  }, [actionId, primaryItem])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: FieldCaptureDraftStatus) => {
    if (!ready) return
    const draft: FieldCaptureActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'stage-offline-kit') {
    return (
      <Card title="Stage Offline Field Kit" subtitle="Capture prep and proof readiness.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Capture type</span>
              <input value={values.captureType ?? ''} onChange={updateValue('captureType')} />
            </label>
            <label className="module-field">
              <span>Phase</span>
              <input value={values.phase ?? ''} onChange={updateValue('phase')} />
            </label>
            <label className="module-field">
              <span>Device</span>
              <input value={values.device ?? ''} onChange={updateValue('device')} />
            </label>
            <label className="module-field">
              <span>Sync target</span>
              <input value={values.syncTarget ?? ''} onChange={updateValue('syncTarget')} />
            </label>
            <label className="module-field">
              <span>Photo target</span>
              <input value={values.photoTarget ?? ''} onChange={updateValue('photoTarget')} />
            </label>
            <label className="module-field module-field-span-two">
              <span>Offline capture note</span>
              <textarea
                className="module-textarea"
                value={values.offlineNote ?? ''}
                onChange={updateValue('offlineNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="info"
              title="Field proof stays project-linked"
              detail="Offline kits tied to project records."
            />
            {successState}
            <div className="module-side-note">
              <strong>Ready-offline lane</strong>
              <p>
                {view.summary.readyOfflineCount} visible{' '}
                {view.summary.readyOfflineCount === 1 ? 'capture is' : 'captures are'} staged for
                offline field use.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Offline Kit"
          secondaryLabel="Keep In Offline Lane"
        />
      </Card>
    )
  }

  if (actionId === 'markup-photo-set') {
    return (
      <Card title="Markup Photo Set" subtitle="Markup and proof finalization.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Photo set</span>
              <input value={values.photoSet ?? ''} onChange={updateValue('photoSet')} />
            </label>
            <label className="module-field">
              <span>Markup status</span>
              <input
                value={values.markupStatus ?? ''}
                onChange={updateValue('markupStatus')}
              />
            </label>
            <label className="module-field">
              <span>Markup count</span>
              <input value={values.markupCount ?? ''} onChange={updateValue('markupCount')} />
            </label>
            <label className="module-field">
              <span>Linked proof owner</span>
              <input value={values.proofOwner ?? ''} onChange={updateValue('proofOwner')} />
            </label>
            <label className="module-field">
              <span>Next review</span>
              <input value={values.nextReview ?? ''} onChange={updateValue('nextReview')} />
            </label>
            <label className="module-field module-field-span-two">
              <span>Markup note</span>
              <textarea
                className="module-textarea"
                value={values.markupNote ?? ''}
                onChange={updateValue('markupNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="warning"
              title="Markup is part of the operational record"
              detail="Markup keeps proof usable."
            />
            {successState}
            <div className="module-side-note">
              <strong>Markup watch</strong>
              <p>
                {view.summary.markupWatchCount} visible{' '}
                {view.summary.markupWatchCount === 1 ? 'capture still needs' : 'captures still need'}{' '}
                markup or review work.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Markup Review"
          secondaryLabel="Keep In Markup Watch"
        />
      </Card>
    )
  }

  if (actionId === 'review-sync') {
    return (
      <Card title="Review Sync Watch" subtitle="Field capture sync ownership.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Current status</span>
              <input
                value={values.currentStatus ?? ''}
                onChange={updateValue('currentStatus')}
              />
            </label>
            <label className="module-field">
              <span>Sync target</span>
              <input value={values.syncTarget ?? ''} onChange={updateValue('syncTarget')} />
            </label>
            <label className="module-field">
              <span>Documents linked</span>
              <input
                value={values.documentsLinked ?? ''}
                onChange={updateValue('documentsLinked')}
              />
            </label>
            <label className="module-field">
              <span>Sync blocked</span>
              <input value={values.syncBlocked ?? ''} onChange={updateValue('syncBlocked')} />
            </label>
            <label className="module-field">
              <span>Next move</span>
              <input value={values.nextMove ?? ''} onChange={updateValue('nextMove')} />
            </label>
            <label className="module-field module-field-span-two">
              <span>Sync note</span>
              <textarea
                className="module-textarea"
                value={values.syncNote ?? ''}
                onChange={updateValue('syncNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="danger"
              title="Live device sync remains blocked"
              detail="Field-ready proof posture local."
            />
            {successState}
            <div className="module-side-note">
              <strong>Sync lane</strong>
              <p>
                {view.summary.syncWatchCount} visible{' '}
                {view.summary.syncWatchCount === 1 ? 'capture is' : 'captures are'} still waiting
                on a cleaner sync or packet handoff.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Sync Review"
          secondaryLabel="Keep In Sync Watch"
        />
      </Card>
    )
  }

  // link-proof
  return (
    <Card title="Link Proof To Record" subtitle="Proof sets tied to projects.">
      <div className="module-action-layout">
        <div className="module-form-grid">
          <label className="module-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="module-field">
            <span>Primary record lane</span>
            <input
              value={values.primaryRecordLane ?? ''}
              onChange={updateValue('primaryRecordLane')}
            />
          </label>
          <label className="module-field">
            <span>Document coverage</span>
            <input
              value={values.documentCoverage ?? ''}
              onChange={updateValue('documentCoverage')}
            />
          </label>
          <label className="module-field">
            <span>Photo count</span>
            <input value={values.photoCount ?? ''} onChange={updateValue('photoCount')} />
          </label>
          <label className="module-field module-field-span-two">
            <span>Linking note</span>
            <textarea
              className="module-textarea"
              value={values.linkingNote ?? ''}
              onChange={updateValue('linkingNote')}
            />
          </label>
        </div>

        <aside className="module-action-side">
          <PageInlineState
            tone="success"
            title="Proof belongs near the work"
            detail="Field capture back to owner record."
          />
          {successState}
        </aside>
      </div>

      <div className="stack">
        {view.items.slice(0, 3).map((item) => (
          <PageDataRow
            key={item.capture.id}
            eyebrow={item.capture.projectName}
            title={
              <div className="row-title">
                <strong>{item.capture.title}</strong>
                <PageTag tone={item.attentionTone}>{item.capture.captureType}</PageTag>
              </div>
            }
            detail={item.attentionNote}
            meta={
              <>
                <span>{item.capture.photoCount} photos</span>
                <span>{item.capture.documentCoverageCount} docs</span>
                <span>{item.capture.status}</span>
              </>
            }
          />
        ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Record Linking"
        secondaryLabel="Keep In Proof Watch"
      />
    </Card>
  )
}
