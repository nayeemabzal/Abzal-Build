import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  CrewTimeWorkspaceItem,
  CrewTimeWorkspaceView,
} from '../../lib/services/contracts'
import { formatCurrency } from '../../utils/format'

export type CrewTimeActionId =
  | 'capture-entry'
  | 'review-overtime'
  | 'cost-labor'
  | 'sync-budget'

export type CrewTimeDraftStatus = 'staged' | 'saved-for-later'

export interface CrewTimeActionDraft {
  actionId: CrewTimeActionId
  values: Record<string, string>
  status: CrewTimeDraftStatus
  capturedAt: string
}

function buildInitialValues(
  actionId: CrewTimeActionId,
  primaryEntry: CrewTimeWorkspaceItem | null,
  primaryProject: CrewTimeWorkspaceView['projectCoverage'][number] | undefined,
): Record<string, string> {
  switch (actionId) {
    case 'capture-entry':
      return {
        project: primaryEntry?.entry.projectName ?? primaryProject?.projectName ?? '',
        workDate: primaryEntry?.entry.workDate ?? '2026-03-22',
        crewMember: primaryEntry?.entry.employeeName ?? '',
        laborClass: primaryEntry?.entry.laborClass ?? '',
        phase: primaryEntry?.entry.phase ?? '',
        hours: String(primaryEntry?.entry.hours ?? 8),
        regularHours: String(primaryEntry?.entry.regularHours ?? 8),
        overtimeHours: String(primaryEntry?.entry.overtimeHours ?? 0),
        entryNote:
          primaryEntry?.entry.note ??
          'Capture who was on the job, what phase they touched, and what labor-cost carryover needs to stay visible.',
      }
    case 'review-overtime':
      return {
        project: primaryEntry?.entry.projectName ?? '',
        crewMember: primaryEntry?.entry.employeeName ?? '',
        overtimeHours: String(primaryEntry?.entry.overtimeHours ?? 2),
        nextReviewDate: '2026-03-26',
        overtimeNote:
          primaryEntry?.attentionNote ??
          'Capture why hours extended, what project pressure caused it, and whether the next move belongs in schedule, budget, or team follow-through.',
      }
    case 'cost-labor':
      return {
        project: primaryEntry?.entry.projectName ?? '',
        crewMember: primaryEntry?.entry.employeeName ?? '',
        hourlyCostRate: String(primaryEntry?.entry.hourlyCostRate ?? 0),
        laborCost: String(primaryEntry?.entry.laborCost ?? 0),
        costStatus: primaryEntry?.entry.costStatus ?? 'costed',
        budgetWatch: primaryEntry?.entry.budgetStatus ?? 'healthy',
        costNote:
          primaryEntry?.entry.note ??
          'Record the cost classification, what changed, and whether the project budget lane needs a follow-up.',
      }
    case 'sync-budget':
      return {
        project: primaryEntry?.entry.projectName ?? primaryProject?.projectName ?? '',
        currentLaborWatch: primaryEntry?.entry.budgetStatus ?? 'watch',
        weekLaborCost: String(
          primaryProject?.weekLaborCost ?? primaryEntry?.entry.laborCost ?? 0,
        ),
        nextMove: 'Compare labor pressure against the project budget lane',
        budgetSyncNote:
          'Capture what should roll into the project budget lane, whether overtime is temporary, and what should stay visible in finance review.',
      }
  }
}

function isFormReady(actionId: CrewTimeActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'capture-entry':
      return Boolean(values.entryNote?.trim() && values.crewMember?.trim())
    case 'review-overtime':
      return Boolean(values.overtimeNote?.trim())
    case 'cost-labor':
      return Boolean(values.costNote?.trim())
    case 'sync-budget':
      return Boolean(values.budgetSyncNote?.trim())
  }
}

function describeDraft(actionId: CrewTimeActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'capture-entry':
      return `Crew time entry for “${project}” captured locally.`
    case 'review-overtime':
      return `Overtime review for “${project}” captured locally.`
    case 'cost-labor':
      return `Labor cost note for “${project}” captured locally.`
    case 'sync-budget':
      return `Budget sync for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: CrewTimeDraftStatus) => void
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

export default function CrewTimeActionWorkspace({
  actionId,
  selectedEntry,
  view,
  onCommitDraft,
}: {
  actionId: CrewTimeActionId
  selectedEntry: CrewTimeWorkspaceItem | null
  view: CrewTimeWorkspaceView
  onCommitDraft?: (draft: CrewTimeActionDraft) => void
}) {
  const primaryEntry = selectedEntry ?? view.recentEntries[0] ?? null
  const primaryProject = view.projectCoverage[0]

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, primaryEntry, primaryProject),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, primaryEntry, primaryProject))
  }, [actionId, primaryEntry, primaryProject])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: CrewTimeDraftStatus) => {
    if (!ready) return
    const draft: CrewTimeActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'capture-entry') {
    return (
      <Card title="Stage Crew Time Entry" subtitle="Time entry and labor table.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Work date</span>
              <input value={values.workDate ?? ''} onChange={updateValue('workDate')} />
            </label>
            <label className="module-field">
              <span>Crew member</span>
              <input value={values.crewMember ?? ''} onChange={updateValue('crewMember')} />
            </label>
            <label className="module-field">
              <span>Labor class</span>
              <input value={values.laborClass ?? ''} onChange={updateValue('laborClass')} />
            </label>
            <label className="module-field">
              <span>Phase</span>
              <input value={values.phase ?? ''} onChange={updateValue('phase')} />
            </label>
            <label className="module-field">
              <span>Hours</span>
              <input value={values.hours ?? ''} onChange={updateValue('hours')} />
            </label>
            <label className="module-field">
              <span>Regular hours</span>
              <input value={values.regularHours ?? ''} onChange={updateValue('regularHours')} />
            </label>
            <label className="module-field">
              <span>Overtime hours</span>
              <input
                value={values.overtimeHours ?? ''}
                onChange={updateValue('overtimeHours')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Entry note</span>
              <textarea
                className="module-textarea"
                value={values.entryNote ?? ''}
                onChange={updateValue('entryNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="success"
              title="Crew time stays project-first"
              detail="Entry aligned to labor table."
            />
            {successState}
            <div className="module-side-note">
              <strong>Current visible week</strong>
              <p>
                {view.summary.weekHours} hours and {formatCurrency(view.summary.weekLaborCost)} are
                visible in the current crew-time scope.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Local Entry"
          secondaryLabel="Save For Review"
        />
      </Card>
    )
  }

  if (actionId === 'review-overtime') {
    return (
      <Card title="Review Overtime Watch" subtitle="Extended days tied to project.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Crew member</span>
              <input value={values.crewMember ?? ''} onChange={updateValue('crewMember')} />
            </label>
            <label className="module-field">
              <span>Overtime hours</span>
              <input
                value={values.overtimeHours ?? ''}
                onChange={updateValue('overtimeHours')}
              />
            </label>
            <label className="module-field">
              <span>Next review date</span>
              <input
                value={values.nextReviewDate ?? ''}
                onChange={updateValue('nextReviewDate')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Overtime note</span>
              <textarea
                className="module-textarea"
                value={values.overtimeNote ?? ''}
                onChange={updateValue('overtimeNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="warning"
              title="Overtime should stay visible in project context"
              detail="Hours tied to phase and budget."
            />
            {successState}
            <div className="module-side-note">
              <strong>Visible overtime</strong>
              <p>
                {view.summary.overtimeHours} overtime hours are currently visible across the local
                crew-time queue.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Overtime Review"
          secondaryLabel="Keep In Watch Lane"
        />
      </Card>
    )
  }

  if (actionId === 'cost-labor') {
    return (
      <Card title="Cost Labor Entry" subtitle="Cost watch resolution.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Crew member</span>
              <input value={values.crewMember ?? ''} onChange={updateValue('crewMember')} />
            </label>
            <label className="module-field">
              <span>Hourly cost rate</span>
              <input
                value={values.hourlyCostRate ?? ''}
                onChange={updateValue('hourlyCostRate')}
              />
            </label>
            <label className="module-field">
              <span>Labor cost</span>
              <input value={values.laborCost ?? ''} onChange={updateValue('laborCost')} />
            </label>
            <label className="module-field">
              <span>Cost status</span>
              <input value={values.costStatus ?? ''} onChange={updateValue('costStatus')} />
            </label>
            <label className="module-field">
              <span>Budget watch</span>
              <input value={values.budgetWatch ?? ''} onChange={updateValue('budgetWatch')} />
            </label>
            <label className="module-field module-field-span-two">
              <span>Cost note</span>
              <textarea
                className="module-textarea"
                value={values.costNote ?? ''}
                onChange={updateValue('costNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="danger"
              title="Cost watch stays local-only for now"
              detail="Labor-cost carryover ready."
            />
            {successState}
            <div className="module-side-note">
              <strong>Missing cost entries</strong>
              <p>
                {view.summary.missingCostEntries} visible{' '}
                {view.summary.missingCostEntries === 1 ? 'entry still needs' : 'entries still need'}{' '}
                cleaner labor-cost carryover.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Cost Review"
          secondaryLabel="Keep In Cost Watch"
        />
      </Card>
    )
  }

  // sync-budget
  return (
    <Card title="Sync Labor To Budget Watch" subtitle="Labor tied to project money.">
      <div className="module-action-layout">
        <div className="module-form-grid">
          <label className="module-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="module-field">
            <span>Current labor watch</span>
            <input
              value={values.currentLaborWatch ?? ''}
              onChange={updateValue('currentLaborWatch')}
            />
          </label>
          <label className="module-field">
            <span>Week labor cost</span>
            <input
              value={values.weekLaborCost ?? ''}
              onChange={updateValue('weekLaborCost')}
            />
          </label>
          <label className="module-field">
            <span>Next move</span>
            <input value={values.nextMove ?? ''} onChange={updateValue('nextMove')} />
          </label>
          <label className="module-field module-field-span-two">
            <span>Budget sync note</span>
            <textarea
              className="module-textarea"
              value={values.budgetSyncNote ?? ''}
              onChange={updateValue('budgetSyncNote')}
            />
          </label>
        </div>

        <aside className="module-action-side">
          <PageInlineState
            tone="info"
            title="Budget sync stays project-linked"
            detail="Labor watch tied to job."
          />
          {successState}
          <div className="module-side-note">
            <strong>Current cost watch lane</strong>
            <p>
              {view.costWatchLane.length} visible{' '}
              {view.costWatchLane.length === 1 ? 'entry is' : 'entries are'} still pushing labor
              budget or cost review posture.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.costWatchLane.slice(0, 3).map((item) => (
          <PageDataRow
            key={item.entry.id}
            eyebrow={item.entry.projectName}
            title={
              <div className="row-title">
                <strong>{item.entry.employeeName}</strong>
                <PageTag tone={item.attentionTone}>{item.entry.budgetStatus}</PageTag>
              </div>
            }
            detail={item.attentionNote}
            meta={
              <>
                <span>{item.entry.phase}</span>
                <span>{item.entry.hours} hrs</span>
                <span>{formatCurrency(item.entry.laborCost)}</span>
              </>
            }
          />
        ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Budget Sync"
        secondaryLabel="Keep In Labor Watch"
      />
    </Card>
  )
}
