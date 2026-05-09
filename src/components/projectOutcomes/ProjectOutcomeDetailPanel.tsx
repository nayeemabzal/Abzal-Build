import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import { PageActionBar, PageDataRow, PageInlineState, PageTag } from '../page/PageKit'
import type { ProjectOutcomeWorkspaceItem } from '../../lib/services/contracts'
import { formatCurrency } from '../../utils/format'
import {
  getProjectAcquisitionTotal,
  getProjectCarryingCostActual,
  getProjectCarryingCostBudget,
  getProjectDispositionCosts,
  getProjectDispositionTarget,
  getProjectOutcomeValue,
  isInvestmentStyleProject,
} from '../../utils/projectFinancialMode'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../../utils/projectDetailRouting'

export default function ProjectOutcomeDetailPanel({
  item,
}: {
  item: ProjectOutcomeWorkspaceItem | null
}) {
  return (
    <Card
      title={item ? `${item.project.name} outcome detail` : 'Project Outcome Detail'}
      subtitle={
        item
          ? `${item.project.clientName} · ${item.project.projectTypeDetail || item.project.projectType} · ${item.project.financialMode}`
          : 'Select a project to inspect acquisition, carry, sale target, and final outcome posture.'
      }
    >
      {item ? (
        <div className="stack">
          <PageActionBar compact>
            <Link className="button" to={getProjectDetailPath(item.project.id, 'Budget')}>
              Open Project
            </Link>
            <Link
              className="button button-secondary"
              to={getProjectScopedModulePath('/finance', item.project.id)}
            >
              Review Finance
            </Link>
            <Link
              className="button button-secondary"
              to={getProjectScopedModulePath('/documents', item.project.id)}
            >
              Review Records
            </Link>
          </PageActionBar>

          <div className="page-pill-row">
            <PageTag tone={item.attentionTone}>{item.attentionNote}</PageTag>
            <PageTag
              tone={
                item.project.financialMode === 'Budget-Only Project'
                  ? 'info'
                  : item.project.financialMode === 'Hybrid Project'
                    ? 'warning'
                    : 'neutral'
              }
            >
              {item.project.financialMode}
            </PageTag>
            <PageTag
              tone={
                item.recordedSale ? 'success' : item.readyForSale ? 'info' : item.saleWatch ? 'warning' : 'neutral'
              }
            >
              {item.recordedSale ? 'recorded' : item.readyForSale ? 'ready' : item.saleWatch ? 'sale watch' : 'active'}
            </PageTag>
          </div>

          <div className="module-metric-grid">
            <div>
              <span className="helper-text">Budget</span>
              <strong>{formatCurrency(item.project.finance.projectBudget)}</strong>
            </div>
            <div>
              <span className="helper-text">Total invested</span>
              <strong>{formatCurrency(item.project.finance.totalInvested)}</strong>
            </div>
            <div>
              <span className="helper-text">Sale target</span>
              <strong>{formatCurrency(getProjectDispositionTarget(item.project.finance))}</strong>
            </div>
            <div>
              <span className="helper-text">Projected outcome</span>
              <strong>{formatCurrency(getProjectOutcomeValue(item.project.finance))}</strong>
            </div>
          </div>

          <PageInlineState
            tone={item.attentionTone}
            title={`${item.project.currentPhase} · ${item.project.status}`}
            detail={item.project.description}
          />

          {/* Investor / flipper return metrics */}
          {isInvestmentStyleProject(item.project) ? (() => {
            const acquisition = getProjectAcquisitionTotal(item.project.finance)
            const carryActual = getProjectCarryingCostActual(item.project.finance)
            const totalInvested = item.project.finance.totalInvested || (acquisition + item.project.finance.actualCost + carryActual)
            const saleTarget = getProjectDispositionTarget(item.project.finance)
            const dispositionCosts = getProjectDispositionCosts(item.project.finance)
            const projectedNet = getProjectOutcomeValue(item.project.finance)
            const roi = totalInvested > 0 ? ((projectedNet / totalInvested) * 100) : 0
            const closingDate = item.project.finance.acquisition?.closingDate
            const holdMonths = closingDate
              ? Math.max(1, Math.round((Date.now() - new Date(closingDate).getTime()) / (1000 * 60 * 60 * 24 * 30.44)))
              : null
            const annualizedReturn = holdMonths && holdMonths > 0 && totalInvested > 0
              ? ((projectedNet / totalInvested) * (12 / holdMonths) * 100)
              : null

            return (
              <>
                <div className="module-metric-grid">
                  <div>
                    <span className="helper-text">ROI</span>
                    <strong>{roi > 0 ? `${roi.toFixed(1)}%` : '—'}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Hold period</span>
                    <strong>{holdMonths ? `${holdMonths} mo` : '—'}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Annualized</span>
                    <strong>{annualizedReturn ? `${annualizedReturn.toFixed(1)}%` : '—'}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Disposition costs</span>
                    <strong>{formatCurrency(dispositionCosts)}</strong>
                  </div>
                </div>

                {closingDate ? (
                  <PageInlineState
                    tone="info"
                    title={`Acquired ${new Date(closingDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`}
                    detail={`${holdMonths} month hold · ${formatCurrency(acquisition)} acquisition · targeting ${formatCurrency(saleTarget)} exit`}
                  />
                ) : (
                  <PageInlineState
                    tone="warning"
                    title="No acquisition date recorded"
                    detail="Set the closing date to track hold period and annualized return."
                  />
                )}
              </>
            )
          })() : null}

          <div className="module-detail-stack">
            <div className="module-side-note">
              <strong>Acquisition total</strong>
              <p>{formatCurrency(getProjectAcquisitionTotal(item.project.finance))}</p>
            </div>
            <div className="module-side-note">
              <strong>Carry watch</strong>
              <p>
                {formatCurrency(getProjectCarryingCostActual(item.project.finance))} actual against{' '}
                {formatCurrency(getProjectCarryingCostBudget(item.project.finance))} budget.
              </p>
            </div>
            <div className="module-side-note">
              <strong>Linked records</strong>
              <p>
                {item.linkedDocuments.length} documents and{' '}
                {item.linkedCloseout ? '1 closeout packet' : 'no closeout packet yet'} are visible
                in the local outcome story.
              </p>
            </div>
          </div>

          <div className="stack">
            <strong>Supporting records</strong>
            {item.linkedDocuments.length ? (
              item.linkedDocuments.slice(0, 4).map((document) => (
                <PageDataRow
                  key={document.id}
                  to={getProjectScopedModulePath('/documents', item.project.id)}
                  eyebrow={document.category}
                  title={<strong>{document.name}</strong>}
                  detail={`${document.sourceLabel} · ${document.visibilityDraft}`}
                />
              ))
            ) : (
              <PageInlineState
                tone="warning"
                title="No supporting records linked"
                detail="Photos and permits here."
              />
            )}
          </div>

          <div className="stack">
            <strong>Workflow paths</strong>
            {item.workflowPaths.map((path) => (
              <PageDataRow
                key={path.id}
                to={path.route}
                eyebrow={path.status}
                title={
                  <div className="row-title">
                    <strong>{path.label}</strong>
                    <PageTag
                      tone={
                        path.status === 'blocked'
                          ? 'danger'
                          : path.status === 'watch'
                            ? 'warning'
                            : 'success'
                      }
                    >
                      {path.status}
                    </PageTag>
                  </div>
                }
                detail={path.detail}
              />
            ))}
          </div>

          {/* Investor export pack framing */}
          {isInvestmentStyleProject(item.project) ? (
            <div className="stack">
              <strong>Investor export pack</strong>
              <PageInlineState
                tone={item.recordedSale ? 'success' : 'warning'}
                title={item.recordedSale ? 'Export pack ready for assembly' : 'Export pack not yet available'}
                detail={
                  item.recordedSale
                    ? 'Acquisition, rehab, carry, and disposition data are complete enough to assemble a final investor summary.'
                    : 'Record a final sale or disposition event to unlock the export pack assembly.'
                }
              />
              <div className="module-metric-grid">
                <div>
                  <span className="helper-text">Acquisition docs</span>
                  <strong>{item.linkedDocuments.filter((d) => d.category === 'contract' || d.category === 'legal').length}</strong>
                </div>
                <div>
                  <span className="helper-text">Financial docs</span>
                  <strong>{item.linkedDocuments.filter((d) => d.category === 'financial' || d.category === 'invoice').length}</strong>
                </div>
                <div>
                  <span className="helper-text">Photo evidence</span>
                  <strong>{item.linkedDocuments.filter((d) => d.category === 'photo').length}</strong>
                </div>
                <div>
                  <span className="helper-text">Closeout packet</span>
                  <strong>{item.linkedCloseout ? 'Yes' : 'No'}</strong>
                </div>
              </div>
            </div>
          ) : null}
        </div>
      ) : (
        <PageInlineState
          tone="neutral"
          title="No project outcome selected"
          detail="Pick project for outcome."
        />
      )}
    </Card>
  )
}
