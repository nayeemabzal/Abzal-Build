import React from 'react'
import Card from '../Card'
import type { BuildEstimateVersionRecord } from '../../lib/data/backendTypes'

function VisibilityList({
  title,
  items,
  customerView,
}: {
  title: string
  items: Array<{ id: string; text: string; customerVisible: boolean }>
  customerView: boolean
}) {
  const visibleItems = customerView ? items.filter((item) => item.customerVisible) : items

  return (
    <div className="stack">
      <div className="row-title">
        <strong>{title}</strong>
        <span>{visibleItems.length}</span>
      </div>
      {visibleItems.length ? (
        <ul className="page-state-list">
          {visibleItems.map((item) => (
            <li key={item.id}>{item.text}</li>
          ))}
        </ul>
      ) : (
        <p className="workspace-briefing-note">
          No {title.toLowerCase()} are exposed in the selected output mode.
        </p>
      )}
    </div>
  )
}

export default function AssumptionsExclusionsPanel({
  version,
  customerView = false,
}: {
  version: BuildEstimateVersionRecord
  customerView?: boolean
}) {
  return (
    <Card
      title="Assumptions And Exclusions"
      subtitle="Schedule, access, finish, hidden-condition, and owner-responsibility notes remain separate from line pricing while still feeding proposal output."
    >
      <div className="section-grid">
        <VisibilityList title="Assumptions" items={version.assumptions} customerView={customerView} />
        <VisibilityList title="Exclusions" items={version.exclusions} customerView={customerView} />
      </div>
    </Card>
  )
}
