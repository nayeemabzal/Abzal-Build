import React from 'react'
import {
  PageStat,
  PageStatStrip,
} from '../page/PageKit'
import type {
  BuildEstimateVersionRecord,
} from '../../lib/data/backendTypes'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'
import { formatCurrency, formatPercent } from '../../utils/format'

export default function EstimateSummaryStrip({
  item,
  activeVersion,
  customerView = false,
}: {
  item: EstimateWorkspaceItem
  activeVersion: BuildEstimateVersionRecord
  customerView?: boolean
}) {
  return (
    <PageStatStrip compact>
      <PageStat
        label={customerView ? 'Proposal Total' : 'Sell Total'}
        value={formatCurrency(activeVersion.totalsSnapshot.sellTotal)}
        detail={
          customerView
            ? 'Customer-facing summary price with markup math hidden by default'
            : 'Sell value across grouped scope, allowances, and current active version posture'
        }
        tone="info"
      />
      {!customerView ? (
        <PageStat
          label="Internal Cost"
          value={formatCurrency(activeVersion.totalsSnapshot.internalCostTotal)}
          detail="Internal cost baseline kept separate from the customer-facing proposal output"
          tone="warning"
        />
      ) : null}
      {!customerView ? (
        <PageStat
          label="Gross Profit"
          value={formatCurrency(activeVersion.totalsSnapshot.grossProfit)}
          detail={`${formatPercent(activeVersion.totalsSnapshot.grossMargin)} projected margin on the active version`}
          tone={activeVersion.totalsSnapshot.grossProfit > 0 ? 'success' : 'danger'}
        />
      ) : null}
      <PageStat
        label="Labor"
        value={formatCurrency(activeVersion.totalsSnapshot.laborTotal)}
        detail="Internal labor bucket"
        tone="info"
      />
      <PageStat
        label="Materials"
        value={formatCurrency(activeVersion.totalsSnapshot.materialTotal)}
        detail="Material pricing and package carry"
        tone="info"
      />
      <PageStat
        label="Subcontract"
        value={formatCurrency(activeVersion.totalsSnapshot.subcontractTotal)}
        detail="Outside-trade and package-based scope"
        tone="warning"
      />
      <PageStat
        label="Equipment / Other"
        value={formatCurrency(
          activeVersion.totalsSnapshot.equipmentTotal + activeVersion.totalsSnapshot.otherTotal,
        )}
        detail="Equipment, permits, fees, disposals, and other non-labor carry"
        tone="neutral"
      />
      <PageStat
        label="Allowances"
        value={formatCurrency(activeVersion.totalsSnapshot.allowanceTotal)}
        detail={`${activeVersion.allowances.length} allowance lane${activeVersion.allowances.length === 1 ? '' : 's'} carried in this version`}
        tone="warning"
      />
      <PageStat
        label="Alternates"
        value={formatCurrency(activeVersion.totalsSnapshot.alternateTotal)}
        detail={`${activeVersion.alternates.length} alternate path${activeVersion.alternates.length === 1 ? '' : 's'} staged beside base scope`}
        tone="info"
      />
      <PageStat
        label="Quote Support"
        value={item.linkedVendorQuotes.length}
        detail="Vendor/supplier quote packets tied to this estimate"
        tone={item.linkedVendorQuotes.length ? 'success' : 'neutral'}
      />
    </PageStatStrip>
  )
}
