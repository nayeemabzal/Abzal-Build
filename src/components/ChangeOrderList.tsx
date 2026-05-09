import React from 'react'
import type { ChangeOrder } from '../data'
import Badge from './Badge'
import { formatCurrency } from '../utils/format'

export default function ChangeOrderList({ changeOrders }: { changeOrders: ChangeOrder[] }) {
  return (
    <div className="stack">
      {changeOrders.length === 0 ? <div className="empty-state">No change orders.</div> : null}
      {changeOrders.map((changeOrder) => (
        <div className="list-row list-row-block" key={changeOrder.id}>
          <div className="list-main">
            <div className="row-title">
              <strong>{changeOrder.title}</strong>
              <Badge tone={changeOrder.approvalStatus === 'Approved' ? 'success' : 'warning'}>
                {changeOrder.approvalStatus}
              </Badge>
            </div>
            <div className="list-kicker">
              Requested by {changeOrder.requestedBy} / Scope ref: {changeOrder.originalScopeReference}
            </div>
            <p className="helper-text">{changeOrder.description}</p>
          </div>
          <div className="list-meta list-meta-wide">
            <span>{formatCurrency(changeOrder.addedCost - changeOrder.creditAmount)}</span>
            <span>{changeOrder.timeExtensionDays} day impact</span>
            <span>{changeOrder.invoiceImpact}</span>
          </div>
        </div>
      ))}
    </div>
  )
}
