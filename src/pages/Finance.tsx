import React, { Suspense, lazy, useDeferredValue, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import EstimateVarianceCard from '../components/estimates/EstimateVarianceCard'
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
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate, formatCurrency, formatPercent } from '../utils/format'
import { getProjectDetailPath, getProjectScopedModulePath } from '../utils/projectDetailRouting'
import { getFinanceProjectEstimateVariance } from '../utils/estimateVariance'
import {
  getProjectProfitLabel,
  supportsBudgetTracking,
  supportsRevenueTracking,
} from '../utils/projectFinancialMode'
import { getTristateTone, getFollowUpTone, getReportTone, getAgingTone, getHealthTone } from '../utils/toneMappers'
import { SkeletonFinance } from '../components/SkeletonLoader'

const FinanceActionWorkspace = lazy(
  () => import('../components/finance/FinanceActionWorkspace'),
)

const scopeFilters = [
  { id: 'all', label: 'All Jobs' },
  { id: 'active', label: 'Active Only' },
  { id: 'closeout', label: 'Closeout' },
] as const

const focusFilters = [
  { id: 'all', label: 'All' },
  { id: 'collections', label: 'Collections' },
  { id: 'budget-watch', label: 'Budget Watch' },
  { id: 'pending-invoices', label: 'Pending Invoices' },
  { id: 'profit-watch', label: 'Profit Watch' },
  { id: 'recent-expenses', label: 'Recent Expenses' },
] as const

const financeViews = ['Collections', 'Job Cost', 'Project Queue', 'Reports'] as const

const transactionFilters = [
  { id: 'all', label: 'All Flow' },
  { id: 'selected-project', label: 'Selected Job' },
  { id: 'invoice', label: 'Invoices' },
  { id: 'payment', label: 'Payments' },
  { id: 'expense', label: 'Expenses' },
  { id: 'follow-up', label: 'Follow Ups' },
] as const

type FinanceScope = (typeof scopeFilters)[number]['id']
type FinanceFocus = (typeof focusFilters)[number]['id']
type FinanceView = (typeof financeViews)[number]
type FinanceTransactionFilter = (typeof transactionFilters)[number]['id']

function getInvoiceOpenAmount(amount: number, paidAmount: number) {
  return Math.max(amount - paidAmount, 0)
}

function getReportHistoryTone(status: 'completed' | 'ready' | 'watch' | 'blocked') {
  if (status === 'blocked') return 'danger' as const
  if (status === 'watch') return 'warning' as const
  return 'success' as const
}

function getReportModeTone(mode: 'print' | 'export' | 'audit' | 'review') {
  if (mode === 'export') return 'danger' as const
  if (mode === 'audit') return 'warning' as const
  if (mode === 'print') return 'success' as const
  return 'info' as const
}


function getTransactionKindLabel(
  kind: 'invoice' | 'payment' | 'expense' | 'follow-up',
) {
  if (kind === 'follow-up') return 'Follow Up'
  if (kind === 'invoice') return 'Invoice'
  if (kind === 'payment') return 'Payment'
  return 'Expense'
}

export default function Finance() {
  const [searchParams] = useSearchParams()
  const [scope, setScope] = useState<FinanceScope>('all')
  const [focus, setFocus] = useState<FinanceFocus>('all')
  const [viewMode, setViewMode] = useState<FinanceView>('Collections')
  const [transactionFilter, setTransactionFilter] =
    useState<FinanceTransactionFilter>('all')
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [activeAction, setActiveAction] = useState<FinanceActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const scopedProjectId = searchParams.get('project') ?? undefined

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.finance.getFinanceOverview({
        search: deferredQuery.trim() || undefined,
        scope,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, scope, focus, scopedProjectId],
  )
  const {
    value: estimateWorkspace,
    loading: estimateLoading,
  } = useBuildView(
    (buildProvider) =>
      buildProvider.services.estimates.getEstimateWorkspace(
        scopedProjectId ? { projectId: scopedProjectId } : undefined,
      ),
    [scopedProjectId],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonFinance label="Loading finance workspace" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Finance data is not available in the current provider mode"
          detail={
            error ??
            'The finance service could not return a local finance overview. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedProject =
    (scopedProjectId
      ? value.projectDrilldowns.find((project) => project.projectId === scopedProjectId)
      : value.projectDrilldowns.find((project) => project.projectId === selectedProjectId)) ??
    value.projectDrilldowns[0] ??
    null
  const scopedProjectName =
    selectedProject?.projectName ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId)?.projectName ??
    null
  const selectedProjectSupportsBudget = selectedProject
    ? supportsBudgetTracking(selectedProject.financialMode)
    : false
  const selectedProjectSupportsRevenue = selectedProject
    ? supportsRevenueTracking(selectedProject.financialMode)
    : false
  const selectedProjectEstimateVariance =
    selectedProject && estimateWorkspace
      ? getFinanceProjectEstimateVariance(selectedProject, estimateWorkspace.items)
      : null
  const visibleTransactions = value.transactionFeed
    .filter((item) => {
      if (transactionFilter === 'all') return true
      if (transactionFilter === 'selected-project') {
        return selectedProject ? item.projectId === selectedProject.projectId : true
      }

      return item.kind === transactionFilter
    })
    .slice(0, 12)
  const noResults =
    !loading &&
    value.projectSnapshots.length === 0 &&
    value.invoices.length === 0 &&
    value.expenses.length === 0
  const emptyState =
    noResults &&
    !deferredQuery.trim() &&
    scope === 'all' &&
    focus === 'all'
  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'targets',
      label: 'Revenue Targets',
      value: formatCurrency(value.summary.contractValue),
      detail: 'targets',
      tone: 'info',
    },
    {
      id: 'budget',
      label: 'Project Budgets',
      value: formatCurrency(value.summary.projectBudget),
      detail: 'budget tracked',
      tone: 'warning',
    },
    {
      id: 'receivables',
      label: 'Receivables',
      value: formatCurrency(value.summary.outstandingReceivables),
      detail: 'open balance',
      tone: value.summary.outstandingReceivables > 0 ? 'warning' : 'success',
    },
    {
      id: 'spent',
      label: 'Spent To Date',
      value: formatCurrency(value.summary.spentToDate),
      detail: 'labor, materials, subs',
      tone: 'warning',
    },
    {
      id: 'profit',
      label: 'Projected Profit',
      value: formatCurrency(value.summary.projectedGrossProfit),
      detail: 'projection',
      tone: value.summary.projectedGrossProfit > 0 ? 'success' : 'warning',
    },
    {
      id: 'overdue',
      label: 'Overdue Balance',
      value: formatCurrency(value.collectionSummary.overdueBalance),
      detail: 'overdue',
      tone: value.collectionSummary.overdueBalance > 0 ? 'danger' : 'success',
    },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Finance"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} is scoped here, so collections, cost watch, and reporting stay centered on one job.`
              : 'Collections, cost watch, and reporting for revenue, budget-only, and hybrid work.'
          }
          meta={
            <>
              <PageTag tone="neutral">{getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => {
                  setFocus('collections')
                  setViewMode('Collections')
                  setActiveAction('collections-watch')
                }}
              >
                Collections
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setFocus('pending-invoices')
                  setViewMode('Collections')
                  setActiveAction('stage-invoice')
                }}
              >
                New Invoice
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setFocus('collections')
                  setViewMode('Collections')
                  setActiveAction('record-payment')
                }}
              >
                Record Payment
              </button>
              <Link className="button button-secondary" to={getProjectScopedModulePath('/invoices', scopedProjectId)}>
                Invoices
              </Link>
              <Link className="button button-secondary" to={getProjectScopedModulePath('/expenses', scopedProjectId)}>
                Expenses
              </Link>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Scope" subtitle="Keep one job frame active at a time.">
              <div className="projects-mode-list">
                {scopeFilters.map((item) => (
                  <button
                    key={item.id}
                    className={`projects-mode-button${item.id === scope ? ' active' : ''}`}
                    type="button"
                    onClick={() => setScope(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Priority" subtitle="Switch focus lanes.">
              <div className="projects-mode-list">
                {focusFilters.map((item) => (
                  <button
                    key={item.id}
                    className={`projects-mode-button${item.id === focus ? ' active' : ''}`}
                    type="button"
                    onClick={() => setFocus(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Workspace" subtitle="Control, cost, project, reports.">
              <div className="projects-mode-list">
                {financeViews.map((item) => (
                  <button
                    key={item}
                    className={`projects-mode-button${item === viewMode ? ' active' : ''}`}
                    type="button"
                    onClick={() => setViewMode(item)}
                  >
                    {item}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Flow Filter" subtitle="Filter transaction types.">
              <div className="projects-mode-list">
                {transactionFilters.map((item) => (
                  <button
                    key={item.id}
                    className={`projects-mode-button${item.id === transactionFilter ? ' active' : ''}`}
                    type="button"
                    onClick={() => setTransactionFilter(item.id)}
                  >
                    {item.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Financials"
            title={viewMode}
            subtitle={
              viewMode === 'Collections'
                ? 'Queue-first billing follow-through for invoices, payments, and account pressure.'
                : viewMode === 'Job Cost'
                  ? 'Construction-first cost watch across labor, materials, subs, permits, allowances, and equipment.'
                  : viewMode === 'Project Queue'
                    ? 'Project financial posture in one denser queue with direct handoff back to the job.'
                    : 'Report packs, audit posture, and export watch kept inside the finance workspace.'
            }
            actions={
              <div className="button-row">
                {selectedProject ? (
                  <Link className="button button-secondary" to={getProjectDetailPath(selectedProject.projectId, 'Budget')}>
                    Project Workspace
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
                <span>Search finance</span>
                <input
                  aria-label="Search finance"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search job, client, invoice, payment ref, payee, report pack, or follow-up note"
                  type="search"
                />
              </label>
            </div>

            {loading ? (
              <PageInlineState
                tone="info"
                title="Refreshing finance lane"
                detail="Recalculating finance data."
              />
            ) : null}

            {activeAction ? (
              <ProjectsPanelSection
                title="Finance Action"
                subtitle="Billing, payments, reports."
                actions={
                  <button className="button button-secondary" onClick={() => setActiveAction(null)} type="button">
                    Close Action
                  </button>
                }
              >
                <Suspense
                  fallback={
                    <PageInlineState
                      tone="info"
                      title="Loading finance action workspace"
                      detail="Loading editors."
                    />
                  }
                >
                  <FinanceActionWorkspace actionId={activeAction} view={value} />
                </Suspense>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title={emptyState ? 'No finance records staged yet' : 'No records match filters'}
                subtitle={
                  emptyState
                    ? 'Records will appear once projects are loaded.'
                    : 'Adjust filters to show results.'
                }
              >
                <PageStatePanel
                  kind={emptyState ? 'empty' : 'no-results'}
                  eyebrow={emptyState ? 'Empty State' : 'No Results'}
                  title={
                    emptyState
                      ? 'Finance is still waiting on local records'
                      : 'The current finance controls returned no rows'
                  }
                  detail={
                    emptyState
                      ? 'This page is ready for future provider swaps, but there are no local records in the visible scope yet.'
                      : 'Reset the search term or widen the scope and focus filters to restore the finance workspace.'
                  }
                />
              </ProjectsPanelSection>
            ) : null}

            {!noResults && viewMode === 'Collections' ? (
              <>
                <ProjectsPanelSection
                  title="Collections Queue"
                  subtitle="Open invoices, due dates, next actions, and packet posture in one dense follow-up lane."
                >
                  <div className="workspace-card-list">
                    {value.collectionLane.length ? (
                      value.collectionLane.map((item) => (
                        <PageDataRow
                          key={item.invoice.id}
                          eyebrow={item.invoice.projectName}
                          active={selectedProject?.projectId === item.invoice.projectId}
                          onClick={() => setSelectedProjectId(item.invoice.projectId)}
                          title={
                            <div className="row-title">
                              <strong>{item.invoice.title}</strong>
                              <Badge
                                tone={getHealthTone(
                                  item.invoice.status === 'draft'
                                    ? 'needs-billing'
                                    : item.invoice.status === 'overdue'
                                      ? 'watch'
                                      : 'healthy',
                                )}
                              >
                                {item.invoice.status}
                              </Badge>
                              <PageTag tone={getFollowUpTone(item.followUp?.status ?? 'queued')}>
                                {item.followUp ? item.followUp.status : 'follow-up pending'}
                              </PageTag>
                            </div>
                          }
                          detail={`${item.invoice.invoiceNumber} · ${item.invoice.clientName}`}
                          meta={
                            <>
                              <span>Due {formatCompactDate(item.invoice.dueDate)}</span>
                              <span>{formatCurrency(item.remainingBalance)} open</span>
                              <span>{item.followUp ? `${item.followUp.followUpOwner} · ${item.followUp.channel}` : 'Assign follow-up owner'}</span>
                            </>
                          }
                          side={
                            <div className="stack finance-project-side">
                              <PageTag tone={item.tone}>{item.agingLabel}</PageTag>
                              <span>
                                {item.followUp ? `Next ${formatCompactDate(item.followUp.nextActionDate)}` : 'No next action staged'}
                              </span>
                            </div>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="Collections queue is currently clear"
                        detail="No open or due-soon invoices are visible in the current local finance scope."
                      />
                    )}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Recent Billing Movement"
                  subtitle="Invoices, payments, and follow-up touches stay in one finance-first movement lane."
                >
                  <div className="workspace-card-list">
                    {visibleTransactions.filter((item) => item.kind !== 'expense').map((item) => (
                      <PageDataRow
                        key={item.id}
                        eyebrow={item.projectName ?? getTransactionKindLabel(item.kind)}
                        active={item.projectId !== undefined && item.projectId === selectedProject?.projectId}
                        onClick={item.projectId ? () => setSelectedProjectId(item.projectId ?? null) : undefined}
                        title={
                          <div className="row-title">
                            <strong>{item.title}</strong>
                            <Badge tone={item.tone}>{item.statusLabel}</Badge>
                            <PageTag tone={item.tone}>{getTransactionKindLabel(item.kind)}</PageTag>
                          </div>
                        }
                        detail={item.detail}
                        meta={
                          <>
                            <span>{item.clientName ?? 'Finance lane'}</span>
                            <span>{formatCompactDate(item.date)}</span>
                          </>
                        }
                        side={
                          item.amount !== undefined ? (
                            <div className="stack finance-project-side">
                              <strong>{formatCurrency(item.amount)}</strong>
                              <span>{item.projectName ?? 'Unscoped'}</span>
                            </div>
                          ) : undefined
                        }
                      />
                    ))}
                  </div>
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && viewMode === 'Job Cost' ? (
              <>
                <ProjectsPanelSection
                  title="Category Breakdown"
                  subtitle="Estimated, committed, actual, and variance posture across the current finance scope."
                >
                  <div className="workspace-card-list">
                    {value.categoryBreakdown.map((category) => (
                      <PageDataRow
                        key={category.label}
                        title={
                          <div className="row-title">
                            <strong>{category.label}</strong>
                            <Badge tone={getHealthTone(category.status)}>{category.status}</Badge>
                          </div>
                        }
                        detail={`${formatCurrency(category.actual)} actual · ${formatCurrency(category.committed)} committed`}
                        meta={
                          <>
                            <span>Estimate {formatCurrency(category.estimated)}</span>
                            <span>Variance {formatCurrency(category.variance)}</span>
                            <span>{category.costType}</span>
                          </>
                        }
                        side={
                          <div className="stack finance-project-side">
                            <strong>{formatCurrency(category.estimated - category.actual)}</strong>
                            <span>remaining</span>
                          </div>
                        }
                      />
                    ))}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Recent Cost Movement"
                  subtitle="Newest labor, material, permit, and subcontractor movement inside the visible finance scope."
                >
                  <div className="workspace-card-list">
                    {value.expenses.length ? (
                      value.expenses.slice(0, 8).map((expense) => (
                        <PageDataRow
                          key={expense.id}
                          eyebrow={expense.projectName}
                          active={expense.projectId === selectedProject?.projectId}
                          onClick={() => setSelectedProjectId(expense.projectId)}
                          title={
                            <div className="row-title">
                              <strong>{expense.category}</strong>
                              <Badge tone={expense.status === 'posted' ? 'success' : expense.status === 'committed' ? 'warning' : 'neutral'}>
                                {expense.status}
                              </Badge>
                              <PageTag tone="info">{expense.costType}</PageTag>
                            </div>
                          }
                          detail={`${expense.vendorOrPayee} · ${formatCurrency(expense.amount)}`}
                          meta={
                            <>
                              <span>{expense.source}</span>
                              <span>{formatCompactDate(expense.incurredDate)}</span>
                              <span>{expense.clientName}</span>
                            </>
                          }
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="info"
                        title="No recent expenses are staged"
                        detail="Expense flow will appear here once the visible finance scope includes labor, material, or subcontractor movement."
                      />
                    )}
                  </div>
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && viewMode === 'Project Queue' ? (
              <>
                <ProjectsPanelSection
                  title="Project Financial Queue"
                  subtitle="Each active construction job shows revenue, budget, cost pressure, billing posture, and report readiness in one denser finance queue."
                >
                  <div className="workspace-card-list">
                    {value.projectDrilldowns.map((project) => (
                      <PageDataRow
                        key={project.projectId}
                        eyebrow={project.projectName}
                        active={selectedProject?.projectId === project.projectId}
                        onClick={() => setSelectedProjectId(project.projectId)}
                        title={
                          <div className="row-title">
                            <strong>{project.clientName}</strong>
                            <Badge tone={getHealthTone(project.invoiceStatus)}>{project.invoiceStatus}</Badge>
                            <PageTag tone="neutral">{project.projectType}</PageTag>
                            <PageTag tone="neutral">{project.financialMode}</PageTag>
                          </div>
                        }
                        detail={`${project.status} · ${project.currentPhase} · ${project.projectTypeDetail} · ${project.nextActions[0]?.detail ?? 'Finance posture is stable.'}`}
                        meta={
                          <>
                            <span>Budget {formatCurrency(project.projectBudget)}</span>
                            <span>Receivables {formatCurrency(project.openReceivables)}</span>
                            <span>Overdue {formatCurrency(project.overdueReceivables)}</span>
                            <span>Docs {project.documentCount}</span>
                          </>
                        }
                        side={
                          <div className="stack finance-project-side">
                            <strong>{project.linkedReportTitles.length}</strong>
                            <span>linked packs</span>
                          </div>
                        }
                      />
                    ))}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Selected Job Flow"
                  subtitle="Recent transaction movement and next financial moves stay tied to the selected job."
                >
                  <div className="workspace-card-list">
                    {selectedProject?.recentTransactions.length ? (
                      selectedProject.recentTransactions.map((item) => (
                        <PageDataRow
                          key={item.id}
                          eyebrow={item.projectName ?? getTransactionKindLabel(item.kind)}
                          title={
                            <div className="row-title">
                              <strong>{item.title}</strong>
                              <Badge tone={item.tone}>{item.statusLabel}</Badge>
                              <PageTag tone={item.tone}>{getTransactionKindLabel(item.kind)}</PageTag>
                            </div>
                          }
                          detail={item.detail}
                          meta={
                            <>
                              <span>{item.clientName ?? selectedProject.clientName}</span>
                              <span>{formatCompactDate(item.date)}</span>
                            </>
                          }
                          side={item.amount !== undefined ? <strong>{formatCurrency(item.amount)}</strong> : undefined}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="info"
                        title="Select a job to open recent finance movement"
                        detail="Recent transaction flow will appear here once a visible project row is selected."
                      />
                    )}
                  </div>
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && viewMode === 'Reports' ? (
              <>
                <ProjectsPanelSection
                  title="Report Packs"
                  subtitle="Executive, job-cost, collections, and owner-billing packs shaped for future print and export execution."
                >
                  <div className="projects-board-grid">
                    {value.reportPacks.map((report) => (
                      <div className="projects-board-card" key={report.id}>
                        <div className="projects-board-card-header">
                          <span className="projects-board-card-eyebrow">{report.audience}</span>
                          <strong>{report.title}</strong>
                          <p className="projects-board-card-detail">{report.detail}</p>
                        </div>
                        <div className="page-pill-row">
                          <Badge tone={getReportTone(report.status)}>{report.status}</Badge>
                          <PageTag tone={report.printReady ? 'success' : 'warning'}>{report.printReady ? 'print ready' : 'print pending'}</PageTag>
                          <PageTag tone={report.exportReady ? 'success' : 'warning'}>{report.exportReady ? 'export ready' : 'export pending'}</PageTag>
                        </div>
                        <div className="projects-board-card-metrics">
                          <div>
                            <span>Projects</span>
                            <strong>{report.linkedProjectIds.length}</strong>
                          </div>
                          <div>
                            <span>Updated</span>
                            <strong>{formatCompactDate(report.updatedAt)}</strong>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Report Activity"
                  subtitle="Recent report runs, export watch items, and audit posture kept in the same reporting lane."
                >
                  <div className="workspace-card-list">
                    {value.reportHistory.slice(0, 6).map((entry) => (
                      <PageDataRow
                        key={entry.id}
                        eyebrow={entry.actorName}
                        title={
                          <div className="row-title">
                            <strong>{entry.title}</strong>
                            <Badge tone={getReportHistoryTone(entry.status)}>{entry.status}</Badge>
                            <PageTag tone={getReportModeTone(entry.mode)}>{entry.mode}</PageTag>
                          </div>
                        }
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.reportTitle ?? 'Finance report lane'}</span>
                            <span>{formatCompactDate(entry.date)}</span>
                          </>
                        }
                      />
                    ))}
                  </div>
                </ProjectsPanelSection>
              </>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Workspace State"
              subtitle="Keep provider posture, queue scope, and lane selection visible without leaving finance."
            >
              <div className="finance-linked-context-grid">
                <div><span className="helper-text">Provider</span><strong>{getBuildProviderLabel(provider)}</strong></div>
                <div><span className="helper-text">Mode</span><strong>{getBuildProviderDetail(provider)}</strong></div>
                <div><span className="helper-text">Scope</span><strong>{scopedProjectName ?? 'All jobs'}</strong></div>
                <div><span className="helper-text">Focus</span><strong>{focusFilters.find((item) => item.id === focus)?.label}</strong></div>
                <div><span className="helper-text">Workspace</span><strong>{viewMode}</strong></div>
                <div><span className="helper-text">Flow Filter</span><strong>{transactionFilters.find((item) => item.id === transactionFilter)?.label}</strong></div>
              </div>
            </ProjectsPanelSection>

            {selectedProject ? (
              <>
                <ProjectsPanelSection
                  title="Selected Job"
                  subtitle={`${selectedProject.projectName} · ${selectedProject.clientName}`}
                >
                  <div className="stack">
                    <div className="row-title">
                      <strong>{selectedProject.currentPhase}</strong>
                      <Badge tone={getHealthTone(selectedProject.invoiceStatus)}>{selectedProject.invoiceStatus}</Badge>
                      <PageTag tone="neutral">{selectedProject.financialMode}</PageTag>
                    </div>
                    <p className="helper-text">
                      {selectedProject.status} posture with local-only billing, spend, and packet readiness tracking shaped for {selectedProject.projectTypeDetail.toLowerCase()}.
                    </p>
                    <div className="finance-linked-context-grid">
                      <div><span className="helper-text">{selectedProject.financialMode === 'Budget-Only Project' ? 'Project Budget' : 'Revenue Target'}</span><strong>{formatCurrency(selectedProject.financialMode === 'Budget-Only Project' ? selectedProject.projectBudget : selectedProject.contractValue + selectedProject.approvedChangeOrders)}</strong></div>
                      <div><span className="helper-text">{selectedProjectSupportsRevenue ? 'Open Receivables' : 'Actual Spend'}</span><strong>{formatCurrency(selectedProjectSupportsRevenue ? selectedProject.openReceivables : selectedProject.actualCost)}</strong></div>
                      <div><span className="helper-text">Remaining Budget</span><strong>{formatCurrency(selectedProject.projectBudget - selectedProject.actualCost)}</strong></div>
                      <div><span className="helper-text">{getProjectProfitLabel(selectedProject.financialMode)}</span><strong>{formatCurrency(selectedProject.projectedGrossProfit)}</strong></div>
                      <div><span className="helper-text">Documents</span><strong>{selectedProject.documentCount}</strong></div>
                      <div><span className="helper-text">Change Orders</span><strong>{selectedProject.changeOrderCount}</strong></div>
                    </div>
                    <div className="projects-inline-actions">
                      <Link className="button button-secondary" to={getProjectDetailPath(selectedProject.projectId, 'Budget')}>Open Job</Link>
                      {selectedProject.clientId ? <Link className="button button-secondary" to={`/clients/${selectedProject.clientId}`}>Open Client</Link> : null}
                      <Link className="button button-secondary" to={getProjectScopedModulePath('/documents', selectedProject.projectId)}>Documents</Link>
                    </div>
                  </div>
                </ProjectsPanelSection>

                <EstimateVarianceCard
                  variance={selectedProjectEstimateVariance}
                  title="Estimate Baseline"
                  subtitle="Keep the approved or active estimate baseline visible even while you stay inside collections, cost watch, and reporting."
                  estimateTo={getProjectScopedModulePath('/estimates', selectedProject.projectId)}
                  financeTo={getProjectDetailPath(selectedProject.projectId, 'Budget')}
                  emptyTitle="No estimate baseline is linked to this job yet"
                  emptyDetail="Once a project-linked estimate is approved or staged as the current baseline, its variance against live cost will surface here."
                  compact
                  loading={estimateLoading}
                />

                <ProjectsPanelSection
                  title="Next Financial Moves"
                  subtitle="Keep the next project-level action visible while you stay inside finance."
                >
                  <div className="workspace-card-list">
                    {selectedProject.nextActions.length ? (
                      selectedProject.nextActions.map((item) => (
                        <PageDataRow
                          key={item.id}
                          title={
                            <div className="row-title">
                              <strong>{item.title}</strong>
                              <Badge tone={getTristateTone(item.status)}>{item.status}</Badge>
                            </div>
                          }
                          detail={item.detail}
                        />
                      ))
                    ) : (
                      <PageInlineState tone="success" title="No project actions are staged" detail="The selected project does not currently have any finance follow-through items queued." />
                    )}
                    {selectedProject.linkedReportTitles.length ? (
                      <div className="page-pill-row">
                        {selectedProject.linkedReportTitles.map((title) => (
                          <span className="chip chip-static" key={title}>{title}</span>
                        ))}
                      </div>
                    ) : null}
                  </div>
                </ProjectsPanelSection>
              </>
            ) : (
              <ProjectsPanelSection
                title="Finance Snapshot"
                subtitle="Global billing, cost, and report posture across the visible scope."
              >
                <div className="finance-linked-context-grid">
                  <div><span className="helper-text">Open Invoices</span><strong>{value.collectionSummary.openInvoices}</strong></div>
                  <div><span className="helper-text">Overdue</span><strong>{value.collectionSummary.overdueInvoices}</strong></div>
                  <div><span className="helper-text">Labor</span><strong>{formatCurrency(value.costSummary.laborActual)}</strong></div>
                  <div><span className="helper-text">Materials</span><strong>{formatCurrency(value.costSummary.materialActual)}</strong></div>
                  <div><span className="helper-text">Report Packs</span><strong>{value.reportSummary.reportPacks}</strong></div>
                  <div><span className="helper-text">Recent Runs</span><strong>{value.reportSummary.recentRuns}</strong></div>
                </div>
              </ProjectsPanelSection>
            )}

            <ProjectsPanelSection
              title={viewMode === 'Collections' ? 'Receivable Aging' : viewMode === 'Job Cost' ? 'Cost Mix' : viewMode === 'Reports' ? 'Report Summary' : 'Signal Watch'}
              subtitle={
                viewMode === 'Collections'
                  ? 'Current, due-soon, and overdue posture with client-response and packet watch.'
                  : viewMode === 'Job Cost'
                    ? 'Construction-first cost posture across labor, materials, subs, permits, allowances, and equipment.'
                    : viewMode === 'Reports'
                      ? 'Pack count, print posture, export readiness, and audit watch in the current scope.'
                      : 'Projects needing packet, billing, or export attention.'
              }
            >
              {viewMode === 'Collections' ? (
                <div className="workspace-card-list">
                  <PageDataRow title={<div className="row-title"><strong>Current</strong><Badge tone={getAgingTone('current')}>stable</Badge></div>} detail="Balances still inside the normal billing window." side={<strong>{formatCurrency(value.collectionSummary.currentBalance)}</strong>} />
                  <PageDataRow title={<div className="row-title"><strong>Due Soon</strong><Badge tone={getAgingTone('due-soon')}>watch</Badge></div>} detail="Invoices needing packet review or owner reminders before slipping overdue." side={<strong>{formatCurrency(value.collectionSummary.dueSoonBalance)}</strong>} />
                  <PageDataRow title={<div className="row-title"><strong>Overdue</strong><Badge tone={getAgingTone('overdue')}>urgent</Badge></div>} detail={`${value.collectionSummary.escalatedAccounts} escalated and ${value.collectionSummary.waitingClientAccounts} waiting-client follow-up still need attention.`} side={<strong>{formatCurrency(value.collectionSummary.overdueBalance)}</strong>} />
                </div>
              ) : null}
              {viewMode === 'Job Cost' ? (
                <div className="finance-linked-context-grid">
                  <div><span className="helper-text">Labor</span><strong>{formatCurrency(value.costSummary.laborActual)}</strong></div>
                  <div><span className="helper-text">Materials</span><strong>{formatCurrency(value.costSummary.materialActual)}</strong></div>
                  <div><span className="helper-text">Subcontractors</span><strong>{formatCurrency(value.costSummary.subcontractorActual)}</strong></div>
                  <div><span className="helper-text">Permits / Fees</span><strong>{formatCurrency(value.costSummary.permitsFeesActual)}</strong></div>
                  <div><span className="helper-text">Allowances</span><strong>{formatCurrency(value.costSummary.allowanceActual)}</strong></div>
                  <div><span className="helper-text">Equipment</span><strong>{formatCurrency(value.costSummary.equipmentActual)}</strong></div>
                </div>
              ) : null}
              {viewMode === 'Reports' ? (
                <div className="finance-linked-context-grid">
                  <div><span className="helper-text">Report Packs</span><strong>{value.reportSummary.reportPacks}</strong></div>
                  <div><span className="helper-text">Print Ready</span><strong>{value.reportSummary.printReady}</strong></div>
                  <div><span className="helper-text">Export Ready</span><strong>{value.reportSummary.exportReady}</strong></div>
                  <div><span className="helper-text">Audit Ready</span><strong>{value.reportSummary.auditReady}</strong></div>
                  <div><span className="helper-text">Blocked Exports</span><strong>{value.reportSummary.blockedExports}</strong></div>
                  <div><span className="helper-text">Recent Runs</span><strong>{value.reportSummary.recentRuns}</strong></div>
                </div>
              ) : null}
              {viewMode === 'Project Queue' ? (
                <div className="workspace-card-list">
                  {value.projectDrilldowns
                    .filter((project) => project.exportWatchCount > 0 || project.pendingInvoiceValue > 0 || project.overdueReceivables > 0)
                    .slice(0, 5)
                    .map((project) => (
                      <PageDataRow
                        key={project.projectId}
                        title={<div className="row-title"><strong>{project.projectName}</strong><Badge tone={project.exportWatchCount > 0 ? 'warning' : project.overdueReceivables > 0 ? 'danger' : 'info'}>{project.exportWatchCount > 0 ? 'export watch' : project.overdueReceivables > 0 ? 'overdue' : 'pending'}</Badge></div>}
                        detail={`${project.clientName} · ${project.currentPhase}`}
                        meta={<><span>{formatCurrency(project.pendingInvoiceValue)} pending</span><span>{formatCurrency(project.overdueReceivables)} overdue</span></>}
                      />
                    ))}
                </div>
              ) : null}
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
