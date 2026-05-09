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
import BuildUploadQueueCard from '../components/uploads/BuildUploadQueueCard'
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
import type { BuildExpenseCostType, BuildExpenseRecord } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { getProjectDetailPath, getProjectScopedModulePath } from '../utils/projectDetailRouting'
import { getExpenseStatusTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const FinanceActionWorkspace = lazy(
  () => import('../components/finance/FinanceActionWorkspace'),
)

const expenseStatusFilters = [
  { id: 'all', label: 'All Expenses' },
  { id: 'draft', label: 'Drafts' },
  { id: 'committed', label: 'Committed' },
  { id: 'posted', label: 'Posted' },
  { id: 'print-ready', label: 'Receipt Ready' },
] as const

const expenseTypeFilters = [
  { id: 'all', label: 'All Cost Types' },
  { id: 'labor', label: 'Labor' },
  { id: 'materials', label: 'Materials' },
  { id: 'subcontractor', label: 'Subs' },
  { id: 'permits-fees', label: 'Permits' },
  { id: 'allowance', label: 'Allowance' },
  { id: 'equipment', label: 'Equipment' },
  { id: 'misc', label: 'Misc' },
] as const

type ExpenseStatusFilter = (typeof expenseStatusFilters)[number]['id']
type ExpenseTypeFilter = (typeof expenseTypeFilters)[number]['id']

function getExpenseProjectTone(projectBudget: number, actualCost: number) {
  if (projectBudget > 0 && actualCost > projectBudget) return 'danger' as const
  if (projectBudget > 0 && actualCost >= projectBudget * 0.85) return 'warning' as const
  return 'success' as const
}

function getExpenseSourceLabel(source: BuildExpenseRecord['source']) {
  if (source === 'vendor-bill') return 'Vendor bill'
  if (source === 'card') return 'Card'
  if (source === 'reimbursement') return 'Reimbursement'
  if (source === 'allowance') return 'Allowance'
  return 'Timesheet'
}

function getExpenseCostTypeLabel(costType: BuildExpenseCostType) {
  if (costType === 'permits-fees') return 'Permits / Fees'
  if (costType === 'subcontractor') return 'Subcontractor'
  return costType.charAt(0).toUpperCase() + costType.slice(1)
}

function matchesExpenseStatus(expense: BuildExpenseRecord, filter: ExpenseStatusFilter) {
  if (filter === 'draft') return expense.status === 'draft'
  if (filter === 'committed') return expense.status === 'committed'
  if (filter === 'posted') return expense.status === 'posted'
  if (filter === 'print-ready') return expense.printReady
  return true
}

export default function Expenses() {
  const { active: fieldModeActive } = useBuildFieldMode()
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [query, setQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState<ExpenseStatusFilter>('all')
  const [typeFilter, setTypeFilter] = useState<ExpenseTypeFilter>('all')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<FinanceActionId | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.finance.getFinanceOverview({
        search: deferredQuery.trim() || undefined,
        projectId: scopedProjectId,
      }),
    [deferredQuery, scopedProjectId],
  )

  const filteredExpenses = useMemo(() => {
    if (!value) return []
    const term = deferredQuery.trim().toLowerCase()
    return value.expenses.filter((expense) => {
      if (!matchesExpenseStatus(expense, statusFilter)) return false
      if (typeFilter !== 'all' && expense.costType !== typeFilter) return false
      if (!term) return true

      return [
        expense.projectName,
        expense.clientName,
        expense.vendorOrPayee,
        expense.category,
        expense.costType,
        expense.source,
        expense.note,
        expense.status,
      ]
        .join(' ')
        .toLowerCase()
        .includes(term)
    })
  }, [deferredQuery, statusFilter, typeFilter, value])

  useEffect(() => {
    if (!filteredExpenses.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !filteredExpenses.some((expense) => expense.id === selectedId)) {
      setSelectedId(filteredExpenses[0].id)
    }
  }, [filteredExpenses, selectedId])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading expenses" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Expense data is not available in the current provider mode"
          detail={
            error ??
            'The finance service could not return a local expense review lane. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedExpense =
    filteredExpenses.find((expense) => expense.id === selectedId) ?? filteredExpenses[0] ?? null
  const selectedProject =
    value.projectDrilldowns.find((project) => project.projectId === selectedExpense?.projectId) ??
    null
  const scopedProjectName =
    selectedProject?.projectName ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId)?.projectName ??
    null
  const noResults =
    !loading &&
    Boolean(deferredQuery.trim() || statusFilter !== 'all' || typeFilter !== 'all') &&
    filteredExpenses.length === 0
  const emptyState =
    !loading &&
    !deferredQuery.trim() &&
    statusFilter === 'all' &&
    typeFilter === 'all' &&
    value.expenses.length === 0
  const visibleExpenseValue = filteredExpenses.reduce((total, expense) => total + expense.amount, 0)
  const financeRoute = getProjectScopedModulePath('/finance', scopedProjectId)
  const documentsRoute = getProjectScopedModulePath('/documents', scopedProjectId)
  const selectedProjectWorkspaceRoute = selectedExpense
    ? getProjectDetailPath(selectedExpense.projectId, 'Budget')
    : undefined
  const selectedProjectFinanceRoute = selectedExpense
    ? getProjectScopedModulePath('/finance', selectedExpense.projectId)
    : financeRoute
  const selectedProjectDocumentsRoute = selectedExpense
    ? getProjectScopedModulePath('/documents', selectedExpense.projectId)
    : documentsRoute
  const expenseProjects = value.projectDrilldowns.filter(
    (project) => project.expenseCount > 0 || project.actualCost > 0 || Boolean(project.latestExpenseDate),
  )
  const statusItems: ProjectsStatusItem[] = [
    { id: 'visible', label: 'Visible', value: String(filteredExpenses.length), detail: 'visible rows', tone: filteredExpenses.length ? 'info' : 'neutral' },
    { id: 'cost', label: 'Visible Cost', value: formatCurrency(visibleExpenseValue), detail: 'visible value', tone: visibleExpenseValue > 0 ? 'warning' : 'neutral' },
    { id: 'drafts', label: 'Drafts', value: String(filteredExpenses.filter((expense) => expense.status === 'draft').length), detail: 'staged', tone: filteredExpenses.some((expense) => expense.status === 'draft') ? 'warning' : 'success' },
    { id: 'committed', label: 'Committed', value: String(filteredExpenses.filter((expense) => expense.status === 'committed').length), detail: 'not posted', tone: filteredExpenses.some((expense) => expense.status === 'committed') ? 'info' : 'neutral' },
    { id: 'receipts', label: 'Receipt Ready', value: String(filteredExpenses.filter((expense) => expense.printReady).length), detail: 'packet ready', tone: filteredExpenses.some((expense) => expense.printReady) ? 'success' : 'neutral' },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Expense Review"
          subtitle={
            fieldModeActive
              ? 'Log receipts, material costs, and field expenses.'
              : scopedProjectId && scopedProjectName
                ? `${scopedProjectName} scoped — receipts, posted cost, and project-cost follow-through.`
                : 'Labor, material, subcontractor, permit, and allowance cost review.'
          }
          meta={
            <>
              <PageTag tone={fieldModeActive ? 'info' : 'neutral'}>{fieldModeActive ? 'field mode' : getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button className="button" type="button" onClick={() => setActiveAction('log-expense')}>
                Log Expense
              </button>
              <button className="button button-secondary" type="button" onClick={() => setActiveAction('prepare-report')}>
                Prepare Cost Pack
              </button>
              <Link className="button button-secondary" to={documentsRoute}>
                Documents
              </Link>
              <Link className="button button-secondary" to={financeRoute}>
                Open Finance
              </Link>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Status" subtitle="Filter by status.">
              <div className="projects-mode-list">
                {expenseStatusFilters.map((filter) => (
                  <button key={filter.id} className={`projects-mode-button${statusFilter === filter.id ? ' active' : ''}`} type="button" onClick={() => setStatusFilter(filter.id)}>
                    {filter.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Cost Type" subtitle="Switch cost type.">
              <div className="projects-mode-list">
                {expenseTypeFilters.map((filter) => (
                  <button key={filter.id} className={`projects-mode-button${typeFilter === filter.id ? ' active' : ''}`} type="button" onClick={() => setTypeFilter(filter.id)}>
                    {filter.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Selected Handoff" subtitle="Project and document access.">
              {selectedExpense ? (
                <div className="projects-mode-list">
                  {selectedProjectWorkspaceRoute ? <Link className="projects-mode-button active" to={selectedProjectWorkspaceRoute}>Project Budget</Link> : null}
                  <Link className="projects-mode-button" to={selectedProjectFinanceRoute}>Finance Lane</Link>
                  <Link className="projects-mode-button" to={selectedProjectDocumentsRoute}>Project Docs</Link>
                </div>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select an expense row to restore project, finance, and document continuity.</p>
                </div>
              )}
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Financials"
            title={scopedProjectId ? 'Project Expense Queue' : 'Expense Queue'}
            subtitle="Receipts, committed, posted, budget."
            actions={
              <div className="button-row">
                {selectedProjectWorkspaceRoute ? <Link className="button button-secondary" to={selectedProjectWorkspaceRoute}>Back To Project</Link> : null}
                {scopedProjectId ? <Link className="button button-secondary" to="/expenses">All Projects</Link> : null}
                <button className="button button-secondary" type="button" onClick={refresh}>Refresh</button>
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search expenses</span>
                <input aria-label="Search expenses" className="projects-search-input" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search job, payee, category, source, receipt note, or client" type="search" />
              </label>
            </div>

            {activeAction ? (
              <ProjectsPanelSection title="Expense Action" subtitle="Cost capture tool." actions={<button className="button button-secondary" type="button" onClick={() => setActiveAction(null)}>Close Action</button>}>
                <Suspense fallback={<PageInlineState tone="info" title="Loading expense workspace" detail="Loading editor." />}>
                  <FinanceActionWorkspace actionId={activeAction} view={value} />
                </Suspense>
              </ProjectsPanelSection>
            ) : null}

            {noResults || emptyState ? (
              <ProjectsPanelSection title={emptyState ? 'No expense rows staged yet' : 'No expenses match the current filters'} subtitle={emptyState ? 'Cost rows will appear once staging begins.' : 'Adjust filters to show results.'}>
                <PageStatePanel kind="empty" eyebrow={emptyState ? 'Empty State' : 'No Results'} title={emptyState ? 'Expense review is ready but waiting on local records' : 'The current expense filters returned no rows'} detail={emptyState ? 'This workspace is ready for future provider swaps, but there are no local expense rows in the visible scope yet.' : 'Reset the search term or widen the filters to restore the expense workspace.'} />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection title="Expense Queue" subtitle="Status, category, source, receipt.">
                  <div className="workspace-card-list">
                    {filteredExpenses.map((expense) => (
                      <PageDataRow
                        key={expense.id}
                        eyebrow={expense.projectName}
                        active={selectedExpense?.id === expense.id}
                        onClick={() => setSelectedId(expense.id)}
                        title={<div className="row-title"><strong>{expense.vendorOrPayee}</strong><Badge tone={getExpenseStatusTone(expense.status)}>{expense.status}</Badge><PageTag tone={expense.printReady ? 'success' : 'warning'}>{expense.printReady ? 'receipt ready' : 'receipt watch'}</PageTag></div>}
                        detail={`${getExpenseCostTypeLabel(expense.costType)} · ${expense.category}`}
                        meta={<><span>{formatCompactDate(expense.incurredDate)}</span><span>{getExpenseSourceLabel(expense.source)}</span><span>{expense.clientName}</span></>}
                        side={<div className="stack finance-project-side"><strong>{formatCurrency(expense.amount)}</strong><span>cost</span></div>}
                      />
                    ))}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Project Cost Watch" subtitle="By project for cost review.">
                  <div className="workspace-card-list">
                    {expenseProjects.length ? (
                      expenseProjects.map((project) => (
                        <PageDataRow
                          key={project.projectId}
                          to={getProjectScopedModulePath('/expenses', project.projectId)}
                          active={scopedProjectId === project.projectId}
                          eyebrow={project.projectTypeDetail}
                          title={<div className="row-title"><strong>{project.projectName}</strong><Badge tone={getExpenseProjectTone(project.projectBudget, project.actualCost)}>{project.currentPhase}</Badge><PageTag tone="info">{project.financialMode}</PageTag></div>}
                          detail={`${project.clientName} · ${project.status}`}
                          meta={<><span>{project.expenseCount} expenses</span><span>{formatCurrency(project.actualCost)} actual</span><span>{formatCurrency(project.committedCost)} committed</span></>}
                          side={<div className="stack finance-project-side"><strong>{formatCurrency(project.projectBudget)}</strong><span>budget</span></div>}
                        />
                      ))
                    ) : (
                      <PageInlineState tone="info" title="No project cost watch rows are staged" detail="Expense-active jobs will appear here once the local finance scope contains staged or posted cost rows." />
                    )}
                  </div>
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Workspace State" subtitle="Provider, filters, scope.">
              <div className="finance-linked-context-grid">
                <div><span className="helper-text">Provider</span><strong>{getBuildProviderLabel(provider)}</strong></div>
                <div><span className="helper-text">Mode</span><strong>{getBuildProviderDetail(provider)}</strong></div>
                <div><span className="helper-text">Scope</span><strong>{scopedProjectName ?? 'All projects'}</strong></div>
                <div><span className="helper-text">Type Filter</span><strong>{expenseTypeFilters.find((item) => item.id === typeFilter)?.label}</strong></div>
              </div>
            </ProjectsPanelSection>

            {selectedExpense ? (
              <>
                <ProjectsPanelSection title="Selected Expense" subtitle="Cost detail and receipt context.">
                  <div className="stack">
                    <div className="row-title"><strong>{selectedExpense.vendorOrPayee}</strong><Badge tone={getExpenseStatusTone(selectedExpense.status)}>{selectedExpense.status}</Badge><PageTag tone={selectedExpense.printReady ? 'success' : 'warning'}>{selectedExpense.printReady ? 'receipt ready' : 'receipt watch'}</PageTag></div>
                    <p className="helper-text">{selectedExpense.projectName} · {selectedExpense.clientName}</p>
                    <div className="finance-linked-context-grid">
                      <div><span className="helper-text">Cost Type</span><strong>{getExpenseCostTypeLabel(selectedExpense.costType)}</strong></div>
                      <div><span className="helper-text">Category</span><strong>{selectedExpense.category}</strong></div>
                      <div><span className="helper-text">Source</span><strong>{getExpenseSourceLabel(selectedExpense.source)}</strong></div>
                      <div><span className="helper-text">Amount</span><strong>{formatCurrency(selectedExpense.amount)}</strong></div>
                      <div><span className="helper-text">Status</span><strong>{selectedExpense.status}</strong></div>
                      <div><span className="helper-text">Incurred</span><strong>{formatCompactDate(selectedExpense.incurredDate)}</strong></div>
                    </div>
                    {selectedExpense.note ? <PageInlineState tone="info" title="Expense note" detail={selectedExpense.note} /> : null}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Project Cost Continuity" subtitle="Budget, actual cost, next move.">
                  {selectedProject ? (
                    <div className="stack">
                      <PageDataRow
                        eyebrow={selectedProject.projectTypeDetail}
                        title={<div className="row-title"><strong>{selectedProject.projectName}</strong><Badge tone={getExpenseProjectTone(selectedProject.projectBudget, selectedProject.actualCost)}>{selectedProject.currentPhase}</Badge><PageTag tone="info">{selectedProject.financialMode}</PageTag></div>}
                        detail={`${selectedProject.clientName} · ${selectedProject.status}`}
                        meta={<><span>{selectedProject.expenseCount} expenses</span><span>{formatCurrency(selectedProject.actualCost)} actual</span><span>{formatCurrency(selectedProject.committedCost)} committed</span></>}
                      />
                      <div className="finance-linked-context-grid">
                        <div><span className="helper-text">Project Budget</span><strong>{formatCurrency(selectedProject.projectBudget)}</strong></div>
                        <div><span className="helper-text">Actual Cost</span><strong>{formatCurrency(selectedProject.actualCost)}</strong></div>
                        <div><span className="helper-text">Committed Cost</span><strong>{formatCurrency(selectedProject.committedCost)}</strong></div>
                        <div><span className="helper-text">Latest Expense</span><strong>{selectedProject.latestExpenseDate ? formatCompactDate(selectedProject.latestExpenseDate) : 'No recent row'}</strong></div>
                      </div>
                      {selectedProject.topCategories.length ? <div className="page-pill-row">{selectedProject.topCategories.slice(0, 3).map((category) => <span className="chip chip-static" key={category.label}>{category.label}: {formatCurrency(category.actual)}</span>)}</div> : null}
                    </div>
                  ) : (
                    <PageInlineState tone="info" title="Project drilldown is not available" detail="A matching finance drilldown row will appear here when the selected expense is tied to a surfaced project summary." />
                  )}
                </ProjectsPanelSection>
              </>
            ) : (
              <ProjectsPanelSection title="Expense Detail" subtitle="Select a row.">
                <PageStatePanel kind="empty" eyebrow="Expense Detail" title="Choose an expense row to open the side lane" detail="Select a cost row from the queue to inspect project continuity, receipt posture, and linked document follow-through." />
              </ProjectsPanelSection>
            )}

            <ProjectsPanelSection title="Approval Pipeline" subtitle="Expense rows by approval stage.">
              {(() => {
                const drafts = filteredExpenses.filter((e) => e.status === 'draft')
                const committed = filteredExpenses.filter((e) => e.status === 'committed')
                const posted = filteredExpenses.filter((e) => e.status === 'posted')
                const receiptMissing = filteredExpenses.filter((e) => !e.printReady)
                const draftTotal = drafts.reduce((s, e) => s + e.amount, 0)
                const committedTotal = committed.reduce((s, e) => s + e.amount, 0)
                const postedTotal = posted.reduce((s, e) => s + e.amount, 0)
                return (
                  <div className="stack">
                    <div className="finance-linked-context-grid">
                      <div><span className="helper-text">Drafts</span><strong style={drafts.length ? { color: 'var(--color-warning)' } : undefined}>{drafts.length} · {formatCurrency(draftTotal)}</strong></div>
                      <div><span className="helper-text">Committed</span><strong>{committed.length} · {formatCurrency(committedTotal)}</strong></div>
                      <div><span className="helper-text">Posted</span><strong style={{ color: 'var(--color-success)' }}>{posted.length} · {formatCurrency(postedTotal)}</strong></div>
                      <div><span className="helper-text">Missing receipts</span><strong style={receiptMissing.length ? { color: 'var(--color-danger)' } : undefined}>{receiptMissing.length}</strong></div>
                    </div>
                    {drafts.length > 0 ? (
                      <PageInlineState tone="warning" title={`${drafts.length} draft expense${drafts.length === 1 ? '' : 's'} need review`} detail={`${formatCurrency(draftTotal)} in uncommitted costs. Review and commit or discard before the next billing cycle.`} />
                    ) : null}
                    {receiptMissing.length > 0 ? (
                      <PageInlineState tone="info" title={`${receiptMissing.length} expense${receiptMissing.length === 1 ? '' : 's'} missing receipts`} detail="Attach receipt photos or scans to maintain audit-ready backup documentation." />
                    ) : null}
                  </div>
                )
              })()}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Cost Category Breakdown" subtitle="Spending distribution across cost types.">
              {(() => {
                const byType = new Map<BuildExpenseCostType, { count: number; total: number }>()
                filteredExpenses.forEach((e) => {
                  const existing = byType.get(e.costType) ?? { count: 0, total: 0 }
                  byType.set(e.costType, { count: existing.count + 1, total: existing.total + e.amount })
                })
                const sorted = [...byType.entries()].sort((a, b) => b[1].total - a[1].total)
                const grandTotal = filteredExpenses.reduce((s, e) => s + e.amount, 0)
                return sorted.length ? (
                  <div className="stack">
                    {sorted.map(([costType, data]) => {
                      const pct = grandTotal > 0 ? ((data.total / grandTotal) * 100).toFixed(1) : '0'
                      return (
                        <PageDataRow
                          key={costType}
                          onClick={() => setTypeFilter(costType)}
                          active={typeFilter === costType}
                          title={<div className="row-title"><strong>{getExpenseCostTypeLabel(costType)}</strong><PageTag tone="neutral">{pct}%</PageTag></div>}
                          detail={`${data.count} expense${data.count === 1 ? '' : 's'} · ${formatCurrency(data.total)}`}
                        />
                      )
                    })}
                  </div>
                ) : (
                  <PageInlineState tone="neutral" title="No cost breakdown available" detail="Category distribution will appear once expense rows are visible." />
                )
              })()}
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Receipt Recovery" subtitle="Upload receipts and backup docs.">
              <BuildUploadQueueCard moduleKey="finance" projectId={scopedProjectId ?? selectedProject?.projectId} projectName={scopedProjectName ?? selectedProject?.projectName ?? undefined} title="Receipt / Expense Upload Queue" subtitle="Receipts, backup, scans, proofs." />
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
