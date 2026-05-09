import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { BuildDocumentAggregate } from '../../lib/data/backendTypes'
import type { DocumentPreviewDrilldownView } from '../../lib/services/contracts'
import { formatLongDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

function getReadinessTone(readiness: BuildDocumentAggregate['readiness']) {
  if (readiness === 'ready') return 'success' as const
  if (readiness === 'watch') return 'warning' as const
  return 'danger' as const
}

function getCriticalityTone(criticality: BuildDocumentAggregate['criticality']) {
  if (criticality === 'critical') return 'danger' as const
  if (criticality === 'important') return 'warning' as const
  return 'info' as const
}

function getPreviewLabel(document: BuildDocumentAggregate) {
  if (document.isPhoto) return 'Field photo'
  if (document.fileType === 'pdf') return 'PDF record'
  if (document.fileType === 'spreadsheet') return 'Cost backup'
  if (document.fileType === 'document') return 'Document packet'
  return 'File preview'
}

function getPreviewStatusTone(status: 'ready' | 'watch' | 'blocked') {
  if (status === 'blocked') return 'danger' as const
  if (status === 'watch') return 'warning' as const
  return 'success' as const
}

export default function DocumentPreviewWorkspace({
  document,
  drilldown,
  onSelectSibling,
}: {
  document: BuildDocumentAggregate | null
  drilldown?: DocumentPreviewDrilldownView | null
  onSelectSibling?: (documentId: string) => void
}) {
  if (!document) {
    return (
      <Card
        className="documents-preview-card"
        title="Preview Drawer"
        subtitle="Select a file to inspect linked records, visibility posture, and storage metadata."
      >
        <PageInlineState
          title="No document selected"
          detail="Choose a record from the workspace file queue to open the detail and preview workspace."
          tone="info"
        />
      </Card>
    )
  }

  return (
    <Card
      className="documents-preview-card"
      title={document.name}
      subtitle={`${document.sourceType} · ${document.sourceLabel}`}
    >
      <div className="documents-preview-stack">
        <div
          className={`documents-preview-visual ${
            document.isPhoto
              ? 'documents-preview-visual-photo'
              : `documents-preview-visual-${document.fileType}`
          }`}
        >
          <span className="documents-preview-kicker">{getPreviewLabel(document)}</span>
          <strong>{document.category}</strong>
          <p>
            {document.projectLevelVisible
              ? 'Primary record stays intact while the file also rolls into the broader project hub.'
              : 'This file stays attached to the source record first and does not flatten into every broader surface.'}
          </p>
        </div>

        <PageActionBar compact>
          {document.projectId ? (
            <Link className="button" to={getProjectDetailPath(document.projectId, 'Docs')}>
              Open Project
            </Link>
          ) : null}
          {document.clientId ? (
            <Link className="button button-secondary" to={`/clients/${document.clientId}`}>
              Open Client
            </Link>
          ) : null}
        </PageActionBar>

        <div className="documents-preview-chip-row">
          {drilldown ? (
            <PageTag tone={getPreviewStatusTone(drilldown.governanceStatus)}>
              governance {drilldown.governanceStatus}
            </PageTag>
          ) : null}
          {drilldown ? (
            <PageTag tone={getPreviewStatusTone(drilldown.shareStatus)}>
              share {drilldown.shareStatus}
            </PageTag>
          ) : null}
          <PageTag tone={getCriticalityTone(document.criticality)}>{document.criticality}</PageTag>
          <PageTag tone={getReadinessTone(document.readiness)}>{document.readiness}</PageTag>
          <PageTag tone="neutral">{document.bucketKey}</PageTag>
          <PageTag tone="neutral">{document.visibilityDraft}</PageTag>
          {document.isSigned ? <PageTag tone="success">signed</PageTag> : null}
          {document.isPermitDocument ? <PageTag tone="warning">permit / inspection</PageTag> : null}
          {document.isFinanceSensitive ? <PageTag tone="danger">cost / billing</PageTag> : null}
        </div>

        <PageInlineState
          title="Parent-child audit model stays visible"
          detail={
            drilldown?.sourceOwnershipLabel
              ? `Primary record: ${drilldown.sourceOwnershipLabel}. This file can belong to that record first and still appear in the broader project hub without duplicating the attachment object.`
              : `Primary record: ${document.sourceType} / ${document.sourceLabel}. This file can belong to that record first and still appear in the broader project hub without duplicating the attachment object.`
          }
          tone={document.projectLevelVisible ? 'info' : 'neutral'}
        />

        <PageInlineState
          title="Visibility posture"
          detail={
            document.visibilityDraft === 'private'
              ? 'This file stays private-first in the current draft model and should not flow into broader owner-share behavior later without explicit role rules.'
              : document.visibilityDraft === 'owner-share'
                ? 'This file is staged for future owner-share handling, but controlled sharing remains blocked until Build has its own backend, storage, and audit enforcement.'
                : 'This file is visible in the workspace model, but source-record ownership still stays authoritative over broader hub access.'
          }
          tone={
            document.visibilityDraft === 'owner-share'
              ? 'warning'
              : document.visibilityDraft === 'workspace'
                ? 'info'
                : 'neutral'
          }
        />

        {drilldown ? (
          <PageInlineState
            title="Project hub posture"
            detail={
              drilldown.projectHubHealth
                ? `${drilldown.projectHubLabel} Current hub health: ${drilldown.projectHubHealth}.`
                : drilldown.projectHubLabel
            }
            tone={
              drilldown.projectHubHealth === 'missing'
                ? 'warning'
                : drilldown.projectHubHealth === 'watch'
                  ? 'info'
                  : 'neutral'
            }
          />
        ) : null}

        <div className="documents-preview-meta">
          <div className="detail-item">
            <span>Uploaded</span>
            <strong>{formatLongDate(document.uploadedOn)}</strong>
          </div>
          <div className="detail-item">
            <span>Uploaded by</span>
            <strong>{document.uploadedBy}</strong>
          </div>
          <div className="detail-item">
            <span>Storage draft</span>
            <strong>{document.storagePathDraft}</strong>
          </div>
          <div className="detail-item">
            <span>File type</span>
            <strong>{document.fileType}</strong>
          </div>
          <div className="detail-item">
            <span>Visibility</span>
            <strong>{document.visibilityDraft}</strong>
          </div>
          <div className="detail-item">
            <span>Project hub posture</span>
            <strong>
              {document.projectLevelVisible ? 'Project hub visible' : 'Source record only'}
            </strong>
          </div>
        </div>

        <div className="documents-linked-list">
          <strong>Linked record context</strong>
          {document.linkedRecords.map((entry) => (
            <div className="documents-linked-row" key={`${document.id}-${entry.id}-${entry.type}`}>
              <div>
                <span className="project-micro-label">{entry.type}</span>
                <strong>{entry.label}</strong>
              </div>
              <span>{entry.note}</span>
            </div>
          ))}
        </div>

        {drilldown ? (
          <div className="documents-linked-list">
            <strong>Next governance moves</strong>
            {drilldown.nextActions.map((entry) => (
              <PageDataRow
                key={entry.id}
                title={
                  <div className="row-title">
                    <strong>{entry.title}</strong>
                    <PageTag tone={getPreviewStatusTone(entry.status)}>{entry.status}</PageTag>
                  </div>
                }
                detail={entry.detail}
              />
            ))}
          </div>
        ) : null}

        {drilldown?.linkedAuditEvents.length ? (
          <div className="documents-linked-list">
            <strong>Linked audit activity</strong>
            {drilldown.linkedAuditEvents.map((entry) => (
              <PageDataRow
                key={entry.id}
                eyebrow={entry.documentName ?? 'Document event'}
                title={
                  <div className="row-title">
                    <strong>{entry.title}</strong>
                    <PageTag tone={getPreviewStatusTone(entry.status)}>{entry.status}</PageTag>
                  </div>
                }
                detail={entry.detail}
                meta={
                  <>
                    <span>{entry.actorName}</span>
                    <span>{formatLongDate(entry.date)}</span>
                  </>
                }
              />
            ))}
          </div>
        ) : null}

        {drilldown?.siblingDocuments.length ? (
          <div className="documents-linked-list">
            <strong>Related source and hub files</strong>
            {drilldown.siblingDocuments.map((entry) =>
              onSelectSibling ? (
                <button
                  className="documents-linked-button"
                  key={entry.id}
                  onClick={() => onSelectSibling(entry.id)}
                  type="button"
                >
                  <div>
                    <span className="project-micro-label">{entry.relationLabel}</span>
                    <strong>{entry.name}</strong>
                  </div>
                  <span>
                    {entry.category} · {entry.readiness} · {formatLongDate(entry.uploadedOn)}
                  </span>
                </button>
              ) : (
                <div className="documents-linked-row" key={entry.id}>
                  <div>
                    <span className="project-micro-label">{entry.relationLabel}</span>
                    <strong>{entry.name}</strong>
                  </div>
                  <span>
                    {entry.category} · {entry.readiness} · {formatLongDate(entry.uploadedOn)}
                  </span>
                </div>
              ),
            )}
          </div>
        ) : null}
      </div>
    </Card>
  )
}
