import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { DailyLogWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatLongDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

function getAttentionLabel(entry: DailyLogWorkspaceItem) {
  if (entry.blockerActive) return 'blocker watch'
  if (entry.inspectionTouch) return 'inspection touch'
  if (entry.ownerFollowUp) return 'owner follow-up'
  if (entry.deliveryActive) return 'delivery note'
  return 'field record'
}

export default function DailyLogDetailPanel({
  entry,
}: {
  entry: DailyLogWorkspaceItem | null
}) {
  return (
    <Card
      title={entry ? `${entry.log.projectName} journal` : 'Daily Log Detail'}
      subtitle={
        entry
          ? `${formatLongDate(entry.log.date)} · ${entry.log.weather} · ${entry.log.crewOnSite}`
          : 'Select a field record to inspect linked project context, deliveries, inspection notes, and photo/doc posture.'
      }
    >
      {entry ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(entry.log.projectId, 'Logs')}>
              Open Project
            </Link>
            <Link className="button button-secondary" to="/documents">
              Review Docs
            </Link>
            <Link className="button button-secondary" to="/schedule">
              Review Schedule
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={entry.attentionTone}>{getAttentionLabel(entry)}</PageTag>
            <PageTag tone={entry.photoReady ? 'info' : 'neutral'}>
              {entry.photoReady ? `${entry.log.photos} photo${entry.log.photos === 1 ? '' : 's'}` : 'no photos'}
            </PageTag>
            {entry.safetyWatch ? <PageTag tone="warning">safety note</PageTag> : null}
            {entry.ownerFollowUp ? <PageTag tone="warning">owner touch</PageTag> : null}
          </div>

          <div className="logs-metric-grid">
            <div>
              <span className="helper-text">Crew count</span>
              <strong>{entry.crewCount}</strong>
            </div>
            <div>
              <span className="helper-text">Hours worked</span>
              <strong>{entry.log.hoursWorked}</strong>
            </div>
            <div>
              <span className="helper-text">Linked phase</span>
              <strong>{entry.log.linkedPhase}</strong>
            </div>
            <div>
              <span className="helper-text">Client</span>
              <strong>{entry.clientName}</strong>
            </div>
          </div>

          <PageInlineState
            tone={entry.attentionTone}
            title="Work completed"
            detail={entry.log.workCompleted}
          />

          <div className="logs-detail-stack">
            <div className="logs-side-note">
              <strong>Blockers</strong>
              <p>{entry.log.blockers}</p>
            </div>
            <div className="logs-side-note">
              <strong>Deliveries</strong>
              <p>{entry.log.deliveries}</p>
            </div>
            <div className="logs-side-note">
              <strong>Inspection activity</strong>
              <p>{entry.log.inspectionActivity}</p>
            </div>
            <div className="logs-side-note">
              <strong>Client conversations</strong>
              <p>{entry.log.clientConversations}</p>
            </div>
            <div className="logs-side-note">
              <strong>Safety note</strong>
              <p>{entry.log.safetyNote}</p>
            </div>
          </div>

          <div className="stack">
            <strong>Linked records</strong>
            {entry.linkedRecords.length ? (
              entry.linkedRecords.map((record) => (
                <PageDataRow
                  key={`${record.linkedRecordType}-${record.id}`}
                  eyebrow={record.linkedRecordType}
                  title={
                    <div className="row-title">
                      <strong>{record.label}</strong>
                      <Badge tone="info">{record.linkedRecordType}</Badge>
                    </div>
                  }
                  detail={record.detail}
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No linked records were inferred"
                detail="Context surfaces here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Photo / doc linkage</strong>
            {entry.linkedDocuments.length ? (
              entry.linkedDocuments.map((document) => (
                <PageDataRow
                  key={document.id}
                  eyebrow={document.bucketKey}
                  title={
                    <div className="row-title">
                      <strong>{document.name}</strong>
                      <PageTag tone={document.isPhoto ? 'info' : 'neutral'}>
                        {document.isPhoto ? 'photo' : document.fileType}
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
                tone={entry.photoReady ? 'warning' : 'neutral'}
                title={entry.photoReady ? 'Photos are counted but not yet linked as documents' : 'No linked field photos or docs'}
                detail={
                  entry.photoReady
                    ? 'The log shows field-photo count, but there is not yet a matching document metadata row for this record.'
                    : 'Document metadata linked to daily logs will appear here once staged in the local document hub.'
                }
              />
            )}
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No field record selected"
          detail="Pick log for details."
        />
      )}
    </Card>
  )
}
