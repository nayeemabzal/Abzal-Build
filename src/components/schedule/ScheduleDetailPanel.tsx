import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { ScheduleWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'
import {
  getProjectDeliveryWatchPath,
  getProjectDetailPath,
  getProjectScopedModulePath,
  getVendorDetailPath,
} from '../../utils/projectDetailRouting'

export default function ScheduleDetailPanel({
  entry,
}: {
  entry: ScheduleWorkspaceItem | null
}) {
  const projectSchedulePath = entry
    ? getProjectScopedModulePath('/schedule', entry.event.projectId)
    : '/schedule'
  const projectPermitPath = entry
    ? getProjectScopedModulePath('/permits', entry.event.projectId)
    : '/permits'
  const projectVendorPath = entry
    ? getProjectScopedModulePath('/vendors', entry.event.projectId)
    : '/vendors'
  const deliveryWatchPath = entry
    ? getProjectDeliveryWatchPath(entry.event.projectId)
    : '/purchase-orders'

  return (
    <Card
      title={entry ? `${entry.event.projectName} schedule event` : 'Schedule Detail'}
      subtitle={
        entry
          ? `${entry.event.title} · ${entry.event.eventType} · ${entry.currentPhase}`
          : 'Select a schedule row to inspect timing posture, linked permits or trade visits, and conflict context.'
      }
    >
      {entry ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(entry.event.projectId, 'Schedule')}>
              Open Project
            </Link>
            {entry.event.eventType === 'Delivery' ? (
              <Link className="button button-secondary" to={deliveryWatchPath}>
                Delivery Watch
              </Link>
            ) : (
              <Link className="button button-secondary" to={projectPermitPath}>
                Review Permits
              </Link>
            )}
            <Link className="button button-secondary" to={projectVendorPath}>
              Review Partners
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={entry.attentionTone}>{entry.event.status}</PageTag>
            <PageTag tone="neutral">{entry.event.eventType}</PageTag>
            {entry.overdue ? <PageTag tone="danger">overdue</PageTag> : null}
            {entry.delayed ? <PageTag tone="danger">delayed</PageTag> : null}
            {entry.needsConfirmation ? <PageTag tone="warning">needs confirmation</PageTag> : null}
            {entry.conflictWatch ? <PageTag tone="warning">conflict watch</PageTag> : null}
          </div>

          <div className="schedule-metric-grid">
            <div>
              <span className="helper-text">Date</span>
              <strong>{formatCompactDate(entry.event.eventDate)}</strong>
            </div>
            <div>
              <span className="helper-text">Window</span>
              <strong>{entry.event.window}</strong>
            </div>
            <div>
              <span className="helper-text">Owner</span>
              <strong>{entry.event.responsible}</strong>
            </div>
            <div>
              <span className="helper-text">Same-day load</span>
              <strong>{entry.overloadedSameDayEvents}</strong>
            </div>
          </div>

          <PageInlineState
            tone={entry.attentionTone}
            title="Coordination posture"
            detail={`${entry.projectStatus} project · ${entry.currentPhase} · ${entry.event.note}`}
          />

          {entry.event.eventType === 'Delivery' ? (
            <PageDataRow
              to={deliveryWatchPath}
              title={<strong>Committed-cost delivery watch</strong>}
              detail="Receipt and vendor review."
              meta={
                <>
                  <span>{formatCompactDate(entry.event.eventDate)}</span>
                  <span>{entry.event.status}</span>
                </>
              }
              side={<PageTag tone={entry.deliveryWatch ? 'warning' : 'info'}>po</PageTag>}
              actions={
                <PageActionBar compact>
                  <Link className="button button-secondary" to={projectSchedulePath}>
                    Project Schedule
                  </Link>
                </PageActionBar>
              }
            />
          ) : null}

          <div className="stack">
            <strong>Permit context</strong>
            {entry.linkedPermits.length ? (
              entry.linkedPermits.map((permit) => (
                <PageDataRow
                  key={permit.id}
                  eyebrow={permit.permitNumber}
                  title={
                    <div className="row-title">
                      <strong>{permit.permitType}</strong>
                      <Badge tone={permit.status === 'Active' ? 'info' : 'warning'}>{permit.status}</Badge>
                    </div>
                  }
                  detail={permit.issuedBy}
                  meta={
                    <>
                      <span>{formatCompactDate(permit.expirationDate)}</span>
                      <span>{permit.inspections.length} inspections</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No direct permit context is linked"
                detail="Permit details surface here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Partner coordination</strong>
            {entry.linkedAssignments.length ? (
              entry.linkedAssignments.map((assignment) => (
                <PageDataRow
                  key={assignment.id}
                  to={getVendorDetailPath(assignment.vendorId, assignment.projectId)}
                  eyebrow={assignment.phase}
                  title={
                    <div className="row-title">
                      <strong>{assignment.vendorName}</strong>
                      <Badge tone={assignment.status === 'onsite' ? 'success' : assignment.status === 'needs-confirmation' ? 'warning' : 'info'}>
                        {assignment.status}
                      </Badge>
                    </div>
                  }
                  detail={assignment.note}
                  meta={
                    <>
                      <span>{assignment.window}</span>
                      <span>{assignment.linkedRecordLabel}</span>
                    </>
                  }
                />
              ))
            ) : entry.linkedVendors.length ? (
              entry.linkedVendors.map((vendor) => (
                <PageDataRow
                  key={vendor.id}
                  to={getVendorDetailPath(vendor.id, entry.event.projectId)}
                  eyebrow={vendor.trade}
                  title={
                    <div className="row-title">
                      <strong>{vendor.company}</strong>
                      <Badge tone={vendor.complianceStatus === 'current' ? 'success' : 'warning'}>
                        {vendor.complianceStatus}
                      </Badge>
                    </div>
                  }
                  detail={vendor.lastActivityDetail}
                  meta={
                    <>
                      <span>{vendor.coordinationOwner}</span>
                      <span>{vendor.paymentWatchStatus}</span>
                    </>
                  }
                />
              ))
            ) : (
              <PageInlineState
                tone="neutral"
                title="No partner row is linked"
                detail="Vendor context appears here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Recent blockers</strong>
            {entry.blockerNotes.length ? (
              entry.blockerNotes.map((note) => (
                <PageDataRow
                  key={note}
                  title={<strong>{note.split(' · ')[0]}</strong>}
                  detail={note.split(' · ').slice(1).join(' · ')}
                />
              ))
            ) : (
              <PageInlineState
                tone="success"
                title="No recent blocker notes"
                detail="No blockers here."
              />
            )}
          </div>
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No schedule row selected"
          detail="Pick event for details."
        />
      )}
    </Card>
  )
}
