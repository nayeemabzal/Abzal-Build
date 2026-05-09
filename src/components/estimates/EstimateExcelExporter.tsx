import React from 'react'
import Card from '../Card'
import { PageActionBar, PageInlineState } from '../page/PageKit'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'

export default function EstimateExcelExporter({
  item,
}: {
  item: EstimateWorkspaceItem
}) {
  return (
    <Card
      title="Excel Workbook Export"
      subtitle="Workbook export is structured as a report foundation, not a browser print of the live workspace."
    >
      <div className="stack">
        <PageInlineState
          tone="info"
          title="Workbook structure is staged"
          detail={`V1 is prepared to carry a summary sheet, group rollup sheet, line-detail sheet, and allowance/alternate sheet for ${item.estimate.estimateNumber}.`}
        />
        <PageActionBar compact>
          <button className="button button-secondary" type="button">
            Preview Excel Export
          </button>
        </PageActionBar>
      </div>
    </Card>
  )
}
