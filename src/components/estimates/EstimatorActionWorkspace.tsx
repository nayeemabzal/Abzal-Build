import React from 'react'
import Card from '../Card'
import {
  PageInlineState,
  PageStateGrid,
} from '../page/PageKit'
import type { EstimateWorkspaceItem, EstimateWorkspaceView } from '../../lib/services/contracts'
import { formatCurrency } from '../../utils/format'

export type EstimatorActionId =
  | 'quick-budget'
  | 'detailed-estimate'
  | 'import-quote'
  | 'generate-proposal'
  | 'duplicate-version'

function getSelectedTitle(item: EstimateWorkspaceItem | null) {
  return item?.estimate.title ?? 'the selected estimate'
}

export default function EstimatorActionWorkspace({
  actionId,
  view,
  selectedItem,
}: {
  actionId: EstimatorActionId
  view: EstimateWorkspaceView
  selectedItem: EstimateWorkspaceItem | null
}) {
  if (actionId === 'quick-budget') {
    return (
      <PageStateGrid>
        <Card title="Quick Budget Mode" subtitle="Quick budget mode.">
          <PageInlineState
            tone="info"
            title="Quick estimate support stays alive"
            detail={`${view.summary.quickCount} quick estimate row${view.summary.quickCount === 1 ? '' : 's'} are already proving the shared architecture can support lighter pricing alongside the deeper Build estimator.`}
          />
        </Card>
        <Card title="Build Use Cases" subtitle="Smaller jobs and quick pricing.">
          <ul className="page-state-list">
            <li>Fast budget or proposal for smaller scopes</li>
            <li>Budget-bucket structure instead of full trade sequencing</li>
            <li>Easy promotion into a detailed estimate when scope grows</li>
          </ul>
        </Card>
      </PageStateGrid>
    )
  }

  if (actionId === 'detailed-estimate') {
    return (
      <PageStateGrid>
        <Card title="Detailed Estimate Workspace" subtitle="Embedded estimator capability.">
          <PageInlineState
            tone="success"
            title="Detailed mode is active"
            detail={`${view.summary.detailedCount} detailed estimate row${view.summary.detailedCount === 1 ? '' : 's'} are currently staged with grouped scope, internal cost, sell totals, and version posture.`}
          />
        </Card>
        <Card title="Grouping Paths" subtitle="Trade-neutral estimating.">
          <ul className="page-state-list">
            <li>Phase-based sequencing for remodel and build flow</li>
            <li>Division/trade structure for broader GC pricing</li>
            <li>Area/room grouping for remodel and turn scopes</li>
            <li>Budget buckets for internal rehab or quick budget posture</li>
          </ul>
        </Card>
      </PageStateGrid>
    )
  }

  if (actionId === 'import-quote') {
    return (
      <PageStateGrid>
        <Card title="Quote Import" subtitle="Quotes route to estimating.">
          <PageInlineState
            tone="warning"
            title={`${view.vendorQuotes.length} quote packet${view.vendorQuotes.length === 1 ? '' : 's'} are staged`}
            detail="Quotes stay in estimating."
          />
        </Card>
        <Card title="Current Selection" subtitle="Supplier support for estimates.">
          <PageInlineState
            tone="info"
            title={`Import next into ${getSelectedTitle(selectedItem)}`}
            detail="Vendor-backed packages."
          />
        </Card>
      </PageStateGrid>
    )
  }

  if (actionId === 'generate-proposal') {
    return (
      <PageStateGrid>
        <Card title="Proposal Output" subtitle="Output separation by design.">
          <PageInlineState
            tone={selectedItem?.internalBudgetMode ? 'info' : 'success'}
            title={
              selectedItem?.internalBudgetMode
                ? 'Internal budget output is primary'
                : 'Customer proposal output is primary'
            }
            detail={
              selectedItem?.internalBudgetMode
                ? 'Flipper, owner, and internal rehab projects can stay proposal-optional while the same shared engine still supports customer proposals elsewhere.'
                : 'Proposal output rolls scope into a cleaner grouped structure with internal cost and markup math hidden by default.'
            }
          />
        </Card>
        <Card title="Output Stack" subtitle="Structured export foundation.">
          <ul className="page-state-list">
            <li>Customer proposal PDF</li>
            <li>Internal estimate PDF</li>
            <li>Excel workbook export</li>
          </ul>
        </Card>
      </PageStateGrid>
    )
  }

  return (
    <PageStateGrid>
      <Card title="Duplicate Version" subtitle="Version control built-in.">
        <PageInlineState
          tone="warning"
          title={`Duplicate ${getSelectedTitle(selectedItem)}`}
          detail="Versions coexist with history."
        />
      </Card>
      <Card title="Active Totals Snapshot" subtitle="Version preservation.">
        <PageInlineState
          tone="info"
          title={selectedItem ? formatCurrency(selectedItem.sellTotal) : 'No estimate selected'}
          detail="Version rollups preserved."
        />
      </Card>
    </PageStateGrid>
  )
}
