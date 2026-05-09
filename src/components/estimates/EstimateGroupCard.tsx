import React from 'react'
import Badge from '../Badge'
import Card from '../Card'
import { PageTag } from '../page/PageKit'
import type {
  BuildEstimateScopeGroupRecord,
  BuildVendorQuoteRecord,
} from '../../lib/data/backendTypes'
import { formatCurrency } from '../../utils/format'
import EstimateLineItemTable from './EstimateLineItemTable'

function getGroupingLabel(groupingMode: BuildEstimateScopeGroupRecord['groupingMode']) {
  if (groupingMode === 'budget-bucket') return 'budget bucket'
  return groupingMode
}

export default function EstimateGroupCard({
  group,
  vendorQuotes,
  customerView = false,
}: {
  group: BuildEstimateScopeGroupRecord
  vendorQuotes: BuildVendorQuoteRecord[]
  customerView?: boolean
}) {
  const visibleLines = customerView
    ? group.lineItems.filter((line) => line.customerVisible)
    : group.lineItems
  const internalCostTotal = visibleLines.reduce((total, line) => total + line.internalTotal, 0)
  const sellTotal = visibleLines.reduce((total, line) => total + line.sellValue, 0)
  const quoteRefs = Array.from(
    new Set(
      visibleLines
        .map((line) => vendorQuotes.find((quote) => quote.id === line.vendorQuoteId)?.quoteNumber)
        .filter((value): value is string => Boolean(value)),
    ),
  )

  return (
    <Card
      title={group.name}
      subtitle={`${group.category} group · ${getGroupingLabel(group.groupingMode)} structure · ${group.rollupBehavior}`}
    >
      <div className="stack">
        <div className="row-title">
          <div className="row-title-wrap">
            <Badge tone={group.customerVisible ? 'success' : 'neutral'}>
              {group.customerVisible ? 'customer visible' : 'internal only'}
            </Badge>
            <PageTag tone={group.rollupBehavior === 'line-detail' ? 'info' : 'warning'}>
              {group.rollupBehavior}
            </PageTag>
          </div>
          <span>{visibleLines.length} lines</span>
        </div>

        <div className="mini-stat-grid">
          {!customerView ? (
            <div className="phase-mini-stat">
              <span>Internal</span>
              <strong>{formatCurrency(internalCostTotal)}</strong>
            </div>
          ) : null}
          <div className="phase-mini-stat">
            <span>Sell</span>
            <strong>{formatCurrency(sellTotal)}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Optional</span>
            <strong>{visibleLines.filter((line) => line.optionalFlag).length}</strong>
          </div>
          <div className="phase-mini-stat">
            <span>Alternates</span>
            <strong>{visibleLines.filter((line) => line.alternateFlag).length}</strong>
          </div>
        </div>

        {quoteRefs.length ? (
          <div className="row-title">
            <strong>Linked quote support</strong>
            <div className="row-title-wrap">
              {quoteRefs.map((quoteRef) => (
                <Badge key={quoteRef} tone="info">
                  {quoteRef}
                </Badge>
              ))}
            </div>
          </div>
        ) : null}

        <EstimateLineItemTable lines={group.lineItems} customerView={customerView} />
      </div>
    </Card>
  )
}
