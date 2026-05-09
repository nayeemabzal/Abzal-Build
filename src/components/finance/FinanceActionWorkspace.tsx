import React, { useEffect, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { FinanceOverviewView } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'
import { getFollowUpTone } from '../../utils/toneMappers'
import { useToast } from '../../lib/toast/ToastContext'

export type FinanceActionId =
  | 'collections-watch'
  | 'stage-invoice'
  | 'log-expense'
  | 'record-payment'
  | 'prepare-report'

export type FinanceDraftStatus = 'staged' | 'saved-for-later'

export interface FinanceActionDraft {
  actionId: Exclude<FinanceActionId, 'collections-watch' | 'prepare-report'>
  values: Record<string, string>
  status: FinanceDraftStatus
  capturedAt: string
}

function getCollectionTone(
  agingLabel: 'Current' | 'Due Soon' | 'Overdue',
) {
  if (agingLabel === 'Overdue') return 'danger' as const
  if (agingLabel === 'Due Soon') return 'warning' as const
  return 'info' as const
}

type FormActionId = FinanceActionDraft['actionId']

function buildInitialValues(
  actionId: FormActionId,
  view: FinanceOverviewView,
): Record<string, string> {
  const priorityProject = view.projectSnapshots[0]
  const latestExpense = view.expenses[0]
  const latestInvoice = view.invoices[0]
  const latestPayment = view.payments[0]

  switch (actionId) {
    case 'stage-invoice':
      return {
        project: priorityProject?.projectName ?? '',
        source: latestInvoice?.source ?? 'progress',
        amount: String(latestInvoice?.amount ?? priorityProject?.openBalance ?? ''),
        dueDate: latestInvoice?.dueDate ?? '2026-03-31',
        note:
          latestInvoice?.note ??
          'Draft owner billing packet with job-cost backup, approved scope, and print-ready summary.',
      }
    case 'log-expense':
      return {
        project: latestExpense?.projectName ?? '',
        costType: latestExpense?.costType ?? 'labor',
        payee: latestExpense?.vendorOrPayee ?? '',
        amount: String(latestExpense?.amount ?? ''),
        note:
          latestExpense?.note ??
          'Local-only expense draft with future job-cost, vendor-bill, and print-ready metadata.',
      }
    case 'record-payment':
      return {
        project: latestPayment?.projectName ?? latestInvoice?.projectName ?? '',
        method: latestPayment?.method ?? 'ACH',
        amount: String(
          latestPayment?.amount ?? (latestInvoice ? latestInvoice.paidAmount : ''),
        ),
        reference: latestPayment?.reference ?? 'LOCAL-DRAFT',
        note:
          latestPayment?.note ??
          'Local receipt note for finance follow-up and future deposit reconciliation.',
      }
  }
}

function isFormReady(actionId: FormActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'stage-invoice':
      return Boolean(values.project?.trim() && values.amount?.trim())
    case 'log-expense':
      return Boolean(values.project?.trim() && values.amount?.trim())
    case 'record-payment':
      return Boolean(values.project?.trim() && values.amount?.trim())
  }
}

function describeDraft(actionId: FormActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'stage-invoice':
      return `Invoice draft for “${values.project || 'project'}” captured locally.`
    case 'log-expense':
      return `Expense draft for “${values.project || 'project'}” captured locally.`
    case 'record-payment':
      return `Payment note for “${values.project || 'project'}” captured locally.`
  }
}

interface FinanceFormSurfaceProps {
  actionId: FormActionId
  view: FinanceOverviewView
  onCommitDraft?: (draft: FinanceActionDraft) => void
}

function FinanceFormSurface({ actionId, view, onCommitDraft }: FinanceFormSurfaceProps) {
  const toast = useToast()
  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, view),
  )

  useEffect(() => {
    setValues(buildInitialValues(actionId, view))
  }, [actionId, view])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: FinanceDraftStatus) => {
    if (!ready) return
    const draft: FinanceActionDraft = {
      actionId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const latestExpense = view.expenses[0]
  const latestInvoice = view.invoices[0]
  const latestPayment = view.payments[0]
  const primaryCollection = view.collectionLane[0]

  if (actionId === 'stage-invoice') {
    return (
      <Card
        className="finance-action-workspace"
        title="Stage Invoice Draft"
        subtitle="Invoice form and repository shape."
      >
        <div className="finance-action-layout">
          <div className="finance-form-grid">
            <label className="finance-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="finance-field">
              <span>Invoice source</span>
              <input value={values.source ?? ''} onChange={updateValue('source')} />
            </label>
            <label className="finance-field">
              <span>Amount</span>
              <input value={values.amount ?? ''} onChange={updateValue('amount')} />
            </label>
            <label className="finance-field">
              <span>Due date</span>
              <input value={values.dueDate ?? ''} onChange={updateValue('dueDate')} />
            </label>
            <label className="finance-field finance-field-span-two">
              <span>Billing note</span>
              <textarea
                className="finance-textarea"
                value={values.note ?? ''}
                onChange={updateValue('note')}
              />
            </label>
          </div>

          <aside className="finance-action-side">
            <PageInlineState
              tone="info"
              title="Draft-only invoice staging"
              detail="Fields align to future invoice table."
            />
            <div className="finance-side-note">
              <strong>Print readiness</strong>
              <p>
                {latestInvoice?.printReady
                  ? 'The current draft has print-ready backup attached in the local model.'
                  : 'The current draft still needs print-ready backup before release.'}
              </p>
            </div>
            <div className="finance-side-note">
              <strong>Linked follow-up posture</strong>
              <p>
                {primaryCollection?.followUp
                  ? primaryCollection.followUp.note
                  : 'No follow-up note is linked to the primary invoice draft yet.'}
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
            Stage Local Draft
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={!ready}
            onClick={() => commit('saved-for-later')}
          >
            Save For Later
          </button>
        </PageActionBar>
      </Card>
    )
  }

  if (actionId === 'log-expense') {
    return (
      <Card
        className="finance-action-workspace"
        title="Log Expense Draft"
        subtitle="Expense capture and labor costs."
      >
        <div className="finance-action-layout">
          <div className="finance-form-grid">
            <label className="finance-field">
              <span>Project</span>
              <input value={values.project ?? ''} onChange={updateValue('project')} />
            </label>
            <label className="finance-field">
              <span>Cost type</span>
              <input value={values.costType ?? ''} onChange={updateValue('costType')} />
            </label>
            <label className="finance-field">
              <span>Payee</span>
              <input value={values.payee ?? ''} onChange={updateValue('payee')} />
            </label>
            <label className="finance-field">
              <span>Amount</span>
              <input value={values.amount ?? ''} onChange={updateValue('amount')} />
            </label>
            <label className="finance-field finance-field-span-two">
              <span>Expense note</span>
              <textarea
                className="finance-textarea"
                value={values.note ?? ''}
                onChange={updateValue('note')}
              />
            </label>
          </div>

          <aside className="finance-action-side">
            <PageInlineState
              tone="warning"
              title="Expense capture stays construction-scoped"
              detail="Labor, materials, subs, and permits."
            />
            <div className="finance-side-note">
              <strong>Recent draft</strong>
              <p>
                {latestExpense
                  ? `${latestExpense.vendorOrPayee} · ${formatCurrency(latestExpense.amount)} · ${formatCompactDate(latestExpense.incurredDate)}`
                  : 'No recent expense draft is currently staged.'}
              </p>
            </div>
            <div className="finance-side-note">
              <strong>Budget watch</strong>
              <p>
                Job-cost variance now flows through the finance service, so this draft can
                later map directly to budget-watch reporting without changing the page layout.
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
            Stage Local Draft
          </button>
          <button
            className="button button-secondary"
            type="button"
            disabled={!ready}
            onClick={() => commit('saved-for-later')}
          >
            Save For Later
          </button>
        </PageActionBar>
      </Card>
    )
  }

  // record-payment
  return (
    <Card
      className="finance-action-workspace"
      title="Record Payment Note"
      subtitle="Receipt capture and payments."
    >
      <div className="finance-action-layout">
        <div className="finance-form-grid">
          <label className="finance-field">
            <span>Project</span>
            <input value={values.project ?? ''} onChange={updateValue('project')} />
          </label>
          <label className="finance-field">
            <span>Method</span>
            <input value={values.method ?? ''} onChange={updateValue('method')} />
          </label>
          <label className="finance-field">
            <span>Amount</span>
            <input value={values.amount ?? ''} onChange={updateValue('amount')} />
          </label>
          <label className="finance-field">
            <span>Reference</span>
            <input value={values.reference ?? ''} onChange={updateValue('reference')} />
          </label>
          <label className="finance-field finance-field-span-two">
            <span>Deposit note</span>
            <textarea
              className="finance-textarea"
              value={values.note ?? ''}
              onChange={updateValue('note')}
            />
          </label>
        </div>

        <aside className="finance-action-side">
          <PageInlineState
            tone="success"
            title="Payment records are ready for future repository mapping"
            detail="Payment method and status aligned."
          />
          <div className="finance-side-note">
            <strong>Latest payment</strong>
            <p>
              {latestPayment
                ? `${formatCurrency(latestPayment.amount)} via ${latestPayment.method} on ${formatCompactDate(latestPayment.receivedDate)}`
                : 'No payment record is currently staged.'}
            </p>
          </div>
          <div className="finance-side-note">
            <strong>Collections impact</strong>
            <p>
              Recording a payment note should collapse the overdue lane later without
              rewriting this workspace when a real backend exists.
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
          Stage Local Draft
        </button>
        <button
          className="button button-secondary"
          type="button"
          disabled={!ready}
          onClick={() => commit('saved-for-later')}
        >
          Save For Later
        </button>
      </PageActionBar>
    </Card>
  )
}

export default function FinanceActionWorkspace({
  actionId,
  view,
  onCommitDraft,
}: {
  actionId: FinanceActionId
  view: FinanceOverviewView
  onCommitDraft?: (draft: FinanceActionDraft) => void
}) {
  const primaryCollection = view.collectionLane[0]

  if (actionId === 'collections-watch') {
    return (
      <Card
        className="finance-action-workspace"
        title="Collections Watch"
        subtitle="Invoice collections and follow-up."
      >
        <div className="finance-action-layout">
          <div className="stack">
            {view.collectionLane.length ? (
              view.collectionLane.slice(0, 4).map((item) => (
                <PageDataRow
                  key={item.invoice.id}
                  eyebrow={item.invoice.projectName}
                  title={
                    <div className="row-title">
                      <strong>{item.invoice.title}</strong>
                      <PageTag tone={getCollectionTone(item.agingLabel)}>
                        {item.agingLabel}
                      </PageTag>
                      {item.followUp ? (
                        <PageTag tone={getFollowUpTone(item.followUp.status)}>
                          {item.followUp.status}
                        </PageTag>
                      ) : null}
                    </div>
                  }
                  detail={`${item.invoice.invoiceNumber} · ${item.invoice.clientName}`}
                  meta={
                    <>
                      <span>Due {formatCompactDate(item.invoice.dueDate)}</span>
                      <span>{formatCurrency(item.remainingBalance)} open</span>
                      <span>
                        {item.followUp
                          ? `${item.followUp.followUpOwner} · ${item.followUp.channel}`
                          : 'No follow-up owner staged'}
                      </span>
                    </>
                  }
                  side={
                    <div className="stack">
                      <PageTag tone={item.followUp?.packetReady ? 'success' : 'warning'}>
                        {item.followUp?.packetReady ? 'packet ready' : 'packet pending'}
                      </PageTag>
                      <span>
                        {item.followUp
                          ? `Next ${formatCompactDate(item.followUp.nextActionDate)}`
                          : 'No next action'}
                      </span>
                    </div>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="success"
                title="Collections lane is currently calm"
                detail="Open invoices appear in watch."
              />
            )}
          </div>

          <aside className="finance-action-side">
            <PageInlineState
              tone={view.collectionSummary.overdueInvoices > 0 ? 'warning' : 'success'}
              title={
                view.collectionSummary.overdueInvoices > 0
                  ? 'Overdue billing still needs follow-up'
                  : 'No overdue billing pressure right now'
              }
              detail={`${view.collectionSummary.followUpDue} follow-up actions are due this week and ${view.collectionSummary.escalatedAccounts} account${view.collectionSummary.escalatedAccounts === 1 ? '' : 's'} are already escalated.`}
            />
            <div className="finance-side-note">
              <strong>Next move</strong>
              <p>
                Use this lane to decide who needs a billing call, who needs a packet
                re-send, and which overdue accounts should escalate to owner/admin review.
              </p>
            </div>
            {primaryCollection?.followUp ? (
              <div className="finance-side-note">
                <strong>Top follow-up</strong>
                <p>{primaryCollection.followUp.note}</p>
              </div>
            ) : null}
          </aside>
        </div>
      </Card>
    )
  }

  if (
    actionId === 'stage-invoice' ||
    actionId === 'log-expense' ||
    actionId === 'record-payment'
  ) {
    return <FinanceFormSurface actionId={actionId} view={view} onCommitDraft={onCommitDraft} />
  }

  return <ReportGenerationWorkflow view={view} />
}

/* ── Report generation workflow ── */

const reportTypes = [
  { id: 'job-cost', label: 'Job Cost Summary', detail: 'Budget vs actual by category across selected projects.' },
  { id: 'collections', label: 'Collections Report', detail: 'Open invoices, aging, and follow-up status.' },
  { id: 'budget-vs-actual', label: 'Budget vs Actual', detail: 'Line-by-line budget comparison with variance flags.' },
  { id: 'executive-summary', label: 'Executive Summary', detail: 'High-level financials, profit posture, and next moves.' },
  { id: 'owner-billing', label: 'Owner Billing Pack', detail: 'Client-facing billing backup with draw schedule and lien waivers.' },
] as const

type ReportTypeId = (typeof reportTypes)[number]['id']
type ReportGenStage = 'select' | 'scope' | 'preview' | 'generated'

function ReportGenerationWorkflow({ view }: { view: FinanceOverviewView }) {
  const [stage, setStage] = useState<ReportGenStage>('select')
  const [selectedType, setSelectedType] = useState<ReportTypeId | null>(null)
  const [selectedProjects, setSelectedProjects] = useState<Set<string>>(new Set())
  const [dateRange, setDateRange] = useState({ start: '2026-01-01', end: '2026-04-19' })

  const selectedTypeInfo = reportTypes.find((rt) => rt.id === selectedType) ?? null
  const scopeProjectList = view.projectSnapshots.slice(0, 12)

  function toggleProject(id: string) {
    setSelectedProjects((prev) => {
      const next = new Set(prev)
      if (next.has(id)) next.delete(id)
      else next.add(id)
      return next
    })
  }

  function selectAllProjects() {
    setSelectedProjects(new Set(scopeProjectList.map((p) => p.projectId)))
  }

  if (stage === 'select') {
    return (
      <Card className="finance-action-workspace" title="Generate Report" subtitle="Choose a report type to begin.">
        <div className="finance-action-layout">
          <div className="stack">
            {reportTypes.map((rt) => (
              <PageDataRow
                key={rt.id}
                active={selectedType === rt.id}
                onClick={() => setSelectedType(rt.id)}
                title={
                  <div className="row-title">
                    <strong>{rt.label}</strong>
                    {selectedType === rt.id ? <PageTag tone="success">selected</PageTag> : null}
                  </div>
                }
                detail={rt.detail}
              />
            ))}
            <PageActionBar compact>
              <button
                className="button"
                type="button"
                disabled={!selectedType}
                onClick={() => {
                  selectAllProjects()
                  setStage('scope')
                }}
              >
                Next: Select Projects
              </button>
            </PageActionBar>
          </div>
          <aside className="finance-action-side">
            <PageInlineState
              tone="info"
              title="Mock report generation"
              detail="This workflow demonstrates report type selection, project scoping, date range, and preview. No files are generated in local mode."
            />
            <div className="finance-side-note">
              <strong>{view.reportSummary.reportPacks} report packs staged</strong>
              <p>{view.reportSummary.printReady} print ready · {view.reportSummary.exportReady} export ready · {view.reportSummary.blockedExports} blocked</p>
            </div>
          </aside>
        </div>
      </Card>
    )
  }

  if (stage === 'scope') {
    return (
      <Card className="finance-action-workspace" title={`${selectedTypeInfo?.label ?? 'Report'} — Scope`} subtitle="Choose projects and date range.">
        <div className="finance-action-layout">
          <div className="stack">
            <div className="finance-form-grid">
              <label className="finance-field">
                <span>Start date</span>
                <input type="date" value={dateRange.start} onChange={(e) => setDateRange((prev) => ({ ...prev, start: e.target.value }))} />
              </label>
              <label className="finance-field">
                <span>End date</span>
                <input type="date" value={dateRange.end} onChange={(e) => setDateRange((prev) => ({ ...prev, end: e.target.value }))} />
              </label>
            </div>
            <div className="button-row">
              <button className="button button-secondary" type="button" onClick={selectAllProjects}>Select All</button>
              <button className="button button-secondary" type="button" onClick={() => setSelectedProjects(new Set())}>Clear</button>
            </div>
            <div className="workspace-card-list">
              {scopeProjectList.map((project) => (
                <PageDataRow
                  key={project.projectId}
                  active={selectedProjects.has(project.projectId)}
                  onClick={() => toggleProject(project.projectId)}
                  title={
                    <div className="row-title">
                      <strong>{project.projectName}</strong>
                      {selectedProjects.has(project.projectId) ? <PageTag tone="success">included</PageTag> : <PageTag tone="neutral">excluded</PageTag>}
                    </div>
                  }
                  detail={`${project.clientName} · ${formatCurrency(project.openBalance)} open`}
                />
              ))}
            </div>
            <PageActionBar compact>
              <button className="button button-secondary" type="button" onClick={() => setStage('select')}>Back</button>
              <button className="button" type="button" disabled={selectedProjects.size === 0} onClick={() => setStage('preview')}>
                Preview Report ({selectedProjects.size} projects)
              </button>
            </PageActionBar>
          </div>
          <aside className="finance-action-side">
            <PageInlineState
              tone={selectedProjects.size > 0 ? 'success' : 'warning'}
              title={`${selectedProjects.size} project${selectedProjects.size === 1 ? '' : 's'} in scope`}
              detail={`Date range: ${dateRange.start} to ${dateRange.end}`}
            />
          </aside>
        </div>
      </Card>
    )
  }

  if (stage === 'preview') {
    const scopedProjects = view.projectSnapshots.filter((p) => selectedProjects.has(p.projectId))
    const totalRevenue = scopedProjects.reduce((s, p) => s + (p.contractValue ?? 0), 0)
    const totalOpen = scopedProjects.reduce((s, p) => s + (p.openBalance ?? 0), 0)

    return (
      <Card className="finance-action-workspace" title={`${selectedTypeInfo?.label ?? 'Report'} — Preview`} subtitle={`${selectedProjects.size} projects · ${dateRange.start} to ${dateRange.end}`}>
        <div className="finance-action-layout">
          <div className="stack">
            <div className="module-metric-grid">
              <div>
                <span className="helper-text">Report type</span>
                <strong>{selectedTypeInfo?.label}</strong>
              </div>
              <div>
                <span className="helper-text">Project scope</span>
                <strong>{selectedProjects.size}</strong>
              </div>
              <div>
                <span className="helper-text">Revenue in scope</span>
                <strong>{formatCurrency(totalRevenue)}</strong>
              </div>
              <div>
                <span className="helper-text">Open balance</span>
                <strong>{formatCurrency(totalOpen)}</strong>
              </div>
            </div>
            <div className="workspace-card-list">
              {scopedProjects.slice(0, 6).map((project) => (
                <PageDataRow
                  key={project.projectId}
                  title={<strong>{project.projectName}</strong>}
                  detail={`${project.clientName} · ${project.currentPhase}`}
                  side={<strong>{formatCurrency(project.openBalance)}</strong>}
                />
              ))}
            </div>
            <PageInlineState
              tone="info"
              title={selectedTypeInfo?.detail ?? ''}
              detail="This is a preview of what the report would contain. In production, clicking Generate would produce a downloadable PDF or Excel pack."
            />
            <PageActionBar compact>
              <button className="button button-secondary" type="button" onClick={() => setStage('scope')}>Back</button>
              <button className="button" type="button" onClick={() => setStage('generated')}>
                Generate Report
              </button>
            </PageActionBar>
          </div>
          <aside className="finance-action-side">
            <div className="finance-side-note">
              <strong>Output format</strong>
              <p>
                {selectedType === 'executive-summary' ? 'PDF summary with KPI highlights and trend charts.' :
                 selectedType === 'job-cost' ? 'Excel workbook with per-project cost breakdown tabs.' :
                 selectedType === 'collections' ? 'PDF aging schedule with follow-up status and notes.' :
                 selectedType === 'budget-vs-actual' ? 'Excel workbook with variance analysis per category.' :
                 'PDF billing pack with draw schedule and lien waiver attachments.'}
              </p>
            </div>
            <div className="finance-side-note">
              <strong>Distribution</strong>
              <p>Report will be staged locally. Future backend integration enables email delivery and scheduled generation.</p>
            </div>
          </aside>
        </div>
      </Card>
    )
  }

  // stage === 'generated'
  return (
    <Card className="finance-action-workspace" title={`${selectedTypeInfo?.label ?? 'Report'} — Generated`} subtitle="Mock report complete.">
      <div className="finance-action-layout">
        <div className="stack">
          <PageInlineState
            tone="success"
            title="Report generated successfully"
            detail={`${selectedTypeInfo?.label} for ${selectedProjects.size} projects covering ${dateRange.start} to ${dateRange.end} has been staged in the local model.`}
          />
          <div className="module-metric-grid">
            <div>
              <span className="helper-text">Status</span>
              <strong>Complete</strong>
            </div>
            <div>
              <span className="helper-text">Format</span>
              <strong>{selectedType === 'job-cost' || selectedType === 'budget-vs-actual' ? 'Excel' : 'PDF'}</strong>
            </div>
            <div>
              <span className="helper-text">Projects</span>
              <strong>{selectedProjects.size}</strong>
            </div>
            <div>
              <span className="helper-text">Generated</span>
              <strong>{new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}</strong>
            </div>
          </div>
          <PageInlineState
            tone="warning"
            title="Local mock only"
            detail="No file was created. In production, this would produce a downloadable report with the selected data and format."
          />
          <PageActionBar compact>
            <button className="button" type="button" onClick={() => { setStage('select'); setSelectedType(null); setSelectedProjects(new Set()); }}>
              Generate Another
            </button>
            <button className="button button-secondary" type="button" onClick={() => setStage('preview')}>
              Back to Preview
            </button>
          </PageActionBar>
        </div>
        <aside className="finance-action-side">
          <div className="finance-side-note">
            <strong>Recent report history</strong>
            <p>
              {view.reportHistory[0]
                ? `${view.reportHistory[0].title} · ${view.reportHistory[0].mode} · ${formatCompactDate(view.reportHistory[0].date)}`
                : 'No report history entries are staged yet.'}
            </p>
          </div>
          <div className="finance-side-note">
            <strong>Next steps</strong>
            <p>Future backend integration will add scheduled generation, email delivery, and audit-trail retention for each report run.</p>
          </div>
        </aside>
      </div>
    </Card>
  )
}
