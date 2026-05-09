import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  ProjectOutcomeWorkspaceItem,
  ProjectOutcomeWorkspaceView,
} from '../../lib/services/contracts'
import { formatCurrency } from '../../utils/format'
import {
  getProjectAcquisitionTotal,
  getProjectCarryingCostActual,
  getProjectCarryingCostBudget,
  getProjectDispositionCosts,
  getProjectDispositionTarget,
  getProjectOutcomeValue,
} from '../../utils/projectFinancialMode'

export type ProjectOutcomeActionId =
  | 'prepare-disposition'
  | 'record-sale'
  | 'compare-outcome'
  | 'closeout-outcome'

export type ProjectOutcomeDraftStatus = 'staged' | 'saved-for-later'

export interface ProjectOutcomeActionDraft {
  actionId: ProjectOutcomeActionId
  values: Record<string, string>
  status: ProjectOutcomeDraftStatus
  capturedAt: string
}

function buildInitialValues(
  actionId: ProjectOutcomeActionId,
  primaryItem: ProjectOutcomeWorkspaceItem | null,
): Record<string, string> {
  const primaryFinance = primaryItem?.project.finance

  switch (actionId) {
    case 'prepare-disposition':
      return {
        project: primaryItem?.project.name ?? '',
        projectType:
          primaryItem?.project.projectTypeDetail ?? primaryItem?.project.projectType ?? '',
        saleTarget: String(primaryFinance ? getProjectDispositionTarget(primaryFinance) : 0),
        targetDate: primaryItem?.project.targetCompletionDate ?? '2026-03-31',
        dispositionCostWatch: String(
          primaryFinance ? getProjectDispositionCosts(primaryFinance) : 0,
        ),
        supportingRecords: `${primaryItem?.linkedDocuments.length ?? 0} linked docs`,
        outcomeNote:
          primaryItem?.attentionNote ??
          'Capture what still needs to be staged for exit readiness: closeout packet, before/after records, broker-ready photo set, and any remaining carrying-cost watch.',
      }
    case 'record-sale':
      return {
        project: primaryItem?.project.name ?? '',
        actualSalePrice: String(
          primaryFinance?.disposition?.actualSalePrice ??
            (primaryFinance ? getProjectDispositionTarget(primaryFinance) : 0),
        ),
        closingDate: primaryFinance?.disposition?.closingDate ?? '2026-04-01',
        closingCosts: String(
          primaryFinance ? getProjectDispositionCosts(primaryFinance) : 0,
        ),
        totalInvested: String(primaryFinance?.totalInvested ?? 0),
        actualOutcome: String(
          primaryFinance?.outcome?.actualNetOutcome ??
            (primaryFinance ? getProjectOutcomeValue(primaryFinance) : 0),
        ),
        dispositionNote:
          'Record the final sale, note fee variances, and keep the final net outcome tied to the project closeout story.',
      }
    case 'compare-outcome':
      return {}
    case 'closeout-outcome':
      return {
        project: primaryItem?.project.name ?? '',
        closeoutPacket: primaryItem?.linkedCloseout ? 'Packet linked' : 'Packet watch',
        acquisitionTotal: String(
          primaryFinance ? getProjectAcquisitionTotal(primaryFinance) : 0,
        ),
        carryActual: String(
          primaryFinance ? getProjectCarryingCostActual(primaryFinance) : 0,
        ),
        carryBudget: String(
          primaryFinance ? getProjectCarryingCostBudget(primaryFinance) : 0,
        ),
        projectedOutcome: String(
          primaryFinance ? getProjectOutcomeValue(primaryFinance) : 0,
        ),
        closeoutNote:
          'Capture the last missing packet items, confirm carry has stopped, and tie the final outcome story back into project closeout instead of a side spreadsheet.',
      }
  }
}

function isFormReady(actionId: ProjectOutcomeActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'prepare-disposition':
      return Boolean(values.project?.trim() && values.outcomeNote?.trim())
    case 'record-sale':
      return Boolean(values.project?.trim() && values.dispositionNote?.trim())
    case 'compare-outcome':
      return true
    case 'closeout-outcome':
      return Boolean(values.project?.trim() && values.closeoutNote?.trim())
  }
}

function describeDraft(actionId: ProjectOutcomeActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'prepare-disposition':
      return `Disposition prep for “${project}” captured locally.`
    case 'record-sale':
      return `Sale record for “${project}” captured locally.`
    case 'compare-outcome':
      return 'Outcome review captured locally.'
    case 'closeout-outcome':
      return `Closeout outcome for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: ProjectOutcomeDraftStatus) => void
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

export default function ProjectOutcomeActionWorkspace({
  actionId,
  selectedItem,
  view,
  onCommitDraft,
}: {
  actionId: ProjectOutcomeActionId
  selectedItem: ProjectOutcomeWorkspaceItem | null
  view: ProjectOutcomeWorkspaceView
  onCommitDraft?: (draft: ProjectOutcomeActionDraft) => void
}) {
  const primaryItem = selectedItem ?? view.readyLane[0] ?? view.items[0] ?? null
  const primaryFinance = primaryItem?.project.finance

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

  const commit = (status: ProjectOutcomeDraftStatus) => {
    if (!ready) return
    const draft: ProjectOutcomeActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'prepare-disposition') {
    return (
      <Card
        title="Prepare Disposition / Exit Posture"
        subtitle="Sale readiness and closeout."
      >
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Project type</span>
              <input value={values.projectType ?? ''} onChange={updateValue('projectType')} />
            </label>
            <label className="module-field">
              <span>Sale target</span>
              <input value={values.saleTarget ?? ''} onChange={updateValue('saleTarget')} />
            </label>
            <label className="module-field">
              <span>Target listing / release date</span>
              <input value={values.targetDate ?? ''} onChange={updateValue('targetDate')} />
            </label>
            <label className="module-field">
              <span>Disposition cost watch</span>
              <input
                value={values.dispositionCostWatch ?? ''}
                onChange={updateValue('dispositionCostWatch')}
              />
            </label>
            <label className="module-field">
              <span>Supporting records</span>
              <input
                value={values.supportingRecords ?? ''}
                onChange={updateValue('supportingRecords')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Outcome prep note</span>
              <textarea
                className="module-textarea"
                value={values.outcomeNote ?? ''}
                onChange={updateValue('outcomeNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="info"
              title="Outcome review stays modular"
              detail="Budget-only architecture preserved."
            />
            {successState}
            <div className="module-side-note">
              <strong>Ready lane</strong>
              <p>
                {view.summary.readyForSaleCount} visible{' '}
                {view.summary.readyForSaleCount === 1 ? 'project is' : 'projects are'} already close
                to exit-ready posture.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Disposition Plan"
          secondaryLabel="Keep In Sale Watch"
        />
      </Card>
    )
  }

  if (actionId === 'record-sale') {
    return (
      <Card title="Record Sale / Final Exit" subtitle="Final sale and outcome.">
        <div className="module-action-layout">
          <div className="module-form-grid">
            <label className="module-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="module-field">
              <span>Actual sale price</span>
              <input
                value={values.actualSalePrice ?? ''}
                onChange={updateValue('actualSalePrice')}
              />
            </label>
            <label className="module-field">
              <span>Closing / sale date</span>
              <input value={values.closingDate ?? ''} onChange={updateValue('closingDate')} />
            </label>
            <label className="module-field">
              <span>Closing costs</span>
              <input value={values.closingCosts ?? ''} onChange={updateValue('closingCosts')} />
            </label>
            <label className="module-field">
              <span>Total invested</span>
              <input
                value={values.totalInvested ?? ''}
                onChange={updateValue('totalInvested')}
              />
            </label>
            <label className="module-field">
              <span>Actual outcome</span>
              <input
                value={values.actualOutcome ?? ''}
                onChange={updateValue('actualOutcome')}
              />
            </label>
            <label className="module-field module-field-span-two">
              <span>Disposition note</span>
              <textarea
                className="module-textarea"
                value={values.dispositionNote ?? ''}
                onChange={updateValue('dispositionNote')}
              />
            </label>
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="warning"
              title="Live exit posting stays blocked"
              detail="Architecture ready for flips."
            />
            {successState}
            <div className="module-side-note">
              <strong>Recorded lane</strong>
              <p>
                {view.summary.recordedCount} visible{' '}
                {view.summary.recordedCount === 1 ? 'project has' : 'projects have'} an actual sale
                or final outcome already staged locally.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Sale Record"
          secondaryLabel="Hold For Final Review"
        />
      </Card>
    )
  }

  if (actionId === 'compare-outcome') {
    return (
      <Card
        title="Compare Projected Vs Actual Outcome"
        subtitle="Acquisition and exit tracking."
      >
        <div className="module-action-layout">
          <div className="stack">
            {view.items.slice(0, 4).map((item) => (
              <PageDataRow
                key={item.project.id}
                eyebrow={`${item.project.projectType} · ${item.project.financialMode}`}
                title={
                  <div className="row-title">
                    <strong>{item.project.name}</strong>
                    <PageTag tone={item.attentionTone}>{item.attentionNote}</PageTag>
                  </div>
                }
                detail={`${item.project.clientName} · ${item.project.currentPhase}`}
                meta={
                  <>
                    <span>Invested {formatCurrency(item.project.finance.totalInvested)}</span>
                    <span>Target {formatCurrency(getProjectDispositionTarget(item.project.finance))}</span>
                    <span>Projected {formatCurrency(getProjectOutcomeValue(item.project.finance))}</span>
                  </>
                }
              />
            ))}
          </div>

          <aside className="module-action-side">
            <PageInlineState
              tone="success"
              title="Outcome comparison is now part of the shared architecture"
              detail="Investment comparison view."
            />
            {successState}
            <div className="module-side-note">
              <strong>Projected outcome visible</strong>
              <p>
                {formatCurrency(view.summary.projectedOutcomeValue)} across the current outcome
                scope.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Outcome Review"
          secondaryLabel="Keep In Outcome Watch"
        />
      </Card>
    )
  }

  // closeout-outcome
  return (
    <Card title="Closeout Outcome Packet" subtitle="Closeout rhythm for outcomes.">
      <div className="module-action-layout">
        <div className="module-form-grid">
          <label className="module-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="module-field">
            <span>Closeout packet</span>
            <input
              value={values.closeoutPacket ?? ''}
              onChange={updateValue('closeoutPacket')}
            />
          </label>
          <label className="module-field">
            <span>Acquisition total</span>
            <input
              value={values.acquisitionTotal ?? ''}
              onChange={updateValue('acquisitionTotal')}
            />
          </label>
          <label className="module-field">
            <span>Carry actual</span>
            <input value={values.carryActual ?? ''} onChange={updateValue('carryActual')} />
          </label>
          <label className="module-field">
            <span>Carry budget</span>
            <input value={values.carryBudget ?? ''} onChange={updateValue('carryBudget')} />
          </label>
          <label className="module-field">
            <span>Projected outcome</span>
            <input
              value={values.projectedOutcome ?? ''}
              onChange={updateValue('projectedOutcome')}
            />
          </label>
          <label className="module-field module-field-span-two">
            <span>Outcome closeout note</span>
            <textarea
              className="module-textarea"
              value={values.closeoutNote ?? ''}
              onChange={updateValue('closeoutNote')}
            />
          </label>
        </div>

        <aside className="module-action-side">
          <PageInlineState
            tone="neutral"
            title="Closeout stays the owner of the final money story"
            detail="Outcomes in closeout lane."
          />
          {successState}
        </aside>
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Outcome Packet"
        secondaryLabel="Keep In Closeout Watch"
      />
    </Card>
  )
}
