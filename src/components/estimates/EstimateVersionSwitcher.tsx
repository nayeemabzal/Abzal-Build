import React from 'react'
import Badge from '../Badge'
import type { EstimateVersionSummaryView } from '../../lib/services/contracts'
import { formatCompactDate, formatPercent } from '../../utils/format'

function getVersionTone(status: EstimateVersionSummaryView['status']) {
  if (status === 'approved') return 'success' as const
  if (status === 'sent' || status === 'internal_review') return 'warning' as const
  if (status === 'superseded') return 'neutral' as const
  return 'info' as const
}

export default function EstimateVersionSwitcher({
  versions,
  selectedVersionId,
  onChange,
}: {
  versions: EstimateVersionSummaryView[]
  selectedVersionId: string
  onChange: (versionId: string) => void
}) {
  return (
    <div className="estimate-version-switcher">
      {versions.map((version) => (
        <button
          key={version.id}
          type="button"
          className={
            version.id === selectedVersionId
              ? 'estimate-version-chip estimate-version-chip-active'
              : 'estimate-version-chip'
          }
          onClick={() => onChange(version.id)}
        >
          <div className="estimate-version-chip-head">
            <strong>{version.label}</strong>
            <Badge tone={getVersionTone(version.status)}>{version.status}</Badge>
          </div>
          <div className="estimate-version-chip-meta">
            <span>{formatCompactDate(version.pricingDate)}</span>
            <span>{formatPercent(version.grossMargin)}</span>
            {version.isActive ? <span>active version</span> : null}
          </div>
        </button>
      ))}
    </div>
  )
}
