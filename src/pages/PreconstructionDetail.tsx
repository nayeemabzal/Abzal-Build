import React, { Suspense, lazy, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import type { PreconstructionActionId } from '../components/preconstruction/PreconstructionActionWorkspace'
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
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { getEstimateWorkspacePath, getProjectDetailPath } from '../utils/projectDetailRouting'
import {
  getPreconstructionPrimaryMetric,
  getPreconstructionSecondaryMetric,
} from '../utils/projectFinancialMode'
import { getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const PreconstructionActionWorkspace = lazy(
  () => import('../components/preconstruction/PreconstructionActionWorkspace'),
)

const detailLanes = [
  { id: 'overview', label: 'Overview' },
  { id: 'packet', label: 'Packet Readiness' },
  { id: 'conversion', label: 'Conversion Plan' },
  { id: 'kickoff', label: 'Kickoff Seeds' },
] as const

type DetailLane = (typeof detailLanes)[number]['id']

function getStageTone(
  stage:
    | 'inquiry'
    | 'site-visit'
    | 'estimating'
    | 'proposal-sent'
    | 'approval-watch'
    | 'ready-to-convert'
    | 'converted',
) {
  if (stage === 'ready-to-convert') return 'success' as const
  if (stage === 'approval-watch' || stage === 'proposal-sent') return 'warning' as const
  if (stage === 'converted') return 'info' as const
  return 'neutral' as const
}

function isDetailLane(value: string | null): value is DetailLane {
  return detailLanes.some((entry) => entry.id === value)
}

export default function PreconstructionDetail() {
  const { id } = useParams()
  const [searchParams] = useSearchParams()
  const scopedClientId = searchParams.get('client') ?? undefined
  const laneFromQuery = searchParams.get('lane')
  const [activeLane, setActiveLane] = useState<DetailLane>(
    isDetailLane(laneFromQuery) ? laneFromQuery : 'overview',
  )
  const [activeAction, setActiveAction] = useState<PreconstructionActionId | null>(null)

  const { value, loading, error, provider, refresh } = useBuildView(
    async (buildProvider) => {
      if (!id) {
        return null
      }

      return buildProvider.services.preconstruction.getPreconstructionWorkspace({
        clientId: scopedClientId,
      })
    },
    [id, scopedClientId],
  )

  if (!id) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Route State"
          title="Estimate / proposal workspace could not open"
          detail="A preconstruction record id is required before the opportunity workspace can load."
          actions={
            <div className="projects-inline-actions">
              <Link className="button" to="/preconstruction">
                Back To Preconstruction
              </Link>
            </div>
          }
        />
      </PageShell>
    )
  }

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading preconstruction details" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Preconstruction detail is not available in the current provider mode"
          detail={
            error ??
            'The preconstruction service could not return the selected opportunity in the current local mode.'
          }
          actions={
            <div className="projects-inline-actions">
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to="/preconstruction">
                Preconstruction
              </Link>
            </div>
          }
        />
      </PageShell>
    )
  }

  const selectedItem = value.items.find((item) => item.record.id === id) ?? null

  if (!selectedItem) {
    return (
      <PageShell>
        <PageStatePanel
          kind="no-results"
          eyebrow="Projects"
          title="This estimate / proposal is not visible in the current scope"
          detail="The selected opportunity may not be staged locally yet, or the current client scope is hiding it from the visible pipeline."
          actions={
            <div className="projects-inline-actions">
              <Link className="button" to="/preconstruction">
                Preconstruction
              </Link>
              {scopedClientId ? (
                <Link className="button button-secondary" to={`/clients/${scopedClientId}`}>
                  Client Context
                </Link>
              ) : null}
            </div>
          }
        />
      </PageShell>
    )
  }

  const { record, linkedClient, linkedProject } = selectedItem
  const primaryMetric = getPreconstructionPrimaryMetric(record)
  const secondaryMetric = getPreconstructionSecondaryMetric(record)
  const estimatorPath = getEstimateWorkspacePath({
    clientId: record.clientId ?? linkedClient?.id ?? undefined,
    preconstructionId: record.id,
  })
  const projectPath = linkedProject ? getProjectDetailPath(linkedProject.id) : '/projects'
  const stageTone = getStageTone(record.stage)
  const stageLabel =
    selectedItem.readyToConvert
      ? 'Ready to convert'
      : selectedItem.converted
        ? 'Converted'
        : selectedItem.approvalsWaiting
          ? 'Approval watch'
          : 'Pricing active'

  const laneCounts: Record<DetailLane, number> = {
    overview: selectedItem.scopeRollup.length,
    packet: selectedItem.packetCoverageCount,
    conversion: selectedItem.conversionReadyCount,
    kickoff: record.milestoneSeeds.length,
  }

  const statusItems: ProjectsStatusItem[] = [
    { id: 'primary', label: primaryMetric.label, value: formatCurrency(primaryMetric.value), detail: 'Primary estimate posture', tone: 'info' },
    { id: 'secondary', label: secondaryMetric.label, value: formatCurrency(secondaryMetric.value), detail: 'Budget / approval shaping', tone: 'warning' },
    { id: 'packet', label: 'Packet Coverage', value: `${selectedItem.packetCoverageCount}/5`, detail: 'Owner-facing packet ready', tone: selectedItem.packetCoverageCount >= 4 ? 'success' : 'warning' },
    { id: 'convert', label: 'Conversion Ready', value: `${selectedItem.conversionReadyCount}/3`, detail: 'Kickoff handoff posture', tone: selectedItem.readyToConvert ? 'success' : 'warning' },
    { id: 'next-action', label: 'Next Action', value: formatCompactDate(record.nextActionDate), detail: record.nextAction, tone: selectedItem.approvalsWaiting ? 'warning' : 'info' },
    { id: 'stage', label: 'Stage', value: record.stage, detail: stageLabel, tone: stageTone },
  ]

  const laneMeta = {
    overview: ['Opportunity Overview', 'Scope and pricing posture', 'Keep the active estimate / proposal summary-first while scope, budget framing, and the next owner-facing move stay in one workspace.'],
    packet: ['Packet Readiness', 'Proposal packet and owner flow', 'Track packet quality, visible records, and proposal pressure before the estimate moves into approval or conversion.'],
    conversion: ['Conversion Plan', 'Project handoff and workflow paths', 'See what is clean enough to seed into Projects and what still blocks kickoff, finance carryover, or document continuity.'],
    kickoff: ['Kickoff Seeds', 'Milestones and startup carryover', 'Keep the startup sequence explicit so this estimate can seed a live project without dropping schedule, phase, or budget context.'],
  }[activeLane]

  const renderChecklistRows = (
    items: Array<{ id: string; label: string; detail: string; status: 'ready' | 'watch' | 'blocked'; route?: string }>,
  ) => (
    <ProjectsWorkspaceFeed>
      {items.map((entry) => (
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
  )

  const renderMilestoneRows = (compact = false) => (
    <ProjectsWorkspaceFeed compact={compact}>
      {record.milestoneSeeds.map((entry) => (
        <ProjectsWorkspaceFeedRow
          key={entry.id}
          eyebrow={entry.routeHint}
          title={<span>{entry.label}</span>}
          detail={`Owner: ${entry.ownerLabel}`}
          side={
            <div className="preconstruction-feed-side">
              <strong>{formatCompactDate(entry.targetDate)}</strong>
              <span>kickoff target</span>
            </div>
          }
        />
      ))}
    </ProjectsWorkspaceFeed>
  )

  const renderScopeRows = (compact = false) => (
    <ProjectsWorkspaceFeed compact={compact}>
      {selectedItem.scopeRollup.map((entry) => (
        <ProjectsWorkspaceFeedRow
          key={entry.id}
          eyebrow={entry.costType}
          title={
            <span className="row-title">
              <span>{entry.label}</span>
              <Badge tone={getTristateTone(entry.status)}>{entry.status}</Badge>
              {entry.allowanceValue ? (
                <PageTag tone="warning">{formatCurrency(entry.allowanceValue)} allowance</PageTag>
              ) : null}
            </span>
          }
          detail={entry.detail}
          side={
            <div className="preconstruction-feed-side">
              <strong>{formatCurrency(entry.estimated)}</strong>
              <span>carry into budget baseline</span>
            </div>
          }
        />
      ))}
    </ProjectsWorkspaceFeed>
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title={record.title}
          subtitle={
            linkedProject
              ? `${linkedProject.name} is already linked, so this workspace now acts like a compact estimate / proposal history and kickoff-seed lane inside the Projects family.`
              : `${record.projectTypeDetail} opportunity for ${record.clientName}, with scope, packet, approval, and project-conversion follow-through kept in one routed workspace.`
          }
          meta={
            <>
              <span className="shell-status-chip shell-status-chip-light">{getBuildProviderLabel(provider)}</span>
              <span className="shell-status-chip shell-status-chip-light">{getBuildProviderDetail(provider)}</span>
              <span className="shell-status-chip shell-status-chip-light">{record.projectType}</span>
              <span className="shell-status-chip shell-status-chip-light">{record.financialMode}</span>
              <span className="shell-status-chip shell-status-chip-light">{record.phaseTemplateSet}</span>
            </>
          }
          actions={
            <>
              <Link className="button button-secondary" to={scopedClientId ? `/preconstruction?client=${scopedClientId}` : '/preconstruction'}>
                Preconstruction
              </Link>
              <Link className="button button-secondary" to={estimatorPath}>
                Open Estimator
              </Link>
              {linkedProject ? (
                <Link className="button button-secondary" to={projectPath}>
                  Open Live Project
                </Link>
              ) : null}
              {linkedClient ? (
                <Link className="button button-secondary" to={`/clients/${linkedClient.id}`}>
                  Client Context
                </Link>
              ) : null}
              <button
                className="button"
                type="button"
                onClick={() =>
                  setActiveAction(
                    selectedItem.readyToConvert
                      ? 'convert-project'
                      : selectedItem.approvalsWaiting
                        ? 'prepare-proposal'
                        : 'stage-estimate',
                  )
                }
              >
                {selectedItem.readyToConvert
                  ? 'Convert To Project'
                  : selectedItem.approvalsWaiting
                    ? 'Prepare Proposal'
                    : 'Stage Estimate'}
              </button>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Workspace</span>
              <div className="projects-mode-list">
                {detailLanes.map((entry) => (
                  <button
                    key={entry.id}
                    className={entry.id === activeLane ? 'projects-mode-button active' : 'projects-mode-button'}
                    type="button"
                    onClick={() => setActiveLane(entry.id)}
                  >
                    <span>{entry.label}</span>
                    <Badge tone={laneCounts[entry.id] > 0 ? 'info' : 'neutral'}>{laneCounts[entry.id]}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Opportunity</span>
              <div className="preconstruction-owner-mix">
                <div className="preconstruction-owner-mix-row">
                  <strong>{record.clientName}</strong>
                  <span>{record.jobAddress}</span>
                </div>
                <div className="preconstruction-owner-mix-row">
                  <strong>{record.ownerType}</strong>
                  <span>Relationship owner {record.relationshipOwner}</span>
                </div>
                <div className="preconstruction-owner-mix-row">
                  <strong>{record.estimator}</strong>
                  <span>Estimator assigned</span>
                </div>
                <div className="preconstruction-owner-mix-row">
                  <strong>{stageLabel}</strong>
                  <span>{record.nextAction}</span>
                </div>
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Grouping Seeds</span>
              <div className="preconstruction-owner-mix">
                {record.budgetCategorySet.slice(0, 4).map((entry) => (
                  <div className="preconstruction-owner-mix-row" key={entry}>
                    <strong>{entry}</strong>
                    <span>Budget category seed</span>
                  </div>
                ))}
              </div>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={laneMeta[0]}
            title={laneMeta[1]}
            subtitle={laneMeta[2]}
            actions={
              <div className="projects-inline-actions">
                <button className="button button-secondary" type="button" onClick={() => setActiveAction('stage-estimate')}>
                  Stage Estimate
                </button>
                <button className="button button-secondary" type="button" onClick={() => setActiveAction('prepare-proposal')}>
                  Prepare Proposal
                </button>
                <button className="button button-secondary" type="button" onClick={() => setActiveAction('convert-project')}>
                  Convert
                </button>
              </div>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Open estimate, proposal, and conversion work only when you need to change the current opportunity."
                actions={
                  <button className="button button-secondary" type="button" onClick={() => setActiveAction(null)}>
                    Close Workspace
                  </button>
                }
              >
                <div className="preconstruction-action-surface">
                  <Suspense
                    fallback={
                      <PageInlineState
                        tone="info"
                        title="Loading estimate / proposal action workspace"
                        detail="The edit lane only loads when you explicitly open it from this routed preconstruction workspace."
                      />
                    }
                  >
                    <PreconstructionActionWorkspace actionId={activeAction} item={selectedItem} />
                  </Suspense>
                </div>
              </ProjectsPanelSection>
            ) : null}
            {activeLane === 'overview' ? (
              <>
                <ProjectsPanelSection
                  title="Opportunity Summary"
                  subtitle="Scope, ownership, and the current estimate posture tied to this specific preconstruction record."
                >
                  <div className="preconstruction-selected-summary">
                    <div className="row-title">
                      <strong>{record.title}</strong>
                      <Badge tone={stageTone}>{record.stage}</Badge>
                      <PageTag tone="neutral">{record.projectType}</PageTag>
                      <PageTag tone="neutral">{record.financialMode}</PageTag>
                    </div>
                    <div className="preconstruction-detail-grid">
                      <div><span>Client</span><strong>{record.clientName}</strong></div>
                      <div><span>Owner type</span><strong>{record.ownerType}</strong></div>
                      <div><span>Address</span><strong>{record.jobAddress}</strong></div>
                      <div><span>Target start</span><strong>{record.targetStartDate ? formatCompactDate(record.targetStartDate) : 'TBD'}</strong></div>
                      <div><span>Relationship owner</span><strong>{record.relationshipOwner}</strong></div>
                      <div><span>Estimator</span><strong>{record.estimator}</strong></div>
                    </div>
                    <PageInlineState
                      tone={selectedItem.focusTone}
                      title={
                        selectedItem.readyToConvert
                          ? 'This opportunity is ready for project conversion'
                          : selectedItem.converted
                            ? 'This opportunity already converted into a live project'
                            : selectedItem.approvalsWaiting
                              ? 'This opportunity is waiting on approval or deposit posture'
                              : 'This opportunity still needs scope and packet shaping'
                      }
                      detail={selectedItem.attentionNote}
                    />
                    <div className="page-pill-row">
                      <span className="chip chip-static">{record.phaseTemplateSet}</span>
                      {record.budgetCategorySet.map((entry) => (
                        <span className="chip chip-static" key={entry}>
                          {entry}
                        </span>
                      ))}
                    </div>
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Scope Rollup"
                  subtitle="Estimated cost lanes that should carry cleanly into budgeting and committed-cost follow-through."
                >
                  {renderScopeRows()}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Financial Framing"
                  subtitle="Budget-only and hybrid opportunities still need clear pre-kickoff money posture."
                >
                  <ProjectsWorkspaceFeed compact>
                    <ProjectsWorkspaceFeedRow
                      eyebrow="Expected duration"
                      title={<span>{record.expectedDurationDays} day plan</span>}
                      detail="This estimate should seed schedule posture and field expectation before project kickoff."
                    />
                    {record.depositTarget > 0 ? (
                      <ProjectsWorkspaceFeedRow
                        eyebrow="Deposit"
                        title={
                          <span className="row-title">
                            <span>{formatCurrency(record.depositTarget)} deposit target</span>
                            <Badge tone={record.depositStatus === 'approved' ? 'success' : 'warning'}>
                              {record.depositStatus}
                            </Badge>
                          </span>
                        }
                        detail="Deposit posture should stay explicit before this record moves into Projects or invoice prep."
                      />
                    ) : null}
                    {record.purchasePrice ? (
                      <ProjectsWorkspaceFeedRow
                        eyebrow="Acquisition"
                        title={<span>{formatCurrency(record.purchasePrice)} purchase price</span>}
                        detail={`${formatCurrency(record.holdingCostBudget ?? 0)} holding budget and ${formatCurrency(record.estimatedSalePrice ?? 0)} sale target are currently staged.`}
                      />
                    ) : (
                      <ProjectsWorkspaceFeedRow
                        eyebrow="Profit watch"
                        title={<span>{formatCurrency(record.expectedGrossProfit)} expected gross profit</span>}
                        detail="Revenue and hybrid opportunities keep contract-side margin posture visible before project conversion."
                      />
                    )}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}

            {activeLane === 'packet' ? (
              <>
                <ProjectsPanelSection
                  title="Packet Checklist"
                  subtitle="The minimum proposal and owner-flow posture that should exist before approval or conversion."
                >
                  {renderChecklistRows(selectedItem.packetChecklist)}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Risk And Packet Records"
                  subtitle="Keep proposal notes, linked packet files, and pre-kickoff warnings visible from one active workspace."
                >
                  {record.riskNotes.length || record.linkedDocumentLabels.length ? (
                    <ProjectsWorkspaceFeed>
                      {record.riskNotes.map((entry) => (
                        <ProjectsWorkspaceFeedRow
                          key={entry}
                          eyebrow="Risk note"
                          title={<span>{entry.split(':')[0]}</span>}
                          detail={entry.includes(':') ? entry.slice(entry.indexOf(':') + 1).trim() : entry}
                        />
                      ))}
                      {record.linkedDocumentLabels.map((entry) => (
                        <ProjectsWorkspaceFeedRow
                          key={entry}
                          eyebrow="Packet file"
                          title={
                            <span className="row-title">
                              <span>{entry}</span>
                              <PageTag tone="info">docs</PageTag>
                            </span>
                          }
                          detail="This record should stay anchored to Documents and the final owner-facing packet."
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No packet risks or linked records are staged yet"
                      detail="Packet files and proposal risks will surface here as soon as they are attached to the current opportunity."
                    />
                  )}
                </ProjectsPanelSection>
              </>
            ) : null}

            {activeLane === 'conversion' ? (
              <>
                <ProjectsPanelSection
                  title="Conversion Checklist"
                  subtitle="These steps should be visibly complete before the estimate becomes a live project."
                >
                  {renderChecklistRows(selectedItem.conversionChecklist)}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Workflow Paths"
                  subtitle="Keep this opportunity anchored to Projects, Clients, Finance, and Documents instead of drifting into a separate CRM lane."
                >
                  {renderChecklistRows(selectedItem.workflowPaths)}
                </ProjectsPanelSection>
              </>
            ) : null}

            {activeLane === 'kickoff' ? (
              <>
                <ProjectsPanelSection
                  title="Milestone Seeds"
                  subtitle="These kickoff and sequencing seeds should carry from the proposal packet into the live project."
                >
                  {renderMilestoneRows()}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Budget And Phase Seeds"
                  subtitle="Keep the future project baseline visible before kickoff work moves into live schedule and cost control."
                >
                  <div className="preconstruction-detail-grid">
                    <div><span>Phase template</span><strong>{record.phaseTemplateSet}</strong></div>
                    <div><span>Budget categories</span><strong>{record.budgetCategorySet.join(', ')}</strong></div>
                    <div><span>Target start</span><strong>{record.targetStartDate ? formatCompactDate(record.targetStartDate) : 'TBD'}</strong></div>
                    <div><span>Expected duration</span><strong>{record.expectedDurationDays} days</strong></div>
                  </div>
                </ProjectsPanelSection>
              </>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Current Record"
              subtitle="Keep the active estimate / proposal identity and next move visible while working the routed workspace."
            >
              <div className="preconstruction-selected-summary">
                <div className="row-title">
                  <strong>{record.title}</strong>
                  <Badge tone={stageTone}>{record.stage}</Badge>
                  <PageTag tone="neutral">{record.projectType}</PageTag>
                </div>
                <div className="preconstruction-detail-grid">
                  <div><span>Primary metric</span><strong>{formatCurrency(primaryMetric.value)}</strong></div>
                  <div><span>Secondary metric</span><strong>{formatCurrency(secondaryMetric.value)}</strong></div>
                  <div><span>Packet coverage</span><strong>{selectedItem.packetCoverageCount}/5</strong></div>
                  <div><span>Conversion ready</span><strong>{selectedItem.conversionReadyCount}/3</strong></div>
                </div>
                <p>{selectedItem.attentionNote}</p>
                <div className="preconstruction-feed-actions">
                  <Link className="button button-secondary" to={estimatorPath}>
                    Open Estimator
                  </Link>
                  <Link className="button button-secondary" to={projectPath}>
                    {linkedProject ? 'Open Live Project' : 'Project Queue'}
                  </Link>
                </div>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title={activeLane === 'kickoff' ? 'Kickoff Watch' : activeLane === 'conversion' ? 'Conversion Watch' : activeLane === 'packet' ? 'Packet Pressure' : 'Scope Signals'}
              subtitle={
                activeLane === 'kickoff'
                  ? 'The strongest startup signals that should carry into live schedule, documents, and field execution.'
                  : activeLane === 'conversion'
                    ? 'The checklist pressure most likely to block project creation or kickoff continuity.'
                    : activeLane === 'packet'
                      ? 'Proposal files, owner-facing coverage, and records that still need attention.'
                      : 'The scope lanes and tags that should stay visible while pricing and budget framing move.'
              }
            >
              {activeLane === 'overview' ? renderScopeRows(true) : null}
              {activeLane === 'packet' ? renderChecklistRows(selectedItem.packetChecklist) : null}
              {activeLane === 'conversion' ? renderChecklistRows(selectedItem.conversionChecklist) : null}
              {activeLane === 'kickoff' ? renderMilestoneRows(true) : null}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Workflow Paths"
              subtitle="Keep linked project, client, finance, and document continuity close to the active opportunity."
            >
              {renderChecklistRows(selectedItem.workflowPaths)}
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
