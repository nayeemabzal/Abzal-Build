import React, {
  Suspense,
  lazy,
  useDeferredValue,
  useEffect,
  useMemo,
  useState,
} from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import type { FinanceActionId } from '../components/finance/FinanceActionWorkspace'
import {
  ProjectsActivePane,
  ProjectsCommandHeader,
  ProjectsContextRail,
  ProjectsModeRail,
  ProjectsPanelSection,
  ProjectsStatusStrip,
  ProjectsWorkspaceShell,
  type ProjectsStatusItem,
} from '../components/projects/ProjectsWorkspaceLayout'
import {
  PageDataRow,
  PageInlineState,
  PageShell,
  PageStatePanel,
  PageTag,
} from '../components/page/PageKit'
import type { BuildInvoiceRecord } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate, formatCurrency } from '../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'
import { getInvoiceStatusTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  isVoidedInvoice,
  isCommittedInvoice,
  canDeleteInvoice,
  canVoidInvoice,
  getActiveBillingTotal,
  getActiveOpenBalance,
} from '../utils/invoiceState'

const FinanceActionWorkspace = lazy(
  () => import('../components/finance/FinanceActionWorkspace'),
)

const invoiceStatusFilters = [
  { id: 'all', label: 'All Invoices' },
  { id: 'draft', label: 'Drafts' },
  { id: 'open', label: 'Open' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'paid', label: 'Paid' },
  { id: 'voided', label: 'Voided' },
  { id: 'print-ready', label: 'Print Ready' },
] as const

type InvoiceStatusFilter = (typeof invoiceStatusFilters)[number]['id']

function getInvoiceOpenAmount(invoice: BuildInvoiceRecord) {
  return Math.max(invoice.amount - invoice.paidAmount, 0)
}

function getInvoiceSourceLabel(source: BuildInvoiceRecord['source']) {
  if (source === 'change-order') return 'Change order'
  if (source === 'allowance') return 'Allowance'
  if (source === 'closeout') return 'Closeout'
  return 'Progress'
}

function matchesInvoiceFilter(invoice: BuildInvoiceRecord, filter: InvoiceStatusFilter) {
  const openAmount = getInvoiceOpenAmount(invoice)

  if (filter === 'draft') return invoice.status === 'draft'
  if (filter === 'open') return openAmount > 0 && invoice.status !== 'draft' && invoice.status !== 'paid' && !isVoidedInvoice(invoice)
  if (filter === 'overdue') return invoice.status === 'overdue'
  if (filter === 'paid') return (invoice.status === 'paid' || openAmount === 0) && !isVoidedInvoice(invoice)
  if (filter === 'voided') return isVoidedInvoice(invoice)
  if (filter === 'print-ready') return invoice.printReady && !isVoidedInvoice(invoice)
  return true
}

type InvoiceLedgerGroup = {
  key: 'active' | 'paid' | 'draft' | 'voided'
  label: string
  meta: string
  invoices: BuildInvoiceRecord[]
}

function buildInvoiceLedgerGroups(invoices: BuildInvoiceRecord[]): InvoiceLedgerGroup[] {
  const groups: InvoiceLedgerGroup[] = []

  const active = invoices.filter(
    (inv) =>
      !isVoidedInvoice(inv) &&
      inv.status !== 'draft' &&
      inv.status !== 'paid' &&
      getInvoiceOpenAmount(inv) > 0.009,
  )
  const paid = invoices.filter(
    (inv) => !isVoidedInvoice(inv) && (inv.status === 'paid' || getInvoiceOpenAmount(inv) <= 0.009) && inv.status !== 'draft',
  )
  const drafts = invoices.filter((inv) => inv.status === 'draft')
  const voided = invoices.filter(isVoidedInvoice)

  if (active.length) {
    groups.push({
      key: 'active',
      label: 'Active',
      meta: `${active.length} open invoice${active.length === 1 ? '' : 's'} awaiting payment`,
      invoices: active,
    })
  }
  if (paid.length) {
    groups.push({
      key: 'paid',
      label: 'Paid',
      meta: `${paid.length} cleared invoice${paid.length === 1 ? '' : 's'}`,
      invoices: paid,
    })
  }
  if (drafts.length) {
    groups.push({
      key: 'draft',
      label: 'Drafts',
      meta: `${drafts.length} invoice${drafts.length === 1 ? '' : 's'} still in draft`,
      invoices: drafts,
    })
  }
  if (voided.length) {
    groups.push({
      key: 'voided',
      label: 'Voided',
      meta: `${voided.length} voided — excluded from active billing`,
      invoices: voided,
    })
  }

  return groups
}

export default function Invoices() {
  const { active: fieldModeActive } = useBuildFieldMode()
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<InvoiceStatusFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<FinanceActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const [ledgerFilter, setLedgerFilter] = useState<'all' | 'active' | 'paid' | 'draft' | 'voided'>('all')

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.finance.getFinanceOverview({
        search: deferredQuery.trim() || undefined,
        projectId: scopedProjectId,
      }),
    [deferredQuery, scopedProjectId],
  )

  const filteredInvoices = useMemo(() => {
    if (!value) return []

    const term = deferredQuery.trim().toLowerCase()
    return value.invoices.filter((invoice) => {
      if (!matchesInvoiceFilter(invoice, statusFilter)) return false
      if (!term) return true

      return [
        invoice.projectName,
        invoice.clientName,
        invoice.invoiceNumber,
        invoice.title,
        invoice.note,
        invoice.status,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [deferredQuery, statusFilter, value])

  useEffect(() => {
    if (!filteredInvoices.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !filteredInvoices.some((invoice) => invoice.id === selectedId)) {
      setSelectedId(filteredInvoices[0].id)
    }
  }, [filteredInvoices, selectedId])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading invoices" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Invoice data is not available in the current provider mode"
          detail={
            error ??
            'The finance service could not return a local invoice center. Keep Build in mock mode until a dedicated backend exists.'
          }
          actions={
            <div className="projects-inline-actions">
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const selectedInvoice =
    filteredInvoices.find((invoice) => invoice.id === selectedId) ?? filteredInvoices[0] ?? null
  const selectedCollection =
    value.collectionLane.find((entry) => entry.invoice.id === selectedInvoice?.id) ?? null
  const selectedProject =
    value.projectDrilldowns.find((project) => project.projectId === selectedInvoice?.projectId) ??
    null
  const selectedPayments = value.payments.filter((payment) => payment.invoiceId === selectedInvoice?.id)
  const scopedProjectName =
    selectedProject?.projectName ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId)?.projectName ??
    null
  const noResults =
    !loading &&
    Boolean(deferredQuery.trim() || statusFilter !== 'all') &&
    filteredInvoices.length === 0
  const emptyState =
    !loading && !deferredQuery.trim() && statusFilter === 'all' && value.invoices.length === 0
  const visibleOpenBalance = getActiveOpenBalance(filteredInvoices)
  const ledgerGroups = useMemo(() => buildInvoiceLedgerGroups(filteredInvoices), [filteredInvoices])
  const visibleLedgerGroups = useMemo(() => {
    if (ledgerFilter === 'all') return ledgerGroups
    return ledgerGroups.filter((group) => group.key === ledgerFilter)
  }, [ledgerGroups, ledgerFilter])
  const selectedCanDelete = selectedInvoice ? canDeleteInvoice(selectedInvoice) : false
  const selectedCanVoid = selectedInvoice ? canVoidInvoice(selectedInvoice) : false
  const selectedIsVoided = selectedInvoice ? isVoidedInvoice(selectedInvoice) : false
  const selectedIsCommitted = selectedInvoice ? isCommittedInvoice(selectedInvoice) : false
  const financeRoute = getProjectScopedModulePath('/finance', scopedProjectId)
  const selectedProjectWorkspaceRoute = selectedInvoice
    ? getProjectDetailPath(selectedInvoice.projectId, 'Budget')
    : undefined
  const selectedProjectFinanceRoute = selectedInvoice
    ? getProjectScopedModulePath('/finance', selectedInvoice.projectId)
    : financeRoute
  const invoiceProjects = value.projectDrilldowns.filter(
    (project) =>
      project.invoiceCount > 0 ||
      project.pendingInvoiceValue > 0 ||
      project.overdueReceivables > 0,
  )
  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'visible',
      label: 'Visible',
      value: String(filteredInvoices.length),
      detail: 'visible rows',
      tone: filteredInvoices.length ? 'info' : 'neutral',
    },
    {
      id: 'open',
      label: 'Open Balance',
      value: formatCurrency(visibleOpenBalance),
      detail: 'awaiting payment',
      tone: visibleOpenBalance > 0 ? 'warning' : 'success',
    },
    {
      id: 'drafts',
      label: 'Drafts',
      value: String(filteredInvoices.filter((invoice) => invoice.status === 'draft').length),
      detail: 'staged',
      tone:
        filteredInvoices.filter((invoice) => invoice.status === 'draft').length > 0
          ? 'warning'
          : 'success',
    },
    {
      id: 'overdue',
      label: 'Overdue',
      value: String(filteredInvoices.filter((invoice) => invoice.status === 'overdue').length),
      detail: 'overdue',
      tone:
        filteredInvoices.filter((invoice) => invoice.status === 'overdue').length > 0
          ? 'danger'
          : 'success',
    },
    {
      id: 'voided',
      label: 'Voided',
      value: String(filteredInvoices.filter(isVoidedInvoice).length),
      detail: 'voided',
      tone:
        filteredInvoices.filter(isVoidedInvoice).length > 0
          ? 'danger'
          : 'neutral',
    },
    {
      id: 'print-ready',
      label: 'Print Ready',
      value: String(filteredInvoices.filter((invoice) => invoice.printReady && !isVoidedInvoice(invoice)).length),
      detail: 'packet ready',
      tone:
        filteredInvoices.filter((invoice) => invoice.printReady && !isVoidedInvoice(invoice)).length > 0
          ? 'success'
          : 'neutral',
    },
    {
      id: 'payments',
      label: 'Payments',
      value: formatCurrency(
        filteredInvoices.filter((invoice) => !isVoidedInvoice(invoice)).reduce((total, invoice) => total + invoice.paidAmount, 0),
      ),
      detail: 'applied',
      tone: 'success',
    },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Invoice Center"
          subtitle={
            fieldModeActive
              ? 'View billing status and open balances from the field.'
              : scopedProjectId && scopedProjectName
                ? `${scopedProjectName} scoped — billing, open balances, and payment follow-through.`
                : 'Invoice-first billing for progress draws, change-order billing, and closeout invoices.'
          }
          meta={
            <>
              <PageTag tone={fieldModeActive ? 'info' : 'neutral'}>{fieldModeActive ? 'field mode' : getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => setActiveAction('stage-invoice')}
              >
                Generate Invoice
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('record-payment')}
              >
                Record Payment
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('collections-watch')}
              >
                Collections Watch
              </button>
              <Link className="button button-secondary" to={financeRoute}>
                Open Finance
              </Link>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection
              title="Status"
              subtitle="Filter by status."
            >
              <div className="projects-mode-list">
                {invoiceStatusFilters.map((filter) => (
                  <button
                    key={filter.id}
                    className={`projects-mode-button${statusFilter === filter.id ? ' active' : ''}`}
                    type="button"
                    onClick={() => setStatusFilter(filter.id)}
                  >
                    {filter.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Quick Actions"
              subtitle="Billing moves."
            >
              <div className="projects-mode-list">
                <button
                  className="projects-mode-button active"
                  type="button"
                  onClick={() => setActiveAction('stage-invoice')}
                >
                  New Invoice
                </button>
                <button
                  className="projects-mode-button"
                  type="button"
                  onClick={() => setActiveAction('record-payment')}
                >
                  Apply Payment
                </button>
                <button
                  className="projects-mode-button"
                  type="button"
                  onClick={() => setActiveAction('collections-watch')}
                >
                  Collections Watch
                </button>
                <Link className="projects-mode-button" to={financeRoute}>
                  Finance Workspace
                </Link>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Selected Handoff"
              subtitle="Project and document access."
            >
              {selectedInvoice ? (
                <div className="projects-mode-list">
                  {selectedProjectWorkspaceRoute ? (
                    <Link className="projects-mode-button active" to={selectedProjectWorkspaceRoute}>
                      Project Billing
                    </Link>
                  ) : null}
                  <Link className="projects-mode-button" to={selectedProjectFinanceRoute}>
                    Finance Lane
                  </Link>
                  <Link
                    className="projects-mode-button"
                    to={getProjectScopedModulePath('/documents', selectedInvoice.projectId)}
                  >
                    Billing Docs
                  </Link>
                </div>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select an invoice row to restore project and packet follow-through.</p>
                </div>
              )}
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Financials"
            title={scopedProjectId ? 'Project Invoice Queue' : 'Billing Queue'}
            subtitle="Draft, collections, payments, packet readiness."
            actions={
              <div className="button-row">
                {selectedProjectWorkspaceRoute ? (
                  <Link className="button button-secondary" to={selectedProjectWorkspaceRoute}>
                    Back To Project
                  </Link>
                ) : null}
                {scopedProjectId ? (
                  <Link className="button button-secondary" to="/invoices">
                    All Projects
                  </Link>
                ) : null}
                <button className="button button-secondary" type="button" onClick={refresh}>
                  Refresh
                </button>
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search invoices</span>
                <input
                  aria-label="Search invoices"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search job, client, invoice number, title, source, or note"
                  type="search"
                />
              </label>
            </div>

            {activeAction ? (
              <ProjectsPanelSection
                title="Invoice Action"
                subtitle="Billing editor."
                actions={
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setActiveAction(null)}
                  >
                    Close Action
                  </button>
                }
              >
                <Suspense
                  fallback={
                    <PageInlineState
                      tone="info"
                      title="Loading invoice workspace"
                      detail="Loading editor."
                    />
                  }
                >
                  <FinanceActionWorkspace actionId={activeAction} view={value} />
                </Suspense>
              </ProjectsPanelSection>
            ) : null}

            {noResults || emptyState ? (
              <ProjectsPanelSection
                title={emptyState ? 'No invoices staged yet' : 'No invoices match the current filters'}
                subtitle={
                  emptyState
                    ? 'Progress draws, change-order billing, and closeout invoices will appear here once the local finance layer stages more billing movement.'
                    : 'Adjust the search or status filters to bring the billing queue back into view.'
                }
              >
                <PageStatePanel
                  kind="empty"
                  eyebrow={emptyState ? 'Empty State' : 'No Results'}
                  title={
                    emptyState
                      ? 'Invoice center is ready but waiting on local records'
                      : 'The current billing filters returned no rows'
                  }
                  detail={
                    emptyState
                      ? 'This workspace is ready for future provider swaps, but there are no local invoice rows in the visible scope yet.'
                      : 'Reset the search term or widen the status filter to restore the invoice workspace.'
                  }
                />
              </ProjectsPanelSection>
            ) : (
              <>
                {/* Invoice Status Guide */}
                <div className="invoice-status-guide">
                  <span className="invoice-status-guide-label">Invoice Status Guide</span>
                  <div className="invoice-status-guide-grid">
                    <div className="invoice-status-guide-card" data-tone="neutral">
                      <strong>Draft</strong>
                      <p>Working invoices — editable or safely deletable before commitment.</p>
                    </div>
                    <div className="invoice-status-guide-card" data-tone="warning">
                      <strong>Voided</strong>
                      <p>Corrections stay in history but no longer count toward active billing.</p>
                    </div>
                    <div className="invoice-status-guide-card" data-tone="success">
                      <strong>Committed</strong>
                      <p>Sent and paid invoices are permanent billing trail — cannot be deleted.</p>
                    </div>
                  </div>
                </div>

                {/* Selected Invoice Detail with Void/Delete */}
                {selectedInvoice ? (
                  <ProjectsPanelSection
                    title="Selected Invoice"
                    subtitle={`${selectedInvoice.invoiceNumber} · ${selectedInvoice.title}`}
                    actions={
                      <div className="button-row">
                        {selectedCanDelete ? (
                          <button className="button button-danger" type="button" title="Only draft invoices that have never been sent can be deleted">
                            Delete Draft
                          </button>
                        ) : null}
                        {selectedCanVoid ? (
                          <button className="button button-warning" type="button" title="Void this invoice — it stays in history but won't count toward billing">
                            Void Invoice
                          </button>
                        ) : null}
                        {selectedIsVoided ? (
                          <PageTag tone="danger">Voided</PageTag>
                        ) : null}
                        {selectedIsCommitted && !selectedIsVoided ? (
                          <PageTag tone="success">Committed</PageTag>
                        ) : null}
                        <Link
                          className="button button-secondary"
                          to={`/projects/${selectedInvoice.projectId}/report?preset=billing_summary`}
                        >
                          Client Report
                        </Link>
                      </div>
                    }
                  >
                    <div className="invoice-detail-strip">
                      <div className="invoice-detail-stat">
                        <span>Amount</span>
                        <strong>{formatCurrency(selectedInvoice.amount)}</strong>
                      </div>
                      <div className="invoice-detail-stat">
                        <span>Paid</span>
                        <strong>{formatCurrency(selectedInvoice.paidAmount)}</strong>
                      </div>
                      <div className="invoice-detail-stat">
                        <span>Open</span>
                        <strong>{formatCurrency(getInvoiceOpenAmount(selectedInvoice))}</strong>
                      </div>
                      <div className="invoice-detail-stat">
                        <span>Status</span>
                        <Badge tone={getInvoiceStatusTone(selectedInvoice.status)}>{selectedInvoice.status}</Badge>
                      </div>
                      <div className="invoice-detail-stat">
                        <span>Source</span>
                        <span>{getInvoiceSourceLabel(selectedInvoice.source)}</span>
                      </div>
                      <div className="invoice-detail-stat">
                        <span>Issued</span>
                        <span>{formatCompactDate(selectedInvoice.issueDate)}</span>
                      </div>
                      <div className="invoice-detail-stat">
                        <span>Due</span>
                        <span>{formatCompactDate(selectedInvoice.dueDate)}</span>
                      </div>
                    </div>
                    {selectedInvoice.note ? (
                      <p className="invoice-detail-note">{selectedInvoice.note}</p>
                    ) : null}
                  </ProjectsPanelSection>
                ) : null}

                {/* Invoice Ledger — grouped by lifecycle */}
                <ProjectsPanelSection
                  title="Invoice Ledger"
                  subtitle={`${filteredInvoices.length} invoice${filteredInvoices.length === 1 ? '' : 's'} — active, paid, draft, and voided records separated for easier billing cleanup.`}
                  actions={
                    <div className="button-row">
                      <button
                        className={`button button-sm${ledgerFilter === 'all' ? '' : ' button-secondary'}`}
                        type="button"
                        onClick={() => setLedgerFilter('all')}
                      >
                        All
                      </button>
                      {ledgerGroups.map((group) => (
                        <button
                          key={group.key}
                          className={`button button-sm${ledgerFilter === group.key ? '' : ' button-secondary'}`}
                          type="button"
                          onClick={() => setLedgerFilter(group.key)}
                        >
                          {group.label} {group.invoices.length}
                        </button>
                      ))}
                    </div>
                  }
                >
                  <div className="invoice-ledger-groups">
                    {visibleLedgerGroups.map((group) => (
                      <div key={group.key} className="invoice-ledger-group">
                        <div className="invoice-ledger-group-header">
                          <div>
                            <span className="invoice-ledger-group-label">{group.label}</span>
                            <span className="invoice-ledger-group-meta">{group.meta}</span>
                          </div>
                          <Badge tone={group.key === 'voided' ? 'danger' : group.key === 'draft' ? 'warning' : group.key === 'paid' ? 'success' : 'info'}>
                            {group.invoices.length} invoice{group.invoices.length === 1 ? '' : 's'}
                          </Badge>
                        </div>
                        <div className="workspace-card-list">
                          {group.invoices.map((invoice) => {
                            const relatedFollowUp =
                              value.collectionLane.find((entry) => entry.invoice.id === invoice.id) ?? null
                            const openAmount = getInvoiceOpenAmount(invoice)

                            return (
                              <PageDataRow
                                key={invoice.id}
                                eyebrow={invoice.projectName}
                                active={selectedInvoice?.id === invoice.id}
                                onClick={() => setSelectedId(invoice.id)}
                                title={
                                  <div className="row-title">
                                    <strong>{invoice.title}</strong>
                                    <Badge tone={getInvoiceStatusTone(invoice.status)}>
                                      {invoice.status}
                                    </Badge>
                                    {!isVoidedInvoice(invoice) && invoice.printReady ? (
                                      <PageTag tone="success">print ready</PageTag>
                                    ) : null}
                                    {isVoidedInvoice(invoice) ? (
                                      <PageTag tone="danger">voided</PageTag>
                                    ) : null}
                                  </div>
                                }
                                detail={`${invoice.invoiceNumber} · ${invoice.clientName}`}
                                meta={
                                  <>
                                    <span>Issued {formatCompactDate(invoice.issueDate)}</span>
                                    <span>Due {formatCompactDate(invoice.dueDate)}</span>
                                    <span>{getInvoiceSourceLabel(invoice.source)}</span>
                                    {relatedFollowUp?.followUp ? <span>{relatedFollowUp.followUp.status}</span> : null}
                                  </>
                                }
                                side={
                                  <div className="stack finance-project-side">
                                    <strong>{isVoidedInvoice(invoice) ? '—' : formatCurrency(openAmount)}</strong>
                                    <span>{isVoidedInvoice(invoice) ? 'voided' : openAmount > 0 ? 'open' : 'cleared'}</span>
                                  </div>
                                }
                              />
                            )
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Project Billing Watch"
                  subtitle="Keep invoice activity grouped by job so billing follow-through still routes back into the project-centered workbench."
                >
                  <div className="workspace-card-list">
                    {invoiceProjects.length ? (
                      invoiceProjects.map((project) => (
                        <PageDataRow
                          key={project.projectId}
                          to={getProjectScopedModulePath('/invoices', project.projectId)}
                          active={scopedProjectId === project.projectId}
                          eyebrow={project.projectTypeDetail}
                          title={
                            <div className="row-title">
                              <strong>{project.projectName}</strong>
                              <Badge
                                tone={
                                  project.overdueReceivables > 0
                                    ? 'danger'
                                    : project.pendingInvoiceValue > 0
                                      ? 'warning'
                                      : 'success'
                                }
                              >
                                {project.invoiceStatus}
                              </Badge>
                              <PageTag tone="info">{project.financialMode}</PageTag>
                            </div>
                          }
                          detail={`${project.clientName} · ${project.currentPhase}`}
                          meta={
                            <>
                              <span>{project.invoiceCount} invoices</span>
                              <span>{formatCurrency(project.pendingInvoiceValue)} pending</span>
                              <span>{formatCurrency(project.overdueReceivables)} overdue</span>
                            </>
                          }
                          side={
                            <div className="stack finance-project-side">
                              <strong>{formatCurrency(project.openReceivables)}</strong>
                              <span>open receivables</span>
                            </div>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="info"
                        title="No project billing watch rows are staged"
                        detail="Invoice-active jobs will appear here once the local finance scope contains pending, open, or overdue billing rows."
                      />
                    )}
                  </div>
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Workspace State"
              subtitle="Keep provider posture and queue context visible without leaving the invoice lane."
            >
              <div className="finance-linked-context-grid">
                <div>
                  <span className="helper-text">Provider</span>
                  <strong>{getBuildProviderLabel(provider)}</strong>
                </div>
                <div>
                  <span className="helper-text">Mode</span>
                  <strong>{getBuildProviderDetail(provider)}</strong>
                </div>
                <div>
                  <span className="helper-text">Scope</span>
                  <strong>{scopedProjectName ?? 'All projects'}</strong>
                </div>
                <div>
                  <span className="helper-text">Status Filter</span>
                  <strong>{invoiceStatusFilters.find((item) => item.id === statusFilter)?.label}</strong>
                </div>
              </div>
            </ProjectsPanelSection>
            {selectedInvoice ? (
              <>
                <ProjectsPanelSection
                  title="Selected Invoice"
                  subtitle="Project-linked billing context, open balance, and packet posture for the active row."
                >
                  <div className="stack">
                    <div className="row-title">
                      <strong>{selectedInvoice.title}</strong>
                      <Badge tone={getInvoiceStatusTone(selectedInvoice.status)}>
                        {selectedInvoice.status}
                      </Badge>
                      <PageTag tone={selectedInvoice.printReady ? 'success' : 'warning'}>
                        {selectedInvoice.printReady ? 'print ready' : 'packet watch'}
                      </PageTag>
                    </div>
                    <p className="helper-text">
                      {selectedInvoice.invoiceNumber} · {selectedInvoice.clientName}
                    </p>
                    <div className="finance-linked-context-grid">
                      <div>
                        <span className="helper-text">Project</span>
                        <strong>{selectedInvoice.projectName}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Source</span>
                        <strong>{getInvoiceSourceLabel(selectedInvoice.source)}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Invoice Total</span>
                        <strong>{formatCurrency(selectedInvoice.amount)}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Open Balance</span>
                        <strong>{formatCurrency(getInvoiceOpenAmount(selectedInvoice))}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Paid</span>
                        <strong>{formatCurrency(selectedInvoice.paidAmount)}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Retention</span>
                        <strong>{formatCurrency(selectedInvoice.retentionHeld)}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Issued</span>
                        <strong>{formatCompactDate(selectedInvoice.issueDate)}</strong>
                      </div>
                      <div>
                        <span className="helper-text">Due</span>
                        <strong>{formatCompactDate(selectedInvoice.dueDate)}</strong>
                      </div>
                    </div>
                    {selectedInvoice.note ? (
                      <PageInlineState tone="info" title="Invoice note" detail={selectedInvoice.note} />
                    ) : null}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Follow-Up And Payments"
                  subtitle="Collection pressure, next follow-up, and recent payment movement tied to the selected invoice."
                >
                  <div className="workspace-card-list">
                    {selectedCollection?.followUp ? (
                      <PageDataRow
                        eyebrow="Collections Watch"
                        title={
                          <div className="row-title">
                            <strong>{selectedCollection.followUp.followUpOwner}</strong>
                            <Badge tone={getInvoiceStatusTone(selectedCollection.invoice.status)}>
                              {selectedCollection.followUp.status}
                            </Badge>
                            <PageTag tone="info">{selectedCollection.followUp.channel}</PageTag>
                          </div>
                        }
                        detail={selectedCollection.followUp.note}
                        meta={
                          <>
                            <span>Last touch {formatCompactDate(selectedCollection.followUp.lastTouchDate)}</span>
                            <span>Next {formatCompactDate(selectedCollection.followUp.nextActionDate)}</span>
                          </>
                        }
                        side={
                          <div className="stack finance-project-side">
                            <strong>{formatCurrency(getInvoiceOpenAmount(selectedCollection.invoice))}</strong>
                            <span>at risk</span>
                          </div>
                        }
                      />
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No active follow-up pressure"
                        detail="This invoice is not currently carrying a collections watch item in the local finance lane."
                      />
                    )}

                    {selectedPayments.length ? (
                      selectedPayments.slice(0, 3).map((payment) => (
                        <PageDataRow
                          key={payment.id}
                          eyebrow="Payment"
                          title={
                            <div className="row-title">
                              <strong>{payment.method}</strong>
                              <Badge tone="success">{payment.status}</Badge>
                            </div>
                          }
                          detail={payment.reference || 'Local payment reference not yet assigned'}
                          meta={
                            <>
                              <span>{formatCompactDate(payment.receivedDate)}</span>
                              <span>{payment.clientName}</span>
                            </>
                          }
                          side={
                            <div className="stack finance-project-side">
                              <strong>{formatCurrency(payment.amount)}</strong>
                              <span>applied</span>
                            </div>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="warning"
                        title="No payments are linked yet"
                        detail="Payment history will appear here once a receipt is recorded against this invoice."
                      />
                    )}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Project Billing Continuity"
                  subtitle="Keep the invoice row tied back to project status, money mode, and the next project-level move."
                >
                  {selectedProject ? (
                    <div className="stack">
                      <PageDataRow
                        eyebrow={selectedProject.projectTypeDetail}
                        title={
                          <div className="row-title">
                            <strong>{selectedProject.projectName}</strong>
                            <Badge tone={getInvoiceStatusTone(selectedInvoice.status)}>
                              {selectedProject.invoiceStatus}
                            </Badge>
                            <PageTag tone="info">{selectedProject.financialMode}</PageTag>
                          </div>
                        }
                        detail={`${selectedProject.clientName} · ${selectedProject.currentPhase}`}
                        meta={
                          <>
                            <span>{selectedProject.invoiceCount} invoices</span>
                            <span>{formatCurrency(selectedProject.pendingInvoiceValue)} pending</span>
                            <span>{formatCurrency(selectedProject.overdueReceivables)} overdue</span>
                          </>
                        }
                      />
                      {selectedProject.nextActions.length ? (
                        <div className="page-pill-row">
                          {selectedProject.nextActions.slice(0, 3).map((action) => (
                            <span className="chip chip-static" key={action.id}>
                              {action.title}
                            </span>
                          ))}
                        </div>
                      ) : null}
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={getProjectDetailPath(selectedProject.projectId, 'Budget')}>
                          Project Workspace
                        </Link>
                        <Link className="button button-secondary" to={getProjectScopedModulePath('/finance', selectedProject.projectId)}>
                          Finance View
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <PageInlineState
                      tone="info"
                      title="Project drilldown is not available"
                      detail="A matching finance drilldown row will appear here when the selected invoice is tied to a surfaced project summary."
                    />
                  )}
                </ProjectsPanelSection>
              </>
            ) : (
              <ProjectsPanelSection
                title="Invoice Detail"
                subtitle="Choose an invoice row to open the project-linked side lane."
              >
                <PageStatePanel
                  kind="empty"
                  eyebrow="Invoice Detail"
                  title="Choose an invoice row to open the side lane"
                  detail="Select a billing row from the queue to inspect project continuity, collections follow-through, and linked payments."
                />
              </ProjectsPanelSection>
            )}
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
