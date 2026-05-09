import React, { Suspense, lazy, useDeferredValue, useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import ProjectQueueRow from '../components/projects/ProjectQueueRow'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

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
import { PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
import type { BuildProjectAggregate } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency } from '../utils/format'
import {
  getEstimateWorkspacePath,
  getProjectDetailPath,
  type ProjectWorkbenchContext,
} from '../utils/projectDetailRouting'
import {
  getProjectDisplayType,
  getProjectMoneyAction,
  getProjectPrimaryMetric,
  getProjectWatchMetric,
  supportsRevenueTracking,
} from '../utils/projectFinancialMode'
import {
  getProjectArchiveCandidates,
  getProjectArchiveReadiness,
  getProjectOpenTask,
  getProjectPendingChangeOrder,
  getProjectWorkbenchNextAction,
} from '../utils/projectWorkbench'

const views = ['Queue', 'Board', 'Timeline'] as const
const filters = ['All', 'Active', 'At Risk', 'Inspection Pressure', 'Closeout', 'Planning'] as const
const sorts = ['Attention', 'Milestone', 'Budget', 'Financial'] as const
const moneyModes = [
  'All Money Modes',
  'Revenue Project',
  'Budget-Only Project',
  'Hybrid Project',
] as const
const queueDrawerViews = ['Summary', 'Operations', 'Financials', 'Records', 'Closeout'] as const
const TODAY = '2026-03-23'

type ViewMode = (typeof views)[number]
type FilterMode = (typeof filters)[number]
type SortMode = (typeof sorts)[number]
type MoneyModeFilter = (typeof moneyModes)[number]
type QueueDrawerView = (typeof queueDrawerViews)[number]

const savedViews: Array<{
  label: string
  filter: FilterMode
  sort: SortMode
}> = [
  { label: 'Operations Default', filter: 'Active', sort: 'Attention' },
  { label: 'Inspection Watch', filter: 'Inspection Pressure', sort: 'Milestone' },
  { label: 'Budget Watch', filter: 'At Risk', sort: 'Budget' },
  { label: 'Closeout', filter: 'Closeout', sort: 'Milestone' },
]

function isViewMode(value: string | null | undefined): value is ViewMode {
  return views.includes(value as ViewMode)
}

function isFilterMode(value: string | null | undefined): value is FilterMode {
  return filters.includes(value as FilterMode)
}

function isSortMode(value: string | null | undefined): value is SortMode {
  return sorts.includes(value as SortMode)
}

function isMoneyModeFilter(value: string | null | undefined): value is MoneyModeFilter {
  return moneyModes.includes(value as MoneyModeFilter)
}

function isQueueDrawerView(value: string | null | undefined): value is QueueDrawerView {
  return queueDrawerViews.includes(value as QueueDrawerView)
}

function matchesFilter(filter: FilterMode, project: BuildProjectAggregate) {
  if (filter === 'All') return true
  if (filter === 'Active') return project.status === 'Active'
  if (filter === 'At Risk') return project.health !== 'Healthy'
  if (filter === 'Inspection Pressure') return project.permitStatus === 'Inspection pending'
  if (filter === 'Closeout') return project.status === 'Closeout' || project.percentComplete >= 85
  if (filter === 'Planning') return project.status === 'Planning'
  return true
}

function matchesMoneyMode(moneyMode: MoneyModeFilter, project: BuildProjectAggregate) {
  if (moneyMode === 'All Money Modes') {
    return true
  }

  return project.financialMode === moneyMode
}

function attentionScore(project: BuildProjectAggregate) {
  let score = 0

  if (project.health === 'At Risk') score += 6
  if (project.health === 'Watch') score += 3
  if (project.permitStatus === 'Inspection pending') score += 2
  if (project.budgetUsedPercent >= 65) score += 2
  if (project.status === 'Closeout') score += 1

  return score
}

function buildProjectQueueNextAction(project: BuildProjectAggregate) {
  const nextAction = getProjectWorkbenchNextAction(project, TODAY)

  return `Next action: ${nextAction.label} · ${nextAction.detail}`
}

function buildProjectQueueSignals(project: BuildProjectAggregate) {
  const nextTask = getProjectOpenTask(project)
  const pendingChangeOrder = getProjectPendingChangeOrder(project)
  const openTaskCount = project.tasks.filter((task) => task.status !== 'Done').length
  const openPunchItems = project.punchItems.filter((item) => item.status !== 'Closed').length
  const signals: Array<{
    label: React.ReactNode
    tone: 'neutral' | 'info' | 'success' | 'warning' | 'danger'
  }> = []

  if (project.permitStatus === 'Inspection pending') {
    signals.push({ label: 'inspection watch', tone: 'warning' })
  }

  if (pendingChangeOrder) {
    signals.push({ label: 'co watch', tone: 'warning' })
  }

  if (supportsRevenueTracking(project.financialMode) && project.finance.outstandingReceivables > 0) {
    signals.push({
      label: `${formatCurrency(project.finance.outstandingReceivables)} open`,
      tone: 'warning',
    })
  } else if (!supportsRevenueTracking(project.financialMode)) {
    signals.push({
      label: `${formatCurrency(project.finance.remainingBudget)} left`,
      tone: project.budgetUsedPercent >= 65 ? 'warning' : 'info',
    })
  }

  if (openTaskCount > 0) {
    signals.push({
      label: `${openTaskCount} task${openTaskCount === 1 ? '' : 's'}`,
      tone: nextTask?.dueDate && nextTask.dueDate <= TODAY ? 'danger' : 'info',
    })
  }

  if (openPunchItems > 0 && (project.status === 'Closeout' || project.percentComplete >= 85)) {
    signals.push({
      label: `${openPunchItems} punch`,
      tone: 'info',
    })
  }

  if (!signals.length) {
    signals.push({ label: project.projectType, tone: 'neutral' })
  }

  return signals.slice(0, 4)
}

export default function Projects() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { active: fieldModeActive } = useBuildFieldMode()
  const searchParamsKey = searchParams.toString()
  const [view, setView] = useState<ViewMode>(() =>
    isViewMode(searchParams.get('view')) ? (searchParams.get('view') as ViewMode) : 'Queue',
  )
  const [filter, setFilter] = useState<FilterMode>(() =>
    isFilterMode(searchParams.get('filter'))
      ? (searchParams.get('filter') as FilterMode)
      : 'Active',
  )
  const [sortMode, setSortMode] = useState<SortMode>(() =>
    isSortMode(searchParams.get('sort'))
      ? (searchParams.get('sort') as SortMode)
      : 'Attention',
  )
  const [moneyModeFilter, setMoneyModeFilter] = useState<MoneyModeFilter>(() =>
    isMoneyModeFilter(searchParams.get('moneyMode'))
      ? (searchParams.get('moneyMode') as MoneyModeFilter)
      : 'All Money Modes',
  )
  const [phaseFilter, setPhaseFilter] = useState(searchParams.get('phase') ?? 'All Phases')
  const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('project') ?? '')
  const [queueDrawerView, setQueueDrawerView] = useState<QueueDrawerView | null>(() =>
    isQueueDrawerView(searchParams.get('drawer'))
      ? (searchParams.get('drawer') as QueueDrawerView)
      : null,
  )
  const [query, setQuery] = useState(searchParams.get('query') ?? '')
  const deferredQuery = useDeferredValue(query)
  const [wizardOpen, setWizardOpen] = useState(false)

  const { value, loading, error, refresh } = useBuildView(
    async (buildProvider) => {
      const [projectQueue, communicationWorkspace, preconstructionWorkspace] = await Promise.all([
        buildProvider.services.projects.getProjectQueue(),
        buildProvider.services.communications.getCommunicationWorkspace(),
        buildProvider.services.preconstruction.getPreconstructionWorkspace(),
      ])

      return {
        projectQueue,
        communicationWorkspace,
        preconstructionWorkspace,
      }
    },
    [],
  )

  const allProjects = value?.projectQueue.items ?? []

  const scopedProjects = useMemo(() => {
    const term = deferredQuery.trim().toLowerCase()

    return [...allProjects]
      .filter((project) => matchesFilter(filter, project))
      .filter((project) => matchesMoneyMode(moneyModeFilter, project))
      .filter((project) => {
        if (!term) {
          return true
        }

        return `${project.name} ${project.clientName} ${project.address} ${project.currentPhase} ${project.siteLead} ${project.projectType} ${project.projectNumber}`
          .toLowerCase()
          .includes(term)
      })
      .sort((left, right) => {
        if (sortMode === 'Milestone') {
          return left.nextMilestoneDate.localeCompare(right.nextMilestoneDate)
        }

        if (sortMode === 'Budget') {
          return right.budgetUsedPercent - left.budgetUsedPercent
        }

        if (sortMode === 'Financial') {
          return getProjectPrimaryMetric(right).value - getProjectPrimaryMetric(left).value
        }

        return attentionScore(right) - attentionScore(left)
      })
  }, [allProjects, deferredQuery, filter, moneyModeFilter, sortMode])

  const phaseOptions = useMemo(
    () => ['All Phases', ...Array.from(new Set(scopedProjects.map((project) => project.currentPhase)))],
    [scopedProjects],
  )

  useEffect(() => {
    if (phaseFilter !== 'All Phases' && !phaseOptions.includes(phaseFilter)) {
      setPhaseFilter('All Phases')
    }
  }, [phaseFilter, phaseOptions])

  useEffect(() => {
    const nextSearchParams = new URLSearchParams(searchParamsKey)

    if (view === 'Queue') nextSearchParams.delete('view')
    else nextSearchParams.set('view', view)

    if (filter === 'Active') nextSearchParams.delete('filter')
    else nextSearchParams.set('filter', filter)

    if (sortMode === 'Attention') nextSearchParams.delete('sort')
    else nextSearchParams.set('sort', sortMode)

    if (moneyModeFilter === 'All Money Modes') nextSearchParams.delete('moneyMode')
    else nextSearchParams.set('moneyMode', moneyModeFilter)

    if (phaseFilter === 'All Phases') nextSearchParams.delete('phase')
    else nextSearchParams.set('phase', phaseFilter)

    if (selectedProjectId) nextSearchParams.set('project', selectedProjectId)
    else nextSearchParams.delete('project')

    if (queueDrawerView) nextSearchParams.set('drawer', queueDrawerView)
    else nextSearchParams.delete('drawer')

    if (query.trim()) nextSearchParams.set('query', query.trim())
    else nextSearchParams.delete('query')

    if (nextSearchParams.toString() !== searchParamsKey) {
      setSearchParams(nextSearchParams, { replace: true })
    }
  }, [
    filter,
    moneyModeFilter,
    phaseFilter,
    query,
    queueDrawerView,
    searchParamsKey,
    selectedProjectId,
    setSearchParams,
    sortMode,
    view,
  ])

  const visibleProjects = useMemo(() => {
    if (phaseFilter === 'All Phases') {
      return scopedProjects
    }

    return scopedProjects.filter((project) => project.currentPhase === phaseFilter)
  }, [phaseFilter, scopedProjects])

  useEffect(() => {
    const fallbackProjectId = visibleProjects[0]?.id ?? allProjects[0]?.id ?? ''

    if (selectedProjectId && visibleProjects.some((project) => project.id === selectedProjectId)) {
      return
    }

    if (selectedProjectId !== fallbackProjectId) {
      setSelectedProjectId(fallbackProjectId)
    }
  }, [allProjects, selectedProjectId, visibleProjects])

  useEffect(() => {
    if (fieldModeActive && queueDrawerView === 'Financials') {
      setQueueDrawerView('Summary')
    }
  }, [fieldModeActive, queueDrawerView])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading project queue" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Project data is not available in the current provider mode"
          detail={
            error ??
            'The project service could not return a local project queue. Keep Build in mock mode until a dedicated backend exists.'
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

  const noResults = visibleProjects.length === 0
  const savedViewMetrics = savedViews.map((savedView) => {
    const matchingProjects = allProjects.filter((project) => matchesFilter(savedView.filter, project))
    const outstanding = matchingProjects.reduce(
      (total, project) => total + project.finance.outstandingReceivables,
      0,
    )
    const financialWatchCount = matchingProjects.filter((project) =>
      supportsRevenueTracking(project.financialMode)
        ? project.finance.outstandingReceivables > 0
        : project.budgetUsedPercent >= 65,
    ).length

    return {
      ...savedView,
      count: matchingProjects.length,
      outstanding,
      financialWatchCount,
      active:
        filter === savedView.filter &&
        sortMode === savedView.sort &&
        view === 'Queue' &&
        phaseFilter === 'All Phases' &&
        moneyModeFilter === 'All Money Modes',
    }
  })

  const approvalWatch = value.communicationWorkspace.workflows
    .filter((entry) => entry.pendingApproval || entry.dueToday || entry.overdue)
    .slice(0, 4)
  const preconstructionReadyCount = value.preconstructionWorkspace.summary.readyToConvertCount
  const preconstructionApprovalCount = value.preconstructionWorkspace.summary.approvalWatchCount
  const visibleOutstanding = visibleProjects.reduce(
    (total, project) => total + project.finance.outstandingReceivables,
    0,
  )
  const visibleFinancialWatchCount = visibleProjects.filter((project) =>
    supportsRevenueTracking(project.financialMode)
      ? project.finance.outstandingReceivables > 0
      : project.budgetUsedPercent >= 65,
  ).length
  const selectedProject =
    visibleProjects.find((project) => project.id === selectedProjectId) ??
    visibleProjects[0] ??
    allProjects[0]
  const queueLinkContext: ProjectWorkbenchContext = {
    from: 'projects',
    queueView: view,
    queueFilter: filter,
    queueSort: sortMode,
    queueMoneyMode: moneyModeFilter,
    queuePhase: phaseFilter,
    queueQuery: query.trim() || undefined,
  }
  const buildProjectWorkbenchPath = (
    projectId: string,
    tab: Parameters<typeof getProjectDetailPath>[1] = 'Overview',
    intent?: string,
  ) =>
    getProjectDetailPath(projectId, tab, {
      ...queueLinkContext,
      queueProject: projectId,
      queueDrawer:
        selectedProject?.id === projectId && queueDrawerView ? queueDrawerView : undefined,
      intent,
    })

  const selectedProjectWatchMetric = selectedProject ? getProjectWatchMetric(selectedProject) : null
  const selectedProjectPrimaryMetric = selectedProject
    ? getProjectPrimaryMetric(selectedProject)
    : null
  const selectedProjectArchiveReadiness = selectedProject
    ? getProjectArchiveReadiness(selectedProject)
    : null
  const selectedProjectNextAction = selectedProject
    ? getProjectWorkbenchNextAction(selectedProject, TODAY)
    : null
  const selectedProjectTask = selectedProject
    ? [...selectedProject.tasks]
        .filter((task) => task.status !== 'Done')
        .sort((left, right) => left.dueDate.localeCompare(right.dueDate))[0]
    : null
  const selectedProjectWorkflowRows = selectedProject
    ? value.communicationWorkspace.workflows
        .filter((entry) => entry.workflow.projectId === selectedProject.id)
        .slice(0, 2)
    : []
  const selectedProjectPendingChangeOrder = selectedProject
    ? selectedProject.changeOrders.find((changeOrder) => changeOrder.approvalStatus !== 'Approved')
    : null
  const selectedProjectOpenTasks = selectedProject
    ? selectedProject.tasks.filter((task) => task.status !== 'Done').length
    : 0
  const selectedProjectOpenPunchItems = selectedProject
    ? selectedProject.punchItems.filter((item) => item.status !== 'Closed').length
    : 0
  const selectedProjectOpenPermits = selectedProject
    ? selectedProject.permits.filter((permit) => permit.status !== 'Approved').length
    : 0
  const selectedProjectOpenLogs = selectedProject?.logs.length ?? 0
  const selectedProjectDocumentCount = selectedProject?.documents.length ?? 0
  const selectedProjectVendorCount = selectedProject?.assignedVendorIds.length ?? 0
  const selectedProjectWorkspacePath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Overview', 'spotlight')
    : '/projects'
  const selectedProjectOperationsPath = selectedProject
    ? buildProjectWorkbenchPath(
        selectedProject.id,
        selectedProjectTask ? 'Tasks' : 'Schedule',
        'operations-lane',
      )
    : '/tasks'
  const selectedProjectFinancialPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Budget', 'financials-lane')
    : '/finance'
  const selectedProjectEstimatingPath = selectedProject
    ? getEstimateWorkspacePath({ projectId: selectedProject.id })
    : '/estimates'
  const selectedProjectDocumentsPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Docs', 'documents-lane')
    : '/documents'
  const selectedProjectPeoplePath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Team / Vendors', 'people-lane')
    : '/clients'
  const selectedProjectWorkspaceToolsPath = selectedProject ? '/communications' : '/company-workspace'
  const selectedProjectTasksPath = selectedProject
    ? buildProjectWorkbenchPath(
        selectedProject.id,
        selectedProjectNextAction?.tab ?? 'Tasks',
        'next-action',
      )
    : '/tasks'
  const selectedProjectSchedulePath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Schedule', 'operations-lane')
    : '/schedule'
  const selectedProjectPermitsPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Permits', 'operations-lane')
    : '/permits'
  const selectedProjectLogsPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Logs', 'operations-lane')
    : '/logs'
  const selectedProjectChangeOrdersPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Change Orders', 'financials-lane')
    : '/change-orders'
  const selectedProjectCloseoutPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Closeout', 'archive-readiness')
    : '/closeout'
  const selectedProjectPunchPath = selectedProject
    ? buildProjectWorkbenchPath(selectedProject.id, 'Punch List', 'archive-readiness')
    : '/punch-list'
  const selectedProjectPurchaseOrdersPath = selectedProject
    ? `/purchase-orders?project=${selectedProject.id}`
    : '/purchase-orders'
  const selectedProjectCallHref = selectedProject?.clientPhone
    ? `tel:${selectedProject.clientPhone}`
    : null
  const selectedProjectSmsHref = selectedProject?.clientPhone
    ? `sms:${selectedProject.clientPhone}`
    : null
  const visibleInspectionPressure = visibleProjects.filter(
    (project) => project.permitStatus === 'Inspection pending',
  ).length
  const visibleActive = visibleProjects.filter((project) => project.status === 'Active').length
  const visibleCloseout = visibleProjects.filter(
    (project) => project.status === 'Closeout' || project.percentComplete >= 85,
  ).length
  const visibleAtRisk = visibleProjects.filter((project) => project.health !== 'Healthy').length
  const phaseLaneSummary = phaseOptions
    .filter((phase) => phase !== 'All Phases')
    .map((phase) => {
      const phaseProjects = scopedProjects.filter((project) => project.currentPhase === phase)

      return {
        phase,
        count: phaseProjects.length,
        atRisk: phaseProjects.filter((project) => project.health !== 'Healthy').length,
        outstanding: phaseProjects.reduce(
          (total, project) => total + project.finance.outstandingReceivables,
          0,
        ),
      }
    })
    .sort((left, right) => right.count - left.count || left.phase.localeCompare(right.phase))
    .slice(0, 3)
  const archiveCandidates = getProjectArchiveCandidates(allProjects).slice(0, 4)
  const archiveReadyCount = archiveCandidates.filter(
    (entry) => entry.readiness.status === 'ready',
  ).length
  const activeQueuePaneView: QueueDrawerView = queueDrawerView ?? 'Summary'
  const queueSummaryLine = fieldModeActive
    ? `${visibleProjects.length} visible jobs, ${selectedProjectOpenTasks} open tasks on the spotlight project, and ${visibleInspectionPressure} inspection-watch items.`
    : `${visibleProjects.length} visible projects, ${visibleInspectionPressure} inspection watch, ${visibleFinancialWatchCount} money watch, and ${value.communicationWorkspace.summary.pendingApprovals} approvals in view.`

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'active',
      label: 'Active',
      value: String(visibleActive),
      detail: `${visibleProjects.length} in view`,
      tone: 'info',
    },
    {
      id: 'watch',
      label: 'Watch',
      value: String(visibleAtRisk),
      detail: visibleAtRisk ? 'Needs attention' : 'Queue is calm',
      tone: visibleAtRisk ? 'warning' : 'success',
    },
    {
      id: 'inspection',
      label: 'Inspection',
      value: String(visibleInspectionPressure),
      detail: visibleInspectionPressure ? 'Permit pressure active' : 'No stacked inspections',
      tone: visibleInspectionPressure ? 'warning' : 'neutral',
    },
    {
      id: 'money',
      label: 'Money Watch',
      value: String(visibleFinancialWatchCount),
      detail: `${formatCurrency(visibleOutstanding)} visible`,
      tone: visibleFinancialWatchCount ? 'warning' : 'success',
    },
    {
      id: 'archive',
      label: 'Archive',
      value: String(archiveReadyCount),
      detail: `${visibleCloseout} closeout jobs`,
      tone: archiveReadyCount ? 'info' : 'neutral',
    },
  ]

  const queueWorkspaceContent = (() => {
    if (!selectedProject) {
      return (
        <div className="projects-empty-pane">
          <strong>No active project spotlight</strong>
          <p>Reset the queue controls or search to bring a live project back into focus.</p>
        </div>
      )
    }

    if (activeQueuePaneView === 'Summary') {
      return (
        <div className="projects-spotlight-grid">
          <ProjectsWorkspaceFeed>
            <ProjectsWorkspaceFeedRow
              eyebrow="Next move"
              title={selectedProjectNextAction?.label ?? selectedProject.nextMilestone}
              detail={
                selectedProjectNextAction?.detail ??
                `${selectedProject.currentPhase} remains the clearest handoff in the current queue.`
              }
              to={selectedProjectTasksPath}
              side={<Badge tone={selectedProjectNextAction?.tone ?? 'info'}>next</Badge>}
            />
            <ProjectsWorkspaceFeedRow
              eyebrow="Client / site"
              title={selectedProject.clientName}
              detail={selectedProject.address}
              meta={
                <>
                  <span>{getProjectDisplayType(selectedProject)}</span>
                  <span>{selectedProject.siteLead}</span>
                  <span>{selectedProject.projectNumber}</span>
                </>
              }
              to={selectedProjectPeoplePath}
              side={<PageTag tone="neutral">{selectedProject.projectType}</PageTag>}
            />
            <ProjectsWorkspaceFeedRow
              eyebrow="Money posture"
              title={`${formatCurrency(selectedProjectWatchMetric?.value ?? 0)} ${selectedProjectWatchMetric?.label.toLowerCase() ?? 'money watch'}`}
              detail={selectedProjectWatchMetric?.detail ?? getProjectMoneyAction(selectedProject)}
              to={selectedProjectFinancialPath}
              side={
                <Badge tone={selectedProjectWatchMetric?.tone ?? 'info'}>
                  {selectedProject.financialMode === 'Budget-Only Project' ? 'budget' : 'billing'}
                </Badge>
              }
            />
          </ProjectsWorkspaceFeed>
          <div className="projects-spotlight-stats">
            <div className="projects-spotlight-stat">
              <span>Open tasks</span>
              <strong>{selectedProjectOpenTasks}</strong>
            </div>
            <div className="projects-spotlight-stat">
              <span>Permit watch</span>
              <strong>{selectedProjectOpenPermits}</strong>
            </div>
            <div className="projects-spotlight-stat">
              <span>Project docs</span>
              <strong>{selectedProjectDocumentCount}</strong>
            </div>
            <div className="projects-spotlight-stat">
              <span>Archive posture</span>
              <strong>
                {selectedProjectArchiveReadiness?.status === 'ready' ? 'Ready' : 'Watching'}
              </strong>
            </div>
          </div>
        </div>
      )
    }

    if (activeQueuePaneView === 'Operations') {
      return (
        <ProjectsWorkspaceFeed>
          <ProjectsWorkspaceFeedRow
            eyebrow="Execution"
            title={selectedProjectNextAction?.label ?? 'Open execution lane'}
            detail={
              selectedProjectNextAction?.detail ??
              `${selectedProjectOpenTasks} open task${selectedProjectOpenTasks === 1 ? '' : 's'} remain on the selected project.`
            }
            to={selectedProjectTasksPath}
            side={<Badge tone={selectedProjectNextAction?.tone ?? 'info'}>tasks</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Schedule"
            title={selectedProject.nextMilestone}
            detail={`${formatCompactDate(selectedProject.nextMilestoneDate)} milestone · ${formatCompactDate(selectedProject.nextInspectionDate)} inspection`}
            to={selectedProjectSchedulePath}
            side={<Badge tone={visibleInspectionPressure ? 'warning' : 'info'}>schedule</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Permits"
            title={selectedProject.nextInspection}
            detail={`${selectedProjectOpenPermits} permit watch item${selectedProjectOpenPermits === 1 ? '' : 's'} still affect field timing.`}
            to={selectedProjectPermitsPath}
            side={<Badge tone={selectedProjectOpenPermits ? 'warning' : 'success'}>permits</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Daily logs"
            title={`${selectedProjectOpenLogs} field log${selectedProjectOpenLogs === 1 ? '' : 's'}`}
            detail="Keep deliveries, blockers, weather, and completed work tied to the same selected project."
            to={selectedProjectLogsPath}
            side={<Badge tone="info">logs</Badge>}
          />
        </ProjectsWorkspaceFeed>
      )
    }

    if (activeQueuePaneView === 'Financials') {
      return (
        <ProjectsWorkspaceFeed>
          <ProjectsWorkspaceFeedRow
            eyebrow="Money watch"
            title={`${formatCurrency(selectedProjectWatchMetric?.value ?? 0)} ${selectedProjectWatchMetric?.label.toLowerCase() ?? 'money watch'}`}
            detail={selectedProjectWatchMetric?.detail}
            to={selectedProjectFinancialPath}
            side={<Badge tone={selectedProjectWatchMetric?.tone ?? 'info'}>watch</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Committed cost"
            title={`${formatCurrency(selectedProject.finance.committedCost)} committed`}
            detail={`${formatCurrency(selectedProject.finance.remainingBudget)} remains in visible budget room on the selected project.`}
            to={selectedProjectPurchaseOrdersPath}
            side={<Badge tone="warning">po</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Scope and billing"
            title={selectedProjectPendingChangeOrder?.title ?? 'No open change-order watch'}
            detail={
              selectedProjectPendingChangeOrder
                ? `${selectedProjectPendingChangeOrder.approvalStatus} · ${formatCurrency(
                    selectedProjectPendingChangeOrder.addedCost -
                      selectedProjectPendingChangeOrder.creditAmount,
                  )}`
                : getProjectMoneyAction(selectedProject)
            }
            to={selectedProjectChangeOrdersPath}
            side={
              <Badge tone={selectedProjectPendingChangeOrder ? 'warning' : 'success'}>co</Badge>
            }
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Owner / billing flow"
            title={selectedProjectWorkflowRows[0]?.workflow.title ?? 'No elevated workflow'}
            detail={
              selectedProjectWorkflowRows[0]
                ? `${selectedProjectWorkflowRows[0].workflow.responsibleUserName} · ${selectedProjectWorkflowRows[0].nextActionLabel}`
                : 'No owner or billing packet is currently elevated for the selected project.'
            }
            to="/communications"
            side={
              <Badge tone={selectedProjectWorkflowRows[0]?.attentionTone ?? 'neutral'}>flow</Badge>
            }
          />
        </ProjectsWorkspaceFeed>
      )
    }

    if (activeQueuePaneView === 'Records') {
      return (
        <ProjectsWorkspaceFeed>
          <ProjectsWorkspaceFeedRow
            eyebrow="Documents"
            title={`${selectedProjectDocumentCount} linked record${selectedProjectDocumentCount === 1 ? '' : 's'}`}
            detail="Keep packets, source records, and project documentation attached to the selected job."
            to={selectedProjectDocumentsPath}
            side={<Badge tone={selectedProjectDocumentCount ? 'info' : 'neutral'}>docs</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="People"
            title={`${selectedProjectVendorCount} vendor / sub record${selectedProjectVendorCount === 1 ? '' : 's'}`}
            detail={`${selectedProject.clientName} and the project team stay grouped around one selected job.`}
            to={selectedProjectPeoplePath}
            side={<Badge tone={selectedProjectVendorCount ? 'info' : 'neutral'}>people</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Estimator"
            title="Proposal and budget output"
            detail="Estimate versions, proposal exports, and planning packets stay attached to the same selected project."
            to={selectedProjectEstimatingPath}
            side={<Badge tone="info">estimate</Badge>}
          />
          <ProjectsWorkspaceFeedRow
            eyebrow="Workspace tools"
            title={
              selectedProjectWorkflowRows[0]?.workflow.title ?? 'Project-linked workspace flow'
            }
            detail={
              selectedProjectWorkflowRows[0]
                ? `${selectedProjectWorkflowRows[0].workflow.channel} · ${selectedProjectWorkflowRows[0].workflow.linkedRecordLabel}`
                : 'Defaults, approvals, and communications still resolve project movement through the selected job.'
            }
            to={selectedProjectWorkspaceToolsPath}
            side={<Badge tone="info">workspace</Badge>}
          />
        </ProjectsWorkspaceFeed>
      )
    }

    return (
      <ProjectsWorkspaceFeed>
        <ProjectsWorkspaceFeedRow
          eyebrow="Punch"
          title={`${selectedProjectOpenPunchItems} open punch item${selectedProjectOpenPunchItems === 1 ? '' : 's'}`}
          detail="Keep walkthrough and finish pressure tied to the selected project before archive review."
          to={selectedProjectPunchPath}
          side={<Badge tone={selectedProjectOpenPunchItems ? 'warning' : 'success'}>punch</Badge>}
        />
        <ProjectsWorkspaceFeedRow
          eyebrow="Archive readiness"
          title={
            selectedProjectArchiveReadiness?.status === 'ready'
              ? 'Ready to archive'
              : 'Archive watch active'
          }
          detail={
            selectedProjectArchiveReadiness?.detail ??
            'Archive readiness is still being prepared.'
          }
          to={selectedProjectCloseoutPath}
          side={
            <Badge
              tone={selectedProjectArchiveReadiness?.status === 'ready' ? 'success' : 'warning'}
            >
              closeout
            </Badge>
          }
        />
        <ProjectsWorkspaceFeedRow
          eyebrow="Final packet"
          title={`${selectedProjectDocumentCount} project document${selectedProjectDocumentCount === 1 ? '' : 's'}`}
          detail="Final photos, signoff coverage, manuals, and source records still resolve through the same project frame."
          to={selectedProjectDocumentsPath}
          side={<Badge tone="info">records</Badge>}
        />
      </ProjectsWorkspaceFeed>
    )
  })()

  const activeViewContent = (() => {
    if (noResults) {
      return (
        <div className="projects-empty-pane">
          <strong>No projects match the current queue controls</strong>
          <p>Reset the filters or search term to restore the active project list and its workbench.</p>
          <div className="projects-inline-actions">
            <button
              className="button"
              type="button"
              onClick={() => {
                setFilter('Active')
                setSortMode('Attention')
                setMoneyModeFilter('All Money Modes')
                setPhaseFilter('All Phases')
                setQuery('')
                setView('Queue')
              }}
            >
              Reset Queue
            </button>
          </div>
        </div>
      )
    }

    if (view === 'Queue') {
      return (
        <div className="projects-queue-stack">
          {visibleProjects.map((project) => (
            <ProjectQueueRow
              key={project.id}
              project={project}
              to={buildProjectWorkbenchPath(project.id, 'Overview', 'queue-row')}
              active={project.id === selectedProject?.id}
              className={project.id === selectedProject?.id ? 'is-spotlight' : ''}
              metrics={[
                { label: 'Phase', value: project.currentPhase },
                { label: 'Site Lead', value: project.siteLead },
                { label: 'Next Milestone', value: project.nextMilestone },
              ]}
              context={buildProjectQueueNextAction(project)}
              signals={buildProjectQueueSignals(project)}
              actions={
                <>
                  <button
                    className={
                      project.id === selectedProject?.id ? 'button' : 'button button-secondary'
                    }
                    type="button"
                    onClick={() => {
                      setSelectedProjectId(project.id)
                      setQueueDrawerView(activeQueuePaneView)
                    }}
                  >
                    {project.id === selectedProject?.id ? 'Focused' : 'Focus'}
                  </button>
                  {fieldModeActive ? (
                    <Link
                      className="button"
                      to={buildProjectWorkbenchPath(project.id, 'Tasks', 'queue-row')}
                    >
                      Open Tasks
                    </Link>
                  ) : (
                    <>
                      <Link
                        className="button button-secondary"
                        to={buildProjectWorkbenchPath(project.id, 'Budget', 'queue-row')}
                      >
                        Financials
                      </Link>
                      <Link
                        className="button"
                        to={buildProjectWorkbenchPath(project.id, 'Overview', 'queue-row')}
                      >
                        Workspace
                      </Link>
                    </>
                  )}
                </>
              }
            />
          ))}
        </div>
      )
    }

    if (view === 'Board') {
      return (
        <div className="projects-board-grid">
          {visibleProjects.map((project) => (
            <div
              key={project.id}
              className={`projects-board-card${project.id === selectedProject?.id ? ' active' : ''}`}
            >
              <div className="projects-board-card-header">
                <div>
                  <span className="projects-board-card-eyebrow">{project.clientName}</span>
                  <strong>{project.name}</strong>
                </div>
                <Badge
                  tone={
                    project.health === 'At Risk'
                      ? 'danger'
                      : project.health === 'Watch'
                        ? 'warning'
                        : 'success'
                  }
                >
                  {project.health}
                </Badge>
              </div>
              <p className="projects-board-card-detail">
                {project.currentPhase} · {project.projectType} · {project.financialMode}
              </p>
              <div className="projects-board-card-metrics">
                <div>
                  <span>Milestone</span>
                  <strong>{formatCompactDate(project.nextMilestoneDate)}</strong>
                </div>
                <div>
                  <span>Primary</span>
                  <strong>{formatCurrency(getProjectPrimaryMetric(project).value)}</strong>
                </div>
              </div>
              <p className="projects-board-card-context">{buildProjectQueueNextAction(project)}</p>
              <div className="projects-board-card-actions">
                <button
                  className={
                    project.id === selectedProject?.id ? 'button' : 'button button-secondary'
                  }
                  type="button"
                  onClick={() => {
                    setSelectedProjectId(project.id)
                    setView('Queue')
                    setQueueDrawerView('Summary')
                  }}
                >
                  {project.id === selectedProject?.id ? 'Focused' : 'Focus'}
                </button>
                <Link
                  className="button"
                  to={buildProjectWorkbenchPath(project.id, 'Overview', 'board-card')}
                >
                  Open
                </Link>
              </div>
            </div>
          ))}
        </div>
      )
    }

    return (
      <div className="projects-timeline-list">
        {visibleProjects.map((project) => (
          <Link
            key={project.id}
            className="projects-timeline-row"
            to={buildProjectWorkbenchPath(project.id, 'Schedule', 'timeline-row')}
          >
            <div className="projects-timeline-line" />
            <div className="projects-timeline-copy">
              <div className="row-title">
                <strong>{project.name}</strong>
                <Badge
                  tone={
                    project.health === 'At Risk'
                      ? 'danger'
                      : project.health === 'Watch'
                        ? 'warning'
                        : 'success'
                  }
                >
                  {project.health}
                </Badge>
              </div>
              <p>
                {project.currentPhase} · {project.nextMilestone}
              </p>
            </div>
            <div className="projects-timeline-meta">
              <span>Milestone {formatCompactDate(project.nextMilestoneDate)}</span>
              <span>Inspection {formatCompactDate(project.nextInspectionDate)}</span>
              <span>{project.percentComplete}% complete</span>
            </div>
          </Link>
        ))}
      </div>
    )
  })()

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Projects"
          subtitle={
            fieldModeActive
              ? 'Field-first queue with one active project focus at a time.'
              : 'One project command queue for live work, budget watch, archive posture, and next-step follow-through.'
          }
          meta={
            <>
              <PageTag tone="neutral">{view}</PageTag>
              <PageTag tone="neutral">{filter}</PageTag>
              {moneyModeFilter !== 'All Money Modes' ? (
                <PageTag tone="neutral">{moneyModeFilter}</PageTag>
              ) : null}
              {phaseFilter !== 'All Phases' ? <PageTag tone="neutral">{phaseFilter}</PageTag> : null}
            </>
          }
          actions={
            <>
              {!fieldModeActive ? (
                <Link className="button button-secondary" to={selectedProjectEstimatingPath}>
                  Estimator
                </Link>
              ) : null}
              {selectedProject ? (
                <Link className="button button-secondary" to={selectedProjectWorkspacePath}>
                  Open Project
                </Link>
              ) : null}
              <Link className="button button-secondary" to="/preconstruction">
                Pipeline
              </Link>
              <button className="button" type="button" onClick={() => setWizardOpen(true)}>
                New Project
              </button>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              {views.map((item) => (
                <button
                  key={item}
                  className={`projects-mode-button${item === view ? ' active' : ''}`}
                  onClick={() => setView(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              {filters.map((item) => (
                <button
                  key={item}
                  className={`projects-mode-button${item === filter ? ' active' : ''}`}
                  onClick={() => setFilter(item)}
                  type="button"
                >
                  {item}
                </button>
              ))}
            </div>

            {!fieldModeActive ? (
              <div className="projects-mode-group">
                <span className="projects-mode-group-title">Money Mode</span>
                {moneyModes.map((item) => (
                  <button
                    key={item}
                    className={`projects-mode-button${item === moneyModeFilter ? ' active' : ''}`}
                    onClick={() => setMoneyModeFilter(item)}
                    type="button"
                  >
                    {item === 'All Money Modes' ? 'All' : item.replace(' Project', '')}
                  </button>
                ))}
              </div>
            ) : null}

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Saved</span>
              {savedViewMetrics.map((savedView) => (
                <button
                  key={savedView.label}
                  className={`projects-mode-button${savedView.active ? ' active' : ''}`}
                  onClick={() => {
                    setView('Queue')
                    setFilter(savedView.filter)
                    setSortMode(savedView.sort)
                    setMoneyModeFilter('All Money Modes')
                    setPhaseFilter('All Phases')
                  }}
                  type="button"
                >
                  {savedView.label}
                </button>
              ))}
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Project Queue"
            title={
              view === 'Queue'
                ? 'Live Queue'
                : view === 'Board'
                  ? 'Board View'
                  : 'Timeline View'
            }
            subtitle={
              view === 'Queue'
                ? 'One queue surface for project focus, next move, and downstream workspace handoff.'
                : view === 'Board'
                  ? 'A lighter scan of project identity, phase, and money posture.'
                  : 'Timing, inspection, and milestone pacing in one project lane.'
            }
            actions={
              <div className="projects-inline-actions">
                <Link className="button button-secondary" to="/projects/archive">
                  Archive
                </Link>
                <Link className="button" to={selectedProjectWorkspacePath}>
                  Workspace
                </Link>
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search queue</span>
                <input
                  className="projects-search-input"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Client, address, phase, project type, or site lead"
                />
              </label>
              <div className="projects-pane-toolbar-controls">
                <label className="projects-select-shell">
                  <span>Phase</span>
                  <select
                    className="projects-select"
                    value={phaseFilter}
                    onChange={(event) => setPhaseFilter(event.target.value)}
                  >
                    {phaseOptions.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
                <label className="projects-select-shell">
                  <span>Sort</span>
                  <select
                    className="projects-select"
                    value={sortMode}
                    onChange={(event) => setSortMode(event.target.value as SortMode)}
                  >
                    {sorts.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>

            <div className="projects-spotlight-surface">
              <div className="projects-spotlight-header">
                <div>
                  <span className="projects-spotlight-eyebrow">Focused Project</span>
                  <h3>{selectedProject?.name ?? 'No project selected'}</h3>
                  <p>
                    {selectedProject
                      ? queueSummaryLine
                      : 'Use the queue controls to restore the active project spotlight.'}
                  </p>
                </div>
                {selectedProject ? (
                  <div className="projects-inline-actions">
                    {fieldModeActive && selectedProjectCallHref ? (
                      <a className="button button-secondary" href={selectedProjectCallHref}>
                        Call
                      </a>
                    ) : null}
                    {fieldModeActive && selectedProjectSmsHref ? (
                      <a className="button button-secondary" href={selectedProjectSmsHref}>
                        Text
                      </a>
                    ) : (
                      <Link className="button button-secondary" to={selectedProjectDocumentsPath}>
                        Records
                      </Link>
                    )}
                    <Link className="button" to={selectedProjectOperationsPath}>
                      Next Move
                    </Link>
                  </div>
                ) : null}
              </div>

              <div className="projects-spotlight-strip">
                <div className="projects-spotlight-strip-item">
                  <span>Next move</span>
                  <strong>{selectedProjectNextAction?.label ?? 'No active move'}</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Primary metric</span>
                  <strong>{formatCurrency(selectedProjectPrimaryMetric?.value ?? 0)}</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Inspection</span>
                  <strong>{selectedProject?.nextInspection ?? 'No inspection set'}</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Archive posture</span>
                  <strong>
                    {selectedProjectArchiveReadiness?.status === 'ready' ? 'Ready' : 'Watching'}
                  </strong>
                </div>
              </div>

              <div className="projects-spotlight-module-row">
                {queueDrawerViews
                  .filter((drawerView) => !fieldModeActive || drawerView !== 'Financials')
                  .map((drawerView) => (
                    <button
                      key={drawerView}
                      className={`projects-spotlight-module-button${activeQueuePaneView === drawerView ? ' active' : ''}`}
                      type="button"
                      onClick={() => setQueueDrawerView(drawerView)}
                    >
                      {drawerView}
                    </button>
                  ))}
              </div>

              <div className="projects-spotlight-body">{queueWorkspaceContent}</div>
            </div>

            <div className="projects-pane-results">{activeViewContent}</div>
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Project"
              subtitle="The current spotlight stays linked to operations, money, records, and people."
            >
              {selectedProject ? (
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    title={selectedProject.clientName}
                    detail={selectedProject.address}
                    meta={
                      <>
                        <span>{getProjectDisplayType(selectedProject)}</span>
                        <span>{selectedProject.currentPhase}</span>
                        <span>{selectedProject.projectNumber}</span>
                      </>
                    }
                    side={<PageTag tone="neutral">{selectedProject.financialMode}</PageTag>}
                  />
                  <ProjectsWorkspaceFeedRow
                    title={selectedProject.siteLead}
                    detail={`${selectedProjectOpenTasks} open tasks · ${selectedProjectOpenPermits} permit watch`}
                    to={selectedProjectPeoplePath}
                    side={<Badge tone="info">team</Badge>}
                  />
                  <ProjectsWorkspaceFeedRow
                    title={selectedProjectWorkflowRows[0]?.workflow.title ?? 'No active workflow'}
                    detail={
                      selectedProjectWorkflowRows[0]
                        ? `${selectedProjectWorkflowRows[0].nextActionLabel} · ${selectedProjectWorkflowRows[0].workflow.responsibleUserName}`
                        : 'Owner, billing, and approval workflows stay tied to the selected project.'
                    }
                    to="/communications"
                    side={
                      <Badge tone={selectedProjectWorkflowRows[0]?.attentionTone ?? 'neutral'}>
                        flow
                      </Badge>
                    }
                  />
                </ProjectsWorkspaceFeed>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>No spotlight project is active in the current view.</p>
                </div>
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Queue Watch"
              subtitle="Saved views, approvals, and phase pressure stay beside the active queue."
            >
              <ProjectsWorkspaceFeed compact>
                {approvalWatch.slice(0, 3).map((entry) => (
                  <ProjectsWorkspaceFeedRow
                    key={entry.workflow.id}
                    eyebrow={entry.workflow.channel}
                    title={entry.workflow.title}
                    detail={`${entry.nextActionLabel} · ${entry.workflow.responsibleUserName}`}
                    to={
                      entry.workflow.projectId
                        ? buildProjectWorkbenchPath(
                            entry.workflow.projectId,
                            'Overview',
                            'workflow-watch',
                          )
                        : '/communications'
                    }
                    side={<Badge tone={entry.attentionTone}>{entry.nextActionLabel}</Badge>}
                  />
                ))}
                {phaseLaneSummary.map((lane) => (
                  <ProjectsWorkspaceFeedRow
                    key={lane.phase}
                    eyebrow="Phase watch"
                    title={lane.phase}
                    detail={`${lane.count} project${lane.count === 1 ? '' : 's'} · ${lane.atRisk} at risk`}
                    meta={<span>{formatCurrency(lane.outstanding)} outstanding</span>}
                    side={<Badge tone={lane.atRisk ? 'warning' : 'info'}>{lane.count}</Badge>}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Archive & Intake"
              subtitle="Completed jobs and preconstruction follow-through stay inside Projects."
              actions={
                <Link className="button button-secondary" to="/projects/archive">
                  Archive
                </Link>
              }
            >
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Archive readiness"
                  title={`${archiveReadyCount} of ${archiveCandidates.length} ready`}
                  detail={`${visibleCloseout} visible project${visibleCloseout === 1 ? '' : 's'} in closeout posture.`}
                  to="/projects/archive"
                  side={<Badge tone={archiveReadyCount ? 'success' : 'neutral'}>archive</Badge>}
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Preconstruction"
                  title={`${preconstructionReadyCount} ready to convert`}
                  detail={`${preconstructionApprovalCount} approval watch item${preconstructionApprovalCount === 1 ? '' : 's'} still linked to intake.`}
                  to="/preconstruction"
                  side={
                    <Badge tone={preconstructionApprovalCount ? 'warning' : 'info'}>
                      intake
                    </Badge>
                  }
                />
                {archiveCandidates.slice(0, 2).map(({ project, readiness }) => (
                  <ProjectsWorkspaceFeedRow
                    key={project.id}
                    eyebrow={project.clientName}
                    title={project.name}
                    detail={readiness.detail}
                    to={buildProjectWorkbenchPath(project.id, 'Closeout', 'archive-readiness')}
                    side={
                      <Badge tone={readiness.status === 'ready' ? 'success' : 'warning'}>
                        {readiness.status === 'ready' ? 'ready' : 'watch'}
                      </Badge>
                    }
                  />
                ))}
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
