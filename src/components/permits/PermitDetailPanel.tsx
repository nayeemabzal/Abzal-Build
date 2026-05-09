import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { PermitWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatLongDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

export default function PermitDetailPanel({
  entry,
}: {
  entry: PermitWorkspaceItem | null
}) {
  return (
    <Card
      title={entry ? `${entry.permit.projectName} permit` : 'Permit Detail'}
      subtitle={
        entry
          ? `${entry.clientName} · ${entry.permit.permitType} · ${entry.permit.issuedBy}`
          : 'Select a permit row to inspect inspection history, correction posture, linked files, and closeout readiness.'
      }
    >
      {entry ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(entry.permit.projectId, 'Permits')}>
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
            <PageTag tone={entry.attentionTone}>{entry.permit.status}</PageTag>
            {entry.expiringSoon ? <PageTag tone="warning">expiring soon</PageTag> : null}
            {entry.finalApprovalPending ? <PageTag tone="info">final approval</PageTag> : null}
            {entry.documentWatch ? <PageTag tone="warning">document watch</PageTag> : null}
            {entry.closeoutLinked ? <PageTag tone="success">closeout linked</PageTag> : null}
          </div>

          <div className="permits-metric-grid">
            <div>
              <span className="helper-text">Permit #</span>
              <strong>{entry.permit.permitNumber}</strong>
            </div>
            <div>
              <span className="helper-text">Expires</span>
              <strong>{formatCompactDate(entry.permit.expirationDate)}</strong>
            </div>
            <div>
              <span className="helper-text">Scheduled</span>
              <strong>{entry.scheduledInspectionCount}</strong>
            </div>
            <div>
              <span className="helper-text">Corrections</span>
              <strong>{entry.correctionCount}</strong>
            </div>
          </div>

          <PageInlineState
            tone={entry.attentionTone}
            title="Permit posture"
            detail={`${entry.currentPhase} phase · submitted ${formatLongDate(entry.permit.submissionDate)} · ${
              entry.permit.approvalDate
                ? `approved ${formatLongDate(entry.permit.approvalDate)}`
                : 'approval still pending'
            }.`}
          />

          <div className="stack">
            <strong>Inspection history</strong>
            {entry.inspections.length ? (
              entry.inspections.map((inspection) => (
                <PageDataRow
                  key={inspection.id}
                  eyebrow={inspection.permitType}
                  title={
                    <div className="row-title">
                      <strong>{inspection.inspectionType}</strong>
                      <Badge tone={inspection.attentionTone}>{inspection.result}</Badge>
                      {inspection.correctionCount ? (
                        <PageTag tone="danger">{inspection.correctionCount} corrections</PageTag>
                      ) : null}
                    </div>
                  }
                  detail={inspection.inspectorNotes}
                  meta={
                    <>
                      <span>{formatCompactDate(inspection.scheduledDate)}</span>
                      <span>{inspection.documentCount} linked docs</span>
                      <span>
                        {inspection.reinspectionDate
                          ? `Reinspect ${formatCompactDate(inspection.reinspectionDate)}`
                          : 'No reinspection date'}
                      </span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No inspections linked"
                detail="Inspections surface here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Linked permit docs</strong>
            {entry.linkedDocuments.length ? (
              entry.linkedDocuments.map((document) => (
                <PageDataRow
                  key={document.id}
                  eyebrow={document.bucketKey}
                  title={
                    <div className="row-title">
                      <strong>{document.name}</strong>
                      <PageTag tone={document.readiness === 'ready' ? 'success' : 'warning'}>
                        {document.readiness}
                      </PageTag>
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
                tone={entry.documentWatch ? 'warning' : 'neutral'}
                title={entry.documentWatch ? 'Permit docs still need attention' : 'No linked permit docs'}
                detail={
                  entry.documentWatch
                    ? 'The current permit rows imply uploads or correction support, but matching metadata has not been staged in the document hub yet.'
                    : 'Linked permit and inspection files will appear here once they are staged locally.'
                }
              />
            )}
          </div>

          <div className="permits-detail-stack">
            <div className="permits-side-note">
              <strong>Correction watch</strong>
              <p>
                {entry.correctionCount > 0
                  ? `${entry.correctionCount} correction item${
                      entry.correctionCount === 1 ? '' : 's'
                    } still need closure.`
                  : 'No correction items are currently staged on this permit.'}
              </p>
            </div>
            <div className="permits-side-note">
              <strong>Closeout linkage</strong>
              <p>
                {entry.closeoutLinked
                  ? 'This permit already overlaps a closeout-stage project and should remain visible in turnover readiness.'
                  : 'This permit is still active in production and not yet carrying closeout linkage.'}
              </p>
            </div>
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No permit selected"
          detail="Pick permit for details."
        />
      )}
    </Card>
  )
}
