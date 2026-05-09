import React, { useEffect, useState } from 'react'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type {
  CloseoutWorkspaceItem,
  CloseoutWorkspaceView,
} from '../../lib/services/contracts'

export type CloseoutActionId =
  | 'stage-closeout'
  | 'request-signoff'
  | 'prep-warranty-packet'
  | 'log-warranty-issue'
  | 'review-turnover-docs'

export type CloseoutDraftStatus = 'staged' | 'saved-for-later'

type CloseoutFormActionId = 'request-signoff' | 'prep-warranty-packet' | 'review-turnover-docs'

export interface CloseoutActionDraft {
  actionId: CloseoutFormActionId
  values: Record<string, string>
  status: CloseoutDraftStatus
  capturedAt: string
}

type WarrantyLogStage = 'capture' | 'classify' | 'assign' | 'staged'
type StageCloseoutStep = 'checklist' | 'billing' | 'review' | 'staged'

function buildSimpleFormInitialValues(
  actionId: CloseoutFormActionId,
  primaryItem: CloseoutWorkspaceItem | null,
): Record<string, string> {
  switch (actionId) {
    case 'request-signoff':
      return {
        project: primaryItem?.closeout.projectName ?? '',
        signoffOwner: primaryItem?.closeout.clientName ?? '',
        signoffPosture: primaryItem?.signoffPending ? 'Pending signoff' : 'Ready to clear',
        packetVisibility: primaryItem?.ownerShareReady
          ? 'Owner-share ready later'
          : 'Internal review only',
        signoffNote:
          'Capture who is expected to sign, what still blocks signoff, what is safe to share later, and whether punch or inspection pressure still affects turnover timing.',
      }
    case 'prep-warranty-packet':
      return {
        project: primaryItem?.closeout.projectName ?? '',
        warrantyItems: String(primaryItem?.activeWarrantyItems ?? 0),
        manuals: primaryItem?.closeout.snapshot.productRegistrations ?? '',
        ownerSharePosture: primaryItem?.ownerShareReady ? 'Ready after signoff' : 'Not ready to share',
        packetNote:
          'Capture which warranties, manuals, registrations, and signed closeout docs are ready, which still need follow-up, and what will later become owner-share eligible.',
      }
    case 'review-turnover-docs':
      return {
        project: primaryItem?.closeout.projectName ?? '',
        closeoutDocs: String(primaryItem?.linkedDocuments.length ?? 0),
        finalInvoicePosture: primaryItem?.finalInvoiceReady ? 'Ready' : 'Watch',
        ownerSharePosture: primaryItem?.ownerShareReady ? 'Ready later' : 'Not ready',
        reviewNote:
          'Capture which closeout docs are ready, which are still missing companion records or signatures, and what will matter when controlled owner-share is eventually introduced.',
      }
  }
}

function isSimpleFormReady(actionId: CloseoutFormActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'request-signoff':
      return Boolean(values.project?.trim() && values.signoffNote?.trim())
    case 'prep-warranty-packet':
      return Boolean(values.project?.trim() && values.packetNote?.trim())
    case 'review-turnover-docs':
      return Boolean(values.project?.trim() && values.reviewNote?.trim())
  }
}

function describeSimpleDraft(actionId: CloseoutFormActionId, values: Record<string, string>) {
  const project = values.project || 'project'
  switch (actionId) {
    case 'request-signoff':
      return `Signoff request for “${project}” captured locally.`
    case 'prep-warranty-packet':
      return `Warranty packet draft for “${project}” captured locally.`
    case 'review-turnover-docs':
      return `Turnover review for “${project}” captured locally.`
  }
}

interface CloseoutSimpleFormProps {
  actionId: CloseoutFormActionId
  primaryItem: CloseoutWorkspaceItem | null
  view: CloseoutWorkspaceView
  onCommitDraft?: (draft: CloseoutActionDraft) => void
}

function CloseoutSimpleFormSurface({
  actionId,
  primaryItem,
  view,
  onCommitDraft,
}: CloseoutSimpleFormProps) {
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildSimpleFormInitialValues(actionId, primaryItem),
  )

  useEffect(() => {
    setValues(buildSimpleFormInitialValues(actionId, primaryItem))
  }, [actionId, primaryItem])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isSimpleFormReady(actionId, values)

  const commit = (status: CloseoutDraftStatus) => {
    if (!ready) return
    const draft: CloseoutActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeSimpleDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'request-signoff') {
    return (
      <Card
        className="closeout-action-workspace"
        title="Request Final Signoff"
        subtitle="Owner handoff visibility."
      >
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <label className="closeout-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="closeout-field">
              <span>Signoff owner</span>
              <input value={values.signoffOwner ?? ''} onChange={updateValue('signoffOwner')} />
            </label>
            <label className="closeout-field">
              <span>Signoff posture</span>
              <input value={values.signoffPosture ?? ''} onChange={updateValue('signoffPosture')} />
            </label>
            <label className="closeout-field">
              <span>Packet visibility</span>
              <input value={values.packetVisibility ?? ''} onChange={updateValue('packetVisibility')} />
            </label>
            <label className="closeout-field closeout-field-span-two">
              <span>Signoff note</span>
              <textarea
                className="closeout-textarea"
                value={values.signoffNote ?? ''}
                onChange={updateValue('signoffNote')}
              />
            </label>
          </div>

          <aside className="closeout-action-side">
            <PageInlineState
              tone="warning"
              title="Signoff should remain explicit"
              detail="Signoff posture stays on closeout record."
            />
            {successState}
            <div className="closeout-side-note">
              <strong>Current signoff watch</strong>
              <p>
                {view.summary.signoffPending} visible closeout package
                {view.summary.signoffPending === 1 ? '' : 's'} still need clearer signoff
                posture.
              </p>
            </div>
          </aside>
        </div>

        <PageActionBar>
          <button
            className="button"
            type="button"
            disabled={!ready}
            onClick={() => commit('staged')}
          >
            Stage Signoff Request
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={!ready}
            onClick={() => commit('saved-for-later')}
          >
            Save Owner Follow-Up
          </button>
        </PageActionBar>
      </Card>
    )
  }

  if (actionId === 'prep-warranty-packet') {
    return (
      <Card
        className="closeout-action-workspace"
        title="Prepare Warranty Packet"
        subtitle="Warranty, manuals, and turnover readiness."
      >
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <label className="closeout-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="closeout-field">
              <span>Warranty items</span>
              <input value={values.warrantyItems ?? ''} onChange={updateValue('warrantyItems')} />
            </label>
            <label className="closeout-field">
              <span>Manuals / registrations</span>
              <input value={values.manuals ?? ''} onChange={updateValue('manuals')} />
            </label>
            <label className="closeout-field">
              <span>Owner-share posture</span>
              <input
                value={values.ownerSharePosture ?? ''}
                onChange={updateValue('ownerSharePosture')}
              />
            </label>
            <label className="closeout-field closeout-field-span-two">
              <span>Packet note</span>
              <textarea
                className="closeout-textarea"
                value={values.packetNote ?? ''}
                onChange={updateValue('packetNote')}
              />
            </label>
          </div>

          <aside className="closeout-action-side">
            <PageInlineState
              tone="info"
              title="Warranty packets should stay structured"
              detail="Packet has own readiness lane for warranty docs."
            />
            {successState}
            <div className="closeout-side-note">
              <strong>Coverage watch</strong>
              <p>
                {view.summary.activeWarrantyItems} warranty item
                {view.summary.activeWarrantyItems === 1 ? '' : 's'} are currently visible across
                the closeout result set.
              </p>
            </div>
          </aside>
        </div>

        <PageActionBar>
          <button
            className="button"
            type="button"
            disabled={!ready}
            onClick={() => commit('staged')}
          >
            Stage Packet Update
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={!ready}
            onClick={() => commit('saved-for-later')}
          >
            Save Owner Packet Note
          </button>
        </PageActionBar>
      </Card>
    )
  }

  // review-turnover-docs
  return (
    <Card
      className="closeout-action-workspace"
      title="Review Turnover Docs"
      subtitle="Closeout docs and owner-share readiness."
    >
      <div className="closeout-action-layout">
        <div className="closeout-form-grid">
          <label className="closeout-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="closeout-field">
            <span>Closeout docs</span>
            <input value={values.closeoutDocs ?? ''} onChange={updateValue('closeoutDocs')} />
          </label>
          <label className="closeout-field">
            <span>Final invoice posture</span>
            <input
              value={values.finalInvoicePosture ?? ''}
              onChange={updateValue('finalInvoicePosture')}
            />
          </label>
          <label className="closeout-field">
            <span>Owner-share posture</span>
            <input
              value={values.ownerSharePosture ?? ''}
              onChange={updateValue('ownerSharePosture')}
            />
          </label>
          <label className="closeout-field closeout-field-span-two">
            <span>Document review note</span>
            <textarea
              className="closeout-textarea"
              value={values.reviewNote ?? ''}
              onChange={updateValue('reviewNote')}
            />
          </label>
        </div>

        <aside className="closeout-action-side">
          <PageInlineState
            tone="info"
            title="Turnover docs stay metadata-first"
            detail="Docs now, uploads and signing later."
          />
          {successState}
          <div className="closeout-side-note">
            <strong>Packet watch</strong>
            <p>
              {view.summary.ownerShareReady} visible closeout package
              {view.summary.ownerShareReady === 1 ? '' : 's'} are structurally ready for future
              controlled owner delivery.
            </p>
          </div>
        </aside>
      </div>

      <div className="stack">
        {primaryItem?.linkedDocuments.slice(0, 3).map((document) => (
          <PageDataRow
            key={document.id}
            eyebrow={document.bucketKey}
            title={
              <div className="row-title">
                <strong>{document.name}</strong>
                <PageTag tone={document.readiness === 'ready' ? 'success' : 'warning'}>
                  {document.readiness}
                </PageTag>
              </div>
            }
            detail={`${document.category} · ${document.sourceLabel}`}
            meta={
              <>
                <span>{document.visibilityDraft}</span>
                <span>{document.linkedRecords.length} links</span>
              </>
            }
          />
        ))}
      </div>

      <PageActionBar>
        <button
          className="button"
          type="button"
          disabled={!ready}
          onClick={() => commit('staged')}
        >
          Stage Packet Review
        </button>
        <button
          className="button button-secondary"
          type="button"
          disabled={!ready}
          onClick={() => commit('saved-for-later')}
        >
          Save Turnover Note
        </button>
      </PageActionBar>
    </Card>
  )
}

export default function CloseoutActionWorkspace({
  actionId,
  selectedItem,
  view,
  onCommitDraft,
}: {
  actionId: CloseoutActionId
  selectedItem: CloseoutWorkspaceItem | null
  view: CloseoutWorkspaceView
  onCommitDraft?: (draft: CloseoutActionDraft) => void
}) {
  const primaryItem = selectedItem ?? view.items[0] ?? null
  const primaryProject = view.projectSnapshots[0]

  if (actionId === 'stage-closeout') {
    return <StageCloseoutWorkflow primaryItem={primaryItem} primaryProject={primaryProject} view={view} />
  }

  if (actionId === 'log-warranty-issue') {
    return <WarrantyIssueWorkflow primaryItem={primaryItem} view={view} />
  }

  return (
    <CloseoutSimpleFormSurface
      actionId={actionId}
      primaryItem={primaryItem}
      view={view}
      onCommitDraft={onCommitDraft}
    />
  )
}

/* ------------------------------------------------------------------ */
/*  Stage Closeout — multi-step workflow                               */
/* ------------------------------------------------------------------ */

function StageCloseoutWorkflow({
  primaryItem,
  primaryProject,
  view,
}: {
  primaryItem: CloseoutWorkspaceItem | null
  primaryProject: CloseoutWorkspaceView['projectSnapshots'][number] | undefined
  view: CloseoutWorkspaceView
}) {
  const [step, setStep] = useState<StageCloseoutStep>('checklist')

  const turnoverChecklist = [
    { key: 'as-built', label: 'As-Built Drawings', required: true },
    { key: 'warranty', label: 'Warranty Letters', required: true },
    { key: 'manuals', label: 'O&M Manuals', required: true },
    { key: 'lien-waiver', label: 'Lien Waivers', required: true },
    { key: 'final-photos', label: 'Final Photos', required: true },
    { key: 'inspection', label: 'Final Inspection Sign-Off', required: true },
    { key: 'certificate', label: 'Certificate of Completion', required: true },
    { key: 'attic-stock', label: 'Attic Stock Log', required: false },
    { key: 'training', label: 'Training Records', required: false },
    { key: 'commissioning', label: 'Commissioning Records', required: false },
  ]

  const docKeys = new Set(
    (primaryItem?.linkedDocuments ?? []).map(
      (d) => d.bucketKey?.toLowerCase().replace(/\s+/g, '-') ?? d.category?.toLowerCase().replace(/\s+/g, '-') ?? 'other',
    ),
  )
  const receivedRequired = turnoverChecklist.filter((c) => c.required && docKeys.has(c.key)).length
  const totalRequired = turnoverChecklist.filter((c) => c.required).length

  const billingBlockers: string[] = []
  if (primaryItem && !primaryItem.finalInvoiceReady) billingBlockers.push('Final invoice not ready')
  if (primaryItem?.signoffPending) billingBlockers.push('Owner signoff pending')
  if (primaryItem?.punchOpen) billingBlockers.push(`${primaryItem.linkedPunchItems.filter((p) => p.status !== 'Closed').length} open punch items`)
  if (primaryItem?.inspectionPending) billingBlockers.push('Final inspection not cleared')

  const stepLabels: Array<{ id: StageCloseoutStep; label: string }> = [
    { id: 'checklist', label: '1. Document Checklist' },
    { id: 'billing', label: '2. Billing & Signoff' },
    { id: 'review', label: '3. Final Review' },
    { id: 'staged', label: '4. Staged' },
  ]

  if (step === 'staged') {
    return (
      <Card className="closeout-action-workspace" title="Closeout Package Staged" subtitle={`${primaryItem?.closeout.projectName ?? 'Project'} closeout draft is ready.`}>
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <div className="closeout-field"><span>Status</span><strong>Draft staged</strong></div>
            <div className="closeout-field"><span>Documents</span><strong>{receivedRequired}/{totalRequired} required received</strong></div>
            <div className="closeout-field"><span>Billing blockers</span><strong>{billingBlockers.length === 0 ? 'None' : billingBlockers.length}</strong></div>
            <div className="closeout-field"><span>Certificate ready</span><strong>{billingBlockers.length === 0 && receivedRequired === totalRequired ? 'Yes' : 'Watch'}</strong></div>
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone="success" title="Closeout draft is staged" detail="The package is ready for final review, owner signoff request, or direct handoff." />
          </aside>
        </div>
        <PageActionBar>
          <button className="button button-secondary" onClick={() => setStep('checklist')} type="button">Back to Checklist</button>
        </PageActionBar>
      </Card>
    )
  }

  return (
    <Card className="closeout-action-workspace" title="Stage Closeout Package" subtitle={`${primaryItem?.closeout.projectName ?? primaryProject?.projectName ?? 'Project'} · Step ${stepLabels.findIndex((s) => s.id === step) + 1} of 4`}>
      <div className="closeout-step-nav" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
        {stepLabels.map((s) => (
          <button key={s.id} className={s.id === step ? 'button' : 'button button-secondary'} onClick={() => s.id !== 'staged' ? setStep(s.id) : undefined} type="button" style={{ fontSize: 'var(--text-sm)' }}>
            {s.label}
          </button>
        ))}
      </div>

      {step === 'checklist' ? (
        <div className="closeout-action-layout">
          <div className="stack">
            <div className="closeout-metric-grid" style={{ marginBottom: 'var(--space-3)' }}>
              <div><span className="project-micro-label">Required</span><strong>{totalRequired}</strong></div>
              <div><span className="project-micro-label">Received</span><strong style={receivedRequired < totalRequired ? { color: 'var(--color-warning)' } : { color: 'var(--color-success)' }}>{receivedRequired}</strong></div>
              <div><span className="project-micro-label">Missing</span><strong style={totalRequired - receivedRequired > 0 ? { color: 'var(--color-danger)' } : undefined}>{totalRequired - receivedRequired}</strong></div>
              <div><span className="project-micro-label">Total on file</span><strong>{primaryItem?.linkedDocuments.length ?? 0}</strong></div>
            </div>
            {turnoverChecklist.map((cat) => {
              const received = docKeys.has(cat.key)
              return (
                <PageDataRow
                  key={cat.key}
                  eyebrow={cat.required ? 'Required' : 'Optional'}
                  title={<div className="row-title"><strong>{cat.label}</strong><PageTag tone={received ? 'success' : cat.required ? 'danger' : 'neutral'}>{received ? 'Received' : 'Missing'}</PageTag></div>}
                  detail={received ? 'Document on file' : cat.required ? 'Must be collected before turnover' : 'Collect if applicable'}
                />
              )
            })}
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone={receivedRequired === totalRequired ? 'success' : 'warning'} title={receivedRequired === totalRequired ? 'All required documents received' : `${totalRequired - receivedRequired} required documents still missing`} detail="Collect missing turnover documents before proceeding to billing review." />
          </aside>
        </div>
      ) : step === 'billing' ? (
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <label className="closeout-field">
              <span>Project</span>
              <input defaultValue={primaryItem?.closeout.projectName ?? ''} readOnly />
            </label>
            <label className="closeout-field">
              <span>Client</span>
              <input defaultValue={primaryItem?.closeout.clientName ?? ''} readOnly />
            </label>
            <label className="closeout-field">
              <span>Final invoice</span>
              <input defaultValue={primaryItem?.closeout.snapshot.finalInvoice ?? ''} readOnly />
            </label>
            <label className="closeout-field">
              <span>Completion</span>
              <input defaultValue={primaryItem ? `${primaryItem.percentComplete}%` : ''} readOnly />
            </label>
            <label className="closeout-field closeout-field-span-two">
              <span>Signoff / billing note</span>
              <textarea className="closeout-textarea" defaultValue={billingBlockers.length ? `Blockers: ${billingBlockers.join(', ')}` : 'Billing and signoff are clear. Ready for final review.'} />
            </label>
          </div>
          <aside className="closeout-action-side">
            {billingBlockers.length ? (
              <>
                <PageInlineState tone="warning" title={`${billingBlockers.length} billing/signoff blocker${billingBlockers.length === 1 ? '' : 's'}`} detail="Resolve before moving to final review." />
                {billingBlockers.map((b) => (
                  <div className="closeout-side-note" key={b}><p>{b}</p></div>
                ))}
              </>
            ) : (
              <PageInlineState tone="success" title="Billing and signoff are clear" detail="No blockers remain for final review." />
            )}
          </aside>
        </div>
      ) : (
        <div className="closeout-action-layout">
          <div className="stack">
            <div className="closeout-metric-grid">
              <div><span className="project-micro-label">Documents</span><strong>{receivedRequired}/{totalRequired}</strong></div>
              <div><span className="project-micro-label">Billing blockers</span><strong>{billingBlockers.length}</strong></div>
              <div><span className="project-micro-label">Warranty issues</span><strong>{primaryItem?.openWarrantyIssues ?? 0}</strong></div>
              <div><span className="project-micro-label">Punch open</span><strong>{primaryItem?.linkedPunchItems.filter((p) => p.status !== 'Closed').length ?? 0}</strong></div>
            </div>
            <PageInlineState
              tone={billingBlockers.length === 0 && receivedRequired === totalRequired ? 'success' : 'warning'}
              title={billingBlockers.length === 0 && receivedRequired === totalRequired ? 'Package is ready to stage' : 'Package has unresolved items'}
              detail="Review the summary above, then stage or hold the closeout draft."
            />
            {primaryItem?.checklist.slice(0, 6).map((entry) => (
              <PageDataRow
                key={entry.id}
                eyebrow={entry.status}
                title={<div className="row-title"><strong>{entry.label}</strong><PageTag tone={entry.status === 'ready' ? 'success' : entry.status === 'blocked' ? 'danger' : 'warning'}>{entry.status}</PageTag></div>}
                detail={entry.detail}
              />
            ))}
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone="info" title="Final review" detail="Confirm all documents, billing, and signoff are clear before staging." />
          </aside>
        </div>
      )}

      <PageActionBar>
        {step !== 'checklist' ? (
          <button className="button button-secondary" onClick={() => setStep(step === 'review' ? 'billing' : 'checklist')} type="button">Back</button>
        ) : null}
        {step === 'review' ? (
          <button className="button" onClick={() => setStep('staged')} type="button">Stage Closeout Draft</button>
        ) : (
          <button className="button" onClick={() => setStep(step === 'checklist' ? 'billing' : 'review')} type="button">Continue</button>
        )}
        <button className="button button-secondary" type="button">Hold In Turnover Lane</button>
      </PageActionBar>
    </Card>
  )
}

/* ------------------------------------------------------------------ */
/*  Warranty Issue — multi-step capture workflow                       */
/* ------------------------------------------------------------------ */

function WarrantyIssueWorkflow({
  primaryItem,
  view,
}: {
  primaryItem: CloseoutWorkspaceItem | null
  view: CloseoutWorkspaceView
}) {
  const [stage, setStage] = useState<WarrantyLogStage>('capture')
  const [severity, setSeverity] = useState<string>(primaryItem?.warrantyIssueViews[0]?.issue.severity ?? 'medium')

  const severityOptions = [
    { id: 'high', label: 'High', detail: 'Functional failure or safety concern — schedule callback within 48 hours', tone: 'danger' as const },
    { id: 'medium', label: 'Medium', detail: 'Cosmetic or minor functional — schedule within 2 weeks', tone: 'warning' as const },
    { id: 'low', label: 'Low', detail: 'Minor cosmetic — batch with next scheduled visit', tone: 'neutral' as const },
  ]

  const stageLabels: Array<{ id: WarrantyLogStage; label: string }> = [
    { id: 'capture', label: '1. Capture' },
    { id: 'classify', label: '2. Classify' },
    { id: 'assign', label: '3. Assign' },
    { id: 'staged', label: '4. Staged' },
  ]

  if (stage === 'staged') {
    return (
      <Card className="closeout-action-workspace" title="Warranty Issue Staged" subtitle="Issue captured and ready for callback scheduling.">
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <div className="closeout-field"><span>Severity</span><strong>{severity}</strong></div>
            <div className="closeout-field"><span>Project</span><strong>{primaryItem?.closeout.projectName ?? 'N/A'}</strong></div>
            <div className="closeout-field"><span>Status</span><strong>Staged for follow-up</strong></div>
            <div className="closeout-field"><span>Open issues</span><strong>{(primaryItem?.openWarrantyIssues ?? 0) + 1}</strong></div>
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone="success" title="Warranty issue is staged" detail="Schedule the callback, notify the responsible sub, or attach supporting photos and documentation." />
          </aside>
        </div>
        <PageActionBar>
          <button className="button button-secondary" onClick={() => setStage('capture')} type="button">Log Another Issue</button>
        </PageActionBar>
      </Card>
    )
  }

  return (
    <Card className="closeout-action-workspace" title="Log Warranty Issue" subtitle={`Step ${stageLabels.findIndex((s) => s.id === stage) + 1} of 4 · ${primaryItem?.closeout.projectName ?? 'Select a package'}`}>
      <div className="closeout-step-nav" style={{ display: 'flex', gap: 'var(--space-2)', marginBottom: 'var(--space-3)' }}>
        {stageLabels.map((s) => (
          <button key={s.id} className={s.id === stage ? 'button' : 'button button-secondary'} onClick={() => s.id !== 'staged' ? setStage(s.id) : undefined} type="button" style={{ fontSize: 'var(--text-sm)' }}>
            {s.label}
          </button>
        ))}
      </div>

      {stage === 'capture' ? (
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <label className="closeout-field">
              <span>Project</span>
              <input defaultValue={primaryItem?.closeout.projectName ?? ''} />
            </label>
            <label className="closeout-field">
              <span>Item / system affected</span>
              <input defaultValue={primaryItem?.warrantyIssueViews[0]?.issue.itemCovered ?? ''} placeholder="e.g., HVAC unit, kitchen cabinets, roof flashing" />
            </label>
            <label className="closeout-field">
              <span>Location</span>
              <input placeholder="e.g., Unit 3B kitchen, Building A roof" />
            </label>
            <label className="closeout-field">
              <span>Reported by</span>
              <input defaultValue={primaryItem?.closeout.clientName ?? ''} placeholder="Owner, tenant, or inspector name" />
            </label>
            <label className="closeout-field closeout-field-span-two">
              <span>Issue description</span>
              <textarea className="closeout-textarea" defaultValue={primaryItem?.warrantyIssueViews[0]?.issue.note ?? ''} placeholder="Describe what failed, when it was noticed, and any photos or documentation available." />
            </label>
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone="info" title="Capture the issue first" detail="Get the basic facts — what failed, where, and who reported it. Classification and assignment come next." />
            <div className="closeout-side-note">
              <strong>Current watch</strong>
              <p>{view.summary.openWarrantyIssues} open warranty issue{view.summary.openWarrantyIssues === 1 ? '' : 's'} across all visible packages.</p>
            </div>
          </aside>
        </div>
      ) : stage === 'classify' ? (
        <div className="closeout-action-layout">
          <div className="stack">
            {severityOptions.map((opt) => (
              <PageDataRow
                key={opt.id}
                active={severity === opt.id}
                onClick={() => setSeverity(opt.id)}
                title={<div className="row-title"><strong>{opt.label}</strong><Badge tone={opt.tone}>{opt.id}</Badge></div>}
                detail={opt.detail}
              />
            ))}
            <label className="closeout-field" style={{ marginTop: 'var(--space-3)' }}>
              <span>Warranty period status</span>
              <input defaultValue="Within standard 1-year warranty" />
            </label>
            <label className="closeout-field">
              <span>Target resolution date</span>
              <input type="date" defaultValue={primaryItem?.warrantyIssueViews[0]?.issue.targetResolutionDate ?? ''} />
            </label>
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone="warning" title="Set severity to drive callback priority" detail={`Selected: ${severity}. ${severity === 'high' ? 'Schedule within 48 hours.' : severity === 'medium' ? 'Schedule within 2 weeks.' : 'Batch with next visit.'}`} />
          </aside>
        </div>
      ) : (
        <div className="closeout-action-layout">
          <div className="closeout-form-grid">
            <label className="closeout-field">
              <span>Responsible subcontractor</span>
              <input defaultValue={primaryItem?.warrantyIssueViews[0]?.issue.owner ?? ''} placeholder="Sub name or trade" />
            </label>
            <label className="closeout-field">
              <span>Sub contact</span>
              <input placeholder="Phone or email for callback scheduling" />
            </label>
            <label className="closeout-field">
              <span>Callback window</span>
              <input placeholder="e.g., Weekdays 8am-4pm, tenant available Tuesdays" />
            </label>
            <label className="closeout-field">
              <span>Internal owner</span>
              <input placeholder="PM or superintendent responsible for follow-up" />
            </label>
            <label className="closeout-field closeout-field-span-two">
              <span>Assignment notes</span>
              <textarea className="closeout-textarea" placeholder="Special access instructions, related open punch items, or coordination notes." />
            </label>
          </div>
          <aside className="closeout-action-side">
            <PageInlineState tone="info" title="Assign ownership for follow-through" detail="A warranty issue without a clear owner and callback window will age and escalate." />
            {primaryItem?.warrantyIssueViews.length ? (
              <div className="closeout-side-note">
                <strong>Existing issues on this package</strong>
                <p>{primaryItem.warrantyIssueViews.length} issue{primaryItem.warrantyIssueViews.length === 1 ? '' : 's'} already logged, {primaryItem.warrantyIssueViews.filter((iv) => iv.overdue).length} overdue.</p>
              </div>
            ) : null}
          </aside>
        </div>
      )}

      <PageActionBar>
        {stage !== 'capture' ? (
          <button className="button button-secondary" onClick={() => setStage(stage === 'assign' ? 'classify' : 'capture')} type="button">Back</button>
        ) : null}
        {stage === 'assign' ? (
          <button className="button" onClick={() => setStage('staged')} type="button">Stage Warranty Issue</button>
        ) : (
          <button className="button" onClick={() => setStage(stage === 'capture' ? 'classify' : 'assign')} type="button">Continue</button>
        )}
        <button className="button button-secondary" type="button">Save Callback Note</button>
      </PageActionBar>
    </Card>
  )
}
