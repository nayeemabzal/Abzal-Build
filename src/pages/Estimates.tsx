import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import type { EstimatorActionId } from '../components/estimates/EstimatorActionWorkspace'

const NewProjectWizard = lazy(
  () => import('../components/projects/NewProjectWizard'),
)
import {
  ProjectsActivePane,
  ProjectsCommandHeader,
  ProjectsContextRail,
  ProjectsModeRail,
  ProjectsPanelSection,
  ProjectsStatusStrip,
  ProjectsWorkspaceFeed,
  ProjectsWorkspaceFeedRow,
  ProjectsWorkspaceShell,
} from '../components/projects/ProjectsWorkspaceLayout'
import { PageInlineState, PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
import { FeatureGatePanel } from '../components/page/FeatureGatePanel'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { useBuildView } from '../lib/hooks/useBuildView'
import { useFeatureGate } from '../lib/hooks/useFeatureGate'
import type { EstimateWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate, formatCurrency, formatPercent } from '../utils/format'
import {
  getEstimateDetailPath,
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'
import { getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const EstimatorActionWorkspace = lazy(() => import('../components/estimates/EstimatorActionWorkspace'))

const focusFilters = [
  { id: 'all', label: 'All' },
  { id: 'quick', label: 'Quick' },
  { id: 'detailed', label: 'Detailed' },
  { id: 'proposal-ready', label: 'Proposal Ready' },
  { id: 'internal-budget', label: 'Internal Budget' },
  { id: 'approved', label: 'Approved' },
  { id: 'quote-linked', label: 'Quote Linked' },
] as const

const groupingFilters = [
  { id: 'all', label: 'All Grouping' },
  { id: 'phase', label: 'Phase' },
  { id: 'division', label: 'Division' },
  { id: 'area', label: 'Area' },
  { id: 'budget-bucket', label: 'Budget Buckets' },
] as const

const modeFilters = [
  { id: 'all', label: 'All Modes' },
  { id: 'quick', label: 'Quick' },
  { id: 'detailed', label: 'Detailed' },
] as const

const outputFilters = [
  { id: 'all', label: 'All Outputs' },
  { id: 'customer-proposal', label: 'Customer Proposal' },
  { id: 'internal-budget', label: 'Internal Budget' },
] as const

const paneViews = ['Queue', 'Coverage', 'Quote Support'] as const

type FocusFilter = (typeof focusFilters)[number]['id']
type GroupingFilter = (typeof groupingFilters)[number]['id']
type ModeFilter = (typeof modeFilters)[number]['id']
type OutputFilter = (typeof outputFilters)[number]['id']
type PaneView = (typeof paneViews)[number]

function getEstimateTone(item: EstimateWorkspaceItem) {
  if (item.estimate.status === 'approved') return 'success' as const
  if (item.estimate.status === 'sent') return 'warning' as const
  if (item.internalBudgetMode) return 'info' as const
  return 'neutral' as const
}

export default function Estimates() {
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const scopedClientId = searchParams.get('client') ?? undefined
  const scopedPreconstructionId = searchParams.get('preconstruction') ?? undefined
  const [focus, setFocus] = useState<FocusFilter>('all')
  const [groupingMode, setGroupingMode] = useState<GroupingFilter>('all')
  const [estimateMode, setEstimateMode] = useState<ModeFilter>('all')
  const [customerOutputMode, setCustomerOutputMode] = useState<OutputFilter>('all')
  const [paneView, setPaneView] = useState<PaneView>('Queue')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<EstimatorActionId | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const deferredQuery = useDeferredValue(query)

  // Plan-tier gate: if the Estimates module is locked or disabled for this
  // workspace, fall back to the shared FeatureGatePanel instead of loading
  // the estimator workspace. Loading/unknown/enabled pass through to the
  // existing behavior so non-gated users see no difference.
  const estimatesGate = useFeatureGate('estimates')

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.estimates.getEstimateWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        groupingMode,
        estimateMode,
        customerOutputMode,
        projectId: scopedProjectId,
        clientId: scopedClientId,
      }),
    [
      deferredQuery,
      focus,
      groupingMode,
      estimateMode,
      customerOutputMode,
      scopedProjectId,
      scopedClientId,
    ],
  )

  const filteredItems = useMemo(() => {
    if (!value) return []
    return value.items.filter((item) =>
      scopedPreconstructionId ? item.estimate.linkedPreconstructionId === scopedPreconstructionId : true,
    )
  }, [scopedPreconstructionId, value])

  useEffect(() => {
    if (!filteredItems.length) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !filteredItems.some((item) => item.estimate.id === selectedId)) {
      setSelectedId(filteredItems[0].estimate.id)
    }
  }, [filteredItems, selectedId])

  if (estimatesGate.status === 'locked' || estimatesGate.status === 'disabled') {
    return <FeatureGatePanel gate={estimatesGate} moduleLabel="Estimates" />
  }

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading estimates" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Estimator data is not available in the current provider mode"
          detail={error ?? 'The Build estimator service could not return a local estimate workspace in the current provider mode.'}
          actions={
            <div className="button-row">
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const selectedItem = filteredItems.find((item) => item.estimate.id === selectedId) ?? filteredItems[0] ?? null
  const noResults = !loading && filteredItems.length === 0
  const visibleSellTotal = filteredItems.reduce((total, item) => total + item.sellTotal, 0)
  const visibleInternalCost = filteredItems.reduce((total, item) => total + item.internalCostTotal, 0)
  const visibleApproved = filteredItems.filter((item) => item.estimate.status === 'approved').length
  const visibleQuotes = value.vendorQuotes.filter((quote) =>
    filteredItems.some((item) => item.estimate.vendorQuoteIds.includes(quote.id)),
  )
  const scopedProjectCoverage = scopedProjectId
    ? value.projectCoverage.find((entry) => entry.projectId === scopedProjectId) ?? null
    : null

  const workspaceDescription = scopedProjectId
    ? `${selectedItem?.linkedProject?.name ?? 'This project'} is scoped here, so estimate versions, internal cost posture, vendor quotes, and proposal follow-through stay attached to one project workspace.`
    : scopedPreconstructionId
      ? 'Estimate shaping tied to preconstruction workflow.'
      : "Scope, cost, markup, quotes, and proposals in one place."

  const selectedEstimatePath = selectedItem
    ? getEstimateDetailPath(selectedItem.estimate.id, {
        projectId: selectedItem.estimate.projectId ?? undefined,
        clientId: selectedItem.estimate.clientId ?? undefined,
        preconstructionId: selectedItem.estimate.linkedPreconstructionId ?? undefined,
      })
    : null
  const selectedProjectPath = selectedItem?.estimate.projectId
    ? getProjectDetailPath(selectedItem.estimate.projectId, 'Estimating')
    : null
  const selectedFinancePath = selectedItem?.estimate.projectId
    ? getProjectScopedModulePath(selectedItem.estimate.projectId, 'finance')
    : null

  const selectedSummaryLine = selectedItem
    ? `${selectedItem.estimate.estimateNumber} · ${selectedItem.estimate.groupingMode} grouping · ${selectedItem.totalLineItems} lines · ${selectedItem.linkedVendorQuotes.length} quote packet${selectedItem.linkedVendorQuotes.length === 1 ? '' : 's'}`
    : 'Select an estimate to restore version posture, grouped scope, and proposal output context.'

  const queueContent = noResults ? (
    <PageStatePanel
      kind="no-results"
      eyebrow="Estimator Queue"
      title="No estimates are visible in the current filter"
      detail="Try another focus, grouping, or output filter, or clear the current search terms."
    />
  ) : filteredItems.length ? (
    <ProjectsWorkspaceFeed>
      {filteredItems.map((item) => (
        <ProjectsWorkspaceFeedRow
          key={item.estimate.id}
          eyebrow={item.estimate.estimateNumber}
          title={
            <span className="row-title">
              <span>{item.estimate.title}</span>
              <Badge tone={getEstimateTone(item)}>{item.estimate.status}</Badge>
              <PageTag tone={item.internalBudgetMode ? 'info' : 'success'}>
                {item.internalBudgetMode ? 'budget output' : 'proposal output'}
              </PageTag>
            </span>
          }
          detail={item.attentionNote}
          meta={
            <>
              <span>{item.estimate.groupingMode}</span>
              <span>{formatCompactDate(item.activeVersion.pricingDate)}</span>
              <span>{item.totalLineItems} lines</span>
              <span>{item.linkedProject?.name ?? item.estimate.projectName ?? 'standalone estimate'}</span>
            </>
          }
          to={getEstimateDetailPath(item.estimate.id, {
            projectId: item.estimate.projectId ?? undefined,
            clientId: item.estimate.clientId ?? undefined,
            preconstructionId: item.estimate.linkedPreconstructionId ?? undefined,
          })}
          side={
            <div className="estimate-row-side">
              <strong>{formatCurrency(item.sellTotal)}</strong>
              <span>
                {item.internalBudgetMode
                  ? `${formatCurrency(item.internalCostTotal)} cost baseline`
                  : `${formatPercent(item.grossMargin)} margin`}
              </span>
              <button
                className={selectedId === item.estimate.id ? 'button' : 'button button-secondary'}
                type="button"
                onClick={(event) => {
                  event.preventDefault()
                  event.stopPropagation()
                  setSelectedId(item.estimate.id)
                }}
              >
                {selectedId === item.estimate.id ? 'Previewing' : 'Preview'}
              </button>
            </div>
          }
        />
      ))}
    </ProjectsWorkspaceFeed>
  ) : (
    <div className="projects-empty-pane">
      <strong>No estimates are visible yet</strong>
      <p>Start by creating a project, then add a quick budget or detailed estimate to it.</p>
      <div className="projects-inline-actions">
        <button className="button" type="button" onClick={() => setWizardOpen(true)}>
          New Project
        </button>
        <button className="button button-secondary" type="button" onClick={() => setActiveAction('quick-budget')}>
          Quick Budget
        </button>
      </div>
    </div>
  )

  const coverageContent = scopedProjectCoverage ? (
    <ProjectsWorkspaceFeed>
      <ProjectsWorkspaceFeedRow
        eyebrow="Scoped Project"
        title={scopedProjectCoverage.projectName}
        detail={`${scopedProjectCoverage.clientName} · ${scopedProjectCoverage.estimateCount} estimate row${scopedProjectCoverage.estimateCount === 1 ? '' : 's'}`}
        meta={
          <>
            <span>Sell {formatCurrency(scopedProjectCoverage.sellTotal)}</span>
            <span>Cost {formatCurrency(scopedProjectCoverage.internalCostTotal)}</span>
            <span>{scopedProjectCoverage.approvedCount} approved</span>
          </>
        }
        side={
          <PageTag tone={scopedProjectCoverage.internalBudgetMode ? 'info' : 'success'}>
            {scopedProjectCoverage.internalBudgetMode ? 'budget' : 'proposal'}
          </PageTag>
        }
      />
    </ProjectsWorkspaceFeed>
  ) : value.projectCoverage.length ? (
    <ProjectsWorkspaceFeed>
      {value.projectCoverage.slice(0, 8).map((coverage) => (
        <ProjectsWorkspaceFeedRow
          key={coverage.projectId}
          eyebrow="Project Coverage"
          title={coverage.projectName}
          detail={`${coverage.clientName} · ${coverage.estimateCount} estimate row${coverage.estimateCount === 1 ? '' : 's'}`}
          meta={
            <>
              <span>Sell {formatCurrency(coverage.sellTotal)}</span>
              <span>Cost {formatCurrency(coverage.internalCostTotal)}</span>
            </>
          }
          to={getProjectDetailPath(coverage.projectId, 'Estimating')}
          side={
            <PageTag tone={coverage.internalBudgetMode ? 'info' : 'success'}>
              {coverage.internalBudgetMode ? 'budget' : 'proposal'}
            </PageTag>
          }
        />
      ))}
    </ProjectsWorkspaceFeed>
  ) : (
    <div className="projects-empty-pane">
      <strong>No project-linked estimate coverage is visible</strong>
      <p>Estimate-to-project continuity will show here once visible estimate rows tie back to local projects.</p>
    </div>
  )

  const quoteContent = visibleQuotes.length ? (
    <ProjectsWorkspaceFeed>
      {visibleQuotes.slice(0, 8).map((quote) => (
        <ProjectsWorkspaceFeedRow
          key={quote.id}
          eyebrow={quote.documentType}
          title={
            <span className="row-title">
              <span>{quote.vendorName}</span>
              <Badge tone="info">quote</Badge>
            </span>
          }
          detail={`${quote.quoteNumber} · ${quote.notes}`}
          meta={
            <>
              <span>{formatCompactDate(quote.quoteDate)}</span>
              <span>{quote.lineItemCount} lines</span>
              <span>{quote.projectName ?? 'planning-stage quote'}</span>
            </>
          }
          side={<strong>{formatCurrency(quote.total)}</strong>}
        />
      ))}
    </ProjectsWorkspaceFeed>
  ) : (
    <div className="projects-empty-pane">
      <strong>No supplier quote packets are visible</strong>
      <p>Quote-linked estimate support will show here once local quote packets are staged against the visible estimate scope.</p>
    </div>
  )

  const activePaneContent =
    paneView === 'Coverage'
      ? coverageContent
      : paneView === 'Quote Support'
        ? quoteContent
        : queueContent

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Estimator Workspace"
          subtitle={workspaceDescription}
          meta={
            <>
              <PageTag tone="neutral">{getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button className="button" type="button" onClick={() => setActiveAction('quick-budget')}>
                Quick Budget
              </button>
              <button className="button button-secondary" type="button" onClick={() => setActiveAction('detailed-estimate')}>
                Detailed Estimate
              </button>
              <button className="button button-secondary" type="button" onClick={() => setActiveAction('import-quote')}>
                Import Quote
              </button>
              <button className="button button-secondary" type="button" onClick={() => setActiveAction('generate-proposal')}>
                Generate Proposal
              </button>
              <button className="button button-secondary" type="button" onClick={() => setWizardOpen(true)}>
                New Project
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip
          items={[
            { id: 'visible', label: 'Visible Estimates', value: `${filteredItems.length}`, detail: 'estimate rows in the current scope', tone: 'info' },
            { id: 'sell', label: 'Sell Total', value: formatCurrency(visibleSellTotal), detail: 'customer-facing or budget output', tone: 'success' },
            { id: 'cost', label: 'Internal Cost', value: formatCurrency(visibleInternalCost), detail: 'protected cost baseline', tone: 'warning' },
            { id: 'approved', label: 'Approved', value: `${visibleApproved}`, detail: 'versions ready for baseline carryover', tone: visibleApproved ? 'success' : 'neutral' },
            { id: 'quotes', label: 'Quote Support', value: `${visibleQuotes.length}`, detail: 'supplier packets linked into scope', tone: visibleQuotes.length ? 'info' : 'neutral' },
          ]}
        />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Focus" subtitle="Keep one estimating lens active at a time.">
              <div className="projects-mode-list">
                {focusFilters.map((filterOption) => (
                  <button key={filterOption.id} className={`projects-mode-button${focus === filterOption.id ? ' active' : ''}`} type="button" onClick={() => setFocus(filterOption.id)}>
                    {filterOption.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Grouping + Mode" subtitle="Trade-neutral estimate structure for Build.">
              <div className="projects-mode-list">
                {groupingFilters.map((filterOption) => (
                  <button key={filterOption.id} className={`projects-mode-button${groupingMode === filterOption.id ? ' active' : ''}`} type="button" onClick={() => setGroupingMode(filterOption.id)}>
                    {filterOption.label}
                  </button>
                ))}
                {modeFilters.map((filterOption) => (
                  <button key={filterOption.id} className={`projects-mode-button${estimateMode === filterOption.id ? ' active' : ''}`} type="button" onClick={() => setEstimateMode(filterOption.id)}>
                    {filterOption.label}
                  </button>
                ))}
                {outputFilters.map((filterOption) => (
                  <button key={filterOption.id} className={`projects-mode-button${customerOutputMode === filterOption.id ? ' active' : ''}`} type="button" onClick={() => setCustomerOutputMode(filterOption.id)}>
                    {filterOption.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>
            <ProjectsPanelSection title="Selected Actions" subtitle="Keep the next estimating move one click away.">
              {selectedItem ? (
                <div className="projects-mode-list">
                  {selectedProjectPath ? (
                    <Link className="projects-mode-button active" to={selectedProjectPath}>
                      Project Workspace
                    </Link>
                  ) : null}
                  {selectedFinancePath ? (
                    <Link className="projects-mode-button" to={selectedFinancePath}>
                      Budget / Finance
                    </Link>
                  ) : null}
                  {selectedEstimatePath ? (
                    <Link className="projects-mode-button" to={selectedEstimatePath}>
                      Routed Estimate
                    </Link>
                  ) : null}
                </div>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select an estimate to restore workspace follow-through.</p>
                </div>
              )}
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Projects"
            title="Estimator Workbench"
            subtitle="One active Build estimating workspace for grouped scope, vendor quote support, proposal output, and budget carryover."
            actions={
              <div className="button-row">
                {selectedProjectPath ? (
                  <Link className="button button-secondary" to={selectedProjectPath}>
                    Back To Project
                  </Link>
                ) : null}
                <button className="button button-secondary" type="button" onClick={refresh}>
                  Refresh
                </button>
                {selectedEstimatePath ? (
                  <Link className="button" to={selectedEstimatePath}>
                    Open Routed Estimate
                  </Link>
                ) : null}
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search estimates</span>
                <input
                  aria-label="Search estimates"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Estimate, project, client, group, or note"
                  type="search"
                />
              </label>
              <div className="projects-pane-toolbar-controls">
                <label className="projects-select-shell">
                  <span>Pane</span>
                  <select
                    className="projects-select"
                    value={paneView}
                    onChange={(event) => setPaneView(event.target.value as PaneView)}
                  >
                    {paneViews.map((view) => (
                      <option key={view} value={view}>
                        {view}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="projects-spotlight-surface">
              <div className="projects-spotlight-header">
                <div>
                  <span className="projects-spotlight-eyebrow">Focused Estimate</span>
                  <h3>{selectedItem?.estimate.title ?? 'No estimate selected'}</h3>
                  <p>{selectedSummaryLine}</p>
                </div>
                {selectedItem ? (
                  <div className="projects-inline-actions">
                    {selectedFinancePath ? (
                      <Link className="button button-secondary" to={selectedFinancePath}>
                        Budget Watch
                      </Link>
                    ) : null}
                    {selectedProjectPath ? (
                      <Link className="button button-secondary" to={selectedProjectPath}>
                        Project
                      </Link>
                    ) : null}
                    {selectedEstimatePath ? (
                      <Link className="button" to={selectedEstimatePath}>
                        Estimate Detail
                      </Link>
                    ) : null}
                  </div>
                ) : null}
              </div>

              <div className="projects-spotlight-strip">
                <div className="projects-spotlight-strip-item">
                  <span>Sell total</span>
                  <strong>{formatCurrency(selectedItem?.sellTotal ?? 0)}</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Internal cost</span>
                  <strong>{formatCurrency(selectedItem?.internalCostTotal ?? 0)}</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Gross margin</span>
                  <strong>{formatPercent(selectedItem?.grossMargin ?? 0)}</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Active version</span>
                  <strong>{selectedItem ? `v${selectedItem.activeVersion.versionNumber}` : 'None'}</strong>
                </div>
              </div>

              <div className="projects-spotlight-module-row">
                {paneViews.map((view) => (
                  <button
                    key={view}
                    className={`projects-spotlight-module-button${paneView === view ? ' active' : ''}`}
                    type="button"
                    onClick={() => setPaneView(view)}
                  >
                    {view}
                  </button>
                ))}
              </div>
            </div>

            {activeAction ? (
              <ProjectsPanelSection
                title="Estimator Action"
                subtitle="Open action-time estimating tools without leaving the current queue."
                actions={
                  <button className="button button-secondary" type="button" onClick={() => setActiveAction(null)}>
                    Close Action
                  </button>
                }
              >
                <Suspense
                  fallback={
                    <PageInlineState
                      tone="info"
                      title="Loading estimator action"
                      detail="Heavier estimating action panels now load only when you open them."
                    />
                  }
                >
                  <EstimatorActionWorkspace actionId={activeAction} view={value} selectedItem={selectedItem} />
                </Suspense>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection
              title={paneView === 'Coverage' ? 'Project Coverage' : paneView === 'Quote Support' ? 'Vendor Quote Support' : 'Estimate Queue'}
              subtitle={
                paneView === 'Coverage'
                  ? 'Keep estimating attached to projects, budgets, and later actual-vs-estimate follow-through.'
                  : paneView === 'Quote Support'
                    ? 'Quote packets stay in planning and estimate support instead of being forced into expense flow.'
                    : 'Grouped estimates and proposal posture stay dense and project-linked.'
              }
            >
              {activePaneContent}
            </ProjectsPanelSection>
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Estimate"
              subtitle="The current estimate spotlight keeps project, owner, and version posture visible."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    title={selectedItem.linkedProject?.name ?? selectedItem.estimate.projectName ?? 'Standalone Estimate'}
                    detail={selectedItem.linkedClient?.name ?? selectedItem.estimate.clientName ?? selectedItem.estimate.ownerType}
                    meta={
                      <>
                        <span>{selectedItem.estimate.estimateNumber}</span>
                        <span>{selectedItem.estimate.groupingMode}</span>
                        <span>{selectedItem.estimate.estimateMode}</span>
                      </>
                    }
                    side={<PageTag tone={selectedItem.internalBudgetMode ? 'info' : 'success'}>{selectedItem.internalBudgetMode ? 'budget' : 'proposal'}</PageTag>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Active version"
                    title={selectedItem.activeVersion.name}
                    detail={`${selectedItem.activeVersion.scopeGroups.length} groups · ${selectedItem.totalLineItems} lines`}
                    meta={
                      <>
                        <span>{formatCompactDate(selectedItem.activeVersion.pricingDate)}</span>
                        <span>{selectedItem.activeVersion.status}</span>
                      </>
                    }
                    side={<Badge tone={getEstimateTone(selectedItem)}>{selectedItem.estimate.status}</Badge>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Output posture"
                    title={selectedItem.outputSummary.customerOutputMode}
                    detail={`${selectedItem.outputSummary.assumptionCount} assumptions · ${selectedItem.outputSummary.exclusionCount} exclusions`}
                    side={<PageTag tone={selectedItem.outputSummary.hidesInternalCosts ? 'success' : 'warning'}>{selectedItem.outputSummary.hidesInternalCosts ? 'cost hidden' : 'cost visible'}</PageTag>}
                  />
                </ProjectsWorkspaceFeed>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select an estimate to restore the estimating briefing rail.</p>
                </div>
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Versions + Output"
              subtitle="Versioning, proposal readiness, and workflow paths stay beside the active queue."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.versionSummaries.slice(0, 3).map((version) => (
                    <ProjectsWorkspaceFeedRow
                      key={version.id}
                      eyebrow="Version"
                      title={version.label}
                      detail={`${formatCompactDate(version.pricingDate)} · ${formatPercent(version.grossMargin)} margin`}
                      side={<Badge tone={version.isActive ? 'success' : 'neutral'}>{version.status}</Badge>}
                    />
                  ))}
                  {selectedItem.workflowPaths.slice(0, 3).map((path) => (
                    <ProjectsWorkspaceFeedRow
                      key={path.id}
                      eyebrow="Workflow"
                      title={path.label}
                      detail={path.detail}
                      to={path.route}
                      side={<Badge tone={getTristateTone(path.status)}>{path.status}</Badge>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>No selected estimate version to inspect yet.</p>
                </div>
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Template + Quote Coverage"
              subtitle="Company defaults and supplier pricing stay attached without forcing a standalone estimator."
            >
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Markup Profiles"
                  title={`${value.markupProfiles.length} reusable pricing profile${value.markupProfiles.length === 1 ? '' : 's'}`}
                  detail="Reusable pricing posture staged locally for company defaults."
                  side={<PageTag tone="info">{value.markupProfiles.length}</PageTag>}
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Templates"
                  title={`${value.templates.length} template / assemblies`}
                  detail="Trade-neutral starter estimate structures for remodel, GC, and internal-budget work."
                  side={<PageTag tone="info">{value.templates.length}</PageTag>}
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Quote Support"
                  title={`${visibleQuotes.length} vendor quote packet${visibleQuotes.length === 1 ? '' : 's'}`}
                  detail="Supplier pricing stays in planning and estimating instead of posting straight to expense flow."
                  side={<PageTag tone={visibleQuotes.length ? 'success' : 'neutral'}>{visibleQuotes.length}</PageTag>}
                />
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>

      {wizardOpen
        ? createPortal(
            <Suspense fallback={null}>
              <NewProjectWizard onClose={() => setWizardOpen(false)} />
            </Suspense>,
            document.body,
          )
        : null}
    </PageShell>
  )
}
