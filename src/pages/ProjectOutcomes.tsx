import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Card from '../components/Card'
import ProjectOutcomeActionWorkspace, {
  type ProjectOutcomeActionId,
} from '../components/projectOutcomes/ProjectOutcomeActionWorkspace'
import ProjectOutcomeDetailPanel from '../components/projectOutcomes/ProjectOutcomeDetailPanel'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageDataRow,
  PageHero,
  PageInlineState,
  PageSection,
  PageShell,
  PageSplitLayout,
  PageStatePanel,
  PageStat,
  PageStatStrip,
  PageTag,
  PageToolbar,
  PageToolbarRow,
  PageWorkspaceStage,
} from '../components/page/PageKit'
import type { BuildProjectOutcomeFocus } from '../lib/data/backendTypes'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { ProjectOutcomeWorkspaceItem } from '../lib/services/contracts'
import { formatCurrency } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'
import {
  getProjectDispositionTarget,
  getProjectDisplayType,
  getProjectOutcomeValue,
} from '../utils/projectFinancialMode'

const focusFilters: Array<{ id: BuildProjectOutcomeFocus; label: string }> = [
  { id: 'all', label: 'All Outcome Jobs' },
  { id: 'budget-only', label: 'Budget-Only' },
  { id: 'hybrid', label: 'Hybrid' },
  { id: 'ready-for-sale', label: 'Ready For Sale' },
  { id: 'sale-watch', label: 'Sale Watch' },
  { id: 'closeout', label: 'Closeout' },
  { id: 'recorded', label: 'Recorded' },
]

const viewModes = ['Outcome Queue', 'Ready Lane', 'Recorded', 'By Project Type'] as const
type ProjectOutcomeViewMode = (typeof viewModes)[number]

function groupByProjectType(items: ProjectOutcomeWorkspaceItem[]) {
  const groups = new Map<string, ProjectOutcomeWorkspaceItem[]>()

  items.forEach((item) => {
    const key = getProjectDisplayType(item.project)
    groups.set(key, [...(groups.get(key) ?? []), item])
  })

  return [...groups.entries()]
    .map(([label, rows]) => ({
      label,
      rows,
      projectedOutcome: rows.reduce(
        (total, row) => total + getProjectOutcomeValue(row.project.finance),
        0,
      ),
      readyCount: rows.filter((row) => row.readyForSale).length,
      recordedCount: rows.filter((row) => row.recordedSale).length,
    }))
    .sort((left, right) => right.projectedOutcome - left.projectedOutcome)
}

export default function ProjectOutcomes() {
  const [searchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [focus, setFocus] = useState<BuildProjectOutcomeFocus>('all')
  const [viewMode, setViewMode] = useState<ProjectOutcomeViewMode>('Outcome Queue')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<ProjectOutcomeActionId | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.projectOutcomes.getProjectOutcomeWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  useEffect(() => {
    if (!value?.items.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !value.items.some((item) => item.project.id === selectedId)) {
      setSelectedId(value.items[0].project.id)
    }
  }, [selectedId, value])

  const selectedItem =
    value?.items.find((item) => item.project.id === selectedId) ?? value?.items[0] ?? null

  const groupedByProjectType = useMemo(
    () => (value ? groupByProjectType(value.items) : []),
    [value],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading project outcomes" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Project outcome data is not available in the current provider mode"
          detail={
            error ??
            'The project outcome service could not return a local budget-only / hybrid outcome workspace. Keep Build in mock mode until a dedicated backend exists.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const noResults =
    !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'
  const scopedProjectName =
    value.projectCoverage.find((project) => project.projectId === scopedProjectId)?.projectName ??
    selectedItem?.project.name ??
    null

  const renderOutcomeRow = (item: ProjectOutcomeWorkspaceItem) => (
    <PageDataRow
      key={item.project.id}
      onClick={() => setSelectedId(item.project.id)}
      active={item.project.id === selectedId}
      eyebrow={`${getProjectDisplayType(item.project)} · ${item.project.currentPhase}`}
      title={
        <div className="row-title">
          <strong>{item.project.name}</strong>
          <PageTag
            tone={
              item.project.financialMode === 'Budget-Only Project'
                ? 'info'
                : item.project.financialMode === 'Hybrid Project'
                  ? 'warning'
                  : 'neutral'
            }
          >
            {item.project.financialMode}
          </PageTag>
        </div>
      }
      detail={item.attentionNote}
      meta={
        <>
          <span>{item.project.clientName}</span>
          <span>Sale {formatCurrency(getProjectDispositionTarget(item.project.finance))}</span>
          <span>Projected {formatCurrency(getProjectOutcomeValue(item.project.finance))}</span>
        </>
      }
      side={
        <PageTag tone={item.attentionTone}>
          {item.recordedSale ? 'recorded' : item.readyForSale ? 'ready' : item.saleWatch ? 'watch' : 'active'}
        </PageTag>
      }
      actions={
        <PageActionBar compact>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => setSelectedId(item.project.id)}
          >
            Preview
          </button>
          <Link className="button button-secondary" to={getProjectDetailPath(item.project.id, 'Budget')}>
            Project
          </Link>
          <Link className="button button-secondary" to={getProjectScopedModulePath('/finance', item.project.id)}>
            Finance
          </Link>
        </PageActionBar>
      }
    />
  )

  return (
    <PageShell>
      <PageHero
        eyebrow="Financials"
        title="Project Outcomes"
        description={
          scopedProjectId && scopedProjectName
            ? `${scopedProjectName} is scoped here, so budget-only or hybrid exit posture stays tied to one project instead of reading like a detached investor spreadsheet.`
            : 'Project-linked exit, sale, and final outcome workspace for budget-only and hybrid jobs that need acquisition, carry, disposition, and net-result review without forcing customer-billing language.'
        }
        actions={
          <PageActionBar>
            {scopedProjectId ? (
              <>
                <Link className="button button-secondary" to={getProjectDetailPath(scopedProjectId, 'Budget')}>
                  Back To Project
                </Link>
                <Link className="button button-secondary" to="/project-outcomes">
                  All Projects
                </Link>
              </>
            ) : null}
            <button
              className="button"
              type="button"
              onClick={() => {
                setActiveAction('prepare-disposition')
                setFocus('ready-for-sale')
              }}
            >
              Prepare Disposition
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setActiveAction('record-sale')
                setFocus('recorded')
                setViewMode('Recorded')
              }}
            >
              Record Sale
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setActiveAction('compare-outcome')
                setFocus('sale-watch')
              }}
            >
              Compare Outcome
            </button>
            <button
              className="button button-secondary"
              type="button"
              onClick={() => {
                setActiveAction('closeout-outcome')
                setFocus('closeout')
              }}
            >
              Closeout Outcome
            </button>
          </PageActionBar>
        }
      >
        <PageActionGrid>
          <PageActionTile
            eyebrow="Ready"
            title={<strong>{value.summary.readyForSaleCount} ready for exit</strong>}
            detail="Projects already close to sale or disposition readiness and worth a tighter final packet review."
            context="This keeps closeout and outcome review tied to the job instead of turning it into a separate product."
            tone="success"
            active={focus === 'ready-for-sale'}
            onClick={() => {
              setFocus('ready-for-sale')
              setViewMode('Ready Lane')
            }}
          />
          <PageActionTile
            eyebrow="Sale Watch"
            title={<strong>{value.summary.saleWatchCount} sale targets need watch</strong>}
            detail="Projects missing sale assumptions, support records, or other final exit posture."
            context="Use this lane when the next move belongs in documents, closeout, or carry review."
            tone="warning"
            active={focus === 'sale-watch'}
            onClick={() => {
              setFocus('sale-watch')
              setViewMode('Outcome Queue')
            }}
          />
          <PageActionTile
            eyebrow="Carry"
            title={<strong>{value.summary.carryWatchCount} carry watches</strong>}
            detail="Hold-cost pressure that should stay visible inside the project money story."
            context="This keeps investment-style jobs honest without forcing invoice or balance-due widgets."
            tone="danger"
            active={focus === 'closeout'}
            onClick={() => {
              setFocus('closeout')
              setViewMode('Outcome Queue')
            }}
          />
          <PageActionTile
            eyebrow="Recorded"
            title={<strong>{value.summary.recordedCount} outcomes recorded</strong>}
            detail="Projects with an actual sale or final net result already staged in the local model."
            context="Useful for comparing projected and actual performance across flips, rehabs, and hybrid jobs."
            tone="info"
            active={viewMode === 'Recorded'}
            onClick={() => {
              setFocus('recorded')
              setViewMode('Recorded')
            }}
          />
        </PageActionGrid>

        <PageStatStrip compact>
          <PageStat label="Visible Projects" value={value.summary.totalProjects} detail="Budget-only and hybrid jobs in the current outcome scope" tone="info" />
          <PageStat label="Sale Target" value={formatCurrency(value.summary.saleTargetValue)} detail="Visible disposition target across the current scope" tone="neutral" />
          <PageStat label="Projected Outcome" value={formatCurrency(value.summary.projectedOutcomeValue)} detail="Projected net result across visible jobs" tone="success" />
          <PageStat label="Actual Outcome" value={formatCurrency(value.summary.actualOutcomeValue)} detail="Actual recorded net result where exit data already exists" tone="warning" />
          <PageStat label="Total Invested" value={formatCurrency(value.summary.investedValue)} detail="Capital currently tied up across the visible outcome scope" tone="neutral" />
        </PageStatStrip>
      </PageHero>

      <PageInlineState
        tone="info"
        title={getBuildProviderLabel(provider)}
        detail={`${getBuildProviderDetail(provider)} Outcomes stay local-only with budget-only and hybrid exit posture.`}
      />

      {/* Portfolio-level investor metrics */}
      {value.summary.investedValue > 0 ? (() => {
        const portfolioRoi = value.summary.investedValue > 0
          ? ((value.summary.projectedOutcomeValue / value.summary.investedValue) * 100)
          : 0
        const actualRoi = value.summary.actualOutcomeValue !== 0 && value.summary.investedValue > 0
          ? ((value.summary.actualOutcomeValue / value.summary.investedValue) * 100)
          : null
        return (
          <PageStatStrip compact>
            <PageStat label="Portfolio ROI" value={`${portfolioRoi.toFixed(1)}%`} detail="Projected return on total invested capital" tone={portfolioRoi > 0 ? 'success' : 'warning'} />
            {actualRoi !== null ? (
              <PageStat label="Actual ROI" value={`${actualRoi.toFixed(1)}%`} detail="Return on recorded outcomes" tone={actualRoi > 0 ? 'success' : 'danger'} />
            ) : null}
            <PageStat label="Active Capital" value={formatCurrency(value.summary.investedValue - value.summary.actualOutcomeValue)} detail="Capital still deployed across active jobs" tone="info" />
            <PageStat label="Exit Pipeline" value={String(value.summary.readyForSaleCount + value.summary.saleWatchCount)} detail="Jobs approaching sale or disposition" tone="warning" />
          </PageStatStrip>
        )
      })() : null}

      {scopedProjectId ? (
        <PageInlineState
          tone="warning"
          title="Project-scoped outcome view"
          detail="This workspace is narrowed to one project so exit readiness, carry watch, and final outcome review stay tied to the active job."
        />
      ) : null}

      <PageWorkspaceStage
        eyebrow="Action Workspace"
        title="Launch the next outcome move"
        description="Keep project outcome review compact until an operator explicitly opens disposition, sale, comparison, or closeout posture."
        active={Boolean(activeAction)}
        emptyTitle="Choose an outcome action to open the workspace"
        emptyDetail="The page defaults to a compact project-linked queue so budget-only and hybrid outcome review stays easy to scan before edit mode opens."
        emptyActions={
          <PageActionBar compact>
            <button className="button" type="button" onClick={() => setActiveAction('prepare-disposition')}>
              Prepare Disposition
            </button>
            <button className="button button-secondary" type="button" onClick={() => setActiveAction('compare-outcome')}>
              Compare Outcome
            </button>
          </PageActionBar>
        }
        actions={
          activeAction ? (
            <PageActionBar compact>
              <button className="button button-secondary" type="button" onClick={() => setActiveAction(null)}>
                Close Workspace
              </button>
            </PageActionBar>
          ) : undefined
        }
      >
        {activeAction ? (
          <ProjectOutcomeActionWorkspace
            actionId={activeAction}
            selectedItem={selectedItem}
            view={value}
          />
        ) : null}
      </PageWorkspaceStage>

      <PageToolbar compact>
        <PageToolbarRow>
          <input
            aria-label="Search project outcomes"
            className="input"
            placeholder="Search project, client, type, phase, or outcome note"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
          />
        </PageToolbarRow>
        <PageToolbarRow scroll>
          {focusFilters.map((filter) => (
            <button
              key={filter.id}
              className={`button${focus === filter.id ? '' : ' button-secondary'}`}
              type="button"
              onClick={() => setFocus(filter.id)}
            >
              {filter.label}
            </button>
          ))}
        </PageToolbarRow>
        <PageToolbarRow scroll>
          {viewModes.map((mode) => (
            <button
              key={mode}
              className={`button${viewMode === mode ? '' : ' button-secondary'}`}
              type="button"
              onClick={() => setViewMode(mode)}
            >
              {mode}
            </button>
          ))}
          {scopedProjectId ? (
            <Link className="button button-secondary" to="/project-outcomes">
              Clear Scope
            </Link>
          ) : null}
        </PageToolbarRow>
      </PageToolbar>

      {noResults ? (
        <PageStatePanel
          kind="no-results"
          eyebrow="Project Outcomes"
          title="No projects match the current outcome controls"
          detail="Clear the search or widen the current focus to bring budget-only and hybrid outcome rows back into the workbench."
          actions={
            <PageActionBar compact>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setQuery('')
                  setFocus('all')
                  setViewMode('Outcome Queue')
                }}
              >
                Reset Controls
              </button>
            </PageActionBar>
          }
        />
      ) : emptyState ? (
        <PageStatePanel
          kind="empty"
          eyebrow="Project Outcomes"
          title="No outcome-ready projects are staged yet"
          detail="Add budget-only or hybrid projects with acquisition, carry, or disposition posture to activate this workspace."
        />
      ) : (
        <PageSplitLayout
          main={
            <>
              <PageSection
                eyebrow="Outcome Queue"
                title={
                  viewMode === 'Ready Lane'
                    ? 'Ready For Sale'
                    : viewMode === 'Recorded'
                      ? 'Recorded Outcome'
                      : viewMode === 'By Project Type'
                        ? 'By Project Type'
                        : 'Project Outcome Queue'
                }
                description={
                  viewMode === 'Ready Lane'
                    ? 'Projects where exit, sale, or final net-result review is close to a real next move.'
                    : viewMode === 'Recorded'
                      ? 'Jobs where a sale or final outcome is already recorded in the local model.'
                      : viewMode === 'By Project Type'
                        ? 'Group outcome review by project type so flips, remodels, and rental turns stay easy to compare.'
                        : 'Compact row-first queue for acquisition, carry, sale target, and net-result posture across budget-only and hybrid jobs.'
                }
              >
                {viewMode === 'By Project Type' ? (
                  <div className="detail-card-grid">
                    {groupedByProjectType.map((group) => (
                      <Card
                        key={group.label}
                        title={group.label}
                        subtitle={`${group.rows.length} projects · ${group.readyCount} ready · ${group.recordedCount} recorded`}
                      >
                        <div className="stack">{group.rows.map((item) => renderOutcomeRow(item))}</div>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="stack">
                    {(viewMode === 'Ready Lane'
                      ? value.readyLane
                      : viewMode === 'Recorded'
                        ? value.recordedLane
                        : value.items
                    ).map((item) => renderOutcomeRow(item))}
                  </div>
                )}
              </PageSection>

              <div className="detail-card-grid">
                <Card
                  title="Sale / Carry Watch"
                  subtitle="Projects where sale assumptions, carry pressure, or supporting records still need follow-through."
                >
                  <div className="stack">
                    {value.saleWatchLane.length ? (
                      value.saleWatchLane.map((item) => (
                        <PageDataRow
                          key={item.project.id}
                          onClick={() => setSelectedId(item.project.id)}
                          title={<strong>{item.project.name}</strong>}
                          detail={`${item.project.clientName} · ${item.attentionNote}`}
                          side={<PageTag tone={item.attentionTone}>{item.project.currentPhase}</PageTag>}
                        />
                      ))
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No sale-watch projects"
                        detail="The visible outcome scope is not carrying sale-target or carrying-cost pressure right now."
                      />
                    )}
                  </div>
                </Card>

                <Card
                  title="Project Coverage"
                  subtitle="Outcome posture grouped back to the project shell, not a detached reporting surface."
                >
                  <div className="stack">
                    {value.projectCoverage.map((project) => (
                      <PageDataRow
                        key={project.projectId}
                        to={getProjectDetailPath(project.projectId, 'Budget')}
                        eyebrow={`${project.projectType} · ${project.financialMode}`}
                        title={<strong>{project.projectName}</strong>}
                        detail={`${project.clientName} · ${project.currentPhase}`}
                        meta={
                          <>
                            <span>Target {formatCurrency(project.saleTarget)}</span>
                            <span>Projected {formatCurrency(project.projectedOutcome)}</span>
                            <span>Actual {formatCurrency(project.actualOutcome)}</span>
                          </>
                        }
                        side={
                          <PageTag
                            tone={
                              project.recordedSale
                                ? 'success'
                                : project.readyForSale
                                  ? 'info'
                                  : project.carryWatch
                                    ? 'warning'
                                    : 'neutral'
                            }
                          >
                            {project.recordedSale ? 'recorded' : project.readyForSale ? 'ready' : project.carryWatch ? 'carry' : 'active'}
                          </PageTag>
                        }
                      />
                    ))}
                  </div>
                </Card>
              </div>
            </>
          }
          side={<ProjectOutcomeDetailPanel item={selectedItem} />}
        />
      )}

      <PageStatePanel
        kind="upgrade"
        eyebrow="Execution Posture"
        title="Live sale posting, export packs, and remote outcome retention remain intentionally blocked"
        detail="This pass adds a real local project outcome workspace, but live sale recording, investor export packs, remote audit retention, and backend-backed disposition reporting still wait on a dedicated Build backend."
      >
        <ul className="page-state-list">
          <li>No live sale writes, export packets, remote reporting, or backend-backed outcome retention were introduced.</li>
          <li>Outcome posture stays project-linked and respects budget-only and hybrid jobs without breaking revenue projects.</li>
          <li>Future investor and disposition reporting must use Build-only backend resources and auth, never Volt reuse.</li>
        </ul>
      </PageStatePanel>
    </PageShell>
  )
}
