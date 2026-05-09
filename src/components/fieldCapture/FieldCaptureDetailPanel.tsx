import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { FieldCaptureWorkspaceItem } from '../../lib/services/contracts'
import { formatLongDate } from '../../utils/format'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../../utils/projectDetailRouting'

export default function FieldCaptureDetailPanel({
  item,
}: {
  item: FieldCaptureWorkspaceItem | null
}) {
  return (
    <Card
      title={item ? `${item.capture.title} detail` : 'Field Capture Detail'}
      subtitle={
        item
          ? `${item.capture.projectName} · ${formatLongDate(item.capture.captureDate)} · ${item.capture.phase}`
          : 'Select a field-capture row to inspect proof posture, linked records, and next workflow paths.'
      }
    >
      {item ? (
        <div className="stack">
          <PageActionBar compact>
            <Link
              className="button"
              to={getProjectDetailPath(item.capture.projectId, item.punchProof ? 'Punch List' : 'Logs')}
            >
              Open Project
            </Link>
            <Link
              className="button button-secondary"
              to={getProjectScopedModulePath('/documents', item.capture.projectId)}
            >
              Review Docs
            </Link>
            <Link
              className="button button-secondary"
              to={getProjectScopedModulePath('/logs', item.capture.projectId)}
            >
              Review Logs
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={item.attentionTone}>{item.attentionNote}</PageTag>
            <PageTag tone={item.readyOffline ? 'info' : 'neutral'}>{item.capture.status}</PageTag>
            <PageTag tone={item.markupWatch ? 'warning' : 'success'}>
              {item.capture.markupStatus}
            </PageTag>
          </div>

          <div className="module-metric-grid">
            <div>
              <span className="helper-text">Photos</span>
              <strong>{item.capture.photoCount}</strong>
            </div>
            <div>
              <span className="helper-text">Markup</span>
              <strong>{item.capture.markupCount}</strong>
            </div>
            <div>
              <span className="helper-text">Notes</span>
              <strong>{item.capture.noteCount}</strong>
            </div>
            <div>
              <span className="helper-text">Doc coverage</span>
              <strong>{item.capture.documentCoverageCount}</strong>
            </div>
          </div>

          <PageInlineState
            tone={item.attentionTone}
            title={`${item.capture.captureType} · ${item.capture.capturedBy}`}
            detail={item.capture.note}
          />

          <div className="module-detail-stack">
            <div className="module-side-note">
              <strong>Device</strong>
              <p>{item.capture.deviceLabel}</p>
            </div>
            <div className="module-side-note">
              <strong>Sync target</strong>
              <p>{item.capture.syncTargetDate ?? 'No sync target set'}</p>
            </div>
            <div className="module-side-note">
              <strong>Next action</strong>
              <p>{item.capture.nextAction}</p>
            </div>
          </div>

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
                tone="warning"
                title="No linked records resolved"
                detail="Proof ownership needed."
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
                    <PageTag
                      tone={
                        path.status === 'blocked'
                          ? 'danger'
                          : path.status === 'watch'
                            ? 'warning'
                            : 'success'
                      }
                    >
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
          title="No field-capture row selected"
          detail="Pick proof for details."
        />
      )}
    </Card>
  )
}
