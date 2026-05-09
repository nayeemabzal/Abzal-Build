import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import { useToast } from '../../lib/toast/ToastContext'
import type { VendorWorkspaceItem, VendorWorkspaceView } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'

export type VendorActionId =
  | 'onboard-partner'
  | 'schedule-trade'
  | 'request-compliance'
  | 'stage-agreement'
  | 'review-payment'

export type VendorDraftStatus = 'staged' | 'saved-for-later'

type VendorFormActionId = 'onboard-partner' | 'schedule-trade' | 'stage-agreement'

export interface VendorActionDraft {
  actionId: VendorFormActionId
  values: Record<string, string>
  status: VendorDraftStatus
  capturedAt: string
}

function getDocumentTone(status: string) {
  if (status === 'missing') return 'danger' as const
  if (status === 'expiring-soon') return 'warning' as const
  return 'success' as const
}

function buildInitialValues(
  actionId: VendorFormActionId,
  priorityPartner: VendorWorkspaceItem | null,
  nextAssignment: ReturnType<typeof getNextAssignment>,
  complianceDoc: ReturnType<typeof getComplianceDoc>,
): Record<string, string> {
  switch (actionId) {
    case 'onboard-partner':
      return {
        company: priorityPartner?.vendor.company ?? '',
        partnerKind: priorityPartner?.vendor.vendorKind ?? 'subcontractor',
        trade: priorityPartner?.vendor.trade ?? '',
        coordinationOwner: priorityPartner?.vendor.coordinationOwner ?? 'Elena Price',
        onboardingNote:
          priorityPartner?.vendor.lastActivityDetail ??
          'Local-only onboarding draft with partner kind, trade coverage, compliance posture, and coordination owner.',
      }
    case 'schedule-trade':
      return {
        partner: priorityPartner?.vendor.company ?? '',
        project:
          nextAssignment?.projectName ?? priorityPartner?.linkedProjects[0]?.name ?? '',
        phase: nextAssignment?.phase ?? '',
        window: nextAssignment?.window ?? '8:00 AM - 12:00 PM',
        coordinationNote:
          nextAssignment?.nextAction ??
          'Local-only schedule draft tied to future vendor assignment and field coordination tables.',
      }
    case 'stage-agreement':
      return {
        partner: priorityPartner?.vendor.company ?? '',
        agreementStatus: priorityPartner?.vendor.agreementStatus ?? 'watch',
        projectScope: priorityPartner?.linkedProjects[0]?.name ?? '',
        updatedOn: priorityPartner?.vendor.agreementUpdatedOn ?? '2026-03-22',
        scopeNote:
          complianceDoc?.note ??
          'Local-only agreement draft aligned to future partner agreement and vendor-document tables.',
      }
  }
}

function getNextAssignment(partner: VendorWorkspaceItem | null) {
  return partner?.assignments.find((assignment) => assignment.status !== 'complete') ?? null
}

function getComplianceDoc(partner: VendorWorkspaceItem | null) {
  return (
    partner?.documents.find(
      (document) => document.status === 'missing' || document.status === 'expiring-soon',
    ) ?? partner?.documents[0] ?? null
  )
}

function isFormReady(actionId: VendorFormActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'onboard-partner':
      return Boolean(values.company?.trim() && values.onboardingNote?.trim())
    case 'schedule-trade':
      return Boolean(values.partner?.trim() && values.coordinationNote?.trim())
    case 'stage-agreement':
      return Boolean(values.partner?.trim() && values.scopeNote?.trim())
  }
}

function describeDraft(actionId: VendorFormActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'onboard-partner':
      return `Partner intake for “${values.company || 'partner'}” captured locally.`
    case 'schedule-trade':
      return `Trade schedule for “${values.partner || 'partner'}” captured locally.`
    case 'stage-agreement':
      return `Agreement draft for “${values.partner || 'partner'}” captured locally.`
  }
}

interface CommitButtonsProps {
  ready: boolean
  onCommit: (status: VendorDraftStatus) => void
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

interface VendorFormSurfaceProps {
  actionId: VendorFormActionId
  priorityPartner: VendorWorkspaceItem | null
  nextAssignment: ReturnType<typeof getNextAssignment>
  complianceDoc: ReturnType<typeof getComplianceDoc>
  onCommitDraft?: (draft: VendorActionDraft) => void
}

function VendorFormSurface({
  actionId,
  priorityPartner,
  nextAssignment,
  complianceDoc,
  onCommitDraft,
}: VendorFormSurfaceProps) {
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, priorityPartner, nextAssignment, complianceDoc),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, priorityPartner, nextAssignment, complianceDoc))
  }, [actionId, priorityPartner, nextAssignment, complianceDoc])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: VendorDraftStatus) => {
    if (!ready) return
    const draft: VendorActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const successState = null

  if (actionId === 'onboard-partner') {
    return (
      <Card
        className="vendors-action-workspace"
        title="Onboard Partner Draft"
        subtitle="Vendor and subcontractor intake."
      >
        <div className="vendors-action-layout">
          <div className="vendors-form-grid">
            <label className="finance-field">
              <span>Company</span>
              <input value={values.company ?? ''} onChange={updateValue('company')} />
            </label>
            <label className="finance-field">
              <span>Partner kind</span>
              <input value={values.partnerKind ?? ''} onChange={updateValue('partnerKind')} />
            </label>
            <label className="finance-field">
              <span>Trade</span>
              <input value={values.trade ?? ''} onChange={updateValue('trade')} />
            </label>
            <label className="finance-field">
              <span>Coordination owner</span>
              <input
                value={values.coordinationOwner ?? ''}
                onChange={updateValue('coordinationOwner')}
              />
            </label>
            <label className="finance-field finance-field-span-two">
              <span>Onboarding note</span>
              <textarea
                className="finance-textarea"
                value={values.onboardingNote ?? ''}
                onChange={updateValue('onboardingNote')}
              />
            </label>
          </div>

          <aside className="vendors-action-side">
            <PageInlineState
              tone="info"
              title="Partner intake stays local-only for now"
              detail="Vendor, assignment, and compliance intake ready."
            />
            {successState}
            <div className="vendors-side-note">
              <strong>Why this matters</strong>
              <p>
                Build-specific partner onboarding should eventually drop into the same
                provider boundary as projects, finance, and compliance records instead of
                becoming a one-off page workflow.
              </p>
            </div>
          </aside>
        </div>

        <CommitButtons
          ready={ready}
          onCommit={commit}
          primaryLabel="Stage Partner Intake"
          secondaryLabel="Save Onboarding Note"
        />
      </Card>
    )
  }

  if (actionId === 'schedule-trade') {
    return (
      <Card
        className="vendors-action-workspace"
        title="Schedule Trade Visit"
        subtitle="Field-ready coordination form for vendor and subcontractor site work."
      >
        <div className="vendors-action-layout">
          <div className="vendors-form-grid">
            <label className="finance-field">
              <span>Partner</span>
              <input value={values.partner ?? ''} onChange={updateValue('partner')} />
            </label>
            <label className="finance-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="finance-field">
              <span>Phase</span>
              <input value={values.phase ?? ''} onChange={updateValue('phase')} />
            </label>
            <label className="finance-field">
              <span>Window</span>
              <input value={values.window ?? ''} onChange={updateValue('window')} />
            </label>
            <label className="finance-field finance-field-span-two">
              <span>Coordination note</span>
              <textarea
                className="finance-textarea"
                value={values.coordinationNote ?? ''}
                onChange={updateValue('coordinationNote')}
              />
            </label>
          </div>

          <aside className="vendors-action-side">
            <PageInlineState
              tone={nextAssignment?.status === 'needs-confirmation' ? 'warning' : 'success'}
              title={nextAssignment ? 'Next active assignment is staged' : 'No active assignment is staged'}
              detail={
                nextAssignment
                  ? `${nextAssignment.projectName} · ${nextAssignment.phase} · ${formatCompactDate(nextAssignment.scheduledDate)}`
                  : 'Scheduling drafts will appear here once local partner assignments are expanded.'
              }
            />
            {successState}
            <div className="vendors-side-note">
              <strong>Current signal</strong>
              <p>{nextAssignment?.note ?? 'No field coordination note is staged for the selected partner yet.'}</p>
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

  // stage-agreement
  return (
    <Card
      className="vendors-action-workspace"
      title="Stage Agreement Draft"
      subtitle="Agreement and scope framing."
    >
      <div className="vendors-action-layout">
        <div className="vendors-form-grid">
          <label className="finance-field">
            <span>Partner</span>
            <input value={values.partner ?? ''} onChange={updateValue('partner')} />
          </label>
          <label className="finance-field">
            <span>Agreement status</span>
            <input
              value={values.agreementStatus ?? ''}
              onChange={updateValue('agreementStatus')}
            />
          </label>
          <label className="finance-field">
            <span>Project scope</span>
            <input value={values.projectScope ?? ''} onChange={updateValue('projectScope')} />
          </label>
          <label className="finance-field">
            <span>Updated on</span>
            <input value={values.updatedOn ?? ''} onChange={updateValue('updatedOn')} />
          </label>
          <label className="finance-field finance-field-span-two">
            <span>Scope / agreement note</span>
            <textarea
              className="finance-textarea"
              value={values.scopeNote ?? ''}
              onChange={updateValue('scopeNote')}
            />
          </label>
        </div>

        <aside className="vendors-action-side">
          <PageInlineState
            tone={priorityPartner?.vendor.agreementStatus === 'signed' ? 'success' : 'warning'}
            title={priorityPartner ? `${priorityPartner.vendor.company} agreement posture` : 'No partner selected'}
            detail={
              priorityPartner
                ? `${priorityPartner.vendor.agreementStatus} · ${priorityPartner.vendor.uploadedAgreements}`
                : 'Choose a partner from the vendor workspace to stage agreement context.'
            }
          />
          {successState}
          <div className="vendors-side-note">
            <strong>Linked project count</strong>
            <p>
              {priorityPartner
                ? `${priorityPartner.linkedProjects.length} linked project${priorityPartner.linkedProjects.length === 1 ? '' : 's'} already reference this partner.`
                : 'No linked project context is currently selected.'}
            </p>
          </div>
        </aside>
      </div>

      <CommitButtons
        ready={ready}
        onCommit={commit}
        primaryLabel="Stage Agreement Draft"
        secondaryLabel="Save Scope Note"
      />
    </Card>
  )
}

export default function VendorActionWorkspace({
  actionId,
  view,
  selectedPartner,
  onCommitDraft,
}: {
  actionId: VendorActionId
  view: VendorWorkspaceView
  selectedPartner: VendorWorkspaceItem | null
  onCommitDraft?: (draft: VendorActionDraft) => void
}) {
  const priorityPartner = selectedPartner ?? view.partners[0] ?? null
  const nextAssignment = getNextAssignment(priorityPartner)
  const complianceDoc = getComplianceDoc(priorityPartner)

  if (
    actionId === 'onboard-partner' ||
    actionId === 'schedule-trade' ||
    actionId === 'stage-agreement'
  ) {
    return (
      <VendorFormSurface
        actionId={actionId}
        priorityPartner={priorityPartner}
        nextAssignment={nextAssignment}
        complianceDoc={complianceDoc}
        onCommitDraft={onCommitDraft}
      />
    )
  }

  if (actionId === 'request-compliance') {
    return (
      <Card
        className="vendors-action-workspace"
        title="Request Compliance Packet"
        subtitle="Compliance and partner readiness."
      >
        <div className="vendors-action-layout">
          <div className="stack">
            {priorityPartner?.documents.length ? (
              priorityPartner.documents.map((document) => (
                <PageDataRow
                  key={document.id}
                  title={
                    <div className="row-title">
                      <strong>{document.label}</strong>
                      <PageTag tone={getDocumentTone(document.status)}>{document.status}</PageTag>
                    </div>
                  }
                  detail={`${document.category} · ${document.visibilityDraft}`}
                  meta={
                    <>
                      <span>{document.linkedProjectName ?? 'Workspace packet'}</span>
                      <span>{document.expiresOn ? `Expires ${formatCompactDate(document.expiresOn)}` : 'No expiry staged'}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="warning"
                title="No compliance docs are staged"
                detail="Compliance rows appear when expanded."
              />
            )}
          </div>

          <aside className="vendors-action-side">
            <PageInlineState
              tone={complianceDoc?.status === 'missing' ? 'danger' : 'warning'}
              title={complianceDoc ? complianceDoc.label : 'No compliance packet staged'}
              detail={
                complianceDoc
                  ? complianceDoc.note
                  : 'Use this lane to stage COI, license, waiver, and agreement follow-up in a future backend-backed partner workflow.'
              }
            />
            <div className="vendors-side-note">
              <strong>Packet posture</strong>
              <p>
                {priorityPartner?.vendor.packetReady
                  ? 'The selected partner already has a packet-ready local document set.'
                  : 'The selected partner still needs a fuller local packet before the next active assignment.'}
              </p>
            </div>
          </aside>
        </div>
      </Card>
    )
  }

  // review-payment
  return (
    <Card
      className="vendors-action-workspace"
      title="Review Payment Watch"
      subtitle="Balance, payout, and packet readiness."
    >
      <div className="vendors-action-layout">
        <div className="stack">
          {view.partners.length ? (
            view.partners
              .filter((item) => item.vendor.currentBalance > 0 || item.vendor.paymentWatchStatus !== 'clear')
              .slice(0, 5)
              .map((item) => (
                <PageDataRow
                  key={item.vendor.id}
                  title={
                    <div className="row-title">
                      <strong>{item.vendor.company}</strong>
                      <PageTag
                        tone={
                          item.vendor.paymentWatchStatus === 'hold'
                            ? 'danger'
                            : item.vendor.paymentWatchStatus === 'watch'
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {item.vendor.paymentWatchStatus}
                      </PageTag>
                    </div>
                  }
                  detail={`${item.vendor.paymentStatus} · ${item.vendor.trade}`}
                  meta={
                    <>
                      <span>{formatCurrency(item.vendor.currentBalance)} open</span>
                      <span>{item.vendor.coordinationOwner}</span>
                      <span>{item.vendor.lastActivityDetail}</span>
                    </>
                  }
                  side={
                    <PageTag tone={item.vendor.packetReady ? 'success' : 'warning'}>
                      {item.vendor.packetReady ? 'packet ready' : 'packet pending'}
                    </PageTag>
                  }
                />
              ))
          ) : (
            <PageInlineState
              tone="info"
              title="No payment-watch partners are visible"
              detail="Payout rows appear with open balances."
            />
          )}
        </div>

        <aside className="vendors-action-side">
          <PageInlineState
            tone={priorityPartner?.vendor.paymentWatchStatus === 'hold' ? 'danger' : 'warning'}
            title={priorityPartner ? `${priorityPartner.vendor.company} payout posture` : 'No partner selected'}
            detail={
              priorityPartner
                ? `${formatCurrency(priorityPartner.vendor.currentBalance)} open · ${priorityPartner.vendor.paymentStatus}`
                : 'Choose a partner from the directory to inspect local payout posture.'
            }
          />
          <div className="vendors-side-note">
            <strong>Finance handoff</strong>
            <p>
              Payment watch stays construction-scoped here: deposits, progress billing,
              retainage, waivers, and packet readiness rather than a generic AP ledger.
            </p>
          </div>
        </aside>
      </div>
    </Card>
  )
}
