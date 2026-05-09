import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { PunchWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

function getDueLabel(dueInDays: number) {
  if (dueInDays < 0) {
    return `${Math.abs(dueInDays)} day overdue`
  }

  if (dueInDays === 0) {
    return 'Due today'
  }

  return `${dueInDays} day${dueInDays === 1 ? '' : 's'} out`
}

export default function PunchDetailPanel({
  entry,
}: {
  entry: PunchWorkspaceItem | null
}) {
  return (
    <Card
      title={entry ? `${entry.punch.projectName} punch item` : 'Punch Detail'}
      subtitle={
        entry
          ? `${entry.clientName} · ${entry.punch.title} · ${entry.punch.area}`
          : 'Select a punch row to inspect trade responsibility, due posture, walkthrough readiness, linked field records, and closeout context.'
      }
    >
      {entry ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(entry.punch.projectId, 'Punch List')}>
              Open Project
            </Link>
            <Link className="button button-secondary" to="/documents">
              Review Docs
            </Link>
            <Link className="button button-secondary" to="/logs">
              Review Logs
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={entry.attentionTone}>{entry.punch.status}</PageTag>
            {entry.overdue ? <PageTag tone="danger">overdue</PageTag> : null}
            {entry.needsReview ? <PageTag tone="warning">needs review</PageTag> : null}
            {entry.waitingOnMaterials ? <PageTag tone="warning">materials hold</PageTag> : null}
            {entry.closeoutReady ? <PageTag tone="success">closeout ready</PageTag> : null}
            <PageTag tone={entry.photoReady ? 'success' : 'warning'}>
              {entry.photoReady ? 'photo ready' : 'photo watch'}
            </PageTag>
          </div>

          <div className="punch-metric-grid">
            <div>
              <span className="helper-text">Trade</span>
              <strong>{entry.punch.responsibleTrade}</strong>
            </div>
            <div>
              <span className="helper-text">Priority</span>
              <strong>{entry.punch.priority}</strong>
            </div>
            <div>
              <span className="helper-text">Due</span>
              <strong>{formatCompactDate(entry.punch.dueDate)}</strong>
            </div>
            <div>
              <span className="helper-text">Timing</span>
              <strong>{getDueLabel(entry.dueInDays)}</strong>
            </div>
          </div>

          <PageInlineState
            tone={entry.attentionTone}
            title="Punch posture"
            detail={`${entry.currentPhase} phase · ${entry.punch.area} · ${entry.punch.notes}`}
          />

          <div className="punch-detail-stack">
            <div className="punch-side-note">
              <strong>Walkthrough / verification</strong>
              <p>
                {entry.verificationReady
                  ? 'This item has enough surrounding context to stay visible in walkthrough and verification review.'
                  : 'This item still needs stronger walkthrough or verification context before it should leave the active punch lane.'}
              </p>
            </div>
            <div className="punch-side-note">
              <strong>Local photo ref</strong>
              <p>{entry.punch.photo || 'No local photo reference has been staged yet.'}</p>
            </div>
          </div>

          <div className="stack">
            <strong>Linked docs / proof</strong>
            {entry.linkedDocuments.length ? (
              entry.linkedDocuments.map((document) => (
                <PageDataRow
                  key={document.id}
                  eyebrow={document.bucketKey}
                  title={
                    <div className="row-title">
                      <strong>{document.name}</strong>
                      <Badge tone={document.readiness === 'ready' ? 'success' : 'warning'}>
                        {document.readiness}
                      </Badge>
                    </div>
                  }
                  detail={`${document.category} · ${document.sourceLabel}`}
                  meta={
                    <>
                      <span>{formatCompactDate(document.uploadedOn)}</span>
                      <span>{document.projectLevelVisible ? 'project hub visible' : 'record only'}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone={entry.photoReady ? 'neutral' : 'warning'}
                title={entry.photoReady ? 'No linked document rows yet' : 'Punch proof still needs stronger metadata'}
                detail={
                  entry.photoReady
                    ? 'The row has a local photo reference, but no linked document metadata has been staged yet.'
                    : 'Photo and proof metadata should be staged here so the selected punch item remains visible in the project document hub later.'
                }
              />
            )}
          </div>

          <div className="stack">
            <strong>Linked tasks</strong>
            {entry.linkedTasks.length ? (
              entry.linkedTasks.map((task) => (
                <PageDataRow
                  key={task.id}
                  eyebrow={task.phase}
                  title={
                    <div className="row-title">
                      <strong>{task.title}</strong>
                      <Badge tone={task.status === 'Done' ? 'success' : task.blocked ? 'danger' : 'info'}>
                        {task.status}
                      </Badge>
                    </div>
                  }
                  detail={`${task.assignee} · ${task.priority}`}
                  meta={
                    <>
                      <span>{formatCompactDate(task.dueDate)}</span>
                      <span>{task.dependency ?? 'No dependency'}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No linked task context was inferred"
                detail="Tasks appear here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Recent field context</strong>
            {entry.linkedLogs.length ? (
              entry.linkedLogs.map((log) => (
                <PageDataRow
                  key={log.id}
                  eyebrow={log.linkedPhase}
                  title={<strong>{formatCompactDate(log.date)}</strong>}
                  detail={log.clientConversations}
                  meta={
                    <>
                      <span>{log.projectName}</span>
                      <span>{log.linkedTask}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No related field-history note was inferred"
                detail="Context surfaces here."
              />
            )}
          </div>

          <div className="punch-detail-stack">
            <div className="punch-side-note">
              <strong>Closeout linkage</strong>
              <p>
                {entry.closeoutReady
                  ? 'This punch item already sits on a closeout-ready job and should remain visible in turnover readiness.'
                  : 'This punch item still sits in active production and is not yet fully in the turnover lane.'}
              </p>
            </div>
            <div className="punch-side-note">
              <strong>Closeout snapshot</strong>
              <p>
                {entry.closeoutPackage
                  ? entry.closeoutPackage.snapshot.punchListComplete
                  : 'No closeout package draft is linked to this project yet.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No punch item selected"
          detail="Pick punch for details."
        />
      )}
    </Card>
  )
}
