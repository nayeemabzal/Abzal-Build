import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { RfiSubmittalWorkspaceItem } from '../../lib/services/contracts'
import { formatLongDate } from '../../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../../utils/projectDetailRouting'

export default function RfiSubmittalDetailPanel({
  item,
}: {
  item: RfiSubmittalWorkspaceItem | null
}) {
  return (
    <Card
      title={item ? `${item.record.itemNumber} detail` : 'RFI / Submittal Detail'}
      subtitle={
        item
          ? `${item.record.projectName} · ${item.record.kind.toUpperCase()} · ${formatLongDate(item.record.submittedDate)}`
          : 'Select a clarification row to inspect packet posture, linked records, and the next project-linked move.'
      }
    >
      {item ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(item.record.projectId, 'Docs')}>
              Open Project
            </Link>
            <Link className="button button-secondary" to={getProjectScopedModulePath('/documents', item.record.projectId)}>
              Review Docs
            </Link>
            <Link className="button button-secondary" to={getProjectScopedModulePath('/communications', item.record.projectId)}>
              Review Comms
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={item.attentionTone}>{item.attentionNote}</PageTag>
            <PageTag tone={item.record.kind === 'submittal' ? 'info' : 'neutral'}>
              {item.record.kind}
            </PageTag>
            <PageTag tone={item.packetReady ? 'success' : 'warning'}>
              {item.record.packetStatus}
            </PageTag>
            <PageTag
              tone={
                item.record.status === 'approved' || item.record.status === 'closed'
                  ? 'success'
                  : item.overdueResponse
                    ? 'danger'
                    : 'warning'
              }
            >
              {item.record.status}
            </PageTag>
          </div>

          <div className="module-metric-grid">
            <div>
              <span className="helper-text">Priority</span>
              <strong>{item.record.priority}</strong>
            </div>
            <div>
              <span className="helper-text">Response target</span>
              <strong>{item.record.targetResponseDate ?? 'Not set'}</strong>
            </div>
            <div>
              <span className="helper-text">Cost impact</span>
              <strong>{item.record.costImpact}</strong>
            </div>
            <div>
              <span className="helper-text">Schedule impact</span>
              <strong>{item.record.scheduleImpact}</strong>
            </div>
          </div>

          <PageInlineState
            tone={item.attentionTone}
            title={item.record.title}
            detail={item.record.questionSummary}
          />

          <div className="module-detail-stack">
            <div className="module-side-note">
              <strong>Requested by</strong>
              <p>{item.record.requestedBy}</p>
            </div>
            <div className="module-side-note">
              <strong>Responsible owner</strong>
              <p>{item.record.responsibleOwner}</p>
            </div>
            <div className="module-side-note">
              <strong>Vendor / trade</strong>
              <p>{item.linkedVendor?.company ?? item.record.vendorName ?? 'No outside partner linked'}</p>
            </div>
          </div>

          {item.record.responseSummary ? (
            <PageInlineState
              tone={
                item.record.status === 'approved' || item.record.status === 'closed'
                  ? 'success'
                  : 'warning'
              }
              title="Latest review response"
              detail={item.record.responseSummary}
            />
          ) : null}

          <div className="stack">
            <strong>Linked records</strong>
            {item.linkedRecords.length ? (
              item.linkedRecords.map((record) => (
                <PageDataRow
                  key={`${record.linkedRecordType}-${record.id}`}
                  to={record.route}
                  eyebrow={record.linkedRecordType}
                  title={<strong>{record.label}</strong>}
                  detail={record.detail}
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No linked records resolved"
                detail="Links surface here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Workflow paths</strong>
            {item.workflowPaths.map((path) => (
              <PageDataRow
                key={path.id}
                to={path.route}
                eyebrow={path.status}
                title={
                  <div className="row-title">
                    <strong>{path.label}</strong>
                    <PageTag tone={path.status === 'blocked' ? 'danger' : path.status === 'watch' ? 'warning' : 'success'}>
                      {path.status}
                    </PageTag>
                  </div>
                }
                detail={path.detail}
              />
            ))}
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No clarification row selected"
          detail="Pick RFI for details."
        />
      )}
    </Card>
  )
}
