import React from 'react'
import Card from '../Card'
import { PageActionBar, PageInlineState } from '../page/PageKit'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'

export default function InternalEstimatePdfRenderer({
  item,
}: {
  item: EstimateWorkspaceItem
}) {
  return (
    <Card
      title="Internal Estimate PDF"
      subtitle="Internal estimate output keeps labor, material, subcontractor, equipment, allowances, and group-level cost detail intact."
    >
      <div className="stack">
        <PageInlineState
          tone="warning"
          title="Internal cost detail stays in the internal renderer"
          detail={`Build keeps ${item.totalLineItems} line items, ${item.groupRollups.length} scope groups, and cost-bucket detail available in the internal report path without exposing markup math in the customer proposal by default.`}
        />
        <PageActionBar compact>
          <button className="button button-secondary" type="button">
            Preview Internal PDF
          </button>
        </PageActionBar>
      </div>
    </Card>
  )
}
