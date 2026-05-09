import React from 'react'
import type { PermitRecord } from '../data'
import Badge from './Badge'
import { formatLongDate } from '../utils/format'

export default function PermitList({ permits }: { permits: PermitRecord[] }) {
  return (
    <div className="stack">
      {permits.length === 0 ? <div className="empty-state">No permits recorded.</div> : null}
      {permits.map((permit) => (
        <div key={permit.id} className="card nested-card">
          <div className="card-content stack">
            <div className="row-title">
              <strong>{permit.permitType}</strong>
              <Badge tone={permit.status === 'Active' ? 'success' : 'warning'}>
                {permit.status}
              </Badge>
            </div>
            <div className="detail-grid">
              <div className="detail-item">
                <span>Permit #</span>
                <strong>{permit.permitNumber}</strong>
              </div>
              <div className="detail-item">
                <span>Issued by</span>
                <strong>{permit.issuedBy}</strong>
              </div>
              <div className="detail-item">
                <span>Submission</span>
                <strong>{formatLongDate(permit.submissionDate)}</strong>
              </div>
              <div className="detail-item">
                <span>Expiration</span>
                <strong>{formatLongDate(permit.expirationDate)}</strong>
              </div>
            </div>
            {permit.inspections.map((inspection) => (
              <details key={inspection.id} className="details-toggle" open={inspection.result === 'Scheduled'}>
                <summary>
                  {inspection.inspectionType} / {formatLongDate(inspection.scheduledDate)} / {inspection.result}
                </summary>
                <div className="details-body stack">
                  <p>{inspection.inspectorNotes}</p>
                  {inspection.corrections.length ? (
                    <ul className="plain-list">
                      {inspection.corrections.map((correction) => (
                        <li key={correction}>{correction}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className="helper-text">No correction items logged.</p>
                  )}
                  <p className="helper-text">
                    Linked uploads: {inspection.linkedUploads.join(', ')}
                  </p>
                </div>
              </details>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}
