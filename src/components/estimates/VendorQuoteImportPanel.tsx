import React from 'react'
import Badge from '../Badge'
import Card from '../Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
} from '../page/PageKit'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency } from '../../utils/format'

export default function VendorQuoteImportPanel({
  item,
}: {
  item: EstimateWorkspaceItem
}) {
  return (
    <Card
      title="Vendor Quote Support"
      subtitle="Quotes stay in planning and estimating first. They do not auto-post into expenses."
    >
      <div className="stack">
        <PageInlineState
          tone={item.linkedVendorQuotes.length ? 'success' : 'info'}
          title={
            item.linkedVendorQuotes.length
              ? `${item.linkedVendorQuotes.length} linked quote packet${item.linkedVendorQuotes.length === 1 ? '' : 's'}`
              : 'No supplier quote is linked yet'
          }
          detail={
            item.linkedVendorQuotes.length
              ? 'These supplier references are supporting planning, group rollups, and vendor-backed pricing before the project becomes actual spend.'
              : 'Use quote import when cabinet, flooring, appliance, glazing, lumber, or package pricing needs to shape the estimate before job-cost execution starts.'
          }
        />

        {item.linkedVendorQuotes.length ? (
          item.linkedVendorQuotes.map((quote) => (
            <PageDataRow
              key={quote.id}
              title={
                <div className="row-title">
                  <strong>{quote.vendorName}</strong>
                  <Badge tone="info">{quote.documentType}</Badge>
                </div>
              }
              detail={`${quote.quoteNumber} · ${quote.notes}`}
              meta={
                <>
                  <span>{formatCompactDate(quote.quoteDate)}</span>
                  <span>{quote.lineItemCount} lines</span>
                  <span>{quote.expirationDate ? `Expires ${formatCompactDate(quote.expirationDate)}` : 'No expiry staged'}</span>
                </>
              }
              side={<strong>{formatCurrency(quote.total)}</strong>}
            />
          ))
        ) : null}

        <PageActionBar compact>
          <button className="button button-secondary" type="button">
            Import Vendor Quote
          </button>
        </PageActionBar>
      </div>
    </Card>
  )
}
