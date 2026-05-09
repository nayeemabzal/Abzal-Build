import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../Badge'
import Card from '../Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import { formatCurrency } from '../../utils/format'
import type { EstimateVarianceView } from '../../utils/estimateVariance'

interface EstimateVarianceCardProps {
  variance: EstimateVarianceView | null
  title: string
  subtitle: string
  estimateTo?: string
  financeTo?: string
  emptyTitle: string
  emptyDetail: string
  compact?: boolean
  loading?: boolean
}

function formatDelta(value: number) {
  const formatted = formatCurrency(Math.abs(value))

  if (value > 0) {
    return `+${formatted}`
  }

  if (value < 0) {
    return `-${formatted}`
  }

  return formatted
}

export default function EstimateVarianceCard({
  variance,
  title,
  subtitle,
  estimateTo,
  financeTo,
  emptyTitle,
  emptyDetail,
  compact = false,
  loading = false,
}: EstimateVarianceCardProps) {
  return (
    <Card title={title} subtitle={subtitle}>
      {estimateTo || financeTo ? (
        <PageActionBar compact>
          {estimateTo ? (
            <Link className="button button-secondary" to={estimateTo}>
              Open Estimate
            </Link>
          ) : null}
          {financeTo ? (
            <Link className="button button-secondary" to={financeTo}>
              Open Budget Lane
            </Link>
          ) : null}
        </PageActionBar>
      ) : null}

      {loading ? (
        <PageInlineState
          tone="info"
          title="Loading estimate baseline"
          detail="The project-linked estimate workspace is still preparing the current baseline comparison."
        />
      ) : null}

      {!loading && !variance ? (
        <PageInlineState tone="neutral" title={emptyTitle} detail={emptyDetail} />
      ) : null}

      {!loading && variance ? (
        <div className="stack">
          <div className="mini-stat-grid">
            <div className="phase-mini-stat">
              <span>Baseline version</span>
              <strong>{variance.versionLabel}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Estimate internal</span>
              <strong>{formatCurrency(variance.estimatedInternalCost)}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Actual cost</span>
              <strong>{formatCurrency(variance.currentActualCost)}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Committed cost</span>
              <strong>{formatCurrency(variance.currentCommittedCost)}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>Variance to current</span>
              <strong>{formatDelta(variance.varianceToCurrent)}</strong>
            </div>
            <div className="phase-mini-stat">
              <span>{variance.planningLabel}</span>
              <strong>{formatDelta(variance.planningVariance)}</strong>
            </div>
          </div>

          <PageDataRow
            title={
              <div className="row-title">
                <strong>{variance.estimateTitle}</strong>
                <Badge tone={variance.summaryTone}>{variance.statusLabel}</Badge>
                <PageTag tone={variance.internalBudgetMode ? 'info' : 'success'}>
                  {variance.internalBudgetMode ? 'internal budget' : 'proposal baseline'}
                </PageTag>
              </div>
            }
            detail={
              variance.internalBudgetMode
                ? 'Internal estimate cost stays separate from later spend and outcome tracking.'
                : 'Sell price remains proposal-facing while internal cost stays protected as the live job-cost baseline.'
            }
            meta={
              <>
                <span>{variance.watchBucketCount} watch bucket{variance.watchBucketCount === 1 ? '' : 's'}</span>
                <span>{variance.overBucketCount} over bucket{variance.overBucketCount === 1 ? '' : 's'}</span>
                <span>{formatCurrency(variance.estimatedSellTotal)} sell value</span>
              </>
            }
            side={<PageTag tone={variance.summaryTone}>{variance.comparisonLabel}</PageTag>}
          />

          <PageDataRow
            title={<strong>{variance.planningLabel}</strong>}
            detail={`Estimate carryover ${formatCurrency(variance.estimatePlanningValue)} against current project-side target ${formatCurrency(variance.planningBaselineValue)}.`}
            side={<PageTag tone={variance.planningTone}>{formatDelta(variance.planningVariance)}</PageTag>}
          />

          <div className="stack">
            {variance.bucketRows.slice(0, compact ? 4 : variance.bucketRows.length).map((row) => (
              <PageDataRow
                key={row.id}
                title={
                  <div className="row-title">
                    <strong>{row.label}</strong>
                    <Badge tone={row.tone}>{row.status}</Badge>
                  </div>
                }
                detail={`${formatCurrency(row.estimated)} estimate · ${formatCurrency(row.actual)} actual · ${formatCurrency(row.committed)} committed`}
                side={<PageTag tone={row.tone}>{formatDelta(row.varianceToCurrent)}</PageTag>}
              />
            ))}
          </div>
        </div>
      ) : null}
    </Card>
  )
}
