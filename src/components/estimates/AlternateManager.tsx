import React from 'react'
import Card from '../Card'
import {
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { BuildEstimateVersionRecord } from '../../lib/data/backendTypes'
import { formatCurrency } from '../../utils/format'

function getAlternateTone(state: BuildEstimateVersionRecord['alternates'][number]['acceptedState']) {
  if (state === 'selected') return 'success' as const
  if (state === 'included') return 'info' as const
  return 'warning' as const
}

export default function AlternateManager({
  version,
  customerView = false,
}: {
  version: BuildEstimateVersionRecord
  customerView?: boolean
}) {
  const alternates = customerView
    ? version.alternates.filter((alternate) => alternate.customerVisible)
    : version.alternates

  return (
    <Card
      title="Alternates"
      subtitle="Upgrade paths, add-ons, and scope variants stay separate from base scope while still rolling into proposal or internal budget posture."
    >
      <div className="stack">
        {!alternates.length ? (
          <PageInlineState
            tone="neutral"
            title="No alternates are staged"
            detail="Alternates can stay empty until the estimate needs option packages, upgrade paths, or owner-choice branches."
          />
        ) : (
          alternates.map((alternate) => (
            <PageDataRow
              key={alternate.id}
              title={<strong>{alternate.label}</strong>}
              detail={alternate.description}
              meta={<span>{alternate.acceptedState}</span>}
              side={<PageTag tone={getAlternateTone(alternate.acceptedState)}>{formatCurrency(alternate.amount)}</PageTag>}
            />
          ))
        )}
      </div>
    </Card>
  )
}
