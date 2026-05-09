import React from 'react'
import Card from '../Card'
import {
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { BuildEstimateVersionRecord } from '../../lib/data/backendTypes'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'
import { formatCurrency, formatPercent } from '../../utils/format'

export default function MarkupEditor({
  item,
  activeVersion,
}: {
  item: EstimateWorkspaceItem
  activeVersion: BuildEstimateVersionRecord
}) {
  const markupCarry = activeVersion.totalsSnapshot.sellTotal - activeVersion.totalsSnapshot.internalCostTotal
  const lineSamples = activeVersion.scopeGroups
    .flatMap((group) => group.lineItems)
    .filter((line) => line.markupValue > 0)
    .slice(0, 4)

  return (
    <Card
      title="Markup And Sell Strategy"
      subtitle="Internal cost stays protected while sell value and trade/package carry stay explicit in the estimate model."
    >
      <div className="stack">
        <PageInlineState
          tone={markupCarry > 0 ? 'success' : 'warning'}
          title={
            item.markupProfile
              ? `${item.markupProfile.name} is active in this version`
              : 'No shared markup profile is currently staged'
          }
          detail={
            item.markupProfile
              ? `${item.markupProfile.markupType} ${item.markupProfile.markupValue}${item.markupProfile.markupType === 'percentage' ? '%' : ''} is currently supporting Build-side sell logic for this scope.`
              : 'Line-item markup is still supported, but a reusable company profile has not been selected on the visible lines.'
          }
        />

        <div className="mini-stat-grid">
          <div className="phase-mini-stat">
            <span>Markup carry</span>
            <strong>{formatCurrency(markupCarry)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Gross margin</span>
            <strong>{formatPercent(activeVersion.totalsSnapshot.grossMargin)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Detailed lines</span>
            <strong>
              {activeVersion.scopeGroups.reduce((total, group) => total + group.lineItems.length, 0)}
            </strong>
          </div>
          <div className="phase-mini-stat">
            <span>Quote-linked lines</span>
            <strong>
              {
                activeVersion.scopeGroups.reduce(
                  (total, group) =>
                    total + group.lineItems.filter((line) => Boolean(line.vendorQuoteId)).length,
                  0,
                )
              }
            </strong>
          </div>
        </div>

        {lineSamples.length ? (
          lineSamples.map((line) => (
            <PageDataRow
              key={line.id}
              title={<strong>{line.name}</strong>}
              detail={`${line.markupType} ${line.markupValue}${line.markupType === 'percentage' ? '%' : ''}`}
              meta={
                <>
                  <span>Internal {formatCurrency(line.internalTotal)}</span>
                  <span>Sell {formatCurrency(line.sellValue)}</span>
                </>
              }
              side={<PageTag tone="info">{formatCurrency(line.sellValue - line.internalTotal)}</PageTag>}
            />
          ))
        ) : (
          <PageInlineState
            tone="neutral"
            title="No explicit markup lines are visible"
            detail="This version is not currently surfacing detailed markup carry on visible line items."
          />
        )}
      </div>
    </Card>
  )
}
