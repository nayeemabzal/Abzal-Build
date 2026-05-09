import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { BuildBillingSnapshot } from '../../lib/data/backendTypes'
import {
  getBuildPlan,
  getBuildPlanActionLabel,
  getBuildPlanStatusNote,
} from '../../config/buildPlans'
import { formatLongDate } from '../../utils/format'

function getBillingTone(snapshot: BuildBillingSnapshot) {
  if (snapshot.status === 'past-due') {
    return 'warning' as const
  }

  if (snapshot.contactModel === 'managed') {
    return 'info' as const
  }

  return 'success' as const
}

export default function BillingTrustCard({
  snapshot,
  compact = false,
}: {
  snapshot: BuildBillingSnapshot
  compact?: boolean
}) {
  const plan = getBuildPlan(snapshot.activePlanId)

  return (
    <Card
      title="Plan And Billing Trust"
      subtitle="Centralized Build plan posture so Starter, Pro, and Enterprise stay self-serve while Custom remains managed."
    >
      <div className="stack">
        <div className="row-title">
          <strong>{plan.label}</strong>
          <PageTag tone={getBillingTone(snapshot)}>{snapshot.status}</PageTag>
          <PageTag tone={snapshot.contactModel === 'managed' ? 'info' : 'success'}>
            {snapshot.contactModel}
          </PageTag>
        </div>

        <PageInlineState
          tone={getBillingTone(snapshot)}
          title={`${plan.label} follows the current Build billing model`}
          detail={getBuildPlanStatusNote(snapshot)}
        />

        <PageDataRow
          eyebrow="Seats"
          title={<strong>{`${snapshot.billableSeatCount} / ${snapshot.seatAllowance}`}</strong>}
          detail={plan.seatLabel}
          side={<PageTag tone="neutral">{snapshot.interval}</PageTag>}
        />

        <PageDataRow
          eyebrow="Storage"
          title={
            <strong>{`${snapshot.storageUsedGb} GB / ${snapshot.storageAllowanceGb} GB`}</strong>
          }
          detail={plan.storageLabel}
          side={
            snapshot.storageUsedGb >= snapshot.storageAllowanceGb * 0.8 ? (
              <PageTag tone="warning">watch</PageTag>
            ) : (
              <PageTag tone="success">healthy</PageTag>
            )
          }
        />

        <PageDataRow
          eyebrow="Billing"
          title={
            <strong>
              {snapshot.nextInvoiceDate
                ? `Next invoice ${formatLongDate(snapshot.nextInvoiceDate)}`
                : 'No invoice date staged'}
            </strong>
          }
          detail={snapshot.note}
        />

        <PageActionBar compact={compact}>
          <Link className="button" to="/pricing">
            Compare Plans
          </Link>
          <Link className="button button-secondary" to={`/get-started?plan=${snapshot.activePlanId}`}>
            {getBuildPlanActionLabel(snapshot.activePlanId, snapshot.activePlanId)}
          </Link>
        </PageActionBar>
      </div>
    </Card>
  )
}
