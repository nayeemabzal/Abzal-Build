import React, { Suspense, lazy, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import ProjectQueueRow from '../components/projects/ProjectQueueRow'
import { SkeletonDashboard } from '../components/SkeletonLoader'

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
import type { BuildProjectAggregate } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency } from '../utils/format'
import {
  getProjectDetailPath,
  getProjectScheduleDeliveryPath,
} from '../utils/projectDetailRouting'
import { supportsRevenueTracking } from '../utils/projectFinancialMode'
import { getTristateTone, getProjectHealthTone } from '../utils/toneMappers'

const TODAY = '2026-03-22'
const WEEK_END = '2026-03-29'

const filters = [
  'All Projects',
  'Active Only',
  'This Week',
  'Overdue',
  'Budget Risk',
  'Inspections',
  'Closeout',
  'Flipper Mode',
] as const

const dashboardViews = [
  { id: 'queue', label: 'Queue' },
  { id: 'support', label: 'Support' },
  { id: 'field', label: 'Field' },
  { id: 'signals', label: 'Signals' },
] as const

type DashboardFilter = (typeof filters)[number]
type DashboardView = (typeof dashboardViews)[number]['id']

function matchesDashboardFilter(filter: DashboardFilter, project: BuildProjectAggregate) {
  if (filter === 'All Projects') return true
  if (filter === 'Active Only') return project.status === 'Active'
  if (filter === 'This Week') {
    return project.nextMilestoneDate <= WEEK_END || project.nextInspectionDate <= WEEK_END
  }
  if (filter === 'Overdue') {
    return project.tasks.some((task) => task.status !== 'Done' && task.dueDate <= TODAY)
  }
  if (filter === 'Budget Risk') {
    return project.budgetUsedPercent >= 65 || project.health !== 'Healthy'
  }
  if (filter === 'Inspections') {
    return project.permits.some((permit) =>
      permit.inspections.some((inspection) => inspection.scheduledDate >= TODAY),
    )
  }
  if (filter === 'Closeout') {
    return project.status === 'Closeout' || project.percentComplete >= 85
  }
  if (filter === 'Flipper Mode') {
    return Boolean(project.flipperMode)
  }
  return true
}


export default function Dashboard() {
  const [activeFilter, setActiveFilter] = useState<DashboardFilter>('All Projects')
  const [viewMode, setViewMode] = useState<DashboardView>('queue')
  const [wizardOpen, setWizardOpen] = useState(false)
  const [quickCapture, setQuickCapture] = useState('')
  const { active: fieldModeActive } = useBuildFieldMode()

  const { value, loading, error, refresh } = useBuildView(
    async (buildProvider) => {
      const [projectQueue, taskWorkspace, companyWorkspace, communicationWorkspace] =
        await Promise.all([
          buildProvider.services.projects.getProjectQueue(),
          buildProvider.services.tasks.getTaskWorkspace(),
          buildProvider.services.workspace.getCompanyWorkspaceView(),
          buildProvider.services.communications.getCommunicationWorkspace(),
        ])

      return {
        projects: projectQueue.items,
        taskWorkspace,
        companyWorkspace,
        communicationWorkspace,
      }
    },
    [],
  )

  const allProjects = value?.projects ?? []
  const filteredProjects = useMemo(
    () => allProjects.filter((project) => matchesDashboardFilter(activeFilter, project)),
    [activeFilter, allProjects],
  )
  const projectIds = useMemo(
    () => new Set(filteredProjects.map((project) => project.id)),
    [filteredProjects],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonDashboard />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Dashboard data unavailable"
          detail={
            error ??
            'Provider could not prepare the workspace. Keep Build in mock mode.'
          }
          actions={
            <div className="projects-inline-actions">
              <button className="button" onClick={refresh} type="button">
                Retry Local View
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const taskRows = value.taskWorkspace.tasks.filter((entry) => projectIds.has(entry.task.projectId))
  const inspections = filteredProjects
    .flatMap((project) =>
      project.permits.flatMap((permit) =>
        permit.inspections.map((inspection) => ({
          ...inspection,
          projectId: project.id,
          projectName: project.name,
          permitType: permit.permitType,
        })),
      ),
    )
    .sort((left, right) => left.scheduledDate.localeCompare(right.scheduledDate))
  const overdueTasks = taskRows.filter((entry) => entry.overdue)
  const pendingChangeOrders = filteredProjects
    .flatMap((project) =>
      project.changeOrders
        .filter((changeOrder) => changeOrder.approvalStatus !== 'Approved')
        .map((changeOrder) => ({
          ...changeOrder,
          projectId: project.id,
          projectName: project.name,
        })),
    )
    .sort((left, right) => left.projectName.localeCompare(right.projectName))
  const pendingPayments = filteredProjects
    .filter(
      (project) =>
        supportsRevenueTracking(project.financialMode) &&
        project.finance.outstandingReceivables > 0,
    )
    .map((project) => ({
      projectId: project.id,
      projectName: project.name,
      billedToDate: project.finance.billedToDate,
      receivedToDate: project.finance.receivedToDate,
      outstandingReceivables: project.finance.outstandingReceivables,
    }))
    .sort((left, right) => right.outstandingReceivables - left.outstandingReceivables)
  const atRiskProjects = filteredProjects.filter((project) => project.health !== 'Healthy')
  const deliveries = filteredProjects
    .flatMap((project) =>
      project.schedule
        .filter((item) => item.type === 'Delivery')
        .map((delivery) => ({
          ...delivery,
          projectId: project.id,
          projectName: project.name,
        })),
    )
    .sort((left, right) => left.date.localeCompare(right.date))
  const punchDue = filteredProjects
    .flatMap((project) =>
      project.punchItems
        .filter((item) => item.status !== 'Closed')
        .map((item) => ({
          ...item,
          projectId: project.id,
          projectName: project.name,
        })),
    )
    .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
  const recentLogs = filteredProjects
    .flatMap((project) =>
      project.logs.map((log) => ({
        ...log,
        projectId: project.id,
        projectName: project.name,
      })),
    )
    .sort((left, right) => right.date.localeCompare(left.date))
  const totalOutstanding = pendingPayments.reduce(
    (total, payment) => total + payment.outstandingReceivables,
    0,
  )
  const setupChecklist = value.companyWorkspace.setupChecklist.slice(0, 4)
  const communicationWatch = value.communicationWorkspace.workflows
    .filter((entry) => entry.pendingApproval || entry.dueToday || entry.overdue || entry.watchState)
    .slice(0, 4)
  const priorityMoves = [
    overdueTasks[0]
      ? {
          id: `task-${overdueTasks[0].task.id}`,
          to: '/tasks',
          eyebrow: overdueTasks[0].task.projectName,
          title: overdueTasks[0].task.title,
          detail: `${overdueTasks[0].task.phase} · ${overdueTasks[0].task.assignee}`,
          meta: (
            <>
              <span>{formatCompactDate(overdueTasks[0].task.dueDate)}</span>
              <span>{overdueTasks[0].linkedRecords[0]?.label ?? overdueTasks[0].blockerDetail}</span>
            </>
          ),
          side: <Badge tone={overdueTasks[0].statusTone}>task</Badge>,
        }
      : null,
    inspections[0]
      ? {
          id: `inspection-${inspections[0].id}`,
          to: '/permits',
          eyebrow: inspections[0].projectName,
          title: inspections[0].inspectionType,
          detail: `${inspections[0].permitType} · ${inspections[0].result}`,
          meta: (
            <>
              <span>{formatCompactDate(inspections[0].scheduledDate)}</span>
              <span>Inspection window</span>
            </>
          ),
          side: <Badge tone="warning">inspection</Badge>,
        }
      : null,
    pendingPayments[0]
      ? {
          id: `receivable-${pendingPayments[0].projectId}`,
          to: '/finance',
          eyebrow: pendingPayments[0].projectName,
          title: `Collect ${formatCurrency(pendingPayments[0].outstandingReceivables)}`,
          detail: `${formatCurrency(pendingPayments[0].billedToDate)} billed · ${formatCurrency(pendingPayments[0].receivedToDate)} received`,
          meta: (
            <>
              <span>Receivable watch</span>
              <span>Finance follow-up</span>
            </>
          ),
          side: <Badge tone="warning">money</Badge>,
        }
      : null,
    communicationWatch[0]
      ? {
          id: `workflow-${communicationWatch[0].workflow.id}`,
          to: '/communications',
          eyebrow: communicationWatch[0].workflow.projectName,
          title: communicationWatch[0].workflow.title,
          detail: `${communicationWatch[0].workflow.responsibleUserName} · ${communicationWatch[0].nextActionLabel}`,
          meta: (
            <>
              <span>{communicationWatch[0].workflow.channel}</span>
              <span>{communicationWatch[0].workflow.linkedRecordLabel}</span>
            </>
          ),
          side: <Badge tone={communicationWatch[0].attentionTone}>owner flow</Badge>,
        }
      : null,
  ].filter(Boolean) as Array<{
    id: string
    to: string
    eyebrow: string
    title: string
    detail: string
    meta: React.ReactNode
    side: React.ReactNode
  }>
  const noProjectsInView = !loading && filteredProjects.length === 0
  const liveProjectsCount = filteredProjects.filter((project) => project.status === 'Active').length
  const statusItems: ProjectsStatusItem[] = [
    { id: 'live', label: 'Live Jobs', value: String(liveProjectsCount), detail: 'active queue', tone: 'info' },
    { id: 'due', label: 'Due Now', value: String(overdueTasks.length), detail: 'overdue tasks', tone: overdueTasks.length ? 'danger' : 'success' },
    { id: 'inspect', label: 'Inspections', value: String(inspections.length), detail: 'scheduled windows', tone: inspections.length ? 'warning' : 'success' },
    { id: 'money', label: fieldModeActive ? 'At Risk' : 'Receivables', value: fieldModeActive ? String(atRiskProjects.length) : formatCurrency(totalOutstanding), detail: fieldModeActive ? 'jobs needing attention' : 'open balance', tone: fieldModeActive ? (atRiskProjects.length ? 'warning' : 'success') : (totalOutstanding > 0 ? 'warning' : 'success') },
    { id: 'co', label: 'Change Orders', value: String(pendingChangeOrders.length), detail: 'pending approvals', tone: pendingChangeOrders.length ? 'warning' : 'success' },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Dashboard"
          subtitle={
            fieldModeActive
              ? 'Jobs, inspections, proof, and next moves.'
              : 'Live jobs, inspections, and billing watch.'
          }
          meta={
            <>
              <PageTag tone="neutral">{filteredProjects.length} in view</PageTag>
              <PageTag tone={fieldModeActive ? 'info' : 'warning'}>
                {fieldModeActive ? 'field mode' : 'office mode'}
              </PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <Link className="button button-secondary" to="/projects">
                Projects
              </Link>
              <Link
                className="button button-secondary"
                to={fieldModeActive ? '/field-capture' : '/communications'}
              >
                {fieldModeActive ? 'Field Capture' : 'Owner Flow'}
              </Link>
              <Link
                className="button button-secondary"
                to={fieldModeActive ? '/logs' : '/finance'}
              >
                {fieldModeActive ? 'Logs' : 'Finance'}
              </Link>
              <button className="button" type="button" onClick={() => setWizardOpen(true)}>
                New Project
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        {/* Attention Center — the 3 most critical items at a glance */}
        <div className="dashboard-attention-center">
          <div className="dashboard-attention-header">
            <div>
              <span className="dashboard-attention-eyebrow">
                {fieldModeActive ? 'Field Briefing' : 'Attention Center'}
              </span>
              <strong className="dashboard-attention-title">
                {overdueTasks.length > 0
                  ? `${overdueTasks.length} overdue task${overdueTasks.length === 1 ? '' : 's'} need follow-up`
                  : atRiskProjects.length > 0
                    ? `${atRiskProjects.length} project${atRiskProjects.length === 1 ? '' : 's'} at risk`
                    : inspections.length > 0
                      ? `${inspections.length} inspection${inspections.length === 1 ? '' : 's'} coming up`
                      : 'All systems clear — no urgent items'}
              </strong>
            </div>
            <div className="dashboard-attention-stats">
              <div className="dashboard-attention-stat">
                <span>{liveProjectsCount}</span>
                <label>live</label>
              </div>
              <div className="dashboard-attention-stat">
                <span>{overdueTasks.length}</span>
                <label>overdue</label>
              </div>
              <div className="dashboard-attention-stat">
                <span>{inspections.length}</span>
                <label>inspect</label>
              </div>
              {!fieldModeActive ? (
                <div className="dashboard-attention-stat">
                  <span>{formatCurrency(totalOutstanding)}</span>
                  <label>open $</label>
                </div>
              ) : null}
            </div>
          </div>
          {priorityMoves.length > 0 ? (
            <div className="dashboard-attention-cards">
              {priorityMoves.slice(0, 3).map((item) => (
                <Link key={item.id} className="dashboard-attention-card" to={item.to}>
                  <span className="dashboard-attention-card-eyebrow">{item.eyebrow}</span>
                  <strong>{item.title}</strong>
                  <span className="dashboard-attention-card-detail">{item.detail}</span>
                  {item.side}
                </Link>
              ))}
            </div>
          ) : null}
        </div>

        {/* Quick Capture Bar */}
        <div className="dashboard-quick-capture">
          <div className="dashboard-quick-capture-input">
            <span className="dashboard-quick-capture-icon">+</span>
            <input
              type="text"
              value={quickCapture}
              onChange={(event) => setQuickCapture(event.target.value)}
              placeholder={
                fieldModeActive
                  ? 'Quick capture — log entry, photo note, or task...'
                  : 'Quick capture — task, expense, note, or follow-up...'
              }
            />
            {quickCapture.trim() ? (
              <div className="dashboard-quick-capture-actions">
                <button className="button button-secondary" type="button" onClick={() => setQuickCapture('')}>
                  Clear
                </button>
                <button className="button" type="button" onClick={() => setQuickCapture('')}>
                  {fieldModeActive ? 'Log It' : 'Add Task'}
                </button>
              </div>
            ) : (
              <div className="dashboard-quick-capture-shortcuts">
                <Link className="dashboard-quick-shortcut" to="/tasks">Tasks</Link>
                <Link className="dashboard-quick-shortcut" to={fieldModeActive ? '/logs' : '/expenses'}>
                  {fieldModeActive ? 'Logs' : 'Expenses'}
                </Link>
                <Link className="dashboard-quick-shortcut" to="/field-capture">Capture</Link>
              </div>
            )}
          </div>
        </div>

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Focus" subtitle="Filter the queue.">
              <div className="projects-mode-list">
                {filters.map((filter) => (
                  <button
                    key={filter}
                    className={`projects-mode-button${filter === activeFilter ? ' active' : ''}`}
                    onClick={() => setActiveFilter(filter)}
                    type="button"
                  >
                    {filter}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Workspace" subtitle="Switch view lanes.">
              <div className="projects-mode-list">
                {dashboardViews
                  .filter((entry) => !(fieldModeActive && entry.id === 'support'))
                  .map((entry) => (
                    <button
                      key={entry.id}
                      className={`projects-mode-button${entry.id === viewMode ? ' active' : ''}`}
                      onClick={() => setViewMode(entry.id)}
                      type="button"
                    >
                      {fieldModeActive && entry.id === 'field'
                        ? 'Field Queue'
                        : fieldModeActive && entry.id === 'signals'
                          ? 'Inspection Pulse'
                          : entry.label}
                    </button>
                  ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Jumps" subtitle="Jump to key modules.">
              <div className="projects-inline-actions">
                <Link className="button button-secondary" to="/tasks">
                  Tasks
                </Link>
                <Link className="button button-secondary" to="/permits">
                  Permits
                </Link>
                <Link className="button button-secondary" to="/schedule">
                  Schedule
                </Link>
                <Link className="button button-secondary" to="/company-workspace">
                  Workspace
                </Link>
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Dashboard"
            title={
              viewMode === 'support'
                ? 'Support Watch'
                : viewMode === 'field'
                  ? 'Field Queue'
                  : viewMode === 'signals'
                    ? 'Signal Watch'
                    : 'Project Queue'
            }
            subtitle={
              viewMode === 'support'
                ? 'Owner flow, schedule, and setup attention.'
                : viewMode === 'field'
                  ? 'Jobs, logs, and proof for the field day.'
                  : viewMode === 'signals'
                    ? 'Inspections, deliveries, punch, and COs.'
                    : 'Active jobs and next moves.'
            }
            actions={
              <div className="button-row">
                <button className="button button-secondary" onClick={refresh} type="button">
                  Refresh
                </button>
                <Link className="button button-secondary" to="/projects">
                  Full Queue
                </Link>
              </div>
            }
          >
            {noProjectsInView ? (
              <ProjectsPanelSection
                title="No projects match the current dashboard focus"
                subtitle="Reset the filter to restore the queue."
              >
                <PageStatePanel
                  kind="no-results"
                  eyebrow="No Results"
                  title="No jobs match the current filter"
                  detail="Reset the filter or widen the scope."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title="Today"
                  subtitle="Top priority moves right now."
                >
                  <ProjectsWorkspaceFeed>
                    {priorityMoves.map((item) => (
                      <ProjectsWorkspaceFeedRow
                        key={item.id}
                        to={item.to}
                        eyebrow={item.eyebrow}
                        title={item.title}
                        detail={item.detail}
                        meta={item.meta}
                        side={item.side}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                {viewMode === 'queue' ? (
                  <ProjectsPanelSection
                    title="Project Queue"
                    subtitle="Active jobs by scope, budget, and closeout."
                  >
                    <div className="stack">
                      {filteredProjects.map((project) => (
                        <ProjectQueueRow
                          key={project.id}
                          project={project}
                          to={getProjectDetailPath(project.id)}
                          className="page-data-row-emphasis"
                          metrics={[
                            { label: 'Current Phase', value: project.currentPhase },
                            { label: 'Next Milestone', value: project.nextMilestone },
                            { label: 'Next Inspection', value: project.nextInspection },
                          ]}
                          sideFooter={<PageTag tone={getProjectHealthTone(project.health)}>{project.health}</PageTag>}
                          actions={
                            <div className="project-queue-row-actions">
                              <Link className="button button-secondary" to={getProjectDetailPath(project.id, 'Schedule')}>
                                Schedule
                              </Link>
                              <Link
                                className="button button-secondary"
                                to={getProjectDetailPath(
                                  project.id,
                                  supportsRevenueTracking(project.financialMode) ? 'Budget' : 'Overview',
                                )}
                              >
                                {supportsRevenueTracking(project.financialMode) ? 'Financials' : 'Budget Watch'}
                              </Link>
                            </div>
                          }
                        />
                      ))}
                    </div>
                  </ProjectsPanelSection>
                ) : null}

                {viewMode === 'support' ? (
                  <>
                    <ProjectsPanelSection
                      title="Owner And Billing Watch"
                      subtitle="Approvals, follow-ups, and open receivables."
                    >
                      <ProjectsWorkspaceFeed>
                        {communicationWatch.map((entry) => (
                          <ProjectsWorkspaceFeedRow
                            key={entry.workflow.id}
                            to="/communications"
                            eyebrow={entry.workflow.projectName}
                            title={entry.workflow.title}
                            detail={`${entry.workflow.responsibleUserName} · ${entry.nextActionLabel}`}
                            meta={
                              <>
                                <span>{entry.workflow.channel}</span>
                                <span>{entry.workflow.linkedRecordLabel}</span>
                              </>
                            }
                            side={<Badge tone={entry.attentionTone}>{entry.workflow.status}</Badge>}
                          />
                        ))}
                        {pendingPayments.slice(0, 3).map((payment) => (
                          <ProjectsWorkspaceFeedRow
                            key={payment.projectId}
                            to="/finance"
                            eyebrow={payment.projectName}
                            title={`${formatCurrency(payment.outstandingReceivables)} open`}
                            detail={`${formatCurrency(payment.billedToDate)} billed · ${formatCurrency(payment.receivedToDate)} received`}
                            side={<PageTag tone="warning">receivable</PageTag>}
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    </ProjectsPanelSection>

                    <ProjectsPanelSection
                      title="Setup And Schedule Watch"
                      subtitle="Defaults, inspections, and deliveries."
                    >
                      <ProjectsWorkspaceFeed>
                        {setupChecklist.map((item) => (
                          <ProjectsWorkspaceFeedRow
                            key={item.id}
                            to={item.route}
                            eyebrow="Workspace Setup"
                            title={item.label}
                            detail={item.detail}
                            side={<PageTag tone={getTristateTone(item.status)}>{item.status}</PageTag>}
                          />
                        ))}
                        {deliveries.slice(0, 2).map((delivery) => (
                          <ProjectsWorkspaceFeedRow
                            key={delivery.id}
                            to={getProjectScheduleDeliveryPath(delivery.projectId)}
                            eyebrow={delivery.projectName}
                            title={delivery.title}
                            detail={`${delivery.responsible} · ${delivery.window}`}
                            meta={<span>{formatCompactDate(delivery.date)}</span>}
                            side={<PageTag tone={delivery.status === 'Delayed' ? 'danger' : 'info'}>{delivery.status}</PageTag>}
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    </ProjectsPanelSection>
                  </>
                ) : null}

                {viewMode === 'field' ? (
                  <>
                    <ProjectsPanelSection
                      title="Field Queue"
                      subtitle="Active jobs for the field crew."
                    >
                      <div className="stack">
                        {filteredProjects.slice(0, 6).map((project) => (
                          <ProjectQueueRow
                            key={project.id}
                            project={project}
                            to={getProjectDetailPath(project.id)}
                            className="page-data-row-emphasis"
                            metrics={[
                              { label: 'Current Phase', value: project.currentPhase },
                              { label: 'Next Milestone', value: project.nextMilestone },
                              { label: 'Site Lead', value: project.siteLead },
                            ]}
                            sideFooter={<PageTag tone={getProjectHealthTone(project.health)}>{project.health}</PageTag>}
                            actions={
                              <div className="project-queue-row-actions">
                                <Link className="button button-secondary" to={getProjectDetailPath(project.id, 'Logs')}>
                                  Logs
                                </Link>
                                <Link className="button button-secondary" to={getProjectDetailPath(project.id, 'Schedule')}>
                                  Schedule
                                </Link>
                              </div>
                            }
                          />
                        ))}
                      </div>
                    </ProjectsPanelSection>

                    <ProjectsPanelSection
                      title="Recent Field Updates"
                      subtitle="Daily logs and uploads tied back to active jobs."
                    >
                      <ProjectsWorkspaceFeed>
                        {recentLogs.slice(0, 6).map((log) => (
                          <ProjectsWorkspaceFeedRow
                            key={log.id}
                            to={getProjectDetailPath(log.projectId, 'Logs')}
                            eyebrow={formatCompactDate(log.date)}
                            title={log.projectName}
                            detail={log.workCompleted}
                            meta={
                              <>
                                <span>{log.weather}</span>
                                <span>{log.photos} photos</span>
                              </>
                            }
                            side={<PageTag tone="info">field</PageTag>}
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    </ProjectsPanelSection>
                  </>
                ) : null}

                {viewMode === 'signals' ? (
                  <>
                    <ProjectsPanelSection
                      title="Inspection Pulse"
                      subtitle="Upcoming inspections and readiness."
                    >
                      <ProjectsWorkspaceFeed>
                        {inspections.slice(0, 6).map((inspection) => (
                          <ProjectsWorkspaceFeedRow
                            key={inspection.id}
                            // Deep-link to the Inspections module's timeline
                            // anchor so the destination opens straight on the
                            // inspections view instead of on Overview.
                            to={getProjectDetailPath(
                              inspection.projectId,
                              'Permits',
                              undefined,
                              '#inspection-timeline',
                            )}
                            eyebrow={inspection.projectName}
                            title={inspection.inspectionType}
                            detail={`${inspection.permitType} · ${inspection.result}`}
                            meta={<span>{formatCompactDate(inspection.scheduledDate)}</span>}
                            side={<PageTag tone={inspection.result === 'Scheduled' ? 'warning' : 'success'}>{inspection.result}</PageTag>}
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    </ProjectsPanelSection>

                    <ProjectsPanelSection
                      title="Change, Delivery, And Punch Watch"
                      subtitle="COs, deliveries, and punch items."
                    >
                      <ProjectsWorkspaceFeed>
                        {pendingChangeOrders.slice(0, 3).map((changeOrder) => (
                          <ProjectsWorkspaceFeedRow
                            key={changeOrder.id}
                            to="/change-orders"
                            eyebrow={changeOrder.projectName}
                            title={changeOrder.title}
                            detail={`${changeOrder.approvalStatus} · ${formatCurrency(changeOrder.addedCost - changeOrder.creditAmount)}`}
                            meta={
                              <>
                                <span>{changeOrder.requestedBy}</span>
                                <span>{changeOrder.invoiceImpact}</span>
                              </>
                            }
                            side={<PageTag tone="warning">co</PageTag>}
                          />
                        ))}
                        {deliveries.slice(0, 2).map((delivery) => (
                          <ProjectsWorkspaceFeedRow
                            key={delivery.id}
                            to={getProjectScheduleDeliveryPath(delivery.projectId)}
                            eyebrow={delivery.projectName}
                            title={delivery.title}
                            detail={`${delivery.responsible} · ${delivery.window}`}
                            meta={<span>{formatCompactDate(delivery.date)}</span>}
                            side={<PageTag tone={delivery.status === 'Delayed' ? 'danger' : 'info'}>{delivery.status}</PageTag>}
                          />
                        ))}
                        {punchDue.slice(0, 2).map((item) => (
                          <ProjectsWorkspaceFeedRow
                            key={item.id}
                            // Deep-link straight into the correction-items
                            // anchor inside the Inspections module so the
                            // destination lands on the punch/correction list
                            // rather than the generic Punch List tab view.
                            to={getProjectDetailPath(
                              item.projectId,
                              'Punch List',
                              undefined,
                              '#correction-items',
                            )}
                            eyebrow={item.projectName}
                            title={item.title}
                            detail={item.responsibleTrade}
                            meta={<span>{formatCompactDate(item.dueDate)}</span>}
                            side={<PageTag tone="warning">punch</PageTag>}
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    </ProjectsPanelSection>
                  </>
                ) : null}
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="State" subtitle="Current view.">
              <div className="stack">
                <div className="detail-item">
                  <span>Current filter</span>
                  <strong>{activeFilter}</strong>
                </div>
                <div className="detail-item">
                  <span>Visible jobs</span>
                  <strong>{filteredProjects.length}</strong>
                </div>
                <div className="detail-item">
                  <span>Overdue tasks</span>
                  <strong>{overdueTasks.length}</strong>
                </div>
                <div className="detail-item">
                  <span>Upcoming inspections</span>
                  <strong>{inspections.length}</strong>
                </div>
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Next Moves" subtitle="Priority actions.">
              <ProjectsWorkspaceFeed compact>
                {priorityMoves.map((item) => (
                  <ProjectsWorkspaceFeedRow
                    key={item.id}
                    to={item.to}
                    eyebrow={item.eyebrow}
                    title={item.title}
                    detail={item.detail}
                    side={item.side}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            {fieldModeActive ? (
              <>
                <ProjectsPanelSection title="Inspections" subtitle="Next windows.">
                  <ProjectsWorkspaceFeed compact>
                    {inspections.slice(0, 4).map((inspection) => (
                      <ProjectsWorkspaceFeedRow
                        key={inspection.id}
                        title={inspection.inspectionType}
                        detail={`${inspection.projectName} · ${inspection.permitType}`}
                        meta={<span>{formatCompactDate(inspection.scheduledDate)}</span>}
                        side={<PageTag tone="warning">{inspection.result}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Recent Proof" subtitle="Logs and photos.">
                  <ProjectsWorkspaceFeed compact>
                    {recentLogs.slice(0, 4).map((log) => (
                      <ProjectsWorkspaceFeedRow
                        key={log.id}
                        title={log.projectName}
                        detail={log.workCompleted}
                        meta={
                          <>
                            <span>{formatCompactDate(log.date)}</span>
                            <span>{log.photos} photos</span>
                          </>
                        }
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : (
              <>
                <ProjectsPanelSection title="Collections" subtitle="Open receivables.">
                  <ProjectsWorkspaceFeed compact>
                    {pendingPayments.slice(0, 4).map((payment) => (
                      <ProjectsWorkspaceFeedRow
                        key={payment.projectId}
                        title={payment.projectName}
                        detail={`${formatCurrency(payment.outstandingReceivables)} open`}
                        meta={
                          <>
                            <span>{formatCurrency(payment.billedToDate)} billed</span>
                            <span>{formatCurrency(payment.receivedToDate)} received</span>
                          </>
                        }
                        side={<PageTag tone="warning">money</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection title="Setup" subtitle="Defaults and config.">
                  <ProjectsWorkspaceFeed compact>
                    {setupChecklist.slice(0, 4).map((item) => (
                      <ProjectsWorkspaceFeedRow
                        key={item.id}
                        to={item.route}
                        title={item.label}
                        detail={item.detail}
                        side={<PageTag tone={getTristateTone(item.status)}>{item.status}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            )}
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
