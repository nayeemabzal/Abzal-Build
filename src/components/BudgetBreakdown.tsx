import React from 'react'
import type { ProjectFinance, ProjectFinancialMode } from '../data'
import { formatCurrency } from '../utils/format'
import ProgressBar from './ProgressBar'
import {
  getProjectBudgetTarget,
  getProjectProfitLabel,
  getProjectRevenueTarget,
} from '../utils/projectFinancialMode'

export default function BudgetBreakdown({
  budget,
  financialMode = 'Revenue Project',
}: {
  budget: ProjectFinance
  financialMode?: ProjectFinancialMode
}) {
  const budgetTarget = getProjectBudgetTarget(budget)
  const spendPercent = budgetTarget > 0 ? (budget.actualCost / budgetTarget) * 100 : 0
  const primaryValue =
    financialMode === 'Budget-Only Project'
      ? budgetTarget
      : getProjectRevenueTarget({ ...budget, approvedChangeOrderValue: budget.approvedChangeOrderValue })

  return (
    <div className="stack">
      <div className="metric-grid">
        <div className="metric">
          <span>{financialMode === 'Budget-Only Project' ? 'Project budget' : 'Contract value'}</span>
          <strong>{formatCurrency(primaryValue)}</strong>
        </div>
        <div className="metric">
          <span>Committed cost</span>
          <strong>{formatCurrency(budget.committedCost)}</strong>
        </div>
        <div className="metric">
          <span>{financialMode === 'Budget-Only Project' ? 'Actual spend' : 'Actual cost'}</span>
          <strong>{formatCurrency(budget.actualCost)}</strong>
        </div>
        <div className="metric">
          <span>{getProjectProfitLabel(financialMode)}</span>
          <strong>{formatCurrency(financialMode === 'Budget-Only Project' ? budget.projectedNetProfit ?? budget.projectedGrossProfit : budget.projectedGrossProfit)}</strong>
        </div>
      </div>
      <ProgressBar value={spendPercent} label={financialMode === 'Budget-Only Project' ? 'Budget consumed' : 'Estimated cost consumed'} />
      <div className="dense-table">
        <div className="table-row table-head">
          <span>Category</span>
          <span>Estimated</span>
          <span>Committed</span>
          <span>Actual</span>
        </div>
        {budget.categories.map((category) => (
          <div className="table-row" key={category.label}>
            <span>{category.label}</span>
            <span>{formatCurrency(category.estimated)}</span>
            <span>{formatCurrency(category.committed)}</span>
            <span>{formatCurrency(category.actual)}</span>
          </div>
        ))}
      </div>
    </div>
  )
}
