import React from 'react'
import Card from '../Card'
import {
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { BuildEstimateVersionRecord } from '../../lib/data/backendTypes'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'

export default function CustomerVisibilityControls({
  item,
  activeVersion,
}: {
  item: EstimateWorkspaceItem
  activeVersion: BuildEstimateVersionRecord
}) {
  const visibleGroupCount = activeVersion.scopeGroups.filter((group) => group.customerVisible).length
  const visibleLineCount = activeVersion.scopeGroups.reduce(
    (total, group) => total + group.lineItems.filter((line) => line.customerVisible).length,
    0,
  )

  return (
    <Card
      title="Customer Visibility"
      subtitle="Internal cost and markup stay protected by default while Build still lets the same estimate feed a cleaner proposal view."
    >
      <div className="stack">
        <PageInlineState
          tone={item.internalBudgetMode ? 'info' : 'success'}
          title={
            item.internalBudgetMode
              ? 'Internal budget output is active'
              : 'Customer proposal output is active'
          }
          detail={
            item.internalBudgetMode
              ? 'This estimate is staged for internal owner/investor review, so proposal output stays optional and internal cost visibility remains primary.'
              : 'Customer-facing output can roll groups up, suppress internal-only lines, and keep markup math hidden by default.'
          }
        />

        <PageDataRow
          title={<strong>Visible group coverage</strong>}
          detail={`${visibleGroupCount} scope group${visibleGroupCount === 1 ? '' : 's'} are currently staged for customer-facing or owner-facing review.`}
          side={<PageTag tone="info">{visibleGroupCount}</PageTag>}
        />
        <PageDataRow
          title={<strong>Visible line coverage</strong>}
          detail={`${visibleLineCount} line item${visibleLineCount === 1 ? '' : 's'} currently remain visible outside the internal estimating view.`}
          side={<PageTag tone="info">{visibleLineCount}</PageTag>}
        />
        <PageDataRow
          title={<strong>Markup protection</strong>}
          detail="Internal cost totals and markup math remain protected unless future company defaults explicitly expose them."
          side={<PageTag tone="success">protected</PageTag>}
        />
      </div>
    </Card>
  )
}
