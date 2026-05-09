import React from 'react'
import Card from '../Card'
import { PageActionBar, PageInlineState } from '../page/PageKit'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'

export default function CustomerProposalPdfRenderer({
  item,
}: {
  item: EstimateWorkspaceItem
}) {
  return (
    <Card
      title="Proposal PDF"
      subtitle="Customer-facing output stays cleaner than the internal estimate and hides internal cost by default."
    >
      <div className="stack">
        <PageInlineState
          tone={item.internalBudgetMode ? 'info' : 'success'}
          title={
            item.internalBudgetMode
              ? 'Proposal export is optional here'
              : 'Proposal export is ready for Build-style customer review'
          }
          detail={
            item.internalBudgetMode
              ? 'This estimate is currently staged for internal budget output, but the shared architecture still allows customer-facing proposal rendering later if the workflow changes.'
              : 'The proposal renderer should carry company branding, grouped scope summaries, allowances, alternates, exclusions, assumptions, and the final sell total.'
          }
        />
        <PageActionBar compact>
          <button className="button button-secondary" type="button">
            Preview Proposal PDF
          </button>
        </PageActionBar>
      </div>
    </Card>
  )
}
