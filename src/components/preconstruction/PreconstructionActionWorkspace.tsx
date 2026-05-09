import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type { PreconstructionWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'
import {
  financialModeOptions,
  getPreconstructionPrimaryMetric,
  getPreconstructionSecondaryMetric,
  getPreconstructionTertiaryMetric,
  projectTypeOptions,
} from '../../utils/projectFinancialMode'

export type PreconstructionActionId =
  | 'capture-inquiry'
  | 'stage-estimate'
  | 'prepare-proposal'
  | 'convert-project'

export type PreconstructionDraftStatus = 'staged' | 'saved-for-later'

export interface PreconstructionActionDraft {
  actionId: PreconstructionActionId
  projectType: string
  financialMode: string
  values: Record<string, string>
  status: PreconstructionDraftStatus
  capturedAt: string
}

function getPrimaryLabel(item: PreconstructionWorkspaceItem | null) {
  return item?.record.title ?? 'No active opportunity selected'
}

function buildInitialValues(
  actionId: PreconstructionActionId,
  item: PreconstructionWorkspaceItem | null,
  projectedOutcomeValue: number,
): Record<string, string> {
  const r = item?.record
  switch (actionId) {
    case 'capture-inquiry':
      return {
        client: r?.clientName ?? 'New prospect',
        jobAddress: r?.jobAddress ?? 'Enter job address',
        projectTypeDetail: r?.projectTypeDetail ?? 'Kitchen remodel',
        leadSource: r?.leadSource ?? 'referral',
        scopeSummary:
          r?.scopeSummary ??
          'Capture the broad scope, owner goals, trade mix, and schedule constraints before estimating begins.',
        expectedRevenue: formatCurrency(r?.expectedContractValue ?? 0),
        depositTarget: formatCurrency(r?.depositTarget ?? 0),
        projectBudget: formatCurrency(r?.projectBudgetTarget ?? 0),
        purchasePrice: formatCurrency(r?.purchasePrice ?? 0),
        acquisitionFees: formatCurrency(r?.acquisitionFeesTarget ?? 0),
        titleFees: formatCurrency(r?.titleFeesTarget ?? 0),
        legalFees: formatCurrency(r?.attorneyFeesTarget ?? 0),
        dueDiligence: formatCurrency(r?.dueDiligenceTarget ?? 0),
        lenderFees: formatCurrency(r?.lenderFeesTarget ?? 0),
        holdingCost: formatCurrency(r?.holdingCostBudget ?? 0),
        monthlyCarrying: formatCurrency(r?.monthlyCarryingTarget ?? 0),
        contingency: formatCurrency(r?.contingencyTarget ?? 0),
        designEngineering: formatCurrency(r?.designEngineeringTarget ?? 0),
        utilitySetup: formatCurrency(r?.utilitySetupTarget ?? 0),
        estimatedSalePrice: formatCurrency(r?.estimatedSalePrice ?? 0),
        projectedDispositionCost: formatCurrency(r?.projectedDispositionCost ?? 0),
      }
    case 'stage-estimate':
      return {
        estimator: r?.estimator ?? 'Estimator',
        phaseTemplate: r?.phaseTemplateSet ?? 'Renovation template',
        contingency: formatCurrency(r?.contingencyTarget ?? 0),
        monthlyCarrying: formatCurrency(r?.monthlyCarryingTarget ?? 0),
        estimatedSalePrice: formatCurrency(r?.estimatedSalePrice ?? 0),
        projectedOutcome: formatCurrency(projectedOutcomeValue ?? 0),
        budgetLanes: item
          ? r!.scopeLines
              .map(
                (line) =>
                  `${line.label}: ${formatCurrency(line.estimated)}${
                    line.allowanceValue
                      ? ` (${formatCurrency(line.allowanceValue)} allowance)`
                      : ''
                  }`,
              )
              .join('\n')
          : 'Labor\nMaterials\nSubcontractors\nPermits / Fees',
      }
    case 'prepare-proposal':
      return {
        proposalStatus: r?.proposalStatus ?? 'drafting',
        depositTarget: formatCurrency(r?.depositTarget ?? 0),
        budgetTarget: formatCurrency(r?.projectBudgetTarget ?? 0),
        targetStart: r?.targetStartDate ?? '2026-04-01',
        packetStatus: r?.packetStatus ?? 'drafting',
        carryBudget: formatCurrency(r?.holdingCostBudget ?? 0),
        outcomeTarget: formatCurrency(projectedOutcomeValue ?? 0),
        approvalSummary:
          item?.attentionNote ??
          'Summarize scope, alternates, deposit request, exclusions, and what the owner must approve before kickoff.',
      }
    case 'convert-project':
      return {
        projectShellLabel: item?.linkedProject?.name ?? r?.title ?? 'New project shell',
        clientHandoff: item?.linkedClient?.name ?? r?.clientName ?? 'Client',
        kickoffOwner: r?.relationshipOwner ?? 'Project owner',
        startWindow: r?.targetStartDate ?? '2026-04-01',
        revenueTarget: formatCurrency(r?.expectedContractValue ?? 0),
        projectBudget: formatCurrency(r?.projectBudgetTarget ?? 0),
        projectedOutcome: formatCurrency(projectedOutcomeValue ?? 0),
        purchasePrice: formatCurrency(r?.purchasePrice ?? 0),
        acquisitionFees: formatCurrency(r?.acquisitionFeesTarget ?? 0),
        monthlyCarrying: formatCurrency(r?.monthlyCarryingTarget ?? 0),
        estimatedSalePrice: formatCurrency(r?.estimatedSalePrice ?? 0),
        projectedDispositionCost: formatCurrency(r?.projectedDispositionCost ?? 0),
        conversionNotes: item
          ? item.conversionChecklist.map((entry) => `${entry.label}: ${entry.detail}`).join('\n')
          : 'Carry client, scope, budget, docs, and kickoff seeds into the live project shell.',
      }
  }
}

function isFormReady(actionId: PreconstructionActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'capture-inquiry':
      return Boolean(values.client?.trim() && values.scopeSummary?.trim())
    case 'stage-estimate':
      return Boolean(values.estimator?.trim() && values.budgetLanes?.trim())
    case 'prepare-proposal':
      return Boolean(values.proposalStatus?.trim() && values.approvalSummary?.trim())
    case 'convert-project':
      return Boolean(values.projectShellLabel?.trim() && values.conversionNotes?.trim())
  }
}

function describeDraft(actionId: PreconstructionActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'capture-inquiry':
      return `Inquiry intake for “${values.client || 'prospect'}” captured locally.`
    case 'stage-estimate':
      return `Estimate draft captured locally.`
    case 'prepare-proposal':
      return `Proposal packet captured locally.`
    case 'convert-project':
      return `Conversion plan for “${values.projectShellLabel || 'project'}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: PreconstructionDraftStatus) => void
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

export default function PreconstructionActionWorkspace({
  actionId,
  item,
  onCommitDraft,
}: {
  actionId: PreconstructionActionId
  item: PreconstructionWorkspaceItem | null
  onCommitDraft?: (draft: PreconstructionActionDraft) => void
}) {
  const [projectType, setProjectType] = useState<string>(item?.record.projectType ?? 'Remodel')
  const [financialMode, setFinancialMode] = useState<string>(
    item?.record.financialMode ?? 'Revenue Project',
  )

  const primaryMetric = item ? getPreconstructionPrimaryMetric(item.record) : null
  const secondaryMetric = item ? getPreconstructionSecondaryMetric(item.record) : null
  const tertiaryMetric = item ? getPreconstructionTertiaryMetric(item.record) : null
  const supportsRevenueSetup = financialMode !== 'Budget-Only Project'
  const supportsBudgetSetup = financialMode !== 'Revenue Project'
  const projectedOutcomeValue =
    item?.record.projectedProfitTarget ??
    ((item?.record.estimatedSalePrice ?? 0) -
      ((item?.record.purchasePrice ?? 0) +
        (item?.record.projectBudgetTarget ?? 0) +
        (item?.record.holdingCostBudget ?? 0) +
        (item?.record.projectedDispositionCost ?? 0)))

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, item, projectedOutcomeValue),
  )

  useEffect(() => {
    setProjectType(item?.record.projectType ?? 'Remodel')
    setFinancialMode(item?.record.financialMode ?? 'Revenue Project')
    setValues(buildInitialValues(actionId, item, projectedOutcomeValue))
  }, [actionId, item?.record.id, item, projectedOutcomeValue])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: PreconstructionDraftStatus) => {
    if (!ready) return
    const draft: PreconstructionActionDraft = {
      actionId,
      projectType,
      financialMode,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'capture-inquiry') {
    return (
      <div className="stack">
        <Card title="Capture Inquiry Draft" subtitle="Opportunity intake and project framing.">
          <div className="settings-editor-grid">
            <label>
              <span>Client / prospect</span>
              <input value={values.client ?? ''} onChange={updateValue('client')} />
            </label>
            <label>
              <span>Job address</span>
              <input value={values.jobAddress ?? ''} onChange={updateValue('jobAddress')} />
            </label>
            <label>
              <span>Project type</span>
              <select value={projectType} onChange={(event) => setProjectType(event.target.value)}>
                {projectTypeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Project type detail</span>
              <input
                value={values.projectTypeDetail ?? ''}
                onChange={updateValue('projectTypeDetail')}
              />
            </label>
            <label>
              <span>Financial mode</span>
              <select
                value={financialMode}
                onChange={(event) => setFinancialMode(event.target.value)}
              >
                {financialModeOptions.map((option) => (
                  <option key={option} value={option}>
                    {option}
                  </option>
                ))}
              </select>
            </label>
            <label>
              <span>Lead source</span>
              <input value={values.leadSource ?? ''} onChange={updateValue('leadSource')} />
            </label>
            <label className="settings-editor-span-full">
              <span>Scope summary</span>
              <textarea
                rows={5}
                value={values.scopeSummary ?? ''}
                onChange={updateValue('scopeSummary')}
              />
            </label>
            {supportsRevenueSetup ? (
              <>
                <label>
                  <span>Expected revenue</span>
                  <input
                    value={values.expectedRevenue ?? ''}
                    onChange={updateValue('expectedRevenue')}
                  />
                </label>
                <label>
                  <span>Deposit target</span>
                  <input
                    value={values.depositTarget ?? ''}
                    onChange={updateValue('depositTarget')}
                  />
                </label>
              </>
            ) : null}
            {supportsBudgetSetup ? (
              <>
                <label>
                  <span>Project budget</span>
                  <input
                    value={values.projectBudget ?? ''}
                    onChange={updateValue('projectBudget')}
                  />
                </label>
                <label>
                  <span>Purchase price</span>
                  <input
                    value={values.purchasePrice ?? ''}
                    onChange={updateValue('purchasePrice')}
                  />
                </label>
                <label>
                  <span>Acquisition fees</span>
                  <input
                    value={values.acquisitionFees ?? ''}
                    onChange={updateValue('acquisitionFees')}
                  />
                </label>
                <label>
                  <span>Title fees</span>
                  <input value={values.titleFees ?? ''} onChange={updateValue('titleFees')} />
                </label>
                <label>
                  <span>Legal fees</span>
                  <input value={values.legalFees ?? ''} onChange={updateValue('legalFees')} />
                </label>
                <label>
                  <span>Due diligence</span>
                  <input
                    value={values.dueDiligence ?? ''}
                    onChange={updateValue('dueDiligence')}
                  />
                </label>
                <label>
                  <span>Lender fees</span>
                  <input value={values.lenderFees ?? ''} onChange={updateValue('lenderFees')} />
                </label>
                <label>
                  <span>Holding-cost budget</span>
                  <input
                    value={values.holdingCost ?? ''}
                    onChange={updateValue('holdingCost')}
                  />
                </label>
                <label>
                  <span>Monthly carrying target</span>
                  <input
                    value={values.monthlyCarrying ?? ''}
                    onChange={updateValue('monthlyCarrying')}
                  />
                </label>
                <label>
                  <span>Contingency target</span>
                  <input
                    value={values.contingency ?? ''}
                    onChange={updateValue('contingency')}
                  />
                </label>
                <label>
                  <span>Design / engineering</span>
                  <input
                    value={values.designEngineering ?? ''}
                    onChange={updateValue('designEngineering')}
                  />
                </label>
                <label>
                  <span>Utility / setup</span>
                  <input
                    value={values.utilitySetup ?? ''}
                    onChange={updateValue('utilitySetup')}
                  />
                </label>
                <label>
                  <span>Estimated sale price</span>
                  <input
                    value={values.estimatedSalePrice ?? ''}
                    onChange={updateValue('estimatedSalePrice')}
                  />
                </label>
                <label>
                  <span>Projected disposition cost</span>
                  <input
                    value={values.projectedDispositionCost ?? ''}
                    onChange={updateValue('projectedDispositionCost')}
                  />
                </label>
              </>
            ) : null}
          </div>
        </Card>

        <Card title="Why This Matters" subtitle="Intake stays connected to projects.">
          <PageInlineState
            tone="info"
            title="Every inquiry should already look like the seed of a real project"
            detail="Capture owner, scope, address, and schedule for project handoff."
          />
          {successState}
        </Card>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Inquiry Draft"
          secondaryLabel="Save For Later"
        />
      </div>
    )
  }

  if (actionId === 'stage-estimate') {
    return (
      <div className="stack">
        <Card
          title="Stage Estimate Draft"
          subtitle={
            supportsBudgetSetup
              ? 'Scope, allowances, rehab-budget lanes, and trade cost framing shaped for contractor, investor, and renovation work without forcing billing-first assumptions.'
              : 'Scope, allowances, and trade cost lanes shaped for a contractor estimate instead of a generic quote.'
          }
        >
          <div className="finance-linked-context-grid">
            <div>
              <span className="helper-text">Opportunity</span>
              <strong>{getPrimaryLabel(item)}</strong>
            </div>
            <div>
              <span className="helper-text">{primaryMetric?.label ?? 'Expected revenue'}</span>
              <strong>{formatCurrency(primaryMetric?.value ?? 0)}</strong>
            </div>
            <div>
              <span className="helper-text">{secondaryMetric?.label ?? 'Deposit target'}</span>
              <strong>{formatCurrency(secondaryMetric?.value ?? 0)}</strong>
            </div>
            <div>
              <span className="helper-text">{tertiaryMetric?.label ?? 'Projected gross profit'}</span>
              <strong>{formatCurrency(tertiaryMetric?.value ?? 0)}</strong>
            </div>
            <div>
              <span className="helper-text">Duration</span>
              <strong>{item?.record.expectedDurationDays ?? 0} days</strong>
            </div>
          </div>

          <div className="settings-editor-grid">
            <label>
              <span>Estimator</span>
              <input value={values.estimator ?? ''} onChange={updateValue('estimator')} />
            </label>
            <label>
              <span>Phase template</span>
              <input
                value={values.phaseTemplate ?? ''}
                onChange={updateValue('phaseTemplate')}
              />
            </label>
            {supportsBudgetSetup ? (
              <>
                <label>
                  <span>Contingency target</span>
                  <input
                    value={values.contingency ?? ''}
                    onChange={updateValue('contingency')}
                  />
                </label>
                <label>
                  <span>Monthly carrying target</span>
                  <input
                    value={values.monthlyCarrying ?? ''}
                    onChange={updateValue('monthlyCarrying')}
                  />
                </label>
                <label>
                  <span>Estimated sale price</span>
                  <input
                    value={values.estimatedSalePrice ?? ''}
                    onChange={updateValue('estimatedSalePrice')}
                  />
                </label>
                <label>
                  <span>Projected outcome</span>
                  <input
                    value={values.projectedOutcome ?? ''}
                    onChange={updateValue('projectedOutcome')}
                  />
                </label>
              </>
            ) : null}
            <label className="settings-editor-span-full">
              <span>Budget lanes</span>
              <textarea
                rows={4}
                value={values.budgetLanes ?? ''}
                onChange={updateValue('budgetLanes')}
              />
            </label>
          </div>
        </Card>

        <Card title="Estimate Posture" subtitle="Compact estimate summary.">
          <div className="stack">
            <div className="page-pill-row">
              {(item?.scopeRollup ?? []).map((entry) => (
                <PageTag key={entry.id} tone={entry.status === 'ready' ? 'success' : 'warning'}>
                  {entry.label}
                </PageTag>
              ))}
            </div>
            {supportsBudgetSetup ? (
              <PageInlineState
                tone="info"
                title="Budget-only and hybrid projects can stage acquisition, carrying, and outcome assumptions before a live project exists"
                detail="Flips and rehabs stay in same preconstruction lane."
              />
            ) : null}
            {successState}
          </div>
        </Card>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Estimate Draft"
          secondaryLabel="Save Estimate Note"
        />
      </div>
    )
  }

  if (actionId === 'prepare-proposal') {
    return (
      <div className="stack">
        <Card
          title="Prepare Proposal Packet"
          subtitle={
            supportsBudgetSetup
              ? 'Approval-ready packet structure with scope summary, budget posture, contingency, and linked backup for revenue, hybrid, or budget-only work.'
              : 'Approval-ready packet structure with scope summary, allowances, deposit posture, and linked backup.'
          }
        >
          <div className="settings-editor-grid">
            <label>
              <span>Proposal status</span>
              <input
                value={values.proposalStatus ?? ''}
                onChange={updateValue('proposalStatus')}
              />
            </label>
            {supportsRevenueSetup ? (
              <label>
                <span>Deposit target</span>
                <input
                  value={values.depositTarget ?? ''}
                  onChange={updateValue('depositTarget')}
                />
              </label>
            ) : (
              <label>
                <span>Budget target</span>
                <input
                  value={values.budgetTarget ?? ''}
                  onChange={updateValue('budgetTarget')}
                />
              </label>
            )}
            <label>
              <span>Target start</span>
              <input value={values.targetStart ?? ''} onChange={updateValue('targetStart')} />
            </label>
            <label>
              <span>Packet status</span>
              <input
                value={values.packetStatus ?? ''}
                onChange={updateValue('packetStatus')}
              />
            </label>
            {supportsBudgetSetup ? (
              <>
                <label>
                  <span>Carry budget</span>
                  <input
                    value={values.carryBudget ?? ''}
                    onChange={updateValue('carryBudget')}
                  />
                </label>
                <label>
                  <span>Outcome target</span>
                  <input
                    value={values.outcomeTarget ?? ''}
                    onChange={updateValue('outcomeTarget')}
                  />
                </label>
              </>
            ) : null}
            <label className="settings-editor-span-full">
              <span>Approval summary</span>
              <textarea
                rows={5}
                value={values.approvalSummary ?? ''}
                onChange={updateValue('approvalSummary')}
              />
            </label>
          </div>
        </Card>

        <Card title="Packet Checklist" subtitle="Proposal packet validation structure.">
          <div className="stack">
            {(item?.packetChecklist ?? []).map((entry) => (
              <PageInlineState
                key={entry.id}
                tone={entry.status === 'ready' ? 'success' : entry.status === 'watch' ? 'warning' : 'danger'}
                title={entry.label}
                detail={entry.detail}
              />
            ))}
            {successState}
          </div>
        </Card>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Proposal Packet"
          secondaryLabel="Save Approval Note"
        />
      </div>
    )
  }

  // convert-project
  return (
    <div className="stack">
      <Card title="Convert To Project" subtitle="Handoff draft and kickoff continuity.">
        <div className="finance-linked-context-grid">
          <div>
            <span className="helper-text">Opportunity</span>
            <strong>{getPrimaryLabel(item)}</strong>
          </div>
          <div>
            <span className="helper-text">Project type</span>
            <strong>{item?.record.projectType ?? 'Remodel'}</strong>
          </div>
          <div>
            <span className="helper-text">Financial mode</span>
            <strong>{item?.record.financialMode ?? 'Revenue Project'}</strong>
          </div>
          <div>
            <span className="helper-text">Phase template</span>
            <strong>{item?.record.phaseTemplateSet ?? 'Project template'}</strong>
          </div>
          <div>
            <span className="helper-text">Budget lanes</span>
            <strong>{item?.record.budgetCategorySet.length ?? 0}</strong>
          </div>
          <div>
            <span className="helper-text">Kickoff target</span>
            <strong>
              {item?.record.targetStartDate
                ? formatCompactDate(item.record.targetStartDate)
                : 'TBD'}
            </strong>
          </div>
        </div>

        <div className="settings-editor-grid">
          <label>
            <span>Project shell label</span>
            <input
              value={values.projectShellLabel ?? ''}
              onChange={updateValue('projectShellLabel')}
            />
          </label>
          <label>
            <span>Project type</span>
            <select value={projectType} onChange={(event) => setProjectType(event.target.value)}>
              {projectTypeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Financial mode</span>
            <select
              value={financialMode}
              onChange={(event) => setFinancialMode(event.target.value)}
            >
              {financialModeOptions.map((option) => (
                <option key={option} value={option}>
                  {option}
                </option>
              ))}
            </select>
          </label>
          <label>
            <span>Client handoff</span>
            <input
              value={values.clientHandoff ?? ''}
              onChange={updateValue('clientHandoff')}
            />
          </label>
          <label>
            <span>Initial kickoff owner</span>
            <input value={values.kickoffOwner ?? ''} onChange={updateValue('kickoffOwner')} />
          </label>
          <label>
            <span>Start window</span>
            <input value={values.startWindow ?? ''} onChange={updateValue('startWindow')} />
          </label>
          {supportsRevenueSetup ? (
            <label>
              <span>Revenue target</span>
              <input
                value={values.revenueTarget ?? ''}
                onChange={updateValue('revenueTarget')}
              />
            </label>
          ) : null}
          {supportsBudgetSetup ? (
            <>
              <label>
                <span>Project budget</span>
                <input
                  value={values.projectBudget ?? ''}
                  onChange={updateValue('projectBudget')}
                />
              </label>
              <label>
                <span>{financialMode === 'Budget-Only Project' ? 'Projected outcome' : 'Projected profit'}</span>
                <input
                  value={values.projectedOutcome ?? ''}
                  onChange={updateValue('projectedOutcome')}
                />
              </label>
              <label>
                <span>Purchase price</span>
                <input
                  value={values.purchasePrice ?? ''}
                  onChange={updateValue('purchasePrice')}
                />
              </label>
              <label>
                <span>Acquisition fees</span>
                <input
                  value={values.acquisitionFees ?? ''}
                  onChange={updateValue('acquisitionFees')}
                />
              </label>
              <label>
                <span>Monthly carrying target</span>
                <input
                  value={values.monthlyCarrying ?? ''}
                  onChange={updateValue('monthlyCarrying')}
                />
              </label>
              <label>
                <span>Estimated sale price</span>
                <input
                  value={values.estimatedSalePrice ?? ''}
                  onChange={updateValue('estimatedSalePrice')}
                />
              </label>
              <label>
                <span>Projected disposition cost</span>
                <input
                  value={values.projectedDispositionCost ?? ''}
                  onChange={updateValue('projectedDispositionCost')}
                />
              </label>
            </>
          ) : null}
          <label className="settings-editor-span-full">
            <span>Conversion notes</span>
            <textarea
              rows={5}
              value={values.conversionNotes ?? ''}
              onChange={updateValue('conversionNotes')}
            />
          </label>
        </div>
      </Card>

      <Card title="Conversion Readiness" subtitle="Project go-live readiness checklist.">
        <div className="stack">
          {(item?.conversionChecklist ?? []).map((entry) => (
            <PageInlineState
              key={entry.id}
              tone={entry.status === 'ready' ? 'success' : entry.status === 'watch' ? 'warning' : 'danger'}
              title={entry.label}
              detail={entry.detail}
            />
          ))}
          {successState}
        </div>
      </Card>

      {supportsBudgetSetup ? (
        <Card
          title="Modular Financial Sections"
          subtitle="Financial modules for flips and rehabs."
        >
          <div className="stack">
            <PageInlineState
              tone="info"
              title="Acquisition / Purchase"
              detail={`Seed purchase price, acquisition fees, title, legal, and due-diligence posture starting from ${formatCurrency((item?.record.purchasePrice ?? 0) + (item?.record.acquisitionFeesTarget ?? 0) + (item?.record.titleFeesTarget ?? 0) + (item?.record.attorneyFeesTarget ?? 0) + (item?.record.dueDiligenceTarget ?? 0) + (item?.record.lenderFeesTarget ?? 0))}.`}
            />
            <PageInlineState
              tone="warning"
              title="Rehab Budget + Carrying"
              detail={`Carry ${formatCurrency(item?.record.projectBudgetTarget ?? 0)} in project budget, ${formatCurrency(item?.record.contingencyTarget ?? 0)} in contingency, and ${formatCurrency(item?.record.monthlyCarryingTarget ?? 0)} in monthly carry assumptions into the live project.`}
            />
            <PageInlineState
              tone="success"
              title="Outcome / Disposition"
              detail={`Keep sale/disposition assumptions visible with ${formatCurrency(item?.record.estimatedSalePrice ?? 0)} sale target, ${formatCurrency(item?.record.projectedDispositionCost ?? 0)} disposition cost, and ${formatCurrency(projectedOutcomeValue ?? 0)} projected outcome.`}
            />
          </div>
        </Card>
      ) : null}

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Conversion Plan"
        secondaryLabel="Save Handoff Note"
      />
    </div>
  )
}
