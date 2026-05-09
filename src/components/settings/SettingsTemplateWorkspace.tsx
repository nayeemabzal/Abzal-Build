import React, { useEffect, useMemo, useState } from 'react'
import Badge from '../../components/Badge'
import Card from '../../components/Card'
import type {
  BuildEstimateTemplateRecord,
  BuildMarkupProfileRecord,
} from '../../lib/data/backendTypes'
import type {
  CommunicationTemplateView,
  SettingsWorkspaceView,
} from '../../lib/services/contracts'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'

export type SettingsEditorKey =
  | 'phase-template'
  | 'documents'
  | 'budget'
  | 'estimate-template'
  | 'estimate-markup'
  | 'estimate-proposal'
  | 'finance-preset'
  | 'schedule-preset'
  | 'document-governance'
  | 'owner-update'
  | 'approval-request'
  | 'billing-follow-up'
  | 'closeout-packet'

interface SettingsTemplateWorkspaceProps {
  settings: SettingsWorkspaceView
  communicationTemplates: CommunicationTemplateView[]
  estimateTemplates: BuildEstimateTemplateRecord[]
  markupProfiles: BuildMarkupProfileRecord[]
  initialEditor?: SettingsEditorKey | null
}

function getEditorTone(key: SettingsEditorKey) {
  if (
    key === 'phase-template' ||
    key === 'estimate-template' ||
    key === 'owner-update' ||
    key === 'approval-request' ||
    key === 'schedule-preset'
  ) {
    return 'info' as const
  }
  if (
    key === 'documents' ||
    key === 'budget' ||
    key === 'estimate-markup' ||
    key === 'document-governance' ||
    key === 'billing-follow-up'
  ) {
    return 'warning' as const
  }
  return 'success' as const
}

function getTemplateStatusTone(status: CommunicationTemplateView['template']['status']) {
  if (status === 'ready') return 'success' as const
  if (status === 'watch') return 'warning' as const
  return 'danger' as const
}

const phaseStepsDefault = [
  'Preconstruction',
  'Demolition',
  'Framing / Rough-In',
  'Insulation / Drywall',
  'Cabinetry / Finishes',
  'Punch / Closeout',
].join('\n')

const criticalDocsDefault = [
  'Signed contract',
  'Permit card',
  'Inspection pass sheet',
  'Owner approval packet',
  'Final invoice backup',
  'Closeout signoff',
].join('\n')

const budgetWatchDefault = [
  'Labor drift over 7%',
  'Material lead-time variance',
  'Permit and fee overrun',
  'Allowance change pressure',
].join('\n')

const financeReportSectionsDefault = [
  'Contract and approved change value',
  'Billing to date and open receivables',
  'Budget vs actual by cost bucket',
  'Projected gross profit watch',
  'Collections follow-up summary',
].join('\n')

const financeCollectionsDefault = [
  'Invoice reminder at 5 days overdue',
  'Owner call after 10 days overdue',
  'Packet review before escalation',
  'Accounting review on disputed draw',
].join('\n')

const scheduleCoordinationDefault = [
  'Inspection notice 48 hours ahead',
  'Delivery window confirm 24 hours ahead',
  'Trade access note same morning',
  'Conflict escalation to PM and coordinator',
].join('\n')

const scheduleNoticeDefault = [
  'Arrival window',
  'Site access instructions',
  'Responsible lead',
  'Required permit or packet docs',
].join('\n')

const documentGovernanceDefault = [
  'Owner-share requires packet review',
  'Finance-sensitive docs stay private',
  'Critical permit docs flagged in project hub',
  'Signed records require linked source context',
].join('\n')

const documentAuditDefault = [
  'Log owner-share visibility changes',
  'Log packet completeness watch',
  'Log missing critical-doc review',
  'Log finance-private access review',
].join('\n')

const closeoutSectionsDefault = [
  'Final invoice summary',
  'Signed completion packet',
  'Final photos',
  'Warranty and manuals',
  'Permit approvals',
].join('\n')

const approvalSectionsDefault = [
  'Decision summary',
  'Cost impact',
  'Time impact',
  'Required packet docs',
  'Approval deadline',
].join('\n')

const billingFollowUpDefault = [
  'Outstanding balance summary',
  'Invoice reference',
  'Packet backup status',
  'Requested payment window',
  'Escalation owner',
].join('\n')

const estimateMarkupRulesDefault = [
  'Keep internal cost and markup detail hidden by default in customer-facing proposal output.',
  'Allow subcontract markup when scope responsibility and risk stay with Build.',
  'Use profile markup first, then line-level overrides only when project-specific pricing demands it.',
  'Budget-only/internal-owner estimates can stay in internal-budget output mode without proposal packaging.',
].join('\n')

const estimateVisibilityDefault = [
  'Customer proposals default to grouped scope rollups instead of raw internal line detail.',
  'Allowances stay visible to customers when selections are still open.',
  'Exclusions and assumptions stay visible unless the workflow is internal-budget only.',
  'Alternates remain separate from base scope and are not included in the sell total until selected.',
].join('\n')

export default function SettingsTemplateWorkspace({
  settings,
  communicationTemplates,
  estimateTemplates,
  markupProfiles,
  initialEditor,
}: SettingsTemplateWorkspaceProps) {
  const ownerUpdateTemplate = useMemo(
    () =>
      communicationTemplates.find(
        (entry) => entry.template.category === 'owner-update' && entry.template.status !== 'locked',
      ) ?? communicationTemplates[0],
    [communicationTemplates],
  )

  const approvalRequestTemplate = useMemo(
    () =>
      communicationTemplates.find(
        (entry) => entry.template.category === 'approval-request',
      ) ?? communicationTemplates[0],
    [communicationTemplates],
  )

  const billingFollowUpTemplate = useMemo(
    () =>
      communicationTemplates.find(
        (entry) => entry.template.category === 'billing-follow-up',
      ) ?? communicationTemplates[0],
    [communicationTemplates],
  )

  const closeoutTemplate = useMemo(
    () =>
      communicationTemplates.find(
        (entry) => entry.template.category === 'closeout-packet',
      ) ?? communicationTemplates[communicationTemplates.length - 1],
    [communicationTemplates],
  )

  const [activeEditor, setActiveEditor] = useState<SettingsEditorKey>(
    initialEditor ?? 'phase-template',
  )
  const [phaseTemplateSet, setPhaseTemplateSet] = useState(settings.defaults.phaseTemplateSet)
  const [phaseSteps, setPhaseSteps] = useState(phaseStepsDefault)
  const [phaseHandoff, setPhaseHandoff] = useState(
    'Carry open blockers, inspection watch, and owner decisions into the next production handoff.',
  )
  const [documentCategories, setDocumentCategories] = useState(
    settings.defaults.documentCategorySet.join('\n'),
  )
  const [criticalDocuments, setCriticalDocuments] = useState(criticalDocsDefault)
  const [budgetCategories, setBudgetCategories] = useState(
    settings.defaults.budgetCategorySet.join('\n'),
  )
  const [budgetWatchRules, setBudgetWatchRules] = useState(budgetWatchDefault)
  const [estimateTemplateSet, setEstimateTemplateSet] = useState(
    settings.defaults.estimateTemplateSet,
  )
  const [estimateGroupingModes, setEstimateGroupingModes] = useState(
    settings.defaults.estimateGroupingModes.join('\n'),
  )
  const [estimateStarterTemplates, setEstimateStarterTemplates] = useState(
    estimateTemplates.map((entry) => entry.name).join('\n'),
  )
  const [estimateMarkupProfileKeys, setEstimateMarkupProfileKeys] = useState(
    settings.defaults.estimateMarkupProfileKeys.join('\n'),
  )
  const [estimateLaborRates, setEstimateLaborRates] = useState(
    settings.defaults.estimateLaborRateDefaults.join('\n'),
  )
  const [estimateMarkupRules, setEstimateMarkupRules] = useState(
    estimateMarkupRulesDefault,
  )
  const [estimateAssumptions, setEstimateAssumptions] = useState(
    settings.defaults.estimateDefaultAssumptions.join('\n'),
  )
  const [estimateExclusions, setEstimateExclusions] = useState(
    settings.defaults.estimateDefaultExclusions.join('\n'),
  )
  const [estimateProposalTerms, setEstimateProposalTerms] = useState(
    settings.defaults.estimateProposalTermKeys.join('\n'),
  )
  const [estimateVisibilityRules, setEstimateVisibilityRules] = useState(
    estimateVisibilityDefault,
  )
  const [financePresetKeys, setFinancePresetKeys] = useState(
    settings.defaults.financePresetKeys.join('\n'),
  )
  const [financeReportSections, setFinanceReportSections] = useState(
    financeReportSectionsDefault,
  )
  const [financeCollections, setFinanceCollections] = useState(
    financeCollectionsDefault,
  )
  const [schedulePresetKeys, setSchedulePresetKeys] = useState(
    settings.defaults.schedulePresetKeys.join('\n'),
  )
  const [scheduleCoordinationRules, setScheduleCoordinationRules] = useState(
    scheduleCoordinationDefault,
  )
  const [scheduleNoticeFields, setScheduleNoticeFields] = useState(
    scheduleNoticeDefault,
  )
  const [documentGovernanceKeys, setDocumentGovernanceKeys] = useState(
    settings.defaults.documentGovernanceKeys.join('\n'),
  )
  const [documentVisibilityRules, setDocumentVisibilityRules] = useState(
    documentGovernanceDefault,
  )
  const [documentAuditWatch, setDocumentAuditWatch] = useState(
    documentAuditDefault,
  )
  const [ownerUpdateTitle, setOwnerUpdateTitle] = useState(
    ownerUpdateTemplate?.template.title ?? 'Weekly Owner Update',
  )
  const [ownerUpdateCadence, setOwnerUpdateCadence] = useState(
    ownerUpdateTemplate?.template.cadenceLabel ?? 'Weekly cadence',
  )
  const [ownerUpdateBody, setOwnerUpdateBody] = useState(
    ownerUpdateTemplate?.template.bodyPreview ??
      'Progress this week, next milestones, owner decisions, and photo-backed highlights.',
  )
  const [approvalRequestTitle, setApprovalRequestTitle] = useState(
    approvalRequestTemplate?.template.title ?? 'Approval Request Packet',
  )
  const [approvalRequestCadence, setApprovalRequestCadence] = useState(
    approvalRequestTemplate?.template.cadenceLabel ?? 'As-needed by decision',
  )
  const [approvalRequestBody, setApprovalRequestBody] = useState(
    approvalRequestTemplate?.template.bodyPreview ??
      'Decision summary, cost and time impact, linked packet docs, deadline, and approval CTA.',
  )
  const [approvalRequestSections, setApprovalRequestSections] = useState(
    approvalSectionsDefault,
  )
  const [billingFollowUpTitle, setBillingFollowUpTitle] = useState(
    billingFollowUpTemplate?.template.title ?? 'Billing Follow-Up',
  )
  const [billingFollowUpCadence, setBillingFollowUpCadence] = useState(
    billingFollowUpTemplate?.template.cadenceLabel ?? 'Collections cadence',
  )
  const [billingFollowUpBody, setBillingFollowUpBody] = useState(
    billingFollowUpTemplate?.template.bodyPreview ??
      'Outstanding balance, invoice reference, packet backup status, and requested payment window.',
  )
  const [billingFollowUpSequence, setBillingFollowUpSequence] = useState(
    billingFollowUpDefault,
  )
  const [closeoutTitle, setCloseoutTitle] = useState(
    closeoutTemplate?.template.title ?? 'Closeout Packet Intro',
  )
  const [closeoutSections, setCloseoutSections] = useState(closeoutSectionsDefault)
  const [closeoutBody, setCloseoutBody] = useState(
    closeoutTemplate?.template.bodyPreview ??
      'Turnover summary, packet readiness, signoff note, warranty framing, and next support path.',
  )
  const [stagedEditors, setStagedEditors] = useState<SettingsEditorKey[]>([])
  const [lastDraftNote, setLastDraftNote] = useState(
    'No local draft has been staged yet. Use this workspace to prepare defaults before a dedicated backend exists.',
  )

  const editorDefinitions: Array<{
    key: SettingsEditorKey
    title: string
    detail: string
    note: string
  }> = [
    {
      key: 'phase-template',
      title: 'Phase template set',
      detail: 'Default construction sequence, handoff note, and field rhythm.',
      note: 'Shared across project intake, operations, and closeout planning.',
    },
    {
      key: 'documents',
      title: 'Document categories',
      detail: 'Critical categories and required-record posture for active jobs.',
      note: 'Keeps the document hub aligned to project, permit, finance, and closeout use.',
    },
    {
      key: 'budget',
      title: 'Budget categories',
      detail: 'Default job-cost groups and budget-watch triggers.',
      note: 'Keeps Finance and Project Detail speaking the same cost language.',
    },
    {
      key: 'estimate-template',
      title: 'Estimate template starter pack',
      detail: 'Default estimate grouping posture, starter assemblies, and template-library direction.',
      note: 'Keeps the embedded estimator trade-neutral and Build-specific before company-level template persistence exists.',
    },
    {
      key: 'estimate-markup',
      title: 'Estimate markup and labor defaults',
      detail: 'Markup profiles, labor-rate posture, and default pricing guidance for Build estimating.',
      note: 'Keeps internal cost, sell value, and markup behavior aligned before live estimator defaults exist.',
    },
    {
      key: 'estimate-proposal',
      title: 'Estimate assumptions and proposal terms',
      detail: 'Default assumptions, exclusions, proposal terms, and visibility behavior for customer-facing estimate output.',
      note: 'Keeps customer proposals cleaner than internal estimate detail while still supporting flipper and internal-budget posture.',
    },
    {
      key: 'finance-preset',
      title: 'Finance report preset',
      detail: 'Collections cadence, report-pack defaults, and finance-watch framing.',
      note: 'Keeps Finance reporting and collections posture consistent without live exports.',
    },
    {
      key: 'schedule-preset',
      title: 'Schedule coordination preset',
      detail: 'Inspection notice, delivery window, and field-access coordination defaults.',
      note: 'Keeps Schedule and field-facing owner notices aligned before live reminders exist.',
    },
    {
      key: 'document-governance',
      title: 'Document governance preset',
      detail: 'Visibility defaults, critical-doc watch, and audit-note posture.',
      note: 'Keeps the document hub aligned to owner-share, finance-private, and critical-doc rules.',
    },
    {
      key: 'owner-update',
      title: 'Owner update preset',
      detail: 'Operational message framing for weekly progress and decisions.',
      note: 'Staged locally from communication templates without live delivery.',
    },
    {
      key: 'approval-request',
      title: 'Approval request preset',
      detail: 'Decision packet framing for owner and investor signoff requests.',
      note: 'Keeps approval packet defaults aligned to the communication workspace without live sends.',
    },
    {
      key: 'billing-follow-up',
      title: 'Billing follow-up preset',
      detail: 'Collections cadence and packet-backed reminder language.',
      note: 'Keeps billing reminders aligned to Finance and Communications without live delivery.',
    },
    {
      key: 'closeout-packet',
      title: 'Closeout packet preset',
      detail: 'Turnover intro and packet section ordering for job completion.',
      note: 'Prepared locally while owner-share delivery remains blocked.',
    },
  ]

  const activeDefinition =
    editorDefinitions.find((entry) => entry.key === activeEditor) ?? editorDefinitions[0]

  useEffect(() => {
    if (!initialEditor) {
      return
    }

    setActiveEditor(initialEditor)
  }, [initialEditor])

  function stageActiveDraft() {
    setStagedEditors((current) =>
      current.includes(activeEditor) ? current : [...current, activeEditor],
    )
    setLastDraftNote(
      `${activeDefinition.title} was staged as a local-only draft. Live save, invites, route gating, and audit-backed history remain blocked until Build gets its own backend.`,
    )
  }

  function resetActiveDraft() {
    if (activeEditor === 'phase-template') {
      setPhaseTemplateSet(settings.defaults.phaseTemplateSet)
      setPhaseSteps(phaseStepsDefault)
      setPhaseHandoff(
        'Carry open blockers, inspection watch, and owner decisions into the next production handoff.',
      )
    }

    if (activeEditor === 'documents') {
      setDocumentCategories(settings.defaults.documentCategorySet.join('\n'))
      setCriticalDocuments(criticalDocsDefault)
    }

    if (activeEditor === 'budget') {
      setBudgetCategories(settings.defaults.budgetCategorySet.join('\n'))
      setBudgetWatchRules(budgetWatchDefault)
    }

    if (activeEditor === 'estimate-template') {
      setEstimateTemplateSet(settings.defaults.estimateTemplateSet)
      setEstimateGroupingModes(settings.defaults.estimateGroupingModes.join('\n'))
      setEstimateStarterTemplates(estimateTemplates.map((entry) => entry.name).join('\n'))
    }

    if (activeEditor === 'estimate-markup') {
      setEstimateMarkupProfileKeys(settings.defaults.estimateMarkupProfileKeys.join('\n'))
      setEstimateLaborRates(settings.defaults.estimateLaborRateDefaults.join('\n'))
      setEstimateMarkupRules(estimateMarkupRulesDefault)
    }

    if (activeEditor === 'estimate-proposal') {
      setEstimateAssumptions(settings.defaults.estimateDefaultAssumptions.join('\n'))
      setEstimateExclusions(settings.defaults.estimateDefaultExclusions.join('\n'))
      setEstimateProposalTerms(settings.defaults.estimateProposalTermKeys.join('\n'))
      setEstimateVisibilityRules(estimateVisibilityDefault)
    }

    if (activeEditor === 'finance-preset') {
      setFinancePresetKeys(settings.defaults.financePresetKeys.join('\n'))
      setFinanceReportSections(financeReportSectionsDefault)
      setFinanceCollections(financeCollectionsDefault)
    }

    if (activeEditor === 'schedule-preset') {
      setSchedulePresetKeys(settings.defaults.schedulePresetKeys.join('\n'))
      setScheduleCoordinationRules(scheduleCoordinationDefault)
      setScheduleNoticeFields(scheduleNoticeDefault)
    }

    if (activeEditor === 'document-governance') {
      setDocumentGovernanceKeys(settings.defaults.documentGovernanceKeys.join('\n'))
      setDocumentVisibilityRules(documentGovernanceDefault)
      setDocumentAuditWatch(documentAuditDefault)
    }

    if (activeEditor === 'owner-update') {
      setOwnerUpdateTitle(ownerUpdateTemplate?.template.title ?? 'Weekly Owner Update')
      setOwnerUpdateCadence(ownerUpdateTemplate?.template.cadenceLabel ?? 'Weekly cadence')
      setOwnerUpdateBody(
        ownerUpdateTemplate?.template.bodyPreview ??
          'Progress this week, next milestones, owner decisions, and photo-backed highlights.',
      )
    }

    if (activeEditor === 'approval-request') {
      setApprovalRequestTitle(approvalRequestTemplate?.template.title ?? 'Approval Request Packet')
      setApprovalRequestCadence(
        approvalRequestTemplate?.template.cadenceLabel ?? 'As-needed by decision',
      )
      setApprovalRequestBody(
        approvalRequestTemplate?.template.bodyPreview ??
          'Decision summary, cost and time impact, linked packet docs, deadline, and approval CTA.',
      )
      setApprovalRequestSections(approvalSectionsDefault)
    }

    if (activeEditor === 'billing-follow-up') {
      setBillingFollowUpTitle(billingFollowUpTemplate?.template.title ?? 'Billing Follow-Up')
      setBillingFollowUpCadence(
        billingFollowUpTemplate?.template.cadenceLabel ?? 'Collections cadence',
      )
      setBillingFollowUpBody(
        billingFollowUpTemplate?.template.bodyPreview ??
          'Outstanding balance, invoice reference, packet backup status, and requested payment window.',
      )
      setBillingFollowUpSequence(billingFollowUpDefault)
    }

    if (activeEditor === 'closeout-packet') {
      setCloseoutTitle(closeoutTemplate?.template.title ?? 'Closeout Packet Intro')
      setCloseoutSections(closeoutSectionsDefault)
      setCloseoutBody(
        closeoutTemplate?.template.bodyPreview ??
          'Turnover summary, packet readiness, signoff note, warranty framing, and next support path.',
      )
    }

    setLastDraftNote(`${activeDefinition.title} was reset to the current local baseline.`)
  }

  const activeDraftStaged = stagedEditors.includes(activeEditor)
  const readyTemplates = communicationTemplates.filter(
    (entry) => entry.template.status === 'ready',
  ).length

  return (
    <div className="settings-template-workspace">
      <div className="settings-template-nav">
        {editorDefinitions.map((entry) => (
          <button
            key={entry.key}
            className={
              entry.key === activeEditor
                ? 'settings-template-option settings-template-option-active'
                : 'settings-template-option'
            }
            onClick={() => setActiveEditor(entry.key)}
            type="button"
          >
            <div className="row-title">
              <strong>{entry.title}</strong>
              <Badge tone={getEditorTone(entry.key)}>
                {stagedEditors.includes(entry.key) ? 'staged' : 'draft'}
              </Badge>
            </div>
            <p>{entry.detail}</p>
          </button>
        ))}
      </div>

      <div className="settings-template-main">
        <Card title={activeDefinition.title} subtitle={activeDefinition.detail}>
          <div className="stack">
            <PageInlineState
              title="Local-only draft workspace"
              detail={activeDefinition.note}
              tone={getEditorTone(activeEditor)}
            />

            <div className="settings-form-grid">
              {activeEditor === 'phase-template' ? (
                <>
                  <label className="settings-field">
                    <span>Template Set</span>
                    <input
                      value={phaseTemplateSet}
                      onChange={(event) => setPhaseTemplateSet(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Field Handoff Rule</span>
                    <input
                      value={phaseHandoff}
                      onChange={(event) => setPhaseHandoff(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Default Phase Sequence</span>
                    <textarea
                      className="settings-textarea"
                      value={phaseSteps}
                      onChange={(event) => setPhaseSteps(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'documents' ? (
                <>
                  <label className="settings-field">
                    <span>Document Categories</span>
                    <textarea
                      className="settings-textarea"
                      value={documentCategories}
                      onChange={(event) => setDocumentCategories(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Critical Document Watch</span>
                    <textarea
                      className="settings-textarea"
                      value={criticalDocuments}
                      onChange={(event) => setCriticalDocuments(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'budget' ? (
                <>
                  <label className="settings-field">
                    <span>Budget Categories</span>
                    <textarea
                      className="settings-textarea"
                      value={budgetCategories}
                      onChange={(event) => setBudgetCategories(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Watch Rules</span>
                    <textarea
                      className="settings-textarea"
                      value={budgetWatchRules}
                      onChange={(event) => setBudgetWatchRules(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'estimate-template' ? (
                <>
                  <label className="settings-field">
                    <span>Estimate Template Set</span>
                    <input
                      value={estimateTemplateSet}
                      onChange={(event) => setEstimateTemplateSet(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Default Grouping Modes</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateGroupingModes}
                      onChange={(event) => setEstimateGroupingModes(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Starter Estimate Templates</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateStarterTemplates}
                      onChange={(event) => setEstimateStarterTemplates(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'estimate-markup' ? (
                <>
                  <label className="settings-field">
                    <span>Markup Profile Keys</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateMarkupProfileKeys}
                      onChange={(event) => setEstimateMarkupProfileKeys(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Default Labor Rates</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateLaborRates}
                      onChange={(event) => setEstimateLaborRates(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Markup Guidance</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateMarkupRules}
                      onChange={(event) => setEstimateMarkupRules(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'estimate-proposal' ? (
                <>
                  <label className="settings-field">
                    <span>Default Assumptions</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateAssumptions}
                      onChange={(event) => setEstimateAssumptions(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Default Exclusions</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateExclusions}
                      onChange={(event) => setEstimateExclusions(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Proposal Term Keys</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateProposalTerms}
                      onChange={(event) => setEstimateProposalTerms(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Visibility Rules</span>
                    <textarea
                      className="settings-textarea"
                      value={estimateVisibilityRules}
                      onChange={(event) => setEstimateVisibilityRules(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'finance-preset' ? (
                <>
                  <label className="settings-field">
                    <span>Finance Preset Keys</span>
                    <textarea
                      className="settings-textarea"
                      value={financePresetKeys}
                      onChange={(event) => setFinancePresetKeys(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Collections Follow-Through</span>
                    <textarea
                      className="settings-textarea"
                      value={financeCollections}
                      onChange={(event) => setFinanceCollections(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Report Pack Sections</span>
                    <textarea
                      className="settings-textarea"
                      value={financeReportSections}
                      onChange={(event) => setFinanceReportSections(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'schedule-preset' ? (
                <>
                  <label className="settings-field">
                    <span>Schedule Preset Keys</span>
                    <textarea
                      className="settings-textarea"
                      value={schedulePresetKeys}
                      onChange={(event) => setSchedulePresetKeys(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Notice Fields</span>
                    <textarea
                      className="settings-textarea"
                      value={scheduleNoticeFields}
                      onChange={(event) => setScheduleNoticeFields(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Coordination Rules</span>
                    <textarea
                      className="settings-textarea"
                      value={scheduleCoordinationRules}
                      onChange={(event) => setScheduleCoordinationRules(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'document-governance' ? (
                <>
                  <label className="settings-field">
                    <span>Governance Preset Keys</span>
                    <textarea
                      className="settings-textarea"
                      value={documentGovernanceKeys}
                      onChange={(event) => setDocumentGovernanceKeys(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Visibility Rules</span>
                    <textarea
                      className="settings-textarea"
                      value={documentVisibilityRules}
                      onChange={(event) => setDocumentVisibilityRules(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Audit Watch Rules</span>
                    <textarea
                      className="settings-textarea"
                      value={documentAuditWatch}
                      onChange={(event) => setDocumentAuditWatch(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'owner-update' ? (
                <>
                  <label className="settings-field">
                    <span>Preset Title</span>
                    <input
                      value={ownerUpdateTitle}
                      onChange={(event) => setOwnerUpdateTitle(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Cadence</span>
                    <input
                      value={ownerUpdateCadence}
                      onChange={(event) => setOwnerUpdateCadence(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Body Preview</span>
                    <textarea
                      className="settings-textarea"
                      value={ownerUpdateBody}
                      onChange={(event) => setOwnerUpdateBody(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'approval-request' ? (
                <>
                  <label className="settings-field">
                    <span>Preset Title</span>
                    <input
                      value={approvalRequestTitle}
                      onChange={(event) => setApprovalRequestTitle(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Cadence</span>
                    <input
                      value={approvalRequestCadence}
                      onChange={(event) => setApprovalRequestCadence(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Body Preview</span>
                    <textarea
                      className="settings-textarea"
                      value={approvalRequestBody}
                      onChange={(event) => setApprovalRequestBody(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Decision Packet Sections</span>
                    <textarea
                      className="settings-textarea"
                      value={approvalRequestSections}
                      onChange={(event) => setApprovalRequestSections(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'billing-follow-up' ? (
                <>
                  <label className="settings-field">
                    <span>Preset Title</span>
                    <input
                      value={billingFollowUpTitle}
                      onChange={(event) => setBillingFollowUpTitle(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Cadence</span>
                    <input
                      value={billingFollowUpCadence}
                      onChange={(event) => setBillingFollowUpCadence(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Body Preview</span>
                    <textarea
                      className="settings-textarea"
                      value={billingFollowUpBody}
                      onChange={(event) => setBillingFollowUpBody(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Follow-Up Sequence</span>
                    <textarea
                      className="settings-textarea"
                      value={billingFollowUpSequence}
                      onChange={(event) => setBillingFollowUpSequence(event.target.value)}
                    />
                  </label>
                </>
              ) : null}

              {activeEditor === 'closeout-packet' ? (
                <>
                  <label className="settings-field">
                    <span>Packet Intro Title</span>
                    <input
                      value={closeoutTitle}
                      onChange={(event) => setCloseoutTitle(event.target.value)}
                    />
                  </label>
                  <label className="settings-field">
                    <span>Packet Sections</span>
                    <textarea
                      className="settings-textarea"
                      value={closeoutSections}
                      onChange={(event) => setCloseoutSections(event.target.value)}
                    />
                  </label>
                  <label className="settings-field settings-field-span-two">
                    <span>Intro Body</span>
                    <textarea
                      className="settings-textarea"
                      value={closeoutBody}
                      onChange={(event) => setCloseoutBody(event.target.value)}
                    />
                  </label>
                </>
              ) : null}
            </div>

            <PageActionBar compact>
              <button className="button" onClick={stageActiveDraft} type="button">
                Stage Local Draft
              </button>
              <button className="button button-secondary" onClick={resetActiveDraft} type="button">
                Reset Section
              </button>
              <PageTag tone={activeDraftStaged ? 'success' : 'warning'}>
                {activeDraftStaged ? 'Local draft staged' : 'Awaiting staging'}
              </PageTag>
            </PageActionBar>
          </div>
        </Card>

        <Card title="Current staging note" subtitle="Durable UI structure before live save exists.">
          <PageInlineState
            title="Backend-safe edit posture"
            detail={lastDraftNote}
            tone={activeDraftStaged ? 'success' : 'warning'}
          />
        </Card>
      </div>

      <aside className="settings-template-side">
        <Card title="Estimator Library" subtitle="Starter Build estimating defaults now sit beside the other company editors.">
          <div className="workspace-card-list">
            {estimateTemplates.map((entry) => (
              <PageDataRow
                key={entry.id}
                title={<strong>{entry.name}</strong>}
                detail={entry.defaultPricingBehavior}
                meta={
                  <>
                    <span>{entry.category}</span>
                    <span>{entry.productSurface}</span>
                  </>
                }
                side={<PageTag tone="info">template</PageTag>}
              />
            ))}
            {markupProfiles.map((entry) => (
              <PageDataRow
                key={entry.id}
                title={<strong>{entry.name}</strong>}
                detail={`${entry.markupType} · applies to ${entry.appliesTo}`}
                meta={
                  <>
                    <span>{entry.defaultForEstimates ? 'default estimate profile' : 'optional profile'}</span>
                    <span>{entry.defaultForQuotes ? 'quote ready' : 'estimate only'}</span>
                  </>
                }
                side={<PageTag tone="warning">{entry.markupValue}</PageTag>}
              />
            ))}
          </div>
        </Card>

        <Card title="Communication Template Library" subtitle="Communication presets already visible to the company layer.">
          <div className="workspace-card-list">
            {communicationTemplates.map((entry) => (
              <PageDataRow
                key={entry.template.id}
                title={
                  <div className="row-title">
                    <strong>{entry.template.title}</strong>
                    <Badge tone={getTemplateStatusTone(entry.template.status)}>
                      {entry.template.status}
                    </Badge>
                  </div>
                }
                detail={entry.template.note}
                meta={
                  <>
                    <span>{entry.template.channel}</span>
                    <span>{entry.template.audience}</span>
                    <span>{entry.usageCount} recent uses</span>
                  </>
                }
                side={<PageTag tone="neutral">{entry.template.category}</PageTag>}
              />
            ))}
          </div>
        </Card>

        <Card title="Defaults Summary" subtitle="What this local editor is preparing for the future backend.">
          <div className="detail-grid">
            <div className="detail-item">
              <span>Draft groups</span>
              <strong>{editorDefinitions.length}</strong>
            </div>
            <div className="detail-item">
              <span>Estimate templates</span>
              <strong>{estimateTemplates.length}</strong>
            </div>
            <div className="detail-item">
              <span>Markup profiles</span>
              <strong>{markupProfiles.length}</strong>
            </div>
            <div className="detail-item">
              <span>Ready templates</span>
              <strong>{readyTemplates}</strong>
            </div>
            <div className="detail-item">
              <span>Proposal terms</span>
              <strong>{settings.defaults.estimateProposalTermKeys.length}</strong>
            </div>
            <div className="detail-item">
              <span>Preset keys</span>
              <strong>{settings.defaults.communicationPresetKeys.length}</strong>
            </div>
            <div className="detail-item">
              <span>Finance presets</span>
              <strong>{settings.defaults.financePresetKeys.length}</strong>
            </div>
            <div className="detail-item">
              <span>Governance presets</span>
              <strong>{settings.defaults.documentGovernanceKeys.length}</strong>
            </div>
          </div>
        </Card>
      </aside>
    </div>
  )
}
