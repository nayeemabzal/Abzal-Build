import React from 'react'
import type { DocumentRecord } from '../data'
import Badge from './Badge'
import { formatLongDate } from '../utils/format'

export default function DocumentList({ documents }: { documents: DocumentRecord[] }) {
  return (
    <div className="stack">
      {documents.length === 0 ? <div className="empty-state">No documents uploaded yet.</div> : null}
      {documents.map((document) => (
        <div className="list-row" key={document.id}>
          <div className="list-main">
            <div className="row-title">
              <strong>{document.name}</strong>
              <Badge tone="neutral">{document.category}</Badge>
            </div>
            <div className="list-kicker">
              Source: {document.sourceType} / {document.sourceLabel}
            </div>
          </div>
          <div className="list-meta">
            <span>{document.uploadedBy}</span>
            <span>{formatLongDate(document.uploadedOn)}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
