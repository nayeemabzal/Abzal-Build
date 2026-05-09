import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  PermitWorkspaceItem,
  PermitWorkspaceView,
} from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'

export type PermitActionId =
  | 'stage-permit'
  | 'schedule-inspection'
  | 'log-result'
  | 'capture-correction'
  | 'final-approval'

export type PermitDraftStatus = 'staged' | 'saved-for-later'

export interface PermitActionDraft {
  actionId: PermitActionId
  values: Record<string, string>
  status: PermitDraftStatus
  capturedAt: string
}

function getTone(actionId: PermitActionId) {
  if (actionId === 'capture-correction') return 'danger' as const
  if (actionId === 'schedule-inspection') return 'warning' as const
  if (actionId === 'final-approval') return 'info' as const
  if (actionId === 'log-result') return 'success' as const
  return 'neutral' as const
}

type PermitChoiceOption = {
  value: string
  label: string
}

const CUSTOM_CHOICE = '__custom__'

const BUILD_PERMIT_TYPE_OPTIONS: PermitChoiceOption[] = [
  { value: 'building-permit', label: 'Building permit' },
  { value: 'plumbing-permit', label: 'Plumbing permit' },
  { value: 'hvac-permit', label: 'HVAC permit' },
  { value: 'mechanical-permit', label: 'Mechanical permit' },
  { value: 'electrical-permit', label: 'Electrical permit' },
  { value: 'framing-permit', label: 'Framing permit' },
  { value: 'foundation-permit', label: 'Foundation permit' },
  { value: 'structural-permit', label: 'Structural permit' },
  { value: 'concrete-permit', label: 'Concrete permit' },
  { value: 'demolition-permit', label: 'Demolition permit' },
  { value: 'roofing-permit', label: 'Roofing permit' },
  { value: 'window-door-permit', label: 'Window / door permit' },
  { value: 'site-grading-permit', label: 'Site / grading permit' },
  { value: 'fire-protection-permit', label: 'Fire protection permit' },
  { value: 'low-voltage-permit', label: 'Low-voltage permit' },
  { value: 'occupancy-permit', label: 'Occupancy / CO permit' },
  { value: 'utility-service-permit', label: 'Utility / service permit' },
]

const BUILD_INSPECTION_TYPE_OPTIONS: PermitChoiceOption[] = [
  { value: 'site-preconstruction-inspection', label: 'Site / preconstruction inspection' },
  { value: 'footing-inspection', label: 'Footing inspection' },
  { value: 'foundation-inspection', label: 'Foundation inspection' },
  { value: 'framing-inspection', label: 'Framing inspection' },
  { value: 'rough-plumbing-inspection', label: 'Rough plumbing inspection' },
  { value: 'rough-electrical-inspection', label: 'Rough electrical inspection' },
  { value: 'rough-hvac-inspection', label: 'Rough HVAC inspection' },
  { value: 'rough-mechanical-inspection', label: 'Rough mechanical inspection' },
  { value: 'gas-pressure-test', label: 'Gas pressure test' },
  { value: 'insulation-inspection', label: 'Insulation inspection' },
  { value: 'drywall-inspection', label: 'Drywall / wallboard inspection' },
  { value: 'fire-blocking-inspection', label: 'Fire / blocking inspection' },
  { value: 'low-voltage-inspection', label: 'Low-voltage inspection' },
  { value: 'plumbing-final-inspection', label: 'Plumbing final inspection' },
  { value: 'electrical-final-inspection', label: 'Electrical final inspection' },
  { value: 'hvac-final-inspection', label: 'HVAC final inspection' },
  { value: 'mechanical-final-inspection', label: 'Mechanical final inspection' },
  { value: 'building-final-inspection', label: 'Building final inspection' },
  { value: 'certificate-of-occupancy', label: 'Certificate of occupancy' },
  { value: 'final-inspection', label: 'Final inspection' },
]

function normalizeChoiceValue(value: string) {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
}

function getChoiceDefaults(
  defaultValue: string | undefined,
  options: PermitChoiceOption[],
) {
  const cleaned = (defaultValue ?? '').trim()
  if (!cleaned) {
    return {
      selectedValue: options[0]?.value ?? CUSTOM_CHOICE,
      customValue: '',
    }
  }

  const normalized = normalizeChoiceValue(cleaned)
  const matched = options.find(
    (option) =>
      option.value === normalized || normalizeChoiceValue(option.label) === normalized,
  )

  if (matched) {
    return {
      selectedValue: matched.value,
      customValue: '',
    }
  }

  return {
    selectedValue: CUSTOM_CHOICE,
    customValue: cleaned,
  }
}

function PermitChoiceField({
  label,
  options,
  selectedValue,
  customValue,
  onSelectChange,
  onCustomChange,
  customLabel,
  customPlaceholder,
}: {
  label: string
  options: PermitChoiceOption[]
  selectedValue: string
  customValue: string
  onSelectChange: (value: string) => void
  onCustomChange: (value: string) => void
  customLabel: string
  customPlaceholder: string
}) {
  return (
    <label className="permits-field">
      <span>{label}</span>
      <select value={selectedValue} onChange={(event) => onSelectChange(event.target.value)}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
        <option value={CUSTOM_CHOICE}>Custom</option>
      </select>
      {selectedValue === CUSTOM_CHOICE ? (
        <div className="permits-custom-field">
          <span>{customLabel}</span>
          <input
            value={customValue}
            onChange={(event) => onCustomChange(event.target.value)}
            placeholder={customPlaceholder}
          />
        </div>
      ) : null}
    </label>
  )
}

function buildInitialValues(
  actionId: PermitActionId,
  primaryPermit: PermitWorkspaceItem | null,
  primaryInspection: ReturnType<typeof getPrimaryInspection>,
  primaryProject: PermitWorkspaceView['projectSnapshots'][number] | undefined,
): Record<string, string> {
  const permitChoice = getChoiceDefaults(
    primaryPermit?.permit.permitType ?? 'Building permit',
    BUILD_PERMIT_TYPE_OPTIONS,
  )
  const inspectionChoice = getChoiceDefaults(
    primaryInspection?.inspectionType ?? 'Framing inspection',
    BUILD_INSPECTION_TYPE_OPTIONS,
  )
  const finalInspectionChoice = getChoiceDefaults(
    primaryPermit?.inspections.find((inspection) =>
      inspection.inspectionType.toLowerCase().includes('final'),
    )?.inspectionType ?? 'Final inspection',
    BUILD_INSPECTION_TYPE_OPTIONS,
  )

  switch (actionId) {
    case 'stage-permit':
      return {
        project: primaryPermit?.permit.projectName ?? primaryProject?.projectName ?? '',
        permitTypeChoice: permitChoice.selectedValue,
        permitTypeCustom: permitChoice.customValue,
        permitNumber: primaryPermit?.permit.permitNumber ?? 'BLD-26-1001',
        issuingAuthority: primaryPermit?.permit.issuedBy ?? 'Local building department',
        submissionDate: primaryPermit?.permit.submissionDate ?? '2026-03-22',
        expirationDate: primaryPermit?.permit.expirationDate ?? '2026-09-22',
        permitNote:
          'Capture the permit scope, issuing agency, draft document packet, and which project hub the record should roll into later.',
      }
    case 'schedule-inspection':
      return {
        project: primaryPermit?.permit.projectName ?? '',
        permitTypeChoice: permitChoice.selectedValue,
        permitTypeCustom: permitChoice.customValue,
        inspectionTypeChoice: inspectionChoice.selectedValue,
        inspectionTypeCustom: inspectionChoice.customValue,
        requestedDate: primaryInspection?.requestedDate ?? '2026-03-22',
        scheduledDate: primaryInspection?.scheduledDate ?? '2026-03-24',
        packetReady: primaryPermit?.linkedDocuments.length
          ? 'Ready'
          : 'Needs permit docs',
        coordinationNote:
          primaryInspection?.inspectorNotes ??
          'Capture inspector window, record-prep items, permit card needs, and what should be visible in the project and document hubs.',
      }
    case 'log-result': {
      const finalInspectionTypeForResult = getChoiceDefaults(
        primaryInspection?.inspectionType ?? 'Final inspection',
        BUILD_INSPECTION_TYPE_OPTIONS,
      )
      return {
        project: primaryPermit?.permit.projectName ?? '',
        inspectionTypeChoice: finalInspectionTypeForResult.selectedValue,
        inspectionTypeCustom: finalInspectionTypeForResult.customValue,
        result: primaryInspection?.result ?? 'Passed',
        reinspectionDate: primaryInspection?.reinspectionDate ?? 'If needed',
        inspectorNote:
          primaryInspection?.inspectorNotes ??
          'Capture inspector feedback, sign-off posture, and what changed in the project sequence because of this result.',
      }
    }
    case 'capture-correction': {
      const finalInspectionTypeForCorrection = getChoiceDefaults(
        primaryInspection?.inspectionType ?? 'Final inspection',
        BUILD_INSPECTION_TYPE_OPTIONS,
      )
      return {
        project: primaryPermit?.permit.projectName ?? '',
        inspectionTypeChoice: finalInspectionTypeForCorrection.selectedValue,
        inspectionTypeCustom: finalInspectionTypeForCorrection.customValue,
        correctionOwner: 'Project manager / field lead',
        reinspectionTarget: primaryInspection?.reinspectionDate ?? '2026-03-28',
        correctionNote: primaryInspection?.correctionCount
          ? primaryInspection.inspectorNotes
          : 'List each correction item, who owns it, what proof is needed, and how the reinspection should be staged.',
      }
    }
    case 'final-approval':
      return {
        project:
          primaryPermit?.permit.projectName ?? primaryProject?.projectName ?? '',
        permitTypeChoice: permitChoice.selectedValue,
        permitTypeCustom: permitChoice.customValue,
        finalInspectionChoice: finalInspectionChoice.selectedValue,
        finalInspectionCustom: finalInspectionChoice.customValue,
        closeoutPosture: primaryPermit?.closeoutLinked ? 'Linked' : 'Not linked yet',
        finalApprovalNote:
          'Capture the final approval window, permit card status, sign-off packet, and the next closeout move that should remain visible.',
      }
  }
}

function getPrimaryInspection(
  primaryPermit: PermitWorkspaceItem | null,
  view: PermitWorkspaceView,
) {
  return primaryPermit?.inspections[0] ?? view.inspections[0] ?? null
}

function isFormReady(actionId: PermitActionId, values: Record<string, string>) {
  if (!values.project?.trim()) return false
  switch (actionId) {
    case 'stage-permit':
      return Boolean(values.permitNote?.trim() && values.permitNumber?.trim())
    case 'schedule-inspection':
      return Boolean(values.coordinationNote?.trim())
    case 'log-result':
      return Boolean(values.inspectorNote?.trim() && values.result?.trim())
    case 'capture-correction':
      return Boolean(values.correctionNote?.trim())
    case 'final-approval':
      return Boolean(values.finalApprovalNote?.trim())
  }
}

function describeDraft(actionId: PermitActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'stage-permit':
      return `Permit draft for “${project}” captured locally.`
    case 'schedule-inspection':
      return `Inspection window for “${project}” captured locally.`
    case 'log-result':
      return `Inspection result for “${project}” captured locally.`
    case 'capture-correction':
      return `Correction draft for “${project}” captured locally.`
    case 'final-approval':
      return `Final approval draft for “${project}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: PermitDraftStatus) => void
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

export default function PermitActionWorkspace({
  actionId,
  selectedPermit,
  view,
  onCommitDraft,
}: {
  actionId: PermitActionId
  selectedPermit: PermitWorkspaceItem | null
  view: PermitWorkspaceView
  onCommitDraft?: (draft: PermitActionDraft) => void
}) {
  const primaryPermit = selectedPermit ?? view.permits[0] ?? null
  const primaryInspection = getPrimaryInspection(primaryPermit, view)
  const primaryProject = view.projectSnapshots[0]

  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, primaryPermit, primaryInspection, primaryProject),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, primaryPermit, primaryInspection, primaryProject))
  }, [actionId, primaryPermit, primaryInspection, primaryProject])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const setKey = (key: string, value: string) => {
    setValues((current) => ({ ...current, [key]: value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: PermitDraftStatus) => {
    if (!ready) return
    const draft: PermitActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'stage-permit') {
    return (
      <Card
        className="permits-action-workspace"
        title="Stage Permit Draft"
        subtitle="Permit intake and compliance setup."
      >
        <div className="permits-action-layout">
          <div className="permits-form-grid">
            <label className="permits-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <PermitChoiceField
              label="Permit type"
              options={BUILD_PERMIT_TYPE_OPTIONS}
              selectedValue={values.permitTypeChoice ?? BUILD_PERMIT_TYPE_OPTIONS[0].value}
              customValue={values.permitTypeCustom ?? ''}
              onSelectChange={(value) => setKey('permitTypeChoice', value)}
              onCustomChange={(value) => setKey('permitTypeCustom', value)}
              customLabel="Custom permit type"
              customPlaceholder="Enter permit type"
            />
            <label className="permits-field">
              <span>Permit number</span>
              <input
                value={values.permitNumber ?? ''}
                onChange={updateValue('permitNumber')}
              />
            </label>
            <label className="permits-field">
              <span>Issuing authority</span>
              <input
                value={values.issuingAuthority ?? ''}
                onChange={updateValue('issuingAuthority')}
              />
            </label>
            <label className="permits-field">
              <span>Submission date</span>
              <input
                value={values.submissionDate ?? ''}
                onChange={updateValue('submissionDate')}
              />
            </label>
            <label className="permits-field">
              <span>Expiration date</span>
              <input
                value={values.expirationDate ?? ''}
                onChange={updateValue('expirationDate')}
              />
            </label>
            <label className="permits-field permits-field-span-two">
              <span>Permit note</span>
              <textarea
                className="permits-textarea"
                value={values.permitNote ?? ''}
                onChange={updateValue('permitNote')}
              />
            </label>
          </div>

          <aside className="permits-action-side">
            <PageInlineState
              tone="info"
              title="Permit drafts stay source-record first"
              detail="Permit record stays primary and non-duplicated."
            />
            {successState}
            <div className="permits-side-note">
              <strong>Why this matters</strong>
              <p>
                Permit, inspection, correction, and file linkage can move to a real provider later
                without changing the compliance workspace shape.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Permit Draft"
          secondaryLabel="Hold For Packet Review"
        />
      </Card>
    )
  }

  if (actionId === 'schedule-inspection') {
    return (
      <Card
        className="permits-action-workspace"
        title="Schedule Inspection Window"
        subtitle="Inspection scheduling and readiness."
      >
        <div className="permits-action-layout">
          <div className="permits-form-grid">
            <label className="permits-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <PermitChoiceField
              label="Permit"
              options={BUILD_PERMIT_TYPE_OPTIONS}
              selectedValue={values.permitTypeChoice ?? BUILD_PERMIT_TYPE_OPTIONS[0].value}
              customValue={values.permitTypeCustom ?? ''}
              onSelectChange={(value) => setKey('permitTypeChoice', value)}
              onCustomChange={(value) => setKey('permitTypeCustom', value)}
              customLabel="Custom permit type"
              customPlaceholder="Enter permit type"
            />
            <PermitChoiceField
              label="Inspection type"
              options={BUILD_INSPECTION_TYPE_OPTIONS}
              selectedValue={
                values.inspectionTypeChoice ?? BUILD_INSPECTION_TYPE_OPTIONS[0].value
              }
              customValue={values.inspectionTypeCustom ?? ''}
              onSelectChange={(value) => setKey('inspectionTypeChoice', value)}
              onCustomChange={(value) => setKey('inspectionTypeCustom', value)}
              customLabel="Custom inspection type"
              customPlaceholder="Enter inspection type"
            />
            <label className="permits-field">
              <span>Requested date</span>
              <input
                value={values.requestedDate ?? ''}
                onChange={updateValue('requestedDate')}
              />
            </label>
            <label className="permits-field">
              <span>Scheduled date</span>
              <input
                value={values.scheduledDate ?? ''}
                onChange={updateValue('scheduledDate')}
              />
            </label>
            <label className="permits-field">
              <span>Packet ready</span>
              <input value={values.packetReady ?? ''} onChange={updateValue('packetReady')} />
            </label>
            <label className="permits-field permits-field-span-two">
              <span>Coordination note</span>
              <textarea
                className="permits-textarea"
                value={values.coordinationNote ?? ''}
                onChange={updateValue('coordinationNote')}
              />
            </label>
          </div>

          <aside className="permits-action-side">
            <PageInlineState
              tone="warning"
              title="Inspection windows should stay tied to permit history"
              detail="Scheduling rooted in permit for compliance trail."
            />
            {successState}
            <div className="permits-side-note">
              <strong>Current scheduled watch</strong>
              <p>
                {view.summary.scheduledInspections} inspection window
                {view.summary.scheduledInspections === 1 ? '' : 's'} are visible in the current
                result set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Inspection Window"
          secondaryLabel="Keep In Permit Queue"
        />
      </Card>
    )
  }

  if (actionId === 'log-result') {
    return (
      <Card
        className="permits-action-workspace"
        title="Log Inspection Result"
        subtitle="Inspection result and compliance trail."
      >
        <div className="permits-action-layout">
          <div className="permits-form-grid">
            <label className="permits-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <PermitChoiceField
              label="Inspection"
              options={BUILD_INSPECTION_TYPE_OPTIONS}
              selectedValue={
                values.inspectionTypeChoice ?? BUILD_INSPECTION_TYPE_OPTIONS[0].value
              }
              customValue={values.inspectionTypeCustom ?? ''}
              onSelectChange={(value) => setKey('inspectionTypeChoice', value)}
              onCustomChange={(value) => setKey('inspectionTypeCustom', value)}
              customLabel="Custom inspection type"
              customPlaceholder="Enter inspection type"
            />
            <label className="permits-field">
              <span>Result</span>
              <input value={values.result ?? ''} onChange={updateValue('result')} />
            </label>
            <label className="permits-field">
              <span>Reinspection date</span>
              <input
                value={values.reinspectionDate ?? ''}
                onChange={updateValue('reinspectionDate')}
              />
            </label>
            <label className="permits-field permits-field-span-two">
              <span>Inspector note</span>
              <textarea
                className="permits-textarea"
                value={values.inspectorNote ?? ''}
                onChange={updateValue('inspectorNote')}
              />
            </label>
          </div>

          <aside className="permits-action-side">
            <PageInlineState
              tone="success"
              title="Results should stay linked to the inspection record"
              detail="Inspection is originating record for results."
            />
            {successState}
            <div className="permits-side-note">
              <strong>Recent compliance posture</strong>
              <p>
                {view.inspections.filter((inspection) => inspection.result === 'Passed').length}
                {' '}inspection result
                {view.inspections.filter((inspection) => inspection.result === 'Passed').length === 1
                  ? ''
                  : 's'} are already marked passed in the visible set.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Result Note"
          secondaryLabel="Save Inspector Follow-Up"
        />
      </Card>
    )
  }

  if (actionId === 'capture-correction') {
    return (
      <Card
        className="permits-action-workspace"
        title="Capture Correction Items"
        subtitle="Correction notes and reinspection."
      >
        <div className="permits-action-layout">
          <div className="permits-form-grid">
            <label className="permits-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <PermitChoiceField
              label="Inspection"
              options={BUILD_INSPECTION_TYPE_OPTIONS}
              selectedValue={
                values.inspectionTypeChoice ?? BUILD_INSPECTION_TYPE_OPTIONS[0].value
              }
              customValue={values.inspectionTypeCustom ?? ''}
              onSelectChange={(value) => setKey('inspectionTypeChoice', value)}
              onCustomChange={(value) => setKey('inspectionTypeCustom', value)}
              customLabel="Custom inspection type"
              customPlaceholder="Enter inspection type"
            />
            <label className="permits-field">
              <span>Correction owner</span>
              <input
                value={values.correctionOwner ?? ''}
                onChange={updateValue('correctionOwner')}
              />
            </label>
            <label className="permits-field">
              <span>Reinspection target</span>
              <input
                value={values.reinspectionTarget ?? ''}
                onChange={updateValue('reinspectionTarget')}
              />
            </label>
            <label className="permits-field permits-field-span-two">
              <span>Correction note</span>
              <textarea
                className="permits-textarea"
                value={values.correctionNote ?? ''}
                onChange={updateValue('correctionNote')}
              />
            </label>
          </div>

          <aside className="permits-action-side">
            <PageInlineState
              tone="danger"
              title="Correction watch should stay visible until cleared"
              detail="Correction items stay in permit lane."
            />
            {successState}
            <div className="permits-side-note">
              <strong>Current correction lane</strong>
              <p>
                {view.summary.correctionItems} correction item
                {view.summary.correctionItems === 1 ? '' : 's'} are visible across the current
                permit result set.
              </p>
            </div>
          </aside>
        </div>

        <div className="stack">
          {view.correctionLane.slice(0, 3).map((inspection) => (
            <PageDataRow
              key={inspection.id}
              eyebrow={inspection.projectName}
              title={
                <div className="row-title">
                  <strong>{inspection.inspectionType}</strong>
                  <PageTag tone="danger">{inspection.correctionCount} corrections</PageTag>
                </div>
              }
              detail={inspection.inspectorNotes}
              meta={
                <>
                  <span>{formatCompactDate(inspection.scheduledDate)}</span>
                  <span>{inspection.permitType}</span>
                </>
              }
            />
          ))}
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Correction Draft"
          secondaryLabel="Save Reinspection Watch"
        />
      </Card>
    )
  }

  // final-approval
  return (
    <Card
      className="permits-action-workspace"
      title="Final Approval Readiness"
      subtitle="Final inspection and closeout handoff."
    >
      <div className="permits-action-layout">
        <div className="permits-form-grid">
          <label className="permits-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <PermitChoiceField
            label="Permit"
            options={BUILD_PERMIT_TYPE_OPTIONS}
            selectedValue={values.permitTypeChoice ?? BUILD_PERMIT_TYPE_OPTIONS[0].value}
            customValue={values.permitTypeCustom ?? ''}
            onSelectChange={(value) => setKey('permitTypeChoice', value)}
            onCustomChange={(value) => setKey('permitTypeCustom', value)}
            customLabel="Custom permit type"
            customPlaceholder="Enter permit type"
          />
          <PermitChoiceField
            label="Final inspection"
            options={BUILD_INSPECTION_TYPE_OPTIONS}
            selectedValue={
              values.finalInspectionChoice ?? BUILD_INSPECTION_TYPE_OPTIONS[0].value
            }
            customValue={values.finalInspectionCustom ?? ''}
            onSelectChange={(value) => setKey('finalInspectionChoice', value)}
            onCustomChange={(value) => setKey('finalInspectionCustom', value)}
            customLabel="Custom final inspection"
            customPlaceholder="Enter final inspection type"
          />
          <label className="permits-field">
            <span>Closeout posture</span>
            <input
              value={values.closeoutPosture ?? ''}
              onChange={updateValue('closeoutPosture')}
            />
          </label>
          <label className="permits-field permits-field-span-two">
            <span>Final approval note</span>
            <textarea
              className="permits-textarea"
              value={values.finalApprovalNote ?? ''}
              onChange={updateValue('finalApprovalNote')}
            />
          </label>
        </div>

        <aside className="permits-action-side">
          <PageInlineState
            tone="info"
            title="Final approval should bridge permits and closeout"
            detail="Inspection primary, results feed turnover readiness."
          />
          {successState}
          <div className="permits-side-note">
            <strong>Final approval watch</strong>
            <p>
              {view.summary.finalApprovalPending} permit
              {view.summary.finalApprovalPending === 1 ? '' : 's'} still carry final approval
              posture in the visible set.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {view.permits
          .filter((permit) => permit.finalApprovalPending)
          .slice(0, 3)
          .map((permit) => (
            <PageDataRow
              key={permit.permit.id}
              eyebrow={permit.permit.projectName}
              title={
                <div className="row-title">
                  <strong>{permit.permit.permitType}</strong>
                  <PageTag tone={getTone(actionId)}>final approval</PageTag>
                </div>
              }
              detail={`${permit.permit.status} · ${permit.currentPhase}`}
              meta={
                <>
                  <span>{formatCompactDate(permit.permit.expirationDate)}</span>
                  <span>{permit.linkedDocuments.length} linked docs</span>
                </>
              }
            />
          ))}
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Final Approval Draft"
        secondaryLabel="Save Closeout Handoff"
      />
    </Card>
  )
}
