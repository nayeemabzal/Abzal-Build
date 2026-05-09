import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  DailyLogWorkspaceItem,
  DailyLogWorkspaceView,
} from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'

export type DailyLogActionId =
  | 'new-log'
  | 'capture-blocker'
  | 'delivery-note'
  | 'inspection-note'
  | 'owner-update'

export type DailyLogDraftStatus = 'staged' | 'saved-for-later'

export interface DailyLogActionDraft {
  actionId: DailyLogActionId
  values: Record<string, string>
  status: DailyLogDraftStatus
  capturedAt: string
}

function getTone(actionId: DailyLogActionId) {
  if (actionId === 'capture-blocker') return 'danger' as const
  if (actionId === 'inspection-note') return 'warning' as const
  if (actionId === 'delivery-note') return 'info' as const
  if (actionId === 'owner-update') return 'warning' as const
  return 'success' as const
}

function buildInitialValues(
  actionId: DailyLogActionId,
  primaryLog: DailyLogWorkspaceItem | null,
  primaryProject: DailyLogWorkspaceView['projectSnapshots'][number] | undefined,
): Record<string, string> {
  switch (actionId) {
    case 'new-log':
      return {
        project: primaryLog?.log.projectName ?? primaryProject?.projectName ?? '',
        logDate: primaryLog?.log.date ?? '2026-03-22',
        weather: primaryLog?.log.weather ?? '52F, clear',
        crewOnSite: primaryLog?.log.crewOnSite ?? '3 carpenters, 1 finish lead',
        linkedPhase: primaryLog?.log.linkedPhase ?? primaryProject?.currentPhase ?? '',
        linkedTask: primaryLog?.log.linkedTask ?? '',
        workCompleted:
          primaryLog?.log.workCompleted ??
          'Capture what moved in the field today, what reached inspection readiness, and what is now set up for tomorrow.',
      }
    case 'capture-blocker':
      return {
        project: primaryLog?.log.projectName ?? '',
        linkedTask: primaryLog?.log.linkedTask ?? '',
        blockingOwner: primaryLog?.ownerFollowUp ? primaryLog.clientName : 'Project coordination',
        nextMoveDate: '2026-03-24',
        blockerNote:
          primaryLog?.log.blockers ??
          'Describe what is holding the field up, who owns the next move, and what record should stay linked.',
      }
    case 'delivery-note':
      return {
        project: primaryLog?.log.projectName ?? '',
        deliverySource: 'Supplier / trade partner',
        receivedBy: 'Site lead',
        photoCount: String(primaryLog?.log.photos ?? 0),
        deliveryNote:
          primaryLog?.log.deliveries ??
          'Record what arrived, where it was staged, what was short or damaged, and whether a linked field photo set exists.',
      }
    case 'inspection-note':
      return {
        project: primaryLog?.log.projectName ?? '',
        inspection:
          primaryLog?.linkedRecords.find((entry) => entry.linkedRecordType === 'inspection')
            ?.label ?? 'Inspection note',
        status: 'Scheduled / passed / correction',
        nextFollowUp: '2026-03-25',
        inspectionNote:
          primaryLog?.log.inspectionActivity ??
          'Capture what was requested, who confirmed the window, what passed, what failed, and what correction note now belongs in the daily record.',
      }
    case 'owner-update':
      return {
        project: primaryLog?.log.projectName ?? '',
        ownerClient: primaryLog?.clientName ?? '',
        contactChannel: 'Call / text / walkthrough',
        nextFollowUp: '2026-03-24',
        ownerUpdateNote:
          primaryLog?.log.clientConversations ??
          'Capture what was reviewed with the owner, what still needs approval, and what the next follow-up should be.',
      }
  }
}

function isFormReady(actionId: DailyLogActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'new-log':
      return Boolean(values.workCompleted?.trim())
    case 'capture-blocker':
      return Boolean(values.blockerNote?.trim())
    case 'delivery-note':
      return Boolean(values.deliveryNote?.trim())
    case 'inspection-note':
      return Boolean(values.inspectionNote?.trim())
    case 'owner-update':
      return Boolean(values.ownerUpdateNote?.trim())
  }
}

function describeDraft(actionId: DailyLogActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'new-log':
      return `Daily log draft for “${project}” captured locally.`
    case 'capture-blocker':
      return `Blocker note for “${project}” captured locally.`
    case 'delivery-note':
      return `Delivery note for “${project}” captured locally.`
    case 'inspection-note':
      return `Inspection note for “${project}” captured locally.`
    case 'owner-update':
      return `Owner update for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: DailyLogDraftStatus) => void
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

export default function DailyLogActionWorkspace({
  actionId,
  selectedLog,
  view,
  onCommitDraft,
}: {
  actionId: DailyLogActionId
  selectedLog: DailyLogWorkspaceItem | null
  view: DailyLogWorkspaceView
  onCommitDraft?: (draft: DailyLogActionDraft) => void
}) {
  const primaryLog = selectedLog ?? view.recentLogs[0] ?? null
  const primaryProject = view.projectSnapshots[0]

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, primaryLog, primaryProject),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, primaryLog, primaryProject))
  }, [actionId, primaryLog, primaryProject])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: DailyLogDraftStatus) => {
    if (!ready) return
    const draft: DailyLogActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'new-log') {
    return (
      <Card
        className="logs-action-workspace"
        title="Stage Daily Log Draft"
        subtitle="Field journal and daily-log entry."
      >
        <div className="logs-action-layout">
          <div className="logs-form-grid">
            <label className="logs-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="logs-field">
              <span>Log date</span>
              <input value={values.logDate ?? ''} onChange={updateValue('logDate')} />
            </label>
            <label className="logs-field">
              <span>Weather</span>
              <input value={values.weather ?? ''} onChange={updateValue('weather')} />
            </label>
            <label className="logs-field">
              <span>Crew on site</span>
              <input value={values.crewOnSite ?? ''} onChange={updateValue('crewOnSite')} />
            </label>
            <label className="logs-field">
              <span>Linked phase</span>
              <input value={values.linkedPhase ?? ''} onChange={updateValue('linkedPhase')} />
            </label>
            <label className="logs-field">
              <span>Linked task</span>
              <input value={values.linkedTask ?? ''} onChange={updateValue('linkedTask')} />
            </label>
            <label className="logs-field logs-field-span-two">
              <span>Work completed</span>
              <textarea
                className="logs-textarea"
                value={values.workCompleted ?? ''}
                onChange={updateValue('workCompleted')}
              />
            </label>
          </div>

          <aside className="logs-action-side">
            <PageInlineState
              tone="success"
              title="Daily log drafts stay metadata-ready"
              detail="Project, phase, task, crew, and field notes aligned."
            />
            {successState}
            <div className="logs-side-note">
              <strong>Why this matters</strong>
              <p>
                The field journal can move to a real backend later without changing the page
                layout or the way project history is grouped.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Local Draft"
          secondaryLabel="Save For Later"
        />
      </Card>
    )
  }

  if (actionId === 'capture-blocker') {
    return (
      <Card
        className="logs-action-workspace"
        title="Capture Blocker Note"
        subtitle="Field stall and follow-up tracking."
      >
        <div className="logs-action-layout">
          <div className="logs-form-grid">
            <label className="logs-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="logs-field">
              <span>Linked task</span>
              <input value={values.linkedTask ?? ''} onChange={updateValue('linkedTask')} />
            </label>
            <label className="logs-field">
              <span>Blocking owner</span>
              <input
                value={values.blockingOwner ?? ''}
                onChange={updateValue('blockingOwner')}
              />
            </label>
            <label className="logs-field">
              <span>Next move date</span>
              <input value={values.nextMoveDate ?? ''} onChange={updateValue('nextMoveDate')} />
            </label>
            <label className="logs-field logs-field-span-two">
              <span>Blocker note</span>
              <textarea
                className="logs-textarea"
                value={values.blockerNote ?? ''}
                onChange={updateValue('blockerNote')}
              />
            </label>
          </div>

          <aside className="logs-action-side">
            <PageInlineState
              tone="danger"
              title="Blockers should stay visible across project history"
              detail="Note stays in field history for reporting."
            />
            {successState}
            <div className="logs-side-note">
              <strong>Current blocker watch</strong>
              <p>
                {view.summary.blockerDays} log day
                {view.summary.blockerDays === 1 ? '' : 's'} currently carry blocker posture in
                the visible set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Blocker Draft"
          secondaryLabel="Keep In Journal"
        />
      </Card>
    )
  }

  if (actionId === 'delivery-note') {
    return (
      <Card
        className="logs-action-workspace"
        title="Record Delivery Note"
        subtitle="Material arrival and receiving context."
      >
        <div className="logs-action-layout">
          <div className="logs-form-grid">
            <label className="logs-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="logs-field">
              <span>Delivery source</span>
              <input
                value={values.deliverySource ?? ''}
                onChange={updateValue('deliverySource')}
              />
            </label>
            <label className="logs-field">
              <span>Received by</span>
              <input value={values.receivedBy ?? ''} onChange={updateValue('receivedBy')} />
            </label>
            <label className="logs-field">
              <span>Photo count</span>
              <input value={values.photoCount ?? ''} onChange={updateValue('photoCount')} />
            </label>
            <label className="logs-field logs-field-span-two">
              <span>Delivery note</span>
              <textarea
                className="logs-textarea"
                value={values.deliveryNote ?? ''}
                onChange={updateValue('deliveryNote')}
              />
            </label>
          </div>

          <aside className="logs-action-side">
            <PageInlineState
              tone="info"
              title="Deliveries stay tied to the log first"
              detail="Delivery notes on daily record first."
            />
            {successState}
            <div className="logs-side-note">
              <strong>Visible delivery days</strong>
              <p>
                {view.summary.deliveryDays} log day
                {view.summary.deliveryDays === 1 ? '' : 's'} currently include delivery movement.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Delivery Draft"
          secondaryLabel="Save Photo Note"
        />
      </Card>
    )
  }

  if (actionId === 'inspection-note') {
    return (
      <Card
        className="logs-action-workspace"
        title="Inspection Journal Note"
        subtitle="Compliance movement in field history."
      >
        <div className="logs-action-layout">
          <div className="logs-form-grid">
            <label className="logs-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="logs-field">
              <span>Inspection / permit</span>
              <input value={values.inspection ?? ''} onChange={updateValue('inspection')} />
            </label>
            <label className="logs-field">
              <span>Status</span>
              <input value={values.status ?? ''} onChange={updateValue('status')} />
            </label>
            <label className="logs-field">
              <span>Next follow-up</span>
              <input value={values.nextFollowUp ?? ''} onChange={updateValue('nextFollowUp')} />
            </label>
            <label className="logs-field logs-field-span-two">
              <span>Inspection note</span>
              <textarea
                className="logs-textarea"
                value={values.inspectionNote ?? ''}
                onChange={updateValue('inspectionNote')}
              />
            </label>
          </div>

          <aside className="logs-action-side">
            <PageInlineState
              tone="warning"
              title="Inspection movement should not disappear into Schedule alone"
              detail="Compliance tied to permits and inspections."
            />
            {successState}
            <div className="logs-side-note">
              <strong>Inspection-touch days</strong>
              <p>
                {view.summary.inspectionDays} log day
                {view.summary.inspectionDays === 1 ? '' : 's'} currently include inspection movement.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Inspection Draft"
          secondaryLabel="Keep With Permit History"
        />
      </Card>
    )
  }

  // owner-update
  return (
    <Card
      className="logs-action-workspace"
      title="Owner / Client Follow-Up"
      subtitle="Owner updates and callbacks."
    >
      <div className="logs-action-layout">
        <div className="logs-form-grid">
          <label className="logs-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="logs-field">
            <span>Owner / client</span>
            <input value={values.ownerClient ?? ''} onChange={updateValue('ownerClient')} />
          </label>
          <label className="logs-field">
            <span>Contact channel</span>
            <input
              value={values.contactChannel ?? ''}
              onChange={updateValue('contactChannel')}
            />
          </label>
          <label className="logs-field">
            <span>Next follow-up</span>
            <input value={values.nextFollowUp ?? ''} onChange={updateValue('nextFollowUp')} />
          </label>
          <label className="logs-field logs-field-span-two">
            <span>Owner update note</span>
            <textarea
              className="logs-textarea"
              value={values.ownerUpdateNote ?? ''}
              onChange={updateValue('ownerUpdateNote')}
            />
          </label>
        </div>

        <aside className="logs-action-side">
          <PageInlineState
            tone="warning"
            title="Owner follow-up belongs in the journal too"
            detail="Decisions visible in field history."
          />
          {successState}
          <div className="logs-side-note">
            <strong>Pending owner-touch logs</strong>
            <p>
              {view.summary.ownerFollowUps} visible log
              {view.summary.ownerFollowUps === 1 ? '' : 's'} currently carry owner or client follow-up posture.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.recentLogs.slice(0, 3).map((entry) => (
          <PageDataRow
            key={entry.log.id}
            eyebrow={entry.log.projectName}
            title={
              <div className="row-title">
                <strong>{formatCompactDate(entry.log.date)}</strong>
                <PageTag tone={getTone(actionId)}>
                  {entry.ownerFollowUp ? 'owner follow-up' : 'field recap'}
                </PageTag>
              </div>
            }
            detail={entry.log.clientConversations}
            meta={
              <>
                <span>{entry.log.linkedPhase}</span>
                <span>{entry.clientName}</span>
              </>
            }
          />
        ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Owner Update"
        secondaryLabel="Save Follow-Up Note"
      />
    </Card>
  )
}
