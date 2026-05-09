import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import type { PreconstructionActionId } from '../components/preconstruction/PreconstructionActionWorkspace'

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
  type ProjectsStatusItem,
} from '../components/projects/ProjectsWorkspaceLayout'
import { PageInlineState, PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import type { PreconstructionWorkspaceItem } from '../lib/services/contracts'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate, formatCurrency } from '../utils/format'
import {
  getEstimateWorkspacePath,
  getPreconstructionDetailPath,
  getProjectDetailPath,
} from '../utils/projectDetailRouting'
import {
  getPreconstructionPrimaryMetric,
  getPreconstructionSecondaryMetric,
} from '../utils/projectFinancialMode'
import { getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const PreconstructionActionWorkspace = lazy(
  () => import('../components/preconstruction/PreconstructionActionWorkspace'),
)

const focusFilters = [
  { id: 'all', label: 'All' },
  { id: 'inquiry', label: 'Inquiry' },
  { id: 'estimating', label: 'Estimating' },
  { id: 'proposal', label: 'Proposal' },
  { id: 'approval-watch', label: 'Approval Watch' },
  { id: 'ready-to-convert', label: 'Ready To Convert' },
  { id: 'converted', label: 'Converted' },
  { id: 'investor', label: 'Investor' },
  { id: 'owner-builder', label: 'Owner-Builder' },
] as const

const ownerFilters = [
  { id: 'all', label: 'All Owners' },
  { id: 'homeowner', label: 'Homeowners' },
  { id: 'investor', label: 'Investors' },
  { id: 'owner-builder', label: 'Owner-Builders' },
  { id: 'commercial-owner', label: 'Commercial' },
] as const

const paneViews = [
  { id: 'queue', label: 'Opportunity Queue' },
  { id: 'approvals', label: 'Approval Watch' },
  { id: 'conversion', label: 'Conversion Handoff' },
] as const

type FocusFilter = (typeof focusFilters)[number]['id']
type OwnerFilter = (typeof ownerFilters)[number]['id']
type PaneView = (typeof paneViews)[number]['id']

function getRowStatus(item: PreconstructionWorkspaceItem) {
  if (item.readyToConvert) return 'ready'
  if (item.approvalsWaiting) return 'watch'
  if (item.conversionBlocked) return 'blocked'
  return 'ready'
}

function getStageTone(item: PreconstructionWorkspaceItem) {
  if (item.readyToConvert) return 'success' as const
  if (item.approvalsWaiting) return 'warning' as const
  if (item.converted) return 'info' as const
  return 'neutral' as const
}

export default function Preconstruction() {
  const [searchParams] = useSearchParams()
  const scopedClientId = searchParams.get('client') ?? undefined
  const scopedRecordId = searchParams.get('record') ?? undefined
  const [focus, setFocus] = useState<FocusFilter>('all')
  const [ownerType, setOwnerType] = useState<OwnerFilter>('all')
  const [paneView, setPaneView] = useState<PaneView>('queue')
  const [query, setQuery] = useState('')
  const [selectedRecordId, setSelectedRecordId] = useState<string | null>(scopedRecordId ?? null)
  const [activeAction, setActiveAction] = useState<PreconstructionActionId | null>(null)
  const [wizardOpen, setWizardOpen] = useState(false)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.preconstruction.getPreconstructionWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        ownerType,
        clientId: scopedClientId,
      }),
    [deferredQuery, focus, ownerType, scopedClientId],
  )

  const items = value?.items ?? []
  const approvalItems = value?.approvalLane ?? []
  const conversionItems = value?.conversionLane ?? []

  const activeRows =
    paneView === 'approvals'
      ? approvalItems
      : paneView === 'conversion'
        ? conversionItems
        : items

  useEffect(() => {
    const fallbackId =
      activeRows[0]?.record.id ?? items[0]?.record.id ?? scopedRecordId ?? null

    if (!fallbackId) {
      setSelectedRecordId(null)
      return
    }

    const rowExists = items.some((item) => item.record.id === selectedRecordId)
    if (!selectedRecordId || !rowExists) {
      setSelectedRecordId(fallbackId)
    }
  }, [activeRows, items, scopedRecordId, selectedRecordId])

  const selectedItem =
    activeRows.find((item) => item.record.id === selectedRecordId) ??
    items.find((item) => item.record.id === selectedRecordId) ??
    activeRows[0] ??
    items[0] ??
    null

  const noResults = !loading && value !== undefined && items.length === 0

  const statusItems: ProjectsStatusItem[] = value
    ? [
        {
          id: 'inquiry',
          label: 'Inquiry',
          value: String(value.summary.inquiryCount),
          detail: 'Shaping',
          tone: value.summary.inquiryCount ? 'info' : 'neutral',
        },
        {
          id: 'estimating',
          label: 'Estimating',
          value: String(value.summary.estimatingCount),
          detail: formatCurrency(value.summary.expectedValue),
          tone: value.summary.estimatingCount ? 'warning' : 'neutral',
        },
        {
          id: 'approval',
          label: 'Approval',
          value: String(value.summary.approvalWatchCount),
          detail: 'Awaiting signature',
          tone: value.summary.approvalWatchCount ? 'warning' : 'success',
        },
        {
          id: 'convert',
          label: 'Ready',
          value: String(value.summary.readyToConvertCount),
          detail: 'Handoff ready',
          tone: value.summary.readyToConvertCount ? 'success' : 'neutral',
        },
        {
          id: 'converted',
          label: 'Converted',
          value: String(value.summary.convertedCount),
          detail: formatCurrency(value.summary.approvedValue),
          tone: value.summary.convertedCount ? 'info' : 'neutral',
        },
      ]
    : []

  const activePaneMeta = {
    queue: {
      eyebrow: 'Active Workspace',
      title: 'Opportunity Queue',
      subtitle: 'Intake, pricing, packets.',
      sectionTitle: 'Queue',
      sectionSubtitle: 'Inquiry, estimating, packet posture.',
    },
    approvals: {
      eyebrow: 'Approval Watch',
      title: 'Owner Response Lane',
      subtitle: 'Proposal, deposit, next move.',
      sectionTitle: 'Approvals',
      sectionSubtitle: 'Awaiting signature or deposit.',
    },
    conversion: {
      eyebrow: 'Conversion Handoff',
      title: 'Project Seed Lane',
      subtitle: 'Ready to convert to projects.',
      sectionTitle: 'Conversion',
      sectionSubtitle: 'Clean for project entry.',
    },
  }[paneView]

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading preconstruction" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Preconstruction data is not available in the current provider mode"
          detail={
            error ??
            'The preconstruction service could not return a local estimate-to-project workspace. Keep Build in mock mode until the Build-only backend exists.'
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

  const ownerMixRows = value.ownerMix.filter((entry) => entry.count > 0)
  const selectedDetailPath = selectedItem
    ? getPreconstructionDetailPath(
        selectedItem.record.id,
        scopedClientId ?? selectedItem.linkedClient?.id ?? undefined,
      )
    : '/preconstruction'
  const selectedEstimatorPath = selectedItem
    ? getEstimateWorkspacePath({
        clientId: selectedItem.linkedClient?.id ?? selectedItem.record.clientId ?? undefined,
        preconstructionId: selectedItem.record.id,
      })
    : getEstimateWorkspacePath({ clientId: scopedClientId })
  const selectedProjectPath = selectedItem?.linkedProject
    ? getProjectDetailPath(selectedItem.linkedProject.id)
    : '/projects'

  const laneRows =
    activeRows.length > 0 ? (
      <ProjectsWorkspaceFeed>
        {activeRows.map((item) => {
          const stageTone = getStageTone(item)
          const stageTagTone = item.readyToConvert
            ? 'success'
            : item.approvalsWaiting
              ? 'warning'
              : item.converted
                ? 'info'
                : 'neutral'

          return (
            <ProjectsWorkspaceFeedRow
              key={item.record.id}
              eyebrow={item.record.clientName}
              title={
                <span className="row-title">
                  <span>{item.record.title}</span>
                  <Badge tone={stageTone}>{item.record.stage}</Badge>
                  <PageTag tone="neutral">{item.record.projectType}</PageTag>
                  <PageTag tone="neutral">{item.record.financialMode}</PageTag>
                </span>
              }
              detail={item.attentionNote}
              meta={
                <>
                  <span>{item.record.jobAddress}</span>
                  <span>{item.record.relationshipOwner}</span>
                  <span>{item.record.estimator}</span>
                  <span>{formatCompactDate(item.record.nextActionDate)}</span>
                </>
              }
              side={
                <div className="preconstruction-feed-side">
                  <strong>{formatCurrency(getPreconstructionPrimaryMetric(item.record).value)}</strong>
                  <span>
                    {getPreconstructionSecondaryMetric(item.record).label}{' '}
                    {formatCurrency(getPreconstructionSecondaryMetric(item.record).value)}
                  </span>
                  <div className="preconstruction-feed-actions">
                    <PageTag tone={stageTagTone}>
                      {item.readyToConvert
                        ? 'convert'
                        : item.approvalsWaiting
                          ? 'approval'
                          : item.converted
                            ? 'live'
                            : 'estimating'}
                    </PageTag>
                    <button
                      className={
                        selectedItem?.record.id === item.record.id
                          ? 'button'
                          : 'button button-secondary'
                      }
                      type="button"
                      onClick={() => setSelectedRecordId(item.record.id)}
                    >
                      {selectedItem?.record.id === item.record.id ? 'Previewing' : 'Preview'}
                    </button>
                    <Link className="button button-secondary" to={getPreconstructionDetailPath(
                      item.record.id,
                      scopedClientId ?? item.linkedClient?.id ?? undefined,
                    )}>
                      Open
                    </Link>
                  </div>
                </div>
              }
            />
          )
        })}
      </ProjectsWorkspaceFeed>
    ) : (
      <PageInlineState
        tone="neutral"
        title={
          paneView === 'approvals'
            ? 'No approval-watch rows match the current filters'
            : paneView === 'conversion'
              ? 'No conversion rows match the current filters'
              : 'No preconstruction rows match the current filters'
        }
        detail="Adjust the current focus, owner filter, or search terms to bring inquiry, pricing, packet, or conversion rows back into view."
      />
    )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Preconstruction Workspace"
          subtitle="Capture inquiry, stage pricing, shape proposal packets, and seed live jobs from one project-family workbench."
          meta={
            <>
              <span className="shell-status-chip shell-status-chip-light">
                {getBuildProviderLabel(provider)}
              </span>
              <span className="shell-status-chip shell-status-chip-light">
                {getBuildProviderDetail(provider)}
              </span>
              {scopedClientId ? (
                <span className="shell-status-chip shell-status-chip-light">
                  Client scoped
                </span>
              ) : null}
            </>
          }
          actions={
            <>
              <button className="button" type="button" onClick={() => setWizardOpen(true)}>
                New Project
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('capture-inquiry')}
              >
                Capture Inquiry
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('stage-estimate')}
              >
                Stage Estimate
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('prepare-proposal')}
              >
                Prepare Proposal
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('convert-project')}
              >
                Convert To Project
              </button>
              <Link className="button button-secondary" to={selectedEstimatorPath}>
                Open Estimator
              </Link>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Pipeline</span>
              <div className="projects-mode-list">
                {paneViews.map((entry) => {
                  const count =
                    entry.id === 'approvals'
                      ? approvalItems.length
                      : entry.id === 'conversion'
                        ? conversionItems.length
                        : items.length

                  return (
                    <button
                      key={entry.id}
                      className={entry.id === paneView ? 'projects-mode-button active' : 'projects-mode-button'}
                      type="button"
                      onClick={() => setPaneView(entry.id)}
                    >
                      <span>{entry.label}</span>
                      <Badge tone={count > 0 ? 'info' : 'neutral'}>{count}</Badge>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {focusFilters.map((entry) => (
                  <button
                    key={entry.id}
                    className={entry.id === focus ? 'projects-mode-button active' : 'projects-mode-button'}
                    type="button"
                    onClick={() => setFocus(entry.id)}
                  >
                    <span>{entry.label}</span>
                    <Badge tone="neutral">
                      {value.focusSummary.find((row) => row.id === entry.id)?.count ?? 0}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Owner</span>
              <div className="projects-mode-list">
                {ownerFilters.map((entry) => (
                  <button
                    key={entry.id}
                    className={
                      entry.id === ownerType ? 'projects-mode-button active' : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setOwnerType(entry.id)}
                  >
                    <span>{entry.label}</span>
                    <Badge tone="neutral">
                      {entry.id === 'all'
                        ? value.summary.totalRecords
                        : value.ownerMix.find((row) => row.id === entry.id)?.count ?? 0}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            {ownerMixRows.length ? (
              <div className="projects-mode-group">
                <span className="projects-mode-group-title">Owner Mix</span>
                <div className="preconstruction-owner-mix">
                  {ownerMixRows.slice(0, 4).map((entry) => (
                    <div key={entry.id} className="preconstruction-owner-mix-row">
                      <strong>{entry.label}</strong>
                      <span>
                        {entry.count} · {formatCurrency(entry.expectedValue)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={activePaneMeta.eyebrow}
            title={activePaneMeta.title}
            subtitle={activePaneMeta.subtitle}
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search preconstruction"
                    className="projects-search-input"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search client, address, scope, packet doc, or next action"
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedClientId ? (
                    <Link className="button button-secondary" to="/preconstruction">
                      Clear Client Scope
                    </Link>
                  ) : null}
                  <button className="button button-secondary" type="button" onClick={refresh}>
                    Refresh
                  </button>
                </div>
              </>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep intake, pricing, proposal, and conversion work inside the current active lane until the next move is ready."
                actions={
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setActiveAction(null)}
                  >
                    Close Workspace
                  </button>
                }
              >
                <div className="preconstruction-action-surface">
                  <Suspense
                    fallback={
                      <PageInlineState
                        tone="info"
                        title="Loading preconstruction action workspace"
                        detail="The intake, estimate, proposal, and conversion editor now loads only when you open an action."
                      />
                    }
                  >
                    <PreconstructionActionWorkspace actionId={activeAction} item={selectedItem} />
                  </Suspense>
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No visible opportunities"
                subtitle="The current search and filters returned no preconstruction rows."
              >
                <PageInlineState
                  tone="neutral"
                  title="Reset the current workbench controls"
                  detail="Clear the current focus, owner filter, or query to bring intake, pricing, and conversion lanes back into view."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={activePaneMeta.sectionTitle}
                  subtitle={activePaneMeta.sectionSubtitle}
                  actions={
                    selectedItem ? (
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={selectedDetailPath}>
                          Open Detail
                        </Link>
                        <Link className="button button-secondary" to={selectedEstimatorPath}>
                          Open Estimator
                        </Link>
                      </div>
                    ) : undefined
                  }
                >
                  {laneRows}
                </ProjectsPanelSection>

                {paneView === 'conversion' ? (
                  <ProjectsPanelSection
                    title="Project Seeds"
                    subtitle="These kickoff pieces should carry into Projects, Finance, Documents, and Clients once the row converts."
                  >
                    <ProjectsWorkspaceFeed compact>
                      {value.projectSeeds.map((seed) => (
                        <ProjectsWorkspaceFeedRow
                          key={seed.id}
                          title={
                            <span className="row-title">
                              <span>{seed.title}</span>
                              <Badge tone={getTristateTone(seed.status)}>{seed.status}</Badge>
                            </span>
                          }
                          detail={seed.detail}
                          meta={seed.targetDate ? <span>{formatCompactDate(seed.targetDate)}</span> : undefined}
                          to={seed.route}
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  </ProjectsPanelSection>
                ) : selectedItem ? (
                  <ProjectsPanelSection
                    title="Current opportunity signal"
                    subtitle="Keep the active row's next move, scope carryover, and packet posture close while you work the queue."
                  >
                    <div className="preconstruction-selected-summary">
                      <div className="preconstruction-detail-grid">
                        <div>
                          <span>Primary metric</span>
                          <strong>{formatCurrency(getPreconstructionPrimaryMetric(selectedItem.record).value)}</strong>
                        </div>
                        <div>
                          <span>Secondary metric</span>
                          <strong>{formatCurrency(getPreconstructionSecondaryMetric(selectedItem.record).value)}</strong>
                        </div>
                        <div>
                          <span>Packet coverage</span>
                          <strong>{selectedItem.packetCoverageCount}/5</strong>
                        </div>
                        <div>
                          <span>Target start</span>
                          <strong>
                            {selectedItem.record.targetStartDate
                              ? formatCompactDate(selectedItem.record.targetStartDate)
                              : 'TBD'}
                          </strong>
                        </div>
                      </div>
                      <p>{selectedItem.attentionNote}</p>
                    </div>
                  </ProjectsPanelSection>
                ) : null}
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Opportunity"
              subtitle="Packet, scope, and conversion posture for the active preconstruction row."
            >
              {selectedItem ? (
                <div className="projects-workspace-feed">
                  <div className="preconstruction-selected-summary">
                    <div className="row-title">
                      <strong>{selectedItem.record.title}</strong>
                      <Badge tone={getStageTone(selectedItem)}>{selectedItem.record.stage}</Badge>
                      <PageTag tone="neutral">{selectedItem.record.projectType}</PageTag>
                    </div>
                    <div className="preconstruction-detail-grid">
                      <div>
                        <span>Client</span>
                        <strong>{selectedItem.record.clientName}</strong>
                      </div>
                      <div>
                        <span>Address</span>
                        <strong>{selectedItem.record.jobAddress}</strong>
                      </div>
                      <div>
                        <span>Estimator</span>
                        <strong>{selectedItem.record.estimator}</strong>
                      </div>
                      <div>
                        <span>Owner</span>
                        <strong>{selectedItem.record.relationshipOwner}</strong>
                      </div>
                    </div>
                    <p>{selectedItem.attentionNote}</p>
                    <div className="preconstruction-feed-actions">
                      <Link className="button button-secondary" to={selectedDetailPath}>
                        Open Estimate / Proposal
                      </Link>
                      <Link className="button button-secondary" to={selectedProjectPath}>
                        {selectedItem.linkedProject ? 'Open Live Project' : 'Project Queue'}
                      </Link>
                    </div>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No opportunity selected"
                  detail="Pick an intake or conversion row to restore packet, scope, and project-seed context."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Packet Readiness"
              subtitle="The proposal and owner-flow posture that should exist before conversion."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.packetChecklist.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.id}
                      title={
                        <span className="row-title">
                          <span>{entry.label}</span>
                          <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                        </span>
                      }
                      detail={entry.detail}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No packet checklist loaded"
                  detail="Select a row to review proposal docs, owner flow, and packet pressure."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Conversion Plan"
              subtitle="How estimate, packet, and kickoff structure should carry into the live project shell."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.conversionChecklist.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.id}
                      title={
                        <span className="row-title">
                          <span>{entry.label}</span>
                          <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                        </span>
                      }
                      detail={entry.detail}
                      to={entry.route}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No conversion plan loaded"
                  detail="Select a row to review the kickoff items that should carry into Projects."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Workflow Paths"
              subtitle="Keep preconstruction anchored to Projects, Clients, Finance, and Documents instead of drifting into a separate CRM lane."
            >
              {selectedItem ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.workflowPaths.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.id}
                      title={
                        <span className="row-title">
                          <span>{entry.label}</span>
                          <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
                        </span>
                      }
                      detail={entry.detail}
                      to={entry.route}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No workflow handoff loaded"
                  detail="Select a row to restore linked project, client, finance, and document paths."
                />
              )}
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
