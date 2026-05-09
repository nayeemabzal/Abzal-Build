import React from 'react'
import type { BuildEstimateLineItemRecord } from '../../lib/data/backendTypes'
import { formatCurrency } from '../../utils/format'

function formatNumber(value: number | null | undefined) {
  if (value === null || value === undefined) return '0'
  if (Number.isInteger(value)) return String(value)
  return value.toFixed(2)
}

export default function EstimateLineItemTable({
  lines,
  customerView = false,
}: {
  lines: BuildEstimateLineItemRecord[]
  customerView?: boolean
}) {
  const visibleLines = customerView
    ? lines.filter((line) => line.customerVisible)
    : lines

  if (!visibleLines.length) {
    return (
      <div className="page-inline-state page-tone-neutral">
        <strong>No visible line items</strong>
        <span>This grouping does not currently expose line detail in the selected output mode.</span>
      </div>
    )
  }

  return (
    <div className="table-shell estimate-line-table">
      <div className={customerView ? 'table-row estimate-line-row-customer' : 'table-row estimate-line-row'}>
        <strong>Line</strong>
        <strong>Qty / Unit</strong>
        {!customerView ? <strong>Labor</strong> : null}
        {!customerView ? <strong>Material</strong> : null}
        {!customerView ? <strong>Sub / Equip / Other</strong> : null}
        {!customerView ? <strong>Internal</strong> : null}
        <strong>{customerView ? 'Proposal' : 'Sell'}</strong>
      </div>
      {visibleLines.map((line) => (
        <div
          key={line.id}
          className={
            customerView
              ? 'table-row estimate-line-row-customer'
              : 'table-row estimate-line-row'
          }
        >
          <div>
            <strong>{line.name}</strong>
            <div className="table-row-subtitle">
              {line.description}
              {line.optionalFlag ? ' · optional' : ''}
              {line.alternateFlag ? ' · alternate' : ''}
            </div>
          </div>
          <div>
            <strong>
              {formatNumber(line.quantity)} {line.unit}
            </strong>
            <div className="table-row-subtitle">
              {line.laborHours ? `${formatNumber(line.laborHours)} hrs` : 'No labor hours'}
            </div>
          </div>
          {!customerView ? (
            <div>
              <strong>{formatCurrency(line.laborCost)}</strong>
              <div className="table-row-subtitle">
                {line.laborRate ? `${formatCurrency(line.laborRate)} rate` : 'No rate'}
              </div>
            </div>
          ) : null}
          {!customerView ? (
            <div>
              <strong>{formatCurrency(line.materialCost)}</strong>
              <div className="table-row-subtitle">{line.code ?? 'No item code'}</div>
            </div>
          ) : null}
          {!customerView ? (
            <div>
              <strong>
                {formatCurrency(
                  line.subcontractCost + line.equipmentCost + line.otherCost,
                )}
              </strong>
              <div className="table-row-subtitle">
                Sub {formatCurrency(line.subcontractCost)} · Equip {formatCurrency(line.equipmentCost)} · Other {formatCurrency(line.otherCost)}
              </div>
            </div>
          ) : null}
          {!customerView ? (
            <div>
              <strong>{formatCurrency(line.internalTotal)}</strong>
              <div className="table-row-subtitle">
                {line.markupType} {line.markupValue}
              </div>
            </div>
          ) : null}
          <div>
            <strong>{formatCurrency(line.sellValue)}</strong>
            <div className="table-row-subtitle">
              {line.customerVisible ? 'visible in proposal' : 'internal only'}
            </div>
          </div>
        </div>
      ))}
    </div>
  )
}
