import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import Card from '../components/Card'
import TaskDetailPanel from '../components/tasks/TaskDetailPanel'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageHero,
  PageInlineState,
  PageSection,
  PageShell,
  PageStatePanel,
  PageStat,
  PageStatStrip,
  PageTag,
} from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import type { TaskWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const taskViews = ['List', 'Board', 'By Project', 'By Phase', 'By Assignee'] as const
const taskFilters = [
  { id: 'all-open', label: 'All Open' },
  { id: 'blocked', label: 'Blocked' },
  { id: 'due-this-week', label: 'Due This Week' },
  { id: 'high-priority', label: 'High Priority' },
  { id: 'recent-completions', label: 'Recent Completions' },
  { id: 'completed', label: 'Completed' },
] as const

type TaskViewMode = (typeof taskViews)[number]
type TaskFilterMode = (typeof taskFilters)[number]['id']

function groupTaskItems(
  tasks: TaskWorkspaceItem[],
  keySelector: (entry: TaskWorkspaceItem) => string,
) {
  const groups = new Map<string, TaskWorkspaceItem[]>()

  tasks.forEach((entry) => {
    const key = keySelector(entry)
    groups.set(key, [...(groups.get(key) ?? []), entry])
  })

  return [...groups.entries()]
    .map(([label, items]) => ({
      label,
      items,
      blocked: items.filter((entry) => entry.task.blocked).length,
      dueThisWeek: items.filter((entry) => entry.dueThisWeek).length,
    }))
    .sort((left, right) => {
      if (left.blocked !== right.blocked) {
        return right.blocked - left.blocked
      }

      if (left.items.length !== right.items.length) {
        return right.items.length - left.items.length
      }

      return left.label.localeCompare(right.label)
    })
}

export default function Tasks() {
  const [viewMode, setViewMode] = useState<TaskViewMode>('List')
  const [filterMode, setFilterMode] = useState<TaskFilterMode>('all-open')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) => buildProvider.services.tasks.getTaskWorkspace(),
    [],
  )

  const filteredTasks = useMemo(() => {
    if (!value) {
      return []
    }

    const search = deferredQuery.trim().toLowerCase()

    return value.tasks.filter((entry) => {
      const searchMatches =
        !search ||
        [
          entry.task.title,
          entry.task.projectName,
          entry.clientName,
          entry.task.phase,
          entry.task.assignee,
          entry.task.priority,
          entry.task.status,
          entry.task.dependency,
          entry.blockerDetail,
          ...entry.linkedRecords.map((linked) => `${linked.label} ${linked.detail}`),
        ]
          .join(' ')
          .toLowerCase()
          .includes(search)

      if (!searchMatches) {
        return false
      }

      if (filterMode === 'all-open') {
        return entry.task.status !== 'Done'
      }

      if (filterMode === 'blocked') {
        return entry.task.blocked
      }

      if (filterMode === 'due-this-week') {
        return entry.dueThisWeek && entry.task.status !== 'Done'
      }

      if (filterMode === 'high-priority') {
        return entry.task.priority === 'High' && entry.task.status !== 'Done'
      }

      if (filterMode === 'recent-completions') {
        return entry.recentCompletion
      }

      return entry.task.status === 'Done'
    })
  }, [deferredQuery, filterMode, value])

  useEffect(() => {
    if (!filteredTasks.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !filteredTasks.some((entry) => entry.task.id === selectedId)) {
      setSelectedId(filteredTasks[0].task.id)
    }
  }, [filteredTasks, selectedId])

  useEffect(() => {
    if (!fieldModeActive) {
      return
    }

    if (viewMode === 'By Phase') {
      setViewMode('List')
    }

    if (filterMode === 'completed') {
      setFilterMode('all-open')
    }
  }, [fieldModeActive, filterMode, viewMode])

  const selectedTask =
    filteredTasks.find((entry) => entry.task.id === selectedId) ??
    value?.tasks.find((entry) => entry.task.id === selectedId) ??
    null

  const noResults = Boolean(value) && filteredTasks.length === 0 && (value?.tasks?.length ?? 0) > 0
  const emptyState = Boolean(value) && (value?.tasks?.length ?? 0) === 0
  const visibleTaskViews = fieldModeActive
    ? taskViews.filter((item) => item !== 'By Phase')
    : taskViews
  const visibleTaskFilters = fieldModeActive
    ? taskFilters.filter((item) => item.id !== 'completed')
    : taskFilters

  const boardColumns = useMemo(
    () =>
      ['Open', 'In Progress', 'Blocked', 'Done'].map((status) => ({
        status,
        items: filteredTasks.filter((entry) => entry.task.status === status),
      })),
    [filteredTasks],
  )

  const groupedByProject = useMemo(
    () => groupTaskItems(filteredTasks, (entry) => entry.task.projectName),
    [filteredTasks],
  )
  const groupedByPhase = useMemo(
    () => groupTaskItems(filteredTasks, (entry) => entry.task.phase),
    [filteredTasks],
  )
  const groupedByAssignee = useMemo(
    () => groupTaskItems(filteredTasks, (entry) => entry.task.assignee),
    [filteredTasks],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading tasks" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Task data is not available in the current provider mode"
          detail={
            error ??
            'The task service could not return a local task workspace. Keep Build in mock mode until a dedicated backend exists.'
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

  const renderTaskButton = (entry: TaskWorkspaceItem) => (
    <button
      key={entry.task.id}
      className={`tasks-task-button${
        entry.task.id === selectedId ? ' tasks-task-button-active' : ''
      }`}
      onClick={() => setSelectedId(entry.task.id)}
      type="button"
    >
      <div className="tasks-task-main">
        <div className="row-title">
          <strong>{entry.task.title}</strong>
          <Badge tone={entry.statusTone}>{entry.task.status}</Badge>
          <PageTag tone={entry.priorityTone}>{entry.task.priority}</PageTag>
          {entry.task.blocked ? <PageTag tone="danger">blocked</PageTag> : null}
          {entry.ownerResponseNeeded ? <PageTag tone="warning">owner input</PageTag> : null}
        </div>
        <div className="tasks-task-context">
          <span>{entry.task.projectName}</span>
          <span>{entry.task.phase}</span>
          <span>{entry.task.assignee}</span>
        </div>
        <p className="helper-text">{entry.blockerDetail}</p>
        <div className="page-pill-row">
          {entry.linkedRecords.slice(0, 3).map((linked) => (
            <span className="chip chip-static" key={`${linked.linkedRecordType}-${linked.id}`}>
              {linked.linkedRecordType}: {linked.label}
            </span>
          ))}
        </div>
      </div>
      <div className="tasks-task-side">
        <span>
          {entry.task.status === 'Done' && entry.task.completedDate
            ? `Completed ${formatCompactDate(entry.task.completedDate)}`
            : `Due ${formatCompactDate(entry.task.dueDate)}`}
        </span>
        <span>{entry.task.priority} priority</span>
      </div>
    </button>
  )

  return (
    <PageShell>
      <PageHero
        eyebrow="Operations"
        title="Task Execution Layer"
        description={
          fieldModeActive
            ? 'Execution-first task workspace for blockers, assignee load, due-this-week pressure, and project-linked next moves across active construction and rehab work.'
            : 'A standalone Volt-style task workspace for blockers, assignee load, linked records, grouped execution views, and recent completions across active construction and rehab work.'
        }
        actions={
          <PageActionBar>
            {fieldModeActive ? (
              <>
                <button
                  className="button"
                  type="button"
                  onClick={() => {
                    setFilterMode('blocked')
                    setViewMode('List')
                  }}
                >
                  Review Blockers
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    setFilterMode('due-this-week')
                    setViewMode('List')
                  }}
                >
                  Due This Week
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setViewMode('By Assignee')}
                >
                  By Assignee
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setViewMode('By Project')}
                >
                  By Project
                </button>
                <Link className="button button-secondary" to="/projects">
                  Open Projects
                </Link>
              </>
            ) : (
              <>
                <button
                  className="button"
                  type="button"
                  onClick={() => {
                    setFilterMode('blocked')
                    setViewMode('List')
                  }}
                >
                  Review Blockers
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setViewMode('By Assignee')}
                >
                  By Assignee
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    setFilterMode('recent-completions')
                    setViewMode('List')
                  }}
                >
                  Recent Completions
                </button>
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => setViewMode('By Project')}
                >
                  By Project
                </button>
                <Link className="button button-secondary" to="/projects">
                  Open Projects
                </Link>
              </>
            )}
          </PageActionBar>
        }
      >
        <PageActionGrid>
          <PageActionTile
            eyebrow="Blockers"
            title={<strong>{value.summary.blockedTasks} blocked tasks</strong>}
            detail="Pull blocked work to the top before schedule or owner dependencies stall the field."
            context="Use the blocker lane to surface the next unblock move fast."
            tone="danger"
            active={filterMode === 'blocked'}
            onClick={() => {
              setFilterMode('blocked')
              setViewMode('List')
            }}
          />
          <PageActionTile
            eyebrow="Workload"
            title={<strong>{value.summary.activeAssignees} active assignees</strong>}
            detail="See who is carrying the most open work and due-this-week load."
            context="Switch straight to the assignee grouping to rebalance execution."
            tone="info"
            active={viewMode === 'By Assignee'}
            onClick={() => setViewMode('By Assignee')}
          />
          {fieldModeActive ? (
            <>
              <PageActionTile
                eyebrow="Due This Week"
                title={<strong>{value.summary.dueThisWeekTasks} due soon</strong>}
                detail="Keep the current operating window visible before it turns into overdue field pressure."
                context="This is the field-first lane for near-term task movement."
                tone="warning"
                active={filterMode === 'due-this-week'}
                onClick={() => {
                  setFilterMode('due-this-week')
                  setViewMode('List')
                }}
              />
              <PageActionTile
                eyebrow="Projects"
                title={<strong>{value.summary.activeProjects} active projects</strong>}
                detail="Task review stays project-linked instead of acting like a detached to-do app."
                context="Use project grouping when you need to see the job story around the tasks."
                tone="neutral"
                active={viewMode === 'By Project'}
                onClick={() => setViewMode('By Project')}
              />
            </>
          ) : (
            <>
              <PageActionTile
                eyebrow="Completions"
                title={<strong>{value.summary.recentCompletions} recent completions</strong>}
                detail="Keep finished work visible so closeout and handoff movement is not lost."
                context="Completed tasks stay in the same execution layer instead of disappearing."
                tone="success"
                active={filterMode === 'recent-completions'}
                onClick={() => {
                  setFilterMode('recent-completions')
                  setViewMode('List')
                }}
              />
              <PageActionTile
                eyebrow="Context"
                title={<strong>Linked record awareness</strong>}
                detail="Each task now carries phase, log, permit, document, or change-order context."
                context="Use the detail panel to open the cross-record picture before moving work."
                tone="neutral"
              />
            </>
          )}
        </PageActionGrid>

        <PageStatStrip compact>
          {fieldModeActive ? (
            <>
              <PageStat label="Open Tasks" value={value.summary.openTasks} detail="Standalone task queue items currently marked open" tone="info" />
              <PageStat label="In Progress" value={value.summary.inProgressTasks} detail="Work actively moving in the field or office" tone="neutral" />
              <PageStat label="Blocked" value={value.summary.blockedTasks} detail="Tasks waiting on dependencies, approvals, or outside movement" tone={value.summary.blockedTasks > 0 ? 'danger' : 'success'} />
              <PageStat label="Due This Week" value={value.summary.dueThisWeekTasks} detail="Active tasks with due dates inside the current operating window" tone="warning" />
              <PageStat label="Overdue" value={value.summary.overdueTasks} detail="Tasks already past due and still not complete" tone={value.summary.overdueTasks > 0 ? 'danger' : 'success'} />
              <PageStat label="Projects" value={value.summary.activeProjects} detail="Projects carrying visible execution pressure" tone="neutral" />
              <PageStat label="Assignees" value={value.summary.activeAssignees} detail="People carrying current task load" tone="neutral" />
            </>
          ) : (
            <>
              <PageStat label="Open Tasks" value={value.summary.openTasks} detail="Standalone task queue items currently marked open" tone="info" />
              <PageStat label="In Progress" value={value.summary.inProgressTasks} detail="Work actively moving in the field or office" tone="neutral" />
              <PageStat label="Blocked" value={value.summary.blockedTasks} detail="Tasks waiting on dependencies, approvals, or outside movement" tone={value.summary.blockedTasks > 0 ? 'danger' : 'success'} />
              <PageStat label="Due This Week" value={value.summary.dueThisWeekTasks} detail="Active tasks with due dates inside the current operating window" tone="warning" />
              <PageStat label="Overdue" value={value.summary.overdueTasks} detail="Tasks already past due and still not complete" tone={value.summary.overdueTasks > 0 ? 'danger' : 'success'} />
              <PageStat label="Recent Completions" value={value.summary.recentCompletions} detail="Completed work that still needs visible follow-through or reporting context" tone="success" />
            </>
          )}
        </PageStatStrip>
      </PageHero>

      <PageSection
        eyebrow="Task Controls"
        title="Search, filter, and change the execution view"
        description={
          fieldModeActive
            ? 'The task layer stays project-linked and execution-first for field users instead of drifting into a full office planning console.'
            : 'The standalone task page now uses the provider-backed task service instead of relying on project-level fragments only.'
        }
        actions={
          <PageActionBar compact>
            <span className="shell-status-chip shell-status-chip-light">
              {getBuildProviderLabel(provider)}
            </span>
            <span className="shell-status-chip shell-status-chip-light">
              {getBuildProviderDetail(provider)}
            </span>
            <button className="button button-secondary" type="button" onClick={refresh}>
              Refresh Local View
            </button>
          </PageActionBar>
        }
      >
        <div className="projects-control-stack">
          <div className="projects-toolbar-grid">
            <input
              aria-label="Search tasks"
              className="search-input search-input-strong"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Search task, project, client, phase, assignee, dependency, or linked record"
            />
          </div>

          <div className="page-filter-row">
            {visibleTaskFilters.map((item) => (
              <button
                key={item.id}
                className={item.id === filterMode ? 'chip chip-active' : 'chip'}
                type="button"
                onClick={() => setFilterMode(item.id)}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="page-filter-row">
            {visibleTaskViews.map((item) => (
              <button
                key={item}
                className={item === viewMode ? 'chip chip-active' : 'chip'}
                type="button"
                onClick={() => setViewMode(item)}
              >
                {item}
              </button>
            ))}
          </div>
        </div>
      </PageSection>

      <div className="workspace-split-grid">
        <PageSection
          eyebrow="Execution Workspace"
          title="Standalone task views"
          description="Switch between queue, board, and grouped execution views without leaving the task layer."
        >
          {emptyState ? (
            <PageStatePanel
              kind="empty"
              eyebrow="Empty State"
              title="No task records are staged yet"
              detail="Local task rows will appear here once projects, phases, and cross-record execution metadata are available."
            />
          ) : noResults ? (
            <PageStatePanel
              kind="empty"
              eyebrow="No Results"
              title="No tasks match the current search or filter"
              detail="Adjust the task filter, search term, or view to bring the execution queue back into view."
              actions={
                <PageActionBar compact>
                  <button
                    className="button"
                    type="button"
                    onClick={() => {
                      setQuery('')
                      setFilterMode('all-open')
                      setViewMode('List')
                    }}
                  >
                    Reset Task Filters
                  </button>
                </PageActionBar>
              }
            />
          ) : viewMode === 'Board' ? (
            <div className="tasks-board-grid">
              {boardColumns.map((column) => (
                <Card
                  key={column.status}
                  title={column.status}
                  subtitle={`${column.items.length} task${column.items.length === 1 ? '' : 's'} in this column.`}
                >
                  <div className="tasks-board-column">
                    {column.items.length ? (
                      column.items.map((entry) => renderTaskButton(entry))
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title={`No ${column.status.toLowerCase()} tasks`}
                        detail="This board column is currently clear in the visible task set."
                      />
                    )}
                  </div>
                </Card>
              ))}
            </div>
          ) : viewMode === 'By Project' || viewMode === 'By Phase' || viewMode === 'By Assignee' ? (
            <div className="tasks-group-grid">
              {(viewMode === 'By Project'
                ? groupedByProject
                : viewMode === 'By Phase'
                  ? groupedByPhase
                  : groupedByAssignee
              ).map((group) => (
                <Card
                  key={group.label}
                  title={group.label}
                  subtitle={`${group.items.length} task${group.items.length === 1 ? '' : 's'} · ${group.blocked} blocked · ${group.dueThisWeek} due this week`}
                >
                  <div className="stack">
                    {group.items.map((entry) => renderTaskButton(entry))}
                  </div>
                </Card>
              ))}
            </div>
          ) : (
            <div className="stack">
              {filteredTasks.map((entry) => renderTaskButton(entry))}
            </div>
          )}
        </PageSection>

        <aside className="workspace-side-stack">
          <TaskDetailPanel task={selectedTask} />

          <Card
            title="Blocker Watch"
            subtitle="Tasks that need the fastest unblock move right now."
          >
            <div className="stack">
              {value.blockerLane.length ? (
                value.blockerLane.slice(0, 4).map((entry) => (
                  <button
                    className={`tasks-mini-row${
                      entry.task.id === selectedId ? ' tasks-mini-row-active' : ''
                    }`}
                    key={entry.task.id}
                    onClick={() => setSelectedId(entry.task.id)}
                    type="button"
                  >
                    <strong>{entry.task.title}</strong>
                    <span>{entry.blockerDetail}</span>
                  </button>
                ))
              ) : (
                <PageInlineState
                  tone="success"
                  title="No blocker lane pressure"
                  detail="There are no blocked or overdue tasks in the current local model."
                />
              )}
            </div>
          </Card>

          <Card
            title="Recent Completions"
            subtitle="Recently finished work that still needs visibility."
          >
            <div className="stack">
              {value.recentCompletions.length ? (
                value.recentCompletions.map((entry) => (
                  <button
                    className={`tasks-mini-row${
                      entry.task.id === selectedId ? ' tasks-mini-row-active' : ''
                    }`}
                    key={entry.task.id}
                    onClick={() => setSelectedId(entry.task.id)}
                    type="button"
                  >
                    <strong>{entry.task.title}</strong>
                    <span>
                      {entry.task.projectName} ·{' '}
                      {formatCompactDate(entry.task.completedDate ?? entry.task.dueDate)}
                    </span>
                  </button>
                ))
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No recent completions staged"
                  detail="Completed tasks will surface here once more closeout and execution history is represented locally."
                />
              )}
            </div>
          </Card>

          <Card
            title="Assignee Load"
            subtitle="Who is carrying the most open execution weight."
          >
            <div className="stack">
              {value.assigneeLoad.map((entry) => (
                <div className="tasks-load-row" key={entry.assignee}>
                  <div>
                    <strong>{entry.assignee}</strong>
                    <p className="helper-text">{entry.projectNames.join(' · ')}</p>
                  </div>
                  <div className="tasks-load-metrics">
                    <span>{entry.openTasks} open</span>
                    <span>{entry.blockedTasks} blocked</span>
                    <span>{entry.dueThisWeekTasks} due</span>
                  </div>
                </div>
              ))}
            </div>
          </Card>

          <PageStatePanel
            kind="upgrade"
            eyebrow="Automation Readiness"
            title="Task automations and live reminders stay blocked for now"
            detail="The execution layer is ready for future provider swaps, but live assignments, reminders, notifications, and workflow automations are intentionally not wired."
          />
        </aside>
      </div>
    </PageShell>
  )
}
