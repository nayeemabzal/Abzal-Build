import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { TaskWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

export default function TaskDetailPanel({
  task,
}: {
  task: TaskWorkspaceItem | null
}) {
  if (!task) {
    return (
      <Card
        title="Selected Task"
        subtitle="Pick task for details."
      >
        <PageInlineState
          tone="neutral"
          title="No task selected"
          detail="Details show context."
        />
      </Card>
    )
  }

  return (
    <Card
      title="Selected Task"
      subtitle="Execution and next move."
    >
      <div className="stack">
        <div className="row-title">
          <strong>{task.task.title}</strong>
          <Badge tone={task.statusTone}>{task.task.status}</Badge>
          <PageTag tone={task.priorityTone}>{task.task.priority}</PageTag>
        </div>

        <p className="helper-text">
          {task.task.projectName} · {task.clientName}
        </p>

        <div className="documents-hub-metrics">
          <div>
            <span className="helper-text">Assignee</span>
            <strong>{task.task.assignee}</strong>
          </div>
          <div>
            <span className="helper-text">Due</span>
            <strong>{formatCompactDate(task.task.dueDate)}</strong>
          </div>
          <div>
            <span className="helper-text">Linked Records</span>
            <strong>{task.linkedRecords.length}</strong>
          </div>
          <div>
            <span className="helper-text">Completion</span>
            <strong>
              {task.task.completedDate
                ? formatCompactDate(task.task.completedDate)
                : task.task.status === 'Done'
                  ? 'Complete'
                  : 'Open'}
            </strong>
          </div>
        </div>

        <PageInlineState
          tone={
            task.task.blocked
              ? 'danger'
              : task.ownerResponseNeeded
                ? 'warning'
                : task.task.status === 'Done'
                  ? 'success'
                  : 'info'
          }
          title={
            task.task.blocked
              ? 'Execution is blocked'
              : task.ownerResponseNeeded
                ? 'Owner-side action is still needed'
                : task.task.status === 'Done'
                  ? 'Task is complete'
                  : 'Task is moving'
          }
          detail={task.blockerDetail}
        />

        <div className="stack">
          <strong>Linked Records</strong>
          {task.linkedRecords.length ? (
            task.linkedRecords.map((entry) => (
              <PageDataRow
                key={`${entry.linkedRecordType}-${entry.id}`}
                eyebrow={entry.linkedRecordType}
                title={<strong>{entry.label}</strong>}
                detail={entry.detail}
              />
            ))
          ) : (
            <PageInlineState
              tone="neutral"
              title="No linked records staged"
              detail="References surface here."
            />
          )}
        </div>

        <PageActionBar compact>
          <Link className="button" to={getProjectDetailPath(task.task.projectId, 'Tasks')}>
            Open Project
          </Link>
          <button className="button button-secondary" type="button">
            Stage Follow Up
          </button>
        </PageActionBar>
      </div>
    </Card>
  )
}
