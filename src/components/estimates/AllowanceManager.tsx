import React from 'react'
import Card from '../Card'
import {
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { BuildEstimateVersionRecord } from '../../lib/data/backendTypes'
import { formatCurrency } from '../../utils/format'

export default function AllowanceManager({
  version,
  customerView = false,
}: {
  version: BuildEstimateVersionRecord
  customerView?: boolean
}) {
  const allowances = customerView
    ? version.allowances.filter((allowance) => allowance.customerVisible)
    : version.allowances

  return (
    <Card
      title="Allowances"
      subtitle="Placeholder values for finishes, owner selections, fixtures, and uncertain scope still live as first-class estimate records."
    >
      <div className="stack">
        {!allowances.length ? (
          <PageInlineState
            tone="neutral"
            title="No allowances in this version"
            detail="Allowance placeholders are not required in every Build estimate, but the structure is here when owner-selection or uncertain-finish pricing needs it."
          />
        ) : (
          allowances.map((allowance) => (
            <PageDataRow
              key={allowance.id}
              title={<strong>{allowance.label}</strong>}
              detail={allowance.description}
              meta={<span>{customerView ? 'proposal visible' : 'internal and proposal support'}</span>}
              side={<PageTag tone="warning">{formatCurrency(allowance.amount)}</PageTag>}
            />
          ))
        )}
      </div>
    </Card>
  )
}
