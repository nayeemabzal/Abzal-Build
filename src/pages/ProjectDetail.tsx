import React, { useEffect, useState } from 'react'
import { Link, useLocation, useParams, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import BudgetBreakdown from '../components/BudgetBreakdown'
import Card from '../components/Card'
import ChangeOrderList from '../components/ChangeOrderList'
import DocumentList from '../components/DocumentList'
import ProjectWorkspacePage from '../components/projectWorkspace/ProjectWorkspacePage'
import {
  ProjectActivePane,
  ProjectCommandHeader,
  ProjectContextRail,
  ProjectModuleRail,
  ProjectPanelSection,
  ProjectStatusStrip,
  ProjectWorkspaceShell,
  type ProjectModuleItem,
  type ProjectStatusItem,
} from '../components/projectWorkspace/ProjectWorkspaceLayout'
import EstimateVarianceCard from '../components/estimates/EstimateVarianceCard'
import EstimateBillingHandoff from '../components/finance/EstimateBillingHandoff'
import PermitList from '../components/PermitList'
import PhaseList from '../components/PhaseList'
import PunchList from '../components/PunchList'
import {
  PageActionBar,
  PageActionGrid,
  PageDataRow,
  PageInlineState,
  PageShell,
  PageStatePanel,
  PageStateGrid,
  PageStat,
  PageActionTile,
  PageTag,
} from '../components/page/PageKit'
import type { ProjectRecord } from '../data/types'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import type {
  CommunicationWorkspaceView,
  CompanyWorkspaceView,
  EstimateWorkspaceView,
  PresetCoverageLaneView,
  TaskWorkspaceItem,
} from '../lib/services/contracts'
import type { BuildVendorAggregate } from '../lib/data/backendTypes'
import { formatCompactDate, formatCurrency, formatLongDate, formatPercent } from '../utils/format'
import {
  getEstimateDetailPath,
  getEstimateWorkspacePath,
  getProjectDeliveryWatchPath,
  getProjectDetailPath,
  getProjectScheduleDeliveryPath,
  getProjectScopedModulePath,
  getProjectWorkbenchContext,
  getProjectWorkbenchIntentLabel,
  getProjectsWorkbenchLabel,
  getProjectsWorkbenchPath,
  getVendorDetailPath,
  isProjectDetailTabKey,
  projectDetailTabs,
} from '../utils/projectDetailRouting'
import { getFilteredPresetWatchRows } from '../utils/presetWatch'
import {
  getProjectAcquisitionTotal,
  getProjectCarryingCostActual,
  getProjectCarryingCostBudget,
  getProjectDisplayType,
  getProjectDispositionCosts,
  getProjectDispositionTarget,
  getProjectFinancialModules,
  getProjectOutcomeValue,
  getProjectPrimaryMetric,
  getProjectProfitLabel,
  getProjectProfitValue,
  getProjectWatchMetric,
  hasProjectAcquisitionModule,
  hasProjectCarryingCostModule,
  hasProjectDispositionModule,
  isInvestmentStyleProject,
  supportsRevenueTracking,
} from '../utils/projectFinancialMode'
import { getProjectEstimateVariance } from '../utils/estimateVariance'
import { getProjectWorkbenchNextAction } from '../utils/projectWorkbench'
import { SkeletonProjectDetail } from '../components/SkeletonLoader'
import {
  getInspectionEntries,
  getRecentActivity,
  getNextActions,
  getBudgetRiskCategories,
  getStatusTone,
  getDocumentWatchRows,
  getCloseoutReadinessRows,
  getProjectPresetWatchRows,
  TODAY,
} from '../utils/projectDetailHelpers'

const tabs = projectDetailTabs

type TabKey = (typeof tabs)[number]

// `tabDescriptions`, `tabRoutes`, `workspaceTitles`, and `primaryPaneTabs`
// used to feed the legacy `renderTabBody` function that lived in this
// file. That function — ~2400 lines of tab-based JSX — was never called
// by the live render (which is the module-based `ProjectWorkspacePage`
// component), so it was removed along with these dead map constants.
// `tabDisplayLabels` is still used below for status strip copy and
// remains.

const tabDisplayLabels: Record<TabKey, string> = {
  Overview: 'Overview',
  Phases: 'Progress',
  Tasks: 'Execution',
  Budget: 'Financials',
  Estimating: 'Estimator',
  Schedule: 'Schedule',
  Docs: 'Documents',
  Permits: 'Inspections',
  'Change Orders': 'Change Orders',
  'Punch List': 'Punch List',
  Logs: 'Field Logs',
  Chat: 'Chat',
  'Team / Vendors': 'Team & Subs',
  Selections: 'Selections',
  Closeout: 'Closeout',
}

const projectWorkspaceModules = [
  'overview',
  'financials',
  'estimator',
  'inspections',
  'documents',
  'progress',
] as const

type ProjectWorkspaceModuleId = (typeof projectWorkspaceModules)[number]

function getRequestedProjectModule(
  requestedTab: string | null,
  fieldModeActive: boolean,
): ProjectWorkspaceModuleId {
  if (!requestedTab) {
    return fieldModeActive ? 'overview' : 'financials'
  }

  switch (requestedTab) {
    case 'Budget':
    case 'Change Orders':
      return 'financials'
    case 'Estimating':
      return 'estimator'
    case 'Permits':
      return 'inspections'
    case 'Docs':
      return 'documents'
    case 'Phases':
    case 'Tasks':
    case 'Schedule':
    case 'Logs':
    case 'Team / Vendors':
    case 'Selections':
    case 'Closeout':
      return 'progress'
    case 'Overview':
    default:
      return 'overview'
  }
}

/**
 * Resolve a URL hash (e.g. `#inspection-timeline`) to the project module
 * it belongs inside. Returns null when the hash is empty or doesn't
 * match a known intra-module anchor. Derived from the `activeModuleNav`
 * anchor list below.
 *
 * Ported from Volt's 2026-04-23 deep-link routing pattern — dashboard
 * reminder cards + external links can point at a specific sub-section
 * and the correct module opens automatically.
 */
function getModuleFromHash(hash: string): ProjectWorkspaceModuleId | null {
  if (!hash) return null
  const cleaned = hash.startsWith('#') ? hash.slice(1) : hash
  switch (cleaned) {
    case 'control-center':
    case 'field-activity':
    case 'financial-handoff':
      return 'overview'
    case 'financial-summary':
    case 'cost-watch':
      return 'financials'
    case 'estimate-baseline':
      return 'estimator'
    case 'inspection-timeline':
    case 'permit-watch':
    case 'correction-items':
      return 'inspections'
    case 'project-records':
    case 'packet-visibility':
    case 'output-links':
      return 'documents'
    case 'phase-workspace':
    case 'execution-watch':
    case 'closeout-watch':
      return 'progress'
    default:
      return null
  }
}

function renderOverview(
  project: ProjectRecord,
  taskRows: TaskWorkspaceItem[],
  recentCompletions: TaskWorkspaceItem[],
  communicationWorkspace: CommunicationWorkspaceView,
  companyWorkspace: CompanyWorkspaceView,
) {
  const scopedSchedulePath = getProjectScopedModulePath('/schedule', project.id)
  const inspections = getInspectionEntries(project)
  const blockedTasks = taskRows.filter((entry) => entry.task.blocked)
  const overdueTasks = taskRows.filter((entry) => entry.overdue && entry.task.status !== 'Done')
  const pendingSelections = project.selections.filter(
    (selection) => !['Approved', 'Installed', 'Delivered'].includes(selection.approvalStatus),
  )
  const pendingChangeOrders = project.changeOrders.filter(
    (changeOrder) => changeOrder.approvalStatus !== 'Approved',
  )
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed')
  const recentActivity = getRecentActivity(project).slice(0, 4)
  const nextActions = getNextActions(project, taskRows).slice(0, 4)
  const revisedContractValue =
    project.finance.contractValue + project.finance.approvedChangeOrderValue
  const primaryFinancialMetric = getProjectPrimaryMetric(project)
  const watchMetric = getProjectWatchMetric(project)
  const profitLabel = getProjectProfitLabel(project.financialMode)
  const profitValue = getProjectProfitValue(project)
  const financialModules = getProjectFinancialModules(project)
  const acquisitionTotal = getProjectAcquisitionTotal(project.finance)
  const carryingBudget = getProjectCarryingCostBudget(project.finance)
  const carryingActual = getProjectCarryingCostActual(project.finance)
  const dispositionTarget = getProjectDispositionTarget(project.finance)
  const dispositionCosts = getProjectDispositionCosts(project.finance)
  const projectedOutcome = getProjectOutcomeValue(project.finance)
  const nextInspection =
    inspections.find((inspection) => inspection.scheduledDate >= TODAY) ?? inspections[0]
  const latestUpload = [...project.documents].sort((left, right) =>
    right.uploadedOn.localeCompare(left.uploadedOn),
  )[0]
  const projectCommunicationCoverage = communicationWorkspace.projectCoverage[0]
  const ownerWorkflowRows = communicationWorkspace.workflows.slice(0, 2)
  const presetWatchRows = getProjectPresetWatchRows(project, companyWorkspace)

  return (
    <div className="detail-card-grid">
      <Card
        title="Project Health Briefing"
        subtitle="Identity, status, phase, and next moves."
      >
        <div className="detail-grid-strong">
          <div className="detail-item">
            <span>Client</span>
            <strong>{project.clientName}</strong>
          </div>
          <div className="detail-item">
            <span>Workspace health</span>
            <strong>{project.health}</strong>
          </div>
          <div className="detail-item">
            <span>Job type</span>
            <strong>{getProjectDisplayType(project)}</strong>
          </div>
          <div className="detail-item">
            <span>Site lead</span>
            <strong>{project.siteLead}</strong>
          </div>
          <div className="detail-item">
            <span>Current phase</span>
            <strong>{project.currentPhase}</strong>
          </div>
          <div className="detail-item">
            <span>Next milestone</span>
            <strong>{project.nextMilestone}</strong>
          </div>
          <div className="detail-item">
            <span>Target completion</span>
            <strong>{formatLongDate(project.targetCompletionDate)}</strong>
          </div>
          <div className="detail-item">
            <span>Permit posture</span>
            <strong>{project.permitStatus}</strong>
          </div>
          <div className="detail-item">
            <span>Next inspection</span>
            <strong>
              {nextInspection
                ? `${nextInspection.inspectionType} · ${formatCompactDate(nextInspection.scheduledDate)}`
                : project.nextInspection}
            </strong>
          </div>
          <div className="detail-item">
            <span>Owner watch</span>
            <strong>
              {projectCommunicationCoverage
                ? `${projectCommunicationCoverage.pendingItems} pending owner items`
                : 'Owner workflow posture not yet surfaced'}
            </strong>
          </div>
        </div>
      </Card>

      <Card title="Execution Watch" subtitle="Work items most likely to move schedule.">
        <div className="mini-stat-grid">
          <div className="phase-mini-stat">
            <span>Overdue tasks</span>
            <strong>{overdueTasks.length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Pending selections</span>
            <strong>{pendingSelections.length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Pending COs</span>
            <strong>{pendingChangeOrders.length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Blocked tasks</span>
            <strong>{blockedTasks.length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Recent completions</span>
            <strong>{recentCompletions.length}</strong>
          </div>
        </div>
        <div className="stack">
          {nextActions.length ? (
            nextActions.map((action) => (
              <PageDataRow
                key={action?.id}
                title={<strong>{action?.title}</strong>}
                detail={action?.detail}
                side={<PageTag tone={action?.tone}>Next</PageTag>}
              />
            ))
          ) : (
            <PageStatePanel
              kind="empty"
              eyebrow="Execution"
              title="No immediate next-action pressure is visible"
              detail="No urgent items need follow-through."
            />
          )}
        </div>
      </Card>

      <Card title="Budget Snapshot" subtitle="Fast financial read.">
        <div className="mini-stat-grid">
          <div className="phase-mini-stat">
            <span>{primaryFinancialMetric.label}</span>
            <strong>{formatCurrency(primaryFinancialMetric.value)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>{project.financialMode === 'Budget-Only Project' ? 'Actual spend' : 'Actual cost'}</span>
            <strong>{formatCurrency(project.finance.actualCost)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Committed</span>
            <strong>{formatCurrency(project.finance.committedCost)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>{profitLabel}</span>
            <strong>{formatCurrency(profitValue)}</strong>
          </div>
        </div>
        <div className="stack">
          <PageDataRow
            to={getProjectScopedModulePath('/finance', project.id)}
            title={<strong>{watchMetric.label} posture</strong>}
            detail={
              project.financialMode === 'Budget-Only Project'
                ? `${formatCurrency(project.finance.remainingBudget)} remains against ${formatCurrency(project.finance.projectBudget)} of rehab budget on this project.`
                : `${formatCurrency(project.finance.outstandingReceivables)} still open on this project`
            }
            meta={
              <>
                <span>{formatCurrency(project.finance.committedCost)} committed</span>
                <span>
                  {project.financialMode === 'Budget-Only Project'
                    ? `${formatCurrency(project.finance.actualCost)} spent`
                    : `${formatCurrency(project.finance.receivedToDate)} received`}
                </span>
              </>
            }
            side={<PageTag tone={watchMetric.tone}>{watchMetric.tone === 'warning' ? 'watch' : 'clear'}</PageTag>}
          />
        </div>
      </Card>

      {financialModules.length ? (
        <Card
          title="Flexible Financial Modules"
          subtitle="Acquisition, rehab, carrying costs, or outcomes."
        >
          <PageActionGrid className="project-workflow-mini-grid">
            {financialModules.map((module) => (
              <PageActionTile
                key={module.id}
                eyebrow="Money Module"
                title={<strong>{module.title}</strong>}
                detail={module.detail}
                context={`${module.metricLabel} ${formatCurrency(module.metricValue)}`}
                to={
                  module.id === 'project-outcome'
                    ? '/closeout'
                    : getProjectScopedModulePath('/finance', project.id)
                }
                tone={
                  module.status === 'blocked'
                    ? 'danger'
                    : module.status === 'watch'
                      ? 'warning'
                      : 'info'
                }
              />
            ))}
          </PageActionGrid>
        </Card>
      ) : null}

      <Card
        title="Project Follow-Through"
        subtitle="Next module handoffs and follow-through."
      >
        <PageActionGrid className="project-workflow-mini-grid">
          <PageActionTile
            eyebrow="Execution"
            title={<strong>Move Blockers</strong>}
            detail={`${blockedTasks.length} blocked and ${overdueTasks.length} overdue tasks are still shaping the near-term field path.`}
            context="Use the task workspace to resolve blockers, due pressure, and assignee follow-through."
            to="/tasks"
            tone={blockedTasks.length || overdueTasks.length ? 'danger' : 'info'}
          />
          <PageActionTile
            eyebrow="Compliance"
            title={<strong>Advance Inspection Posture</strong>}
            detail={
              nextInspection
                ? `${nextInspection.inspectionType} is ${nextInspection.result.toLowerCase()} for ${formatCompactDate(nextInspection.scheduledDate)}.`
                : 'No upcoming inspection is currently surfaced from this project.'
            }
            context="Use the permit workspace when the next project move depends on inspection timing or correction follow-through."
            to={getProjectScopedModulePath('/permits', project.id)}
            tone={nextInspection ? getStatusTone(nextInspection.result) : 'neutral'}
          />
          <PageActionTile
            eyebrow="Owner Flow"
            title={<strong>Work Client Decisions</strong>}
            detail={`${pendingSelections.length} selections, ${projectCommunicationCoverage?.pendingItems ?? 0} owner/billing pending.`}
            context="Use communications when approvals, next touches, or billing follow-up need a stronger owner-facing lane."
            to={getProjectScopedModulePath('/communications', project.id)}
            tone={pendingSelections.length || projectCommunicationCoverage?.pendingItems ? 'warning' : 'success'}
          />
          <PageActionTile
            eyebrow="Turnover"
            title={<strong>Keep Turnover Visible</strong>}
            detail={`${openPunchItems.length} punch, ${project.closeout.warrantyItems.length} warranty shape finish.`}
            context="Use closeout to keep punch, signoff, packet readiness, and warranty posture moving together."
            to="/closeout"
            tone={openPunchItems.length ? 'warning' : 'info'}
          />
        </PageActionGrid>
      </Card>

      <Card
        title="Inspection And Timing"
        subtitle="Upcoming inspection posture and field timing."
      >
        <div className="stack">
          {inspections.length ? (
            inspections.slice(0, 4).map((inspection) => (
              <PageDataRow
                key={inspection.id}
                title={<strong>{inspection.inspectionType}</strong>}
                detail={`${inspection.permitType} · ${inspection.result}`}
                meta={
                  <>
                    <span>{formatCompactDate(inspection.scheduledDate)}</span>
                    <span>{inspection.permitStatus}</span>
                  </>
                }
                side={<PageTag tone={getStatusTone(inspection.result)}>{inspection.result}</PageTag>}
              />
            ))
          ) : (
            <PageStatePanel
              kind="empty"
              eyebrow="Field Timing"
              title="No inspection timing is visible"
              detail="Awaiting permit-linked inspection data."
            />
          )}
        </div>
      </Card>

      <Card
        title="Owner And Money Watch"
        subtitle="Workflow and financial posture."
      >
        <div className="stack">
          {projectCommunicationCoverage ? (
            <PageDataRow
              to={getProjectScopedModulePath('/communications', project.id)}
              title={<strong>{projectCommunicationCoverage.projectName}</strong>}
              detail={`${projectCommunicationCoverage.pendingItems} pending items · ${projectCommunicationCoverage.sentThisWeek} sends this week`}
              meta={
                <>
                  <span>{projectCommunicationCoverage.primaryCategory}</span>
                  <span>{projectCommunicationCoverage.nextTouchDate ?? 'Next touch not scheduled'}</span>
                </>
              }
              side={
                <PageTag tone={projectCommunicationCoverage.watchItems ? 'warning' : 'success'}>
                  {projectCommunicationCoverage.watchItems} watch
                </PageTag>
              }
            />
          ) : null}

          {ownerWorkflowRows.map((entry) => (
            <PageDataRow
              key={entry.workflow.id}
              to={getProjectScopedModulePath('/communications', project.id)}
              title={
                <div className="row-title">
                  <strong>{entry.workflow.title}</strong>
                  <Badge tone={entry.attentionTone}>{entry.workflow.status}</Badge>
                </div>
              }
              detail={`${entry.workflow.responsibleUserName} · ${entry.nextActionLabel}`}
              meta={
                <>
                  <span>{entry.workflow.channel}</span>
                  <span>{entry.workflow.linkedRecordLabel}</span>
                </>
              }
            />
          ))}

          <PageDataRow
            to={getProjectScopedModulePath('/finance', project.id)}
            title={<strong>{watchMetric.label} follow-through</strong>}
            detail={
              project.financialMode === 'Budget-Only Project'
                ? `${formatCurrency(project.finance.remainingBudget)} remains against ${formatCurrency(project.finance.projectBudget)} of rehab budget on the current job.`
                : `${formatCurrency(project.finance.outstandingReceivables)} is still open on the current job.`
            }
            meta={
              <>
                <span>{formatCurrency(project.finance.committedCost)} committed</span>
                <span>
                  {project.financialMode === 'Budget-Only Project'
                    ? `${formatCurrency(project.finance.actualCost)} spent`
                    : `${formatCurrency(project.finance.receivedToDate)} received`}
                </span>
              </>
            }
            side={
              <PageTag tone={watchMetric.tone}>{watchMetric.tone === 'warning' ? 'watch' : 'clear'}</PageTag>
            }
          />
        </div>
      </Card>

      <Card title="Recent Activity" subtitle="Logs, uploads, and decision movement.">
        <div className="stack">
          {recentActivity.length ? (
            recentActivity.map((item) => (
              <PageDataRow
                key={item.id}
                eyebrow={formatCompactDate(item.date)}
                title={<strong>{item.title}</strong>}
                detail={item.detail}
                side={<Badge tone={item.tone}>{formatCompactDate(item.date)}</Badge>}
              />
            ))
          ) : (
            <PageStatePanel
              kind="empty"
              eyebrow="Recent Activity"
              title="No recent project activity is visible"
              detail={`Shows once activity recorded for ${project.name}.`}
            />
          )}
        </div>
      </Card>

      <Card
        title="Workspace Defaults Watch"
        subtitle="Presets surfacing pressure against this job."
      >
        <div className="stack">
          {presetWatchRows.length ? (
            presetWatchRows.map((lane) => (
              <PageDataRow
                key={lane.id}
                to={lane.route}
                title={
                  <div className="row-title">
                    <strong>{lane.title}</strong>
                    <Badge tone={getStatusTone(lane.status)}>{lane.status}</Badge>
                  </div>
                }
                detail={lane.detail}
                meta={
                  lane.previewItems.length ? (
                    <>
                      {lane.previewItems.slice(0, 2).map((item) => (
                        <span key={item}>{item}</span>
                      ))}
                    </>
                  ) : (
                    <span>No active project-linked preset previews</span>
                  )
                }
                side={
                  <PageTag tone={lane.metricValue > 0 ? 'warning' : 'neutral'}>
                    {lane.metricValue} {lane.metricLabel.toLowerCase()}
                  </PageTag>
                }
              />
            ))
          ) : (
            <PageStatePanel
              kind="empty"
              eyebrow="Defaults Watch"
              title="No company preset pressure is currently landing on this job"
              detail="Defaults staged; no watch items visible."
            />
          )}
        </div>
      </Card>
    </div>
  )
}

function renderCommandOverview(
  project: ProjectRecord,
  taskRows: TaskWorkspaceItem[],
  recentCompletions: TaskWorkspaceItem[],
  estimateWorkspace: EstimateWorkspaceView,
  communicationWorkspace: CommunicationWorkspaceView,
  companyWorkspace: CompanyWorkspaceView,
) {
  const scopedSchedulePath = getProjectScopedModulePath('/schedule', project.id)
  const financePath = getProjectScopedModulePath('/finance', project.id)
  const permitsPath = getProjectScopedModulePath('/permits', project.id)
  const logsPath = getProjectScopedModulePath('/logs', project.id)
  const documentsPath = getProjectScopedModulePath('/documents', project.id)
  const communicationsPath = getProjectScopedModulePath('/communications', project.id)
  const estimatorPath = getEstimateWorkspacePath({ projectId: project.id })
  const inspections = getInspectionEntries(project)
  const blockedTasks = taskRows.filter((entry) => entry.task.blocked)
  const overdueTasks = taskRows.filter((entry) => entry.overdue && entry.task.status !== 'Done')
  const pendingSelections = project.selections.filter(
    (selection) => !['Approved', 'Installed', 'Delivered'].includes(selection.approvalStatus),
  )
  const pendingChangeOrders = project.changeOrders.filter(
    (changeOrder) => changeOrder.approvalStatus !== 'Approved',
  )
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed')
  const recentActivity = getRecentActivity(project).slice(0, 4)
  const nextActions = getNextActions(project, taskRows).slice(0, 3)
  const revisedContractValue =
    project.finance.contractValue + project.finance.approvedChangeOrderValue
  const primaryFinancialMetric = getProjectPrimaryMetric(project)
  const watchMetric = getProjectWatchMetric(project)
  const profitLabel = getProjectProfitLabel(project.financialMode)
  const profitValue = getProjectProfitValue(project)
  const financialModules = getProjectFinancialModules(project)
  const projectedOutcome = getProjectOutcomeValue(project.finance)
  const estimateVariance = getProjectEstimateVariance(project, estimateWorkspace.items)
  const nextInspection =
    inspections.find((inspection) => inspection.scheduledDate >= TODAY) ?? inspections[0]
  const latestUpload = [...project.documents].sort((left, right) =>
    right.uploadedOn.localeCompare(left.uploadedOn),
  )[0]
  const projectCommunicationCoverage = communicationWorkspace.projectCoverage[0]
  const presetWatchRows = getProjectPresetWatchRows(project, companyWorkspace)
  const ownerCallHref = project.team[0]?.phone ? `tel:${project.team[0].phone}` : null
  const ownerSmsHref = project.team[0]?.phone ? `sms:${project.team[0].phone}` : null
  const overviewFinancialTitle =
    project.financialMode === 'Budget-Only Project' ? 'Budget Workspace' : 'Financial Workspace'
  const overviewFinancialSubtitle =
    project.financialMode === 'Budget-Only Project'
      ? 'Scope budget, estimate baseline, and rehab cost posture stay together in one project lane.'
      : 'Billing posture, estimate baseline, and live cost stay together in one project lane.'
  const overviewSideMoneyTitle =
    project.financialMode === 'Budget-Only Project' ? 'Budget Watch' : 'Billing'

  return (
    <div className="cmd-overview-grid">
      <div className="cmd-overview-main">
        <Card
          title="Control Center"
          subtitle="Next move and owner watch."
        >
          <div className="mini-stat-grid">
            <div className="phase-mini-stat">
              <span>Next move</span>
              <strong>{nextActions[0]?.title ?? 'Clear for now'}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Stage</span>
              <strong>{project.currentPhase}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Owner watch</span>
              <strong>{projectCommunicationCoverage?.pendingItems ?? 0}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Closeout</span>
              <strong>{openPunchItems.length ? 'Blocked' : 'Clear'}</strong>
            </div>
          </div>
          <div className="stack">
            {nextActions.length ? (
              nextActions.map((action) => (
                <PageDataRow
                  key={action?.id}
                  title={<strong>{action?.title}</strong>}
                  detail={action?.detail}
                  side={<PageTag tone={action?.tone}>next</PageTag>}
                />
              ))
            ) : (
              <PageInlineState
                tone="success"
                title="No blockers"
                detail="Queue is clear."
              />
            )}
          </div>
          <PageActionGrid className="project-workflow-mini-grid">
            <PageActionTile
              eyebrow="Execution"
              title={<strong>Open task lane</strong>}
              detail={`${blockedTasks.length} blocked, ${overdueTasks.length} overdue.`}
              context="Resolve blockers and due pressure."
              to="/tasks"
              tone={blockedTasks.length || overdueTasks.length ? 'danger' : 'info'}
            />
            <PageActionTile
              eyebrow="Owner Flow"
              title={<strong>Advance owner workflow</strong>}
              detail={`${pendingSelections.length} selections, ${pendingChangeOrders.length} COs pending.`}
              context="Approvals and billing follow-through."
              to={communicationsPath}
              tone={pendingSelections.length || pendingChangeOrders.length ? 'warning' : 'success'}
            />
          </PageActionGrid>
        </Card>

        <Card
          title="Field Activity"
          subtitle="Logs, inspections, and crew."
        >
          <div className="mini-stat-grid">
            <div className="phase-mini-stat">
              <span>Open tasks</span>
              <strong>{taskRows.filter((entry) => entry.task.status !== 'Done').length}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Recent completions</span>
              <strong>{recentCompletions.length}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Inspections</span>
              <strong>{inspections.length}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Latest upload</span>
              <strong>{latestUpload ? 'Ready' : 'None yet'}</strong>
            </div>
          </div>
          <div className="stack">
            {recentActivity.length ? (
              recentActivity.map((item) => (
                <PageDataRow
                  key={item.id}
                  eyebrow={formatCompactDate(item.date)}
                  title={<strong>{item.title}</strong>}
                  detail={item.detail}
                  side={<Badge tone={item.tone}>{formatCompactDate(item.date)}</Badge>}
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No recent activity"
                detail="Awaiting field records."
              />
            )}
          </div>
          <PageActionBar compact>
            <Link className="button" to={logsPath}>
              Open Field Logs
            </Link>
            <Link className="button button-secondary" to={scopedSchedulePath}>
              Open Schedule
            </Link>
            <Link className="button button-secondary" to={permitsPath}>
              Open Inspections
            </Link>
          </PageActionBar>
        </Card>

        <Card title={overviewFinancialTitle} subtitle={overviewFinancialSubtitle}>
          <div className="mini-stat-grid">
            <div className="phase-mini-stat">
              <span>{primaryFinancialMetric.label}</span>
              <strong>{formatCurrency(primaryFinancialMetric.value)}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>{project.financialMode === 'Budget-Only Project' ? 'Actual spend' : 'Actual cost'}</span>
              <strong>{formatCurrency(project.finance.actualCost)}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Estimate baseline</span>
              <strong>
                {estimateVariance
                  ? formatCurrency(estimateVariance.estimatedInternalCost)
                  : 'Not staged'}
              </strong>
            </div>
            <div className="phase-mini-stat">
              <span>{profitLabel}</span>
              <strong>{formatCurrency(profitValue)}</strong>
            </div>
          </div>
          <div className="stack">
            <PageDataRow
              to={financePath}
              title={<strong>{watchMetric.label} posture</strong>}
              detail={
                project.financialMode === 'Budget-Only Project'
                  ? `${formatCurrency(project.finance.remainingBudget)} remains against ${formatCurrency(project.finance.projectBudget)} of rehab budget.`
                  : `${formatCurrency(project.finance.outstandingReceivables)} remains open against ${formatCurrency(project.finance.billedToDate)} billed.`
              }
              meta={
                <>
                  <span>{formatCurrency(project.finance.committedCost)} committed</span>
                  <span>
                    {project.financialMode === 'Budget-Only Project'
                      ? `${formatCurrency(project.finance.totalInvested)} invested`
                      : `${formatCurrency(project.finance.receivedToDate)} received`}
                  </span>
                </>
              }
              side={
                <PageTag tone={watchMetric.tone}>
                  {watchMetric.tone === 'warning' ? 'watch' : 'clear'}
                </PageTag>
              }
            />
            <PageDataRow
              to={estimatorPath}
              title={<strong>Estimate baseline</strong>}
              detail={
                estimateVariance
                  ? `${estimateVariance.versionLabel} carries ${formatCurrency(estimateVariance.estimatedSellTotal)} sell and ${formatCurrency(estimateVariance.estimatedInternalCost)} internal cost into this job.`
                  : 'No approved or active estimate baseline is staged against this project yet.'
              }
              meta={
                estimateVariance ? (
                  <>
                    <span>{estimateVariance.watchBucketCount} watch bucket{estimateVariance.watchBucketCount === 1 ? '' : 's'}</span>
                    <span>{estimateVariance.overBucketCount} over bucket{estimateVariance.overBucketCount === 1 ? '' : 's'}</span>
                  </>
                ) : (
                  <span>Open the estimator to stage grouped scope and proposal output.</span>
                )
              }
              side={
                <PageTag tone={estimateVariance ? estimateVariance.summaryTone : 'warning'}>
                  estimate
                </PageTag>
              }
            />
            {financialModules.length ? (
              <PageDataRow
                to={project.financialMode === 'Budget-Only Project' ? '/project-outcomes' : financePath}
                title={<strong>{financialModules[0].title}</strong>}
                detail={financialModules[0].detail}
                meta={
                  <>
                    <span>{financialModules.length} active module{financialModules.length === 1 ? '' : 's'}</span>
                    <span>
                      {financialModules[0].metricLabel} {formatCurrency(financialModules[0].metricValue)}
                    </span>
                  </>
                }
                side={
                  <PageTag tone={financialModules[0].status === 'blocked' ? 'danger' : financialModules[0].status === 'watch' ? 'warning' : 'info'}>
                    module
                  </PageTag>
                }
              />
            ) : null}
          </div>
          <PageActionBar compact>
            <Link className="button" to={financePath}>
              {project.financialMode === 'Budget-Only Project' ? 'Open Budget Lane' : 'Open Billing'}
            </Link>
            <Link className="button button-secondary" to={estimatorPath}>
              Open Estimator
            </Link>
            <Link className="button button-secondary" to={`/purchase-orders?project=${project.id}`}>
              Purchase Orders
            </Link>
          </PageActionBar>
        </Card>
      </div>

      <div className="cmd-overview-side">
        <Card
          title={overviewSideMoneyTitle}
          subtitle={
            project.financialMode === 'Budget-Only Project'
              ? 'Budget drawdown, estimate carryover, and final outcome posture.'
              : 'Receivables, revised value, and invoice follow-through from the project frame.'
          }
        >
          <div className="stack">
            <PageDataRow
              title={<strong>{project.financialMode === 'Budget-Only Project' ? 'Project budget' : 'Revised value'}</strong>}
              detail={formatCurrency(project.financialMode === 'Budget-Only Project' ? project.finance.projectBudget : revisedContractValue)}
              side={<PageTag tone="info">live</PageTag>}
            />
            <PageDataRow
              title={<strong>{project.financialMode === 'Budget-Only Project' ? 'Remaining budget' : 'Open receivables'}</strong>}
              detail={formatCurrency(project.financialMode === 'Budget-Only Project' ? project.finance.remainingBudget : project.finance.outstandingReceivables)}
              side={<PageTag tone={watchMetric.tone}>{watchMetric.label}</PageTag>}
            />
            <PageDataRow
              title={<strong>{project.financialMode === 'Budget-Only Project' ? 'Projected outcome' : 'Paid to date'}</strong>}
              detail={formatCurrency(project.financialMode === 'Budget-Only Project' ? projectedOutcome : project.finance.receivedToDate)}
              side={
                <PageTag tone={project.financialMode === 'Budget-Only Project' ? (projectedOutcome > 0 ? 'success' : 'warning') : 'success'}>
                  {project.financialMode === 'Budget-Only Project' ? 'outcome' : 'received'}
                </PageTag>
              }
            />
          </div>
        </Card>

        <Card title="Client & Site" subtitle="Ownership, contact, and site coverage.">
          <div className="stack">
            <PageDataRow
              title={<strong>{project.clientName}</strong>}
              detail={project.address}
              meta={
                <>
                  <span>{getProjectDisplayType(project)}</span>
                  <span>{project.siteLead || 'Site lead unassigned'}</span>
                </>
              }
              side={<PageTag tone="neutral">{project.projectType}</PageTag>}
            />
          </div>
          <PageActionBar compact>
            {ownerCallHref ? (
              <a className="button button-secondary" href={ownerCallHref}>
                Call
              </a>
            ) : null}
            {ownerSmsHref ? (
              <a className="button button-secondary" href={ownerSmsHref}>
                Text
              </a>
            ) : null}
            <Link className="button" to={communicationsPath}>
              Owner Workflow
            </Link>
          </PageActionBar>
        </Card>

        <Card title="Project Snapshot" subtitle="Health, timing, and audit posture.">
          <div className="stack">
            <PageDataRow
              title={<strong>Project health</strong>}
              detail={`${project.health} · ${blockedTasks.length ? `${blockedTasks.length} blocked task${blockedTasks.length === 1 ? '' : 's'}` : 'No blockers'}`}
              side={<PageTag tone={getStatusTone(project.health)}>{project.health}</PageTag>}
            />
            <PageDataRow
              title={<strong>Next inspection</strong>}
              detail={
                nextInspection
                  ? `${nextInspection.inspectionType} · ${formatCompactDate(nextInspection.scheduledDate)}`
                  : project.permitStatus
              }
              side={<PageTag tone={nextInspection ? getStatusTone(nextInspection.result) : 'neutral'}>permit</PageTag>}
            />
            <PageDataRow
              title={<strong>Timeline</strong>}
              detail={`${project.nextMilestone} · ${formatCompactDate(project.nextMilestoneDate)}`}
              meta={
                <>
                  <span>Target end {formatCompactDate(project.targetCompletionDate)}</span>
                  <span>{project.percentComplete}% complete</span>
                </>
              }
              side={<PageTag tone="info">timeline</PageTag>}
            />
            <PageDataRow
              title={<strong>Audit trail</strong>}
              detail={recentActivity[0]?.title ?? 'No recent activity'}
              meta={
                <>
                  <span>{recentActivity[0] ? formatCompactDate(recentActivity[0].date) : 'Awaiting activity'}</span>
                  <span>{latestUpload?.name ?? 'No recent upload'}</span>
                </>
              }
              side={<PageTag tone={recentActivity[0]?.tone ?? 'neutral'}>recent</PageTag>}
            />
            {presetWatchRows[0] ? (
              <PageDataRow
                to={presetWatchRows[0].route}
                title={<strong>{presetWatchRows[0].title}</strong>}
                detail={presetWatchRows[0].detail}
                side={
                  <PageTag tone={presetWatchRows[0].metricValue > 0 ? 'warning' : 'neutral'}>
                    {presetWatchRows[0].metricValue} {presetWatchRows[0].metricLabel.toLowerCase()}
                  </PageTag>
                }
              />
            ) : null}
          </div>
          <PageActionBar compact>
            <Link className="button button-secondary" to={documentsPath}>
              Documents
            </Link>
            <Link className="button button-secondary" to={permitsPath}>
              Inspections
            </Link>
            <Link className="button" to={scopedSchedulePath}>
              Timeline
            </Link>
          </PageActionBar>
        </Card>
      </div>
    </div>
  )
}

function renderEstimatingTab(
  project: ProjectRecord,
  estimateWorkspace: EstimateWorkspaceView,
) {
  const estimateItems = estimateWorkspace.items.filter(
    (item) => item.estimate.projectId === project.id || item.linkedProject?.id === project.id,
  )
  const estimateVariance = getProjectEstimateVariance(project, estimateItems)
  const approvedEstimate = estimateItems.find((item) => item.estimate.status === 'approved') ?? null
  const proposalReadyCount = estimateItems.filter((item) => item.proposalReady).length
  const internalBudgetCount = estimateItems.filter((item) => item.internalBudgetMode).length
  const vendorQuoteCount = estimateItems.reduce(
    (total, item) => total + item.linkedVendorQuotes.length,
    0,
  )
  const totalSellValue = estimateItems.reduce((total, item) => total + item.sellTotal, 0)
  const totalInternalCost = estimateItems.reduce(
    (total, item) => total + item.internalCostTotal,
    0,
  )
  const estimatorPath = getEstimateWorkspacePath({ projectId: project.id })

  return (
    <div className="detail-card-grid">
      <Card
        title="Estimate Summary"
        subtitle="Scope, version, proposal, and budget comparison."
      >
        <div className="mini-stat-grid">
          <div className="phase-mini-stat">
            <span>Estimate rows</span>
            <strong>{estimateItems.length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Approved</span>
            <strong>{estimateItems.filter((item) => item.estimate.status === 'approved').length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Proposal ready</span>
            <strong>{proposalReadyCount}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Quote support</span>
            <strong>{vendorQuoteCount}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Sell total</span>
            <strong>{formatCurrency(totalSellValue)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Internal cost</span>
            <strong>{formatCurrency(totalInternalCost)}</strong>
          </div>
        </div>
      </Card>

      <EstimateVarianceCard
        variance={estimateVariance}
        title="Estimate Baseline Comparison"
        subtitle="Estimate posture vs. actual and committed cost."
        estimateTo={
          approvedEstimate
            ? getEstimateDetailPath(approvedEstimate.estimate.id, { projectId: project.id })
            : estimatorPath
        }
        financeTo={getProjectScopedModulePath('/finance', project.id)}
        emptyTitle="No estimate baseline is ready for comparison yet"
        emptyDetail="Approve or advance a project-linked estimate first, and this lane will compare the baseline against live project cost without turning finance into the estimator."
        compact
      />

      <Card
        title="Estimator Queue"
        subtitle="Manage scope, quotes, and version changes."
      >
        <PageActionBar compact>
          <Link className="button" to={estimatorPath}>
            Open Estimator
          </Link>
          {approvedEstimate ? (
            <Link
              className="button button-secondary"
              to={getEstimateDetailPath(approvedEstimate.estimate.id, { projectId: project.id })}
            >
              Open Approved Version
            </Link>
          ) : null}
        </PageActionBar>
        <div className="stack">
          {estimateItems.length ? (
            estimateItems.map((item) => (
              <PageDataRow
                key={item.estimate.id}
                to={getEstimateDetailPath(item.estimate.id, { projectId: project.id })}
                title={
                  <div className="row-title">
                    <strong>{item.estimate.title}</strong>
                    <Badge tone={item.estimate.status === 'approved' ? 'success' : item.estimate.status === 'sent' ? 'warning' : 'info'}>
                      {item.estimate.status}
                    </Badge>
                    <PageTag tone={item.internalBudgetMode ? 'info' : 'success'}>
                      {item.internalBudgetMode ? 'budget output' : 'proposal output'}
                    </PageTag>
                  </div>
                }
                detail={item.attentionNote}
                meta={
                  <>
                    <span>{item.estimate.groupingMode}</span>
                    <span>{item.activeVersion.name}</span>
                    <span>{formatCompactDate(item.activeVersion.pricingDate)}</span>
                  </>
                }
                side={
                  <div className="estimate-row-side">
                    <strong>{formatCurrency(item.sellTotal)}</strong>
                    <span>
                      {item.internalBudgetMode
                        ? `${item.activeVersion.scopeGroups.length} groups`
                        : `${formatPercent(item.grossMargin)} margin`}
                    </span>
                  </div>
                }
              />
            ))
          ) : (
            <PageStatePanel
              kind="no-results"
              eyebrow="Estimating"
              title="No project-linked estimates are visible"
              detail="Use estimator for budgets, scope, and proposals."
            />
          )}
        </div>
      </Card>

      <Card
        title="Estimator Follow-Through"
        subtitle="Tie estimate output to budget and records."
      >
        <div className="stack">
          <PageDataRow
            to={estimatorPath}
            title={<strong>Grouped scope builder</strong>}
            detail="Group by phase, division, area, or budget."
            meta={
              <>
                <span>{proposalReadyCount} proposal ready</span>
                <span>{internalBudgetCount} internal budget</span>
              </>
            }
            side={<PageTag tone="info">builder</PageTag>}
          />
          <PageDataRow
            to={getProjectScopedModulePath('/documents', project.id)}
            title={<strong>Proposal and estimate records</strong>}
            detail="Proposal, estimates, and exports stay tied to records."
            meta={<span>{vendorQuoteCount} linked quote packet{vendorQuoteCount === 1 ? '' : 's'}</span>}
            side={<PageTag tone={vendorQuoteCount ? 'success' : 'warning'}>docs</PageTag>}
          />
          <PageDataRow
            to={getProjectScopedModulePath('/finance', project.id)}
            title={<strong>Budget baseline carryover</strong>}
            detail="Estimate informs budget watch later."
            meta={<span>{project.financialMode}</span>}
            side={<PageTag tone="warning">budget</PageTag>}
          />
        </div>
      </Card>

      <EstimateBillingHandoff
        projectId={project.id}
        projectName={project.name}
        financialMode={project.financialMode}
      />
    </div>
  )
}


export default function ProjectDetail() {
  const { id } = useParams()
  const { active: fieldModeActive } = useBuildFieldMode()
  const [searchParams, setSearchParams] = useSearchParams()
  const searchParamsKey = searchParams.toString()
  const workbenchContext = getProjectWorkbenchContext(searchParams)
  const returnToProjectsPath = workbenchContext ? getProjectsWorkbenchPath(workbenchContext) : '/projects'
  const returnToProjectsLabel = workbenchContext
    ? getProjectsWorkbenchLabel(workbenchContext)
    : 'Projects'
  const openingIntentLabel = workbenchContext
    ? getProjectWorkbenchIntentLabel(workbenchContext.intent)
    : null
  const requestedTab = searchParams.get('tab')
  const location = useLocation()
  const [activeModule, setActiveModule] = useState<ProjectWorkspaceModuleId>(
    // Hash takes precedence over `?tab=` when both are present — mirrors
    // Volt's 2026-04-23 deep-link routing so Dashboard reminder cards
    // and external links can jump directly into the right module.
    getModuleFromHash(location.hash) ?? getRequestedProjectModule(requestedTab, fieldModeActive),
  )
  const [activeTab, setActiveTab] = useState<TabKey>(
    isProjectDetailTabKey(requestedTab) ? requestedTab : 'Overview',
  )
  const { value, loading, error, refresh } = useBuildView(
    async (buildProvider) => {
      if (!id) {
        return null
      }

      const [project, vendorsResult, taskWorkspace, estimateWorkspace, financeOverview, communicationWorkspace, companyWorkspace] = await Promise.all([
        buildProvider.repositories.projects.getProjectById(id),
        buildProvider.repositories.vendors.listVendors({ projectId: id }),
        buildProvider.services.tasks.getTaskWorkspace(),
        buildProvider.services.estimates.getEstimateWorkspace({ projectId: id }),
        buildProvider.services.finance.getFinanceOverview({ projectId: id }),
        buildProvider.services.communications.getCommunicationWorkspace({ projectId: id }),
        buildProvider.services.workspace.getCompanyWorkspaceView(),
      ])

      if (!project) {
        return null
      }

      return {
        project,
        vendors: vendorsResult.items,
        taskRows: taskWorkspace.tasks.filter((entry) => entry.task.projectId === id),
        recentCompletions: taskWorkspace.recentCompletions.filter(
          (entry) => entry.task.projectId === id,
        ),
        blockerLane: taskWorkspace.blockerLane.filter((entry) => entry.task.projectId === id),
        estimateWorkspace,
        financeOverview,
        communicationWorkspace,
        companyWorkspace,
      }
    },
    [id],
  )

  useEffect(() => {
    // Hash-first, then ?tab, then default. Re-runs whenever the URL
    // changes — covers the React-Router case where the user clicks a
    // link that only changes the hash (React Router updates location
    // without a full re-mount).
    const fromHash = getModuleFromHash(location.hash)
    setActiveModule(fromHash ?? getRequestedProjectModule(requestedTab, fieldModeActive))
  }, [fieldModeActive, id, requestedTab, location.hash])

  if (!value && loading) {
    return (
      <PageShell className="project-detail-page-shell">
        <SkeletonProjectDetail label="Loading project workspace" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell className="project-detail-page-shell">
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Project workspace data is not available"
          detail={
            error ??
            'Workspace could not be prepared.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to={returnToProjectsPath}>
                Back To {returnToProjectsLabel}
              </Link>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const project = value.project
  const vendors = value.vendors
  const taskRows = value.taskRows
  const recentCompletions = value.recentCompletions
  const blockerLane = value.blockerLane
  const estimateWorkspace = value.estimateWorkspace
  const financeOverview = value.financeOverview
  const communicationWorkspace = value.communicationWorkspace
  const companyWorkspace = value.companyWorkspace
  const inspections = getInspectionEntries(project)
  const nextInspection =
    inspections.find((inspection) => inspection.scheduledDate >= TODAY) ?? inspections[0]
  const latestUpload = [...project.documents].sort((left, right) =>
    right.uploadedOn.localeCompare(left.uploadedOn),
  )[0]
  const nextDelivery =
    project.schedule.find((item) => item.type === 'Delivery' && item.date >= TODAY) ??
    project.schedule.find((item) => item.type === 'Delivery')
  const scopedSchedulePath = getProjectScopedModulePath('/schedule', project.id)
  const scopedDeliverySchedulePath = getProjectScheduleDeliveryPath(project.id)
  const scopedDeliveryWatchPath = getProjectDeliveryWatchPath(project.id)
  const recentActivity = getRecentActivity(project)
  const latestActivity = recentActivity[0]
  const overdueTasks = taskRows.filter((entry) => entry.overdue && entry.task.status !== 'Done')
  const blockedTasks = taskRows.filter((entry) => entry.task.blocked)
  const openTasks = taskRows.filter((entry) => entry.task.status !== 'Done')
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed')
  const pendingSelections = project.selections.filter(
    (selection) => !['Approved', 'Installed', 'Delivered'].includes(selection.approvalStatus),
  )
  const pendingChangeOrders = project.changeOrders.filter(
    (changeOrder) => changeOrder.approvalStatus !== 'Approved',
  )
  const revisedContractValue =
    project.finance.contractValue + project.finance.approvedChangeOrderValue
  const primaryFinancialMetric = getProjectPrimaryMetric(project)
  const watchMetric = getProjectWatchMetric(project)
  const profitLabel = getProjectProfitLabel(project.financialMode)
  const profitValue = getProjectProfitValue(project)
  const financialModules = getProjectFinancialModules(project)
  const acquisitionTotal = getProjectAcquisitionTotal(project.finance)
  const carryingBudget = getProjectCarryingCostBudget(project.finance)
  const carryingActual = getProjectCarryingCostActual(project.finance)
  const dispositionTarget = getProjectDispositionTarget(project.finance)
  const dispositionCosts = getProjectDispositionCosts(project.finance)
  const projectedOutcome = getProjectOutcomeValue(project.finance)
  const estimateVariance = getProjectEstimateVariance(project, estimateWorkspace.items)
  const nextTaskDue = [...taskRows]
    .filter((entry) => entry.task.status !== 'Done')
    .sort((left, right) => left.task.dueDate.localeCompare(right.task.dueDate))[0]
  const ownerWorkflowRows = communicationWorkspace.workflows.slice(0, 3)
  const projectCommunicationCoverage = communicationWorkspace.projectCoverage[0]
  const projectPresetWatchRows = getProjectPresetWatchRows(project, companyWorkspace)
  const leadTradePartner = vendors[0]
  const topAlert = project.alerts[0]
  const correctionRows = inspections.flatMap((inspection) =>
    inspection.corrections.map((correction) => ({
      id: `${inspection.id}-${correction}`,
      inspectionType: inspection.inspectionType,
      correction,
      reinspectionDate: inspection.reinspectionDate,
    })),
  )
  const projectNextAction = getProjectWorkbenchNextAction(project, TODAY)
  const projectNextActionPath = getProjectDetailPath(
    project.id,
    projectNextAction.tab,
    workbenchContext ? { ...workbenchContext, intent: 'next-action' } : { intent: 'next-action' },
  )
  const restoresSelectedProjectPreview = workbenchContext?.queueProject === project.id
  const restoresExpandedRow = restoresSelectedProjectPreview && Boolean(workbenchContext?.queueDrawer)
  const workbenchContextDetail = workbenchContext
    ? [
        openingIntentLabel,
        workbenchContext.queueFilter && workbenchContext.queueFilter !== 'Active'
          ? workbenchContext.queueFilter
          : 'Active queue',
        workbenchContext.queueMoneyMode &&
        workbenchContext.queueMoneyMode !== 'All Money Modes'
          ? workbenchContext.queueMoneyMode
          : null,
        workbenchContext.queuePhase && workbenchContext.queuePhase !== 'All Phases'
          ? workbenchContext.queuePhase
          : null,
        workbenchContext.queueQuery
          ? `search: "${workbenchContext.queueQuery}"`
          : null,
      ]
        .filter(Boolean)
        .join(' · ')
    : null
  const workbenchReturnDetail = workbenchContext
    ? restoresExpandedRow
      ? `${workbenchContextDetail} stays active, and returning restores this project with the ${workbenchContext.queueDrawer} expanded row still open.`
      : restoresSelectedProjectPreview
        ? `${workbenchContextDetail} stays active, and returning keeps this project selected inside the Projects workbench.`
        : `${workbenchContextDetail} stays active, so returning restores the same queue posture around this job.`
    : null
  const financeModulePath = getProjectScopedModulePath('/finance', project.id)
  const documentsModulePath = getProjectScopedModulePath('/documents', project.id)
  const permitsModulePath = getProjectScopedModulePath('/permits', project.id)
  const logsModulePath = getProjectScopedModulePath('/logs', project.id)
  const vendorsModulePath = getProjectScopedModulePath('/vendors', project.id)
  const communicationsModulePath = getProjectScopedModulePath('/communications', project.id)
  const fieldCaptureModulePath = getProjectScopedModulePath('/field-capture', project.id)
  const ownerCallHref = project.team[0]?.phone ? `tel:${project.team[0].phone}` : null
  const ownerSmsHref = project.team[0]?.phone ? `sms:${project.team[0].phone}` : null

  const healthTone = project.health === 'At Risk' ? 'danger' : project.health === 'Watch' ? 'warning' : 'success'

  const moduleItems: ProjectModuleItem[] = [
    { id: 'overview', label: 'Overview', count: blockedTasks.length + overdueTasks.length },
    {
      id: 'financials',
      label: 'Financial Workspace',
      count: estimateWorkspace.items.length + pendingChangeOrders.length,
    },
    { id: 'inspections', label: 'Inspections', count: inspections.length + correctionRows.length },
    { id: 'documents', label: 'Documents', count: project.documents.length },
    { id: 'progress', label: 'Progress', count: project.phases.length + openTasks.length },
  ]

  const statusItems: ProjectStatusItem[] = [
    {
      id: 'next-move',
      label: 'Next Move',
      value: projectNextAction.label,
      detail: tabDisplayLabels[projectNextAction.tab],
      tone: projectNextAction.tone,
    },
    {
      id: 'money',
      label: primaryFinancialMetric.label,
      value: formatCurrency(primaryFinancialMetric.value),
      detail:
        project.financialMode === 'Budget-Only Project'
          ? `${project.budgetUsedPercent}% used`
          : `${formatCurrency(project.finance.receivedToDate)} received`,
      tone: watchMetric.tone,
    },
    {
      id: 'inspection',
      label: 'Next Inspection',
      value: nextInspection ? nextInspection.inspectionType : project.permitStatus,
      detail: nextInspection ? formatCompactDate(nextInspection.scheduledDate) : 'No upcoming',
      tone: nextInspection ? getStatusTone(nextInspection.result) : 'neutral',
    },
    {
      id: 'blockers',
      label: 'Blockers',
      value: `${blockedTasks.length + overdueTasks.length}`,
      detail: `${blockedTasks.length} blocked · ${overdueTasks.length} overdue`,
      tone: blockedTasks.length || overdueTasks.length ? 'danger' : 'success',
    },
    {
      id: 'health',
      label: 'Health',
      value: project.health,
      detail: `${project.percentComplete}% complete`,
      tone: healthTone,
    },
    {
      id: 'timeline',
      label: 'Timeline',
      value: project.nextMilestone,
      detail: formatCompactDate(project.nextMilestoneDate),
      tone: 'info',
    },
  ]

  const activeModuleTitle =
    activeModule === 'overview'
      ? 'Project Workspace'
      : activeModule === 'financials'
        ? 'Financial Workspace'
        : activeModule === 'inspections'
          ? 'Inspection Workspace'
          : activeModule === 'documents'
            ? 'Document Workspace'
            : 'Progress Workspace'

  const activeModuleSubtitle =
    activeModule === 'overview'
      ? 'Command view for the current project, with the strongest next moves kept in one workspace.'
      : activeModule === 'financials'
        ? 'Budget, estimate carryover, and live project money posture in one active pane.'
        : activeModule === 'inspections'
          ? 'Permit status, inspection timing, and correction pressure without leaving the project page.'
          : activeModule === 'documents'
            ? 'Project records, packet posture, and supporting output in one document lane.'
            : 'Phase, execution, and closeout posture from one progress workspace.'

  const activeModuleNav = (() => {
    const items =
      activeModule === 'overview'
        ? [
            ['#control-center', 'Control Center'],
            ['#field-activity', 'Field Activity'],
            ['#financial-handoff', 'Financial Handoff'],
          ]
        : activeModule === 'financials'
          ? [
              ['#financial-summary', 'Summary'],
              ['#estimate-baseline', 'Estimator'],
              ['#cost-watch', 'Cost Watch'],
            ]
          : activeModule === 'inspections'
            ? [
                ['#inspection-timeline', 'Timeline'],
                ['#permit-watch', 'Permits'],
                ['#correction-items', 'Corrections'],
              ]
            : activeModule === 'documents'
              ? [
                  ['#project-records', 'Records'],
                  ['#packet-visibility', 'Visibility'],
                  ['#output-links', 'Outputs'],
                ]
              : [
                  ['#phase-workspace', 'Phases'],
                  ['#execution-watch', 'Execution'],
                  ['#closeout-watch', 'Closeout'],
                ]

    return (
      <div className="project-pane-nav-strip">
        {items.map(([href, label]) => (
          <a key={href} className="project-pane-nav-item" href={href}>
            {label}
          </a>
        ))}
      </div>
    )
  })()

  return (
    <PageShell className="project-detail-page-shell">
      <ProjectWorkspacePage
        project={project}
        vendors={vendors}
        taskRows={taskRows}
        recentCompletions={recentCompletions}
        estimateWorkspace={estimateWorkspace}
        financeOverview={financeOverview}
        communicationWorkspace={communicationWorkspace}
        companyWorkspace={companyWorkspace}
        activeModule={activeModule}
        onSelectModule={setActiveModule}
        returnToProjectsPath={returnToProjectsPath}
        returnToProjectsLabel={returnToProjectsLabel}
        openingIntentLabel={openingIntentLabel}
        onRefresh={refresh}
      />
    </PageShell>
  )
}
