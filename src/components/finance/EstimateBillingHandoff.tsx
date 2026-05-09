import React from 'react'
import { Link } from 'react-router-dom'
import Card from '../Card'
import {
  PageActionBar,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import { useBuildView } from '../../lib/hooks/useBuildView'
import type { BuildProjectAggregate } from '../../lib/data/backendTypes'
import { formatCurrency } from '../../utils/format'
import { getProjectScopedModulePath } from '../../utils/projectDetailRouting'
import { supportsRevenueTracking } from '../../utils/projectFinancialMode'

export default function EstimateBillingHandoff({
  projectId,
  projectName,
  financialMode,
}: {
  projectId?: string | null
  projectName?: string
  financialMode: BuildProjectAggregate['financialMode']
}) {
  const { value, loading } = useBuildView(
    async (provider) => {
      if (!projectId) {
        return null
      }

      const finance = await provider.services.finance.getFinanceOverview({ projectId })
      const currentInvoice =
        [...finance.invoices]
          .sort((left, right) => right.issueDate.localeCompare(left.issueDate))[0] ?? null
      const drilldown =
        finance.projectDrilldowns.find((entry) => entry.projectId === projectId) ?? null

      return {
        currentInvoice,
        drilldown,
      }
    },
    [projectId],
  )

  const financeRoute = projectId ? getProjectScopedModulePath('/finance', projectId) : '/finance'

  if (!projectId) {
    return (
      <Card
        title="Billing Next Step"
        subtitle="Estimate handoff will point here once a live project exists."
      >
        <PageInlineState
          tone="neutral"
          title="No live project is linked yet"
          detail="Convert the opportunity into a project first, then use billing next-step cues instead of hunting through Finance later."
        />
      </Card>
    )
  }

  if (!supportsRevenueTracking(financialMode)) {
    return (
      <Card
        title="Billing Next Step"
        subtitle="Budget-only projects keep money movement in budget watch instead of invoice-first language."
      >
        <PageInlineState
          tone="info"
          title={`${projectName ?? 'This project'} stays in budget-first posture`}
          detail="Use Financials / Budget Watch instead of invoice flow for budget-only investment or internal-renovation jobs."
        />
        <PageActionBar compact>
          <Link className="button" to={financeRoute}>
            Open Billing / Budget
          </Link>
        </PageActionBar>
      </Card>
    )
  }

  const currentInvoice = value?.currentInvoice ?? null
  const drilldown = value?.drilldown ?? null
  const showGenerate =
    !currentInvoice ||
    drilldown?.invoiceStatus === 'needs-billing' ||
    (drilldown?.pendingInvoiceValue ?? 0) > 0

  return (
    <Card
      title="Billing Next Step"
      subtitle="Once scope is real, the next billing action should stay obvious from the estimate or project workspace."
    >
      <div className="stack">
        <PageInlineState
          tone={currentInvoice ? 'success' : loading ? 'info' : 'warning'}
          title={
            currentInvoice
              ? `Current invoice ${currentInvoice.invoiceNumber}`
              : loading
                ? 'Checking for the current invoice'
                : 'No invoice is staged yet'
          }
          detail={
            currentInvoice
              ? `${currentInvoice.title} · ${currentInvoice.status} · ${formatCurrency(currentInvoice.amount)}`
              : drilldown?.pendingInvoiceValue
                ? `${formatCurrency(drilldown.pendingInvoiceValue)} is still waiting to move into billing.`
                : 'Use Generate New Invoice when the current estimate or approved scope is ready to bill.'
          }
        />

        {currentInvoice ? (
          <div className="row-title">
            <strong>Invoice ready</strong>
            <PageTag tone="success">{currentInvoice.invoiceNumber}</PageTag>
          </div>
        ) : null}

        <PageActionBar compact>
          {currentInvoice ? (
            <Link className="button" to={financeRoute}>
              View Current Invoice
            </Link>
          ) : null}
          {showGenerate ? (
            <Link className="button button-secondary" to={financeRoute}>
              Generate New Invoice
            </Link>
          ) : null}
          <Link className="button button-secondary" to={financeRoute}>
            Open Billing
          </Link>
        </PageActionBar>
      </div>
    </Card>
  )
}
