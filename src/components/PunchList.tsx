import React from 'react'
import type { PunchItem } from '../data'
import Badge from './Badge'
import { formatLongDate } from '../utils/format'

export default function PunchList({ items }: { items: PunchItem[] }) {
  return (
    <div className="stack">
      {items.length === 0 ? <div className="empty-state">No punch items.</div> : null}
      {items.map((item) => (
        <div className="list-row list-row-block" key={item.id}>
          <div className="list-main">
            <div className="row-title">
              <strong>{item.title}</strong>
              <Badge tone={item.status === 'Open' ? 'warning' : item.status === 'Closed' ? 'success' : 'info'}>
                {item.status}
              </Badge>
            </div>
            <div className="list-kicker">
              {item.area} / {item.responsibleTrade}
            </div>
            <p className="helper-text">{item.notes}</p>
          </div>
          <div className="list-meta">
            <span>{item.priority} priority</span>
            <span>{formatLongDate(item.dueDate)}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
