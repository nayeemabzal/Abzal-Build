import React from 'react'
import Badge from '../Badge'
import Card from '../Card'
import {
  PageDataRow,
  PageTag,
} from '../page/PageKit'
import type {
  BuildEstimateVersionRecord,
} from '../../lib/data/backendTypes'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'
import EstimateVersionSwitcher from './EstimateVersionSwitcher'

function getEstimateStatusTone(status: EstimateWorkspaceItem['estimate']['status']) {
  if (status === 'approved') return 'success' as const
  if (status === 'sent' || status === 'internal_review') return 'warning' as const
  if (status === 'superseded') return 'neutral' as const
  return 'info' as const
}

function getGroupingLabel(groupingMode: EstimateWorkspaceItem['estimate']['groupingMode']) {
  if (groupingMode === 'budget-bucket') return 'Budget Buckets'
  if (groupingMode === 'division') return 'Division / Trade'
  return groupingMode[0].toUpperCase() + groupingMode.slice(1)
}

export default function EstimateHeaderCard({
  item,
  activeVersion,
  selectedVersionId,
  onVersionChange,
}: {
  item: EstimateWorkspaceItem
  activeVersion: BuildEstimateVersionRecord
  selectedVersionId: string
  onVersionChange: (versionId: string) => void
}) {
  return (
    <Card
      title="Estimate Header"
      subtitle="Header identity, version posture, and Build-specific estimating mode all stay visible at the top of the workspace."
    >
      <div className="stack">
        <div className="row-title">
          <div className="row-title-wrap">
            <strong>{item.estimate.title}</strong>
            <Badge tone={getEstimateStatusTone(item.estimate.status)}>{item.estimate.status}</Badge>
            <PageTag tone={item.internalBudgetMode ? 'info' : 'success'}>
              {item.estimate.proposalOutputMode === 'internal-budget'
                ? 'internal budget'
                : 'customer proposal'}
            </PageTag>
          </div>
          <span>{item.estimate.estimateNumber}</span>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <span>Project</span>
            <strong>{item.linkedProject?.name ?? item.estimate.projectName ?? 'Not linked yet'}</strong>
          </div>
          <div className="detail-item">
            <span>Client / owner</span>
            <strong>{item.linkedClient?.name ?? item.estimate.clientName ?? 'Internal / owner-led'}</strong>
          </div>
          <div className="detail-item">
            <span>Estimate mode</span>
            <strong>{item.quickEstimate ? 'Quick estimate' : 'Detailed estimate'}</strong>
          </div>
          <div className="detail-item">
            <span>Grouping</span>
            <strong>{getGroupingLabel(item.estimate.groupingMode)}</strong>
          </div>
          <div className="detail-item">
            <span>Pricing date</span>
            <strong>{formatCompactDate(activeVersion.pricingDate)}</strong>
          </div>
          <div className="detail-item">
            <span>Estimator</span>
            <strong>{item.estimate.estimator}</strong>
          </div>
        </div>

        <PageDataRow
          title={<strong>Build-specific estimate posture</strong>}
          detail={
            item.internalBudgetMode
              ? 'This row is shaping an internal rehab or owner budget, so customer proposal output stays optional while scope groups feed later budget watch.'
              : 'This row is shaping contractor sell value, internal cost control, and proposal-ready scope without collapsing into a finance page.'
          }
          meta={
            <>
              <span>{item.estimate.projectType}</span>
              <span>{item.estimate.financialMode}</span>
              <span>{item.totalLineItems} lines</span>
            </>
          }
          side={
            <PageTag tone={item.quickEstimate ? 'warning' : 'info'}>
              {item.quickEstimate ? 'quick' : 'detailed'}
            </PageTag>
          }
        />

        <EstimateVersionSwitcher
          versions={item.versionSummaries}
          selectedVersionId={selectedVersionId}
          onChange={onVersionChange}
        />
      </div>
    </Card>
  )
}
