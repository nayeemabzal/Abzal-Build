import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { ChangeOrderWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

export default function ChangeOrderDetailPanel({
  entry,
}: {
  entry: ChangeOrderWorkspaceItem | null
}) {
  return (
    <Card
      title={entry ? `${entry.changeOrder.projectName} change order` : 'Change Order Detail'}
      subtitle={
        entry
          ? `${entry.clientName} · ${entry.changeOrder.title} · ${entry.currentPhase}`
          : 'Approval, docs, tasks, and billing.'
      }
    >
      {entry ? (
        <div className="stack">
          <PageActionBar compact>
            <Link
              className="button"
              to={getProjectDetailPath(entry.changeOrder.projectId, 'Change Orders')}
            >
              Open Project
            </Link>
            <Link className="button button-secondary" to="/finance">
              Review Finance
            </Link>
            <Link className="button button-secondary" to="/documents">
              Review Docs
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={entry.attentionTone}>{entry.changeOrder.approvalStatus}</PageTag>
            {entry.packetReady ? <PageTag tone="success">packet ready</PageTag> : <PageTag tone="warning">packet watch</PageTag>}
            {entry.marginRisk ? <PageTag tone="danger">cost watch</PageTag> : null}
            {entry.scheduleRisk ? <PageTag tone="warning">time impact</PageTag> : null}
            {entry.invoicingReady ? <PageTag tone="info">invoice ready</PageTag> : null}
          </div>

          <div className="change-orders-metric-grid">
            <div>
              <span className="helper-text">Net value</span>
              <strong>{formatCurrency(entry.netValue)}</strong>
            </div>
            <div>
              <span className="helper-text">Added cost</span>
              <strong>{formatCurrency(entry.changeOrder.addedCost)}</strong>
            </div>
            <div>
              <span className="helper-text">Time impact</span>
              <strong>{entry.changeOrder.timeExtensionDays} days</strong>
            </div>
            <div>
              <span className="helper-text">Approval aging</span>
              <strong>{entry.approvalAgingDays} days</strong>
            </div>
          </div>

          <PageInlineState
            tone={entry.attentionTone}
            title="Scope summary"
            detail={`${entry.changeOrder.description} Scope ref: ${entry.changeOrder.originalScopeReference}.`}
          />

          <div className="change-orders-detail-stack">
            <div className="change-orders-side-note">
              <strong>Approval / signature</strong>
              <p>{entry.changeOrder.signedDoc}</p>
            </div>
            <div className="change-orders-side-note">
              <strong>Invoice impact</strong>
              <p>{entry.changeOrder.invoiceImpact}</p>
            </div>
          </div>

          <div className="stack">
            <strong>Linked proof / docs</strong>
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
                tone="warning"
                title="No CO packet docs are linked yet"
                detail="Docs appear here."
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
                detail="Tasks surface here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Recent field / owner context</strong>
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
                detail="History surfaces here."
              />
            )}
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No change order selected"
          detail="Pick row for details."
        />
      )}
    </Card>
  )
}
