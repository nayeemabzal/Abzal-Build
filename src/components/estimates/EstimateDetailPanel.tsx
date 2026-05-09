import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type { EstimateWorkspaceItem } from '../../lib/services/contracts'
import { formatCompactDate, formatCurrency, formatPercent } from '../../utils/format'
import { getEstimateDetailPath } from '../../utils/projectDetailRouting'

export default function EstimateDetailPanel({
  item,
}: {
  item: EstimateWorkspaceItem | null
}) {
  if (!item) {
    return (
      <Card
        title="Estimate Preview"
        subtitle="Version and output visible."
      >
        <PageInlineState
          tone="neutral"
          title="No estimate selected"
          detail="Rail compact until selected."
        />
      </Card>
    )
  }

  return (
    <Card
      title="Estimate Preview"
      subtitle="Version and output visible."
    >
      <div className="stack">
        <PageInlineState
          tone={item.focusTone}
          title={item.estimate.title}
          detail={item.attentionNote}
        />

        <div className="detail-grid">
          <div className="detail-item">
            <span>Status</span>
            <strong>{item.estimate.status}</strong>
          </div>
          <div className="detail-item">
            <span>Version</span>
            <strong>{item.activeVersion.name}</strong>
          </div>
          <div className="detail-item">
            <span>Sell total</span>
            <strong>{formatCurrency(item.sellTotal)}</strong>
          </div>
          <div className="detail-item">
            <span>Gross margin</span>
            <strong>{formatPercent(item.grossMargin)}</strong>
          </div>
        </div>

        <PageDataRow
          title={<strong>Linked scope posture</strong>}
          detail={`${item.estimate.projectType} · ${item.estimate.financialMode} · ${item.estimate.estimateMode} estimate`}
          meta={
            <>
              <span>{item.estimate.groupingMode}</span>
              <span>{item.linkedVendorQuotes.length} quote packets</span>
              <span>{item.activeVersion.scopeGroups.length} groups</span>
            </>
          }
          side={
            <PageTag tone={item.internalBudgetMode ? 'info' : 'success'}>
              {item.internalBudgetMode ? 'budget' : 'proposal'}
            </PageTag>
          }
        />

        {item.workflowPaths.slice(0, 4).map((path) => (
          <PageDataRow
            key={path.id}
            to={path.route}
            title={<strong>{path.label}</strong>}
            detail={path.detail}
            side={<PageTag tone={path.status === 'ready' ? 'success' : path.status === 'watch' ? 'warning' : 'danger'}>{path.status}</PageTag>}
          />
        ))}

        <PageActionBar compact>
          <Link
            className="button"
            to={getEstimateDetailPath(item.estimate.id, {
              projectId: item.estimate.projectId ?? undefined,
              clientId: item.estimate.clientId ?? undefined,
              preconstructionId: item.estimate.linkedPreconstructionId ?? undefined,
            })}
          >
            Open Estimator
          </Link>
          <span className="shell-status-chip shell-status-chip-light">
            {formatCompactDate(item.activeVersion.pricingDate)}
          </span>
        </PageActionBar>
      </div>
    </Card>
  )
}
