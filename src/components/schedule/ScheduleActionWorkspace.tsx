import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  ScheduleWorkspaceItem,
  ScheduleWorkspaceView,
} from '../../lib/services/contracts'

export type ScheduleActionId =
  | 'stage-event'
  | 'schedule-inspection'
  | 'confirm-delivery'
  | 'stage-trade-visit'
  | 'log-conflict'

export type ScheduleDraftStatus = 'staged' | 'saved-for-later'

export interface ScheduleActionDraft {
  actionId: ScheduleActionId
  values: Record<string, string>
  status: ScheduleDraftStatus
  capturedAt: string
}

function buildInitialValues(
  actionId: ScheduleActionId,
  primaryItem: ScheduleWorkspaceItem | null,
  primaryProject: ScheduleWorkspaceView['projectSnapshots'][number] | undefined,
): Record<string, string> {
  switch (actionId) {
    case 'stage-event':
      return {
        project: primaryItem?.event.projectName ?? primaryProject?.projectName ?? '',
        eventType: primaryItem?.event.eventType ?? 'Milestone',
        date: primaryItem?.event.eventDate ?? '2026-03-25',
        window: primaryItem?.event.window ?? '8:00 AM - 12:00 PM',
        responsible: primaryItem?.event.responsible ?? 'Project manager / vendor / inspector',
        status: primaryItem?.event.status ?? 'Planned',
        coordinationNote:
          primaryItem?.event.note ??
          'Capture what must happen, what could block it, who owns the next move, and what linked record this event should remain tied to.',
      }
    case 'schedule-inspection':
      return {
        project: primaryItem?.event.projectName ?? '',
        inspection:
          primaryItem?.event.eventType === 'Inspection'
            ? primaryItem.event.title
            : 'Final inspection',
        date: primaryItem?.event.eventDate ?? '2026-03-25',
        window: primaryItem?.event.window ?? 'Inspector window',
        inspectionNote:
          'Capture what needs to be ready onsite, what permit or correction context is linked, and whether the inspector window still needs confirmation.',
      }
    case 'confirm-delivery':
      return {
        project: primaryItem?.event.projectName ?? '',
        delivery:
          primaryItem?.event.eventType === 'Delivery'
            ? primaryItem.event.title
            : 'Material delivery',
        window: primaryItem?.event.window ?? 'Unload window',
        status: primaryItem?.event.status ?? 'Confirmed',
        deliveryNote:
          'Capture truck timing, site access, who is receiving the material, and what schedule pressure still depends on this delivery landing cleanly.',
      }
    case 'stage-trade-visit':
      return {
        project: primaryItem?.event.projectName ?? '',
        tradePartner:
          primaryItem?.linkedVendors[0]?.company ?? primaryItem?.event.title ?? '',
        visitWindow: primaryItem?.event.window ?? '8:00 AM - 4:00 PM',
        coordinationOwner: primaryItem?.event.responsible ?? '',
        visitNote:
          'Capture what the trade is arriving for, what linked task or selection still matters, and what must be confirmed before the visit is actually field-ready.',
      }
    case 'log-conflict':
      return {
        project: primaryItem?.event.projectName ?? '',
        conflictType: primaryItem?.inspectionWatch
          ? 'Inspection watch'
          : primaryItem?.deliveryWatch
            ? 'Delivery conflict'
            : 'General coordination',
        eventDate: primaryItem?.event.eventDate ?? '2026-03-25',
        loadNote: primaryItem
          ? `${primaryItem.overloadedSameDayEvents} same-day events`
          : 'Same-day collision',
        conflictNote:
          'Capture what is colliding, which blocker or delay is driving it, who owns the next move, and whether the issue belongs in permits, vendor coordination, or field execution memory.',
      }
  }
}

function isFormReady(actionId: ScheduleActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'stage-event':
      return Boolean(values.coordinationNote?.trim())
    case 'schedule-inspection':
      return Boolean(values.inspectionNote?.trim())
    case 'confirm-delivery':
      return Boolean(values.deliveryNote?.trim())
    case 'stage-trade-visit':
      return Boolean(values.visitNote?.trim())
    case 'log-conflict':
      return Boolean(values.conflictNote?.trim())
  }
}

function describeDraft(actionId: ScheduleActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'stage-event':
      return `Coordination event for “${project}” captured locally.`
    case 'schedule-inspection':
      return `Inspection window for “${project}” captured locally.`
    case 'confirm-delivery':
      return `Delivery confirmation for “${project}” captured locally.`
    case 'stage-trade-visit':
      return `Trade visit for “${project}” captured locally.`
    case 'log-conflict':
      return `Conflict note for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: ScheduleDraftStatus) => void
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

export default function ScheduleActionWorkspace({
  actionId,
  selectedItem,
  view,
  onCommitDraft,
}: {
  actionId: ScheduleActionId
  selectedItem: ScheduleWorkspaceItem | null
  view: ScheduleWorkspaceView
  onCommitDraft?: (draft: ScheduleActionDraft) => void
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

  const commit = (status: ScheduleDraftStatus) => {
    if (!ready) return
    const draft: ScheduleActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'stage-event') {
    return (
      <Card
        className="schedule-action-workspace"
        title="Stage Coordination Event"
        subtitle="Schedule intake and events."
      >
        <div className="schedule-action-layout">
          <div className="schedule-form-grid">
            <label className="schedule-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="schedule-field">
              <span>Event type</span>
              <input value={values.eventType ?? ''} onChange={updateValue('eventType')} />
            </label>
            <label className="schedule-field">
              <span>Date</span>
              <input value={values.date ?? ''} onChange={updateValue('date')} />
            </label>
            <label className="schedule-field">
              <span>Window</span>
              <input value={values.window ?? ''} onChange={updateValue('window')} />
            </label>
            <label className="schedule-field">
              <span>Responsible</span>
              <input value={values.responsible ?? ''} onChange={updateValue('responsible')} />
            </label>
            <label className="schedule-field">
              <span>Status</span>
              <input value={values.status ?? ''} onChange={updateValue('status')} />
            </label>
            <label className="schedule-field schedule-field-span-two">
              <span>Coordination note</span>
              <textarea
                className="schedule-textarea"
                value={values.coordinationNote ?? ''}
                onChange={updateValue('coordinationNote')}
              />
            </label>
          </div>

          <aside className="schedule-action-side">
            <PageInlineState
              tone="info"
              title="Schedule events should stay record-aware"
              detail="Event tied to project context."
            />
            {successState}
            <div className="schedule-side-note">
              <strong>Why this matters</strong>
              <p>
                The standalone schedule board can move to a real backend later without rewriting
                how inspections, deliveries, milestones, and sub visits are modeled.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Event Draft"
          secondaryLabel="Hold In Coordination Lane"
        />
      </Card>
    )
  }

  if (actionId === 'schedule-inspection') {
    return (
      <Card
        className="schedule-action-workspace"
        title="Schedule Inspection"
        subtitle="Permit and approval timing."
      >
        <div className="schedule-action-layout">
          <div className="schedule-form-grid">
            <label className="schedule-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="schedule-field">
              <span>Inspection</span>
              <input value={values.inspection ?? ''} onChange={updateValue('inspection')} />
            </label>
            <label className="schedule-field">
              <span>Date</span>
              <input value={values.date ?? ''} onChange={updateValue('date')} />
            </label>
            <label className="schedule-field">
              <span>Window</span>
              <input value={values.window ?? ''} onChange={updateValue('window')} />
            </label>
            <label className="schedule-field schedule-field-span-two">
              <span>Inspection note</span>
              <textarea
                className="schedule-textarea"
                value={values.inspectionNote ?? ''}
                onChange={updateValue('inspectionNote')}
              />
            </label>
          </div>

          <aside className="schedule-action-side">
            <PageInlineState
              tone="warning"
              title="Inspection timing should stay visible"
              detail="Inspection windows and coordination."
            />
            {successState}
            <div className="schedule-side-note">
              <strong>Upcoming inspections</strong>
              <p>
                {view.summary.inspections} visible inspection event
                {view.summary.inspections === 1 ? '' : 's'} are currently in the schedule result
                set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Inspection Window"
          secondaryLabel="Save Compliance Note"
        />
      </Card>
    )
  }

  if (actionId === 'confirm-delivery') {
    return (
      <Card
        className="schedule-action-workspace"
        title="Confirm Delivery"
        subtitle="Material timing and delivery."
      >
        <div className="schedule-action-layout">
          <div className="schedule-form-grid">
            <label className="schedule-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="schedule-field">
              <span>Delivery</span>
              <input value={values.delivery ?? ''} onChange={updateValue('delivery')} />
            </label>
            <label className="schedule-field">
              <span>Window</span>
              <input value={values.window ?? ''} onChange={updateValue('window')} />
            </label>
            <label className="schedule-field">
              <span>Status</span>
              <input value={values.status ?? ''} onChange={updateValue('status')} />
            </label>
            <label className="schedule-field schedule-field-span-two">
              <span>Delivery note</span>
              <textarea
                className="schedule-textarea"
                value={values.deliveryNote ?? ''}
                onChange={updateValue('deliveryNote')}
              />
            </label>
          </div>

          <aside className="schedule-action-side">
            <PageInlineState
              tone="info"
              title="Deliveries belong in the coordination board"
              detail="Material timing visible."
            />
            {successState}
            <div className="schedule-side-note">
              <strong>Delivery watch</strong>
              <p>
                {view.summary.deliveries} visible delivery event
                {view.summary.deliveries === 1 ? '' : 's'} are currently in the schedule result
                set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Delivery Confirmation"
          secondaryLabel="Save Unload Plan"
        />
      </Card>
    )
  }

  if (actionId === 'stage-trade-visit') {
    return (
      <Card
        className="schedule-action-workspace"
        title="Stage Trade Visit"
        subtitle="Vendor and sub coordination."
      >
        <div className="schedule-action-layout">
          <div className="schedule-form-grid">
            <label className="schedule-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="schedule-field">
              <span>Trade / partner</span>
              <input
                value={values.tradePartner ?? ''}
                onChange={updateValue('tradePartner')}
              />
            </label>
            <label className="schedule-field">
              <span>Visit window</span>
              <input value={values.visitWindow ?? ''} onChange={updateValue('visitWindow')} />
            </label>
            <label className="schedule-field">
              <span>Coordination owner</span>
              <input
                value={values.coordinationOwner ?? ''}
                onChange={updateValue('coordinationOwner')}
              />
            </label>
            <label className="schedule-field schedule-field-span-two">
              <span>Visit note</span>
              <textarea
                className="schedule-textarea"
                value={values.visitNote ?? ''}
                onChange={updateValue('visitNote')}
              />
            </label>
          </div>

          <aside className="schedule-action-side">
            <PageInlineState
              tone="warning"
              title="Trade visits need field-ready context"
              detail="Sub visits with context linked."
            />
            {successState}
            <div className="schedule-side-note">
              <strong>Trade volume</strong>
              <p>
                {view.summary.subVisits} visible sub-visit event
                {view.summary.subVisits === 1 ? '' : 's'} are currently staged in the schedule
                result set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Trade Visit"
          secondaryLabel="Save Coordination Note"
        />
      </Card>
    )
  }

  // log-conflict
  return (
    <Card
      className="schedule-action-workspace"
      title="Log Coordination Conflict"
      subtitle="Blockers and timing conflicts."
    >
      <div className="schedule-action-layout">
        <div className="schedule-form-grid">
          <label className="schedule-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="schedule-field">
            <span>Conflict type</span>
            <input value={values.conflictType ?? ''} onChange={updateValue('conflictType')} />
          </label>
          <label className="schedule-field">
            <span>Event date</span>
            <input value={values.eventDate ?? ''} onChange={updateValue('eventDate')} />
          </label>
          <label className="schedule-field">
            <span>Load note</span>
            <input value={values.loadNote ?? ''} onChange={updateValue('loadNote')} />
          </label>
          <label className="schedule-field schedule-field-span-two">
            <span>Conflict note</span>
            <textarea
              className="schedule-textarea"
              value={values.conflictNote ?? ''}
              onChange={updateValue('conflictNote')}
            />
          </label>
        </div>

        <aside className="schedule-action-side">
          <PageInlineState
            tone="danger"
            title="Conflict posture should stay explicit"
            detail="Blockers drive timing pressure."
          />
          {successState}
          <div className="schedule-side-note">
            <strong>Conflict watch</strong>
            <p>
              {view.summary.conflictEvents} visible schedule event
              {view.summary.conflictEvents === 1 ? '' : 's'} are currently carrying conflict or
              delay pressure.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.conflictLane.slice(0, 3).map((entry) => (
          <PageDataRow
            key={entry.event.id}
            eyebrow={entry.event.projectName}
            title={
              <div className="row-title">
                <strong>{entry.event.title}</strong>
                <PageTag tone={entry.attentionTone}>{entry.event.status}</PageTag>
              </div>
            }
            detail={entry.event.note}
            meta={
              <>
                <span>{entry.event.eventDate}</span>
                <span>{entry.overloadedSameDayEvents} same-day events</span>
              </>
            }
          />
        ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Conflict Note"
        secondaryLabel="Save Follow-Up"
      />
    </Card>
  )
}
