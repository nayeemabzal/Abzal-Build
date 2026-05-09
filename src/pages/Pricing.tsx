import React, { useState } from 'react'
import { Link } from 'react-router-dom'
import Card from '../components/Card'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageDataRow,
  PageHero,
  PageSection,
  PageShell,
  PageStatePanel,
  PageStat,
  PageStatStrip,
  PageTag,
} from '../components/page/PageKit'
import BillingTrustCard from '../components/workspace/BillingTrustCard'
import { getBuildPlans, getBuildPlanActionLabel } from '../config/buildPlans'
import { useBuildView } from '../lib/hooks/useBuildView'

/* ------------------------------------------------------------------ */
/*  Feature comparison matrix                                          */
/* ------------------------------------------------------------------ */

interface FeatureRow {
  category: string
  feature: string
  starter: string
  pro: string
  enterprise: string
  custom: string
}

const FEATURE_MATRIX: FeatureRow[] = [
  { category: 'Seats', feature: 'Office seats', starter: '1', pro: '4', enterprise: '12', custom: 'Custom' },
  { category: 'Seats', feature: 'Field seats', starter: '2', pro: '8', enterprise: '25', custom: 'Custom' },
  { category: 'Storage', feature: 'Cloud storage', starter: '25 GB', pro: '150 GB', enterprise: '600 GB', custom: 'Custom' },
  { category: 'Projects', feature: 'Active projects', starter: '5', pro: '25', enterprise: 'Unlimited', custom: 'Unlimited' },
  { category: 'Projects', feature: 'Project templates', starter: '3', pro: '15', enterprise: 'Unlimited', custom: 'Unlimited' },
  { category: 'Core', feature: 'Project queue & detail', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Core', feature: 'Estimating & proposals', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Core', feature: 'Schedule & milestones', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Core', feature: 'Permits & inspections', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Core', feature: 'Daily logs & field capture', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Core', feature: 'Documents & records', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Core', feature: 'Punch list & closeout', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Finance', feature: 'Budget tracking', starter: 'Yes', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Finance', feature: 'Revenue / billing mode', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Finance', feature: 'Hybrid financial mode', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Finance', feature: 'Invoicing & expenses', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Finance', feature: 'Purchase orders', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Team', feature: 'Team management', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Team', feature: 'Vendor & sub tracking', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Team', feature: 'Crew time tracking', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Team', feature: 'Communications & owner updates', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Admin', feature: 'Company workspace', starter: 'Basic', pro: 'Full', enterprise: 'Full', custom: 'Full' },
  { category: 'Admin', feature: 'Learning Center', starter: '—', pro: 'Yes', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Admin', feature: 'Platform admin & feature flags', starter: '—', pro: '—', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Support', feature: 'Onboarding guide', starter: 'Self-serve', pro: 'Self-serve', enterprise: 'Self-serve', custom: 'Managed' },
  { category: 'Support', feature: 'Priority support', starter: '—', pro: '—', enterprise: 'Yes', custom: 'Yes' },
  { category: 'Support', feature: 'Migration assistance', starter: '—', pro: '—', enterprise: '—', custom: 'Yes' },
]

/* ------------------------------------------------------------------ */
/*  FAQ                                                                */
/* ------------------------------------------------------------------ */

interface FaqItem {
  id: string
  question: string
  answer: string
}

const FAQ_ITEMS: FaqItem[] = [
  {
    id: 'trial',
    question: 'Is there a free trial?',
    answer: 'Every plan starts with a 14-day free trial. No credit card required. Start building projects immediately and upgrade when you\'re ready.',
  },
  {
    id: 'switch',
    question: 'Can I switch plans later?',
    answer: 'Yes — Starter, Pro, and Enterprise are all self-serve. You can upgrade or downgrade at any time from your Company Workspace. Changes take effect at your next billing cycle.',
  },
  {
    id: 'field-seats',
    question: 'What\'s the difference between office and field seats?',
    answer: 'Office seats get the full dashboard with financial controls, admin settings, and estimating tools. Field seats get a streamlined mobile view focused on tasks, daily logs, inspections, and field capture — no financial data visible.',
  },
  {
    id: 'financial-modes',
    question: 'What are the financial modes?',
    answer: 'Budget-Only is for flips, rehabs, and spec builds where you track costs against a budget. Revenue Project is for client-facing work with contracts, billing, and receivables. Hybrid combines both for cost-plus or owner-builder scenarios.',
  },
  {
    id: 'data',
    question: 'Can I export my data?',
    answer: 'Yes. Estimates export to Excel, proposals and internal reports export to PDF, and project data can be exported from any module. Your data is yours.',
  },
  {
    id: 'custom',
    question: 'When do I need the Custom plan?',
    answer: 'Custom is for teams that need managed onboarding, data migration from another platform, custom storage tiers, or dedicated support during rollout. Everything else is self-serve.',
  },
]

export default function Pricing() {
  const { value, loading, error, refresh } = useBuildView(
    (provider) => provider.services.workspace.getWorkspaceShellView(),
    [],
  )

  if (!value && loading) {
    return (
      <PageShell>
        <PageStatePanel
          kind="loading"
          eyebrow="Loading State"
          title="Preparing Build pricing"
          detail="The local provider is assembling the current workspace plan posture and centralized Build plan catalog."
        />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Pricing is not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return a local billing snapshot in the current mode.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </PageActionBar>
          }
        />
      </PageShell>
    )
  }

  const billingSnapshot = value.billingSnapshot
  const plans = getBuildPlans()

  return (
    <PageShell>
      <PageHero
        eyebrow="Workspace"
        title="Build Plans"
        description="Starter, Pro, and Enterprise are all self-serve in the current Build direction. Custom remains managed and support-led only, so plan trust stays consistent across pricing, signup, and company billing posture."
        actions={
          <PageActionBar>
            <Link className="button" to={`/signup?plan=${billingSnapshot.activePlanId}`}>
              Sign Up Free
            </Link>
            <Link className="button button-secondary" to={`/get-started?plan=${billingSnapshot.activePlanId}`}>
              Continue With {plans.find((plan) => plan.id === billingSnapshot.activePlanId)?.label}
            </Link>
            <Link className="button button-secondary" to="/login">
              Sign In
            </Link>
          </PageActionBar>
        }
      >
        <PageStatStrip compact>
          <PageStat
            label="Self-Serve Plans"
            value={plans.filter((plan) => plan.selfServe).length}
            detail="Starter, Pro, and Enterprise all keep direct checkout and direct plan changes"
            tone="success"
          />
          <PageStat
            label="Managed Plans"
            value={plans.filter((plan) => !plan.selfServe).length}
            detail="Custom stays tailored and support-led only"
            tone="info"
          />
          <PageStat
            label="Current Plan"
            value={plans.find((plan) => plan.id === billingSnapshot.activePlanId)?.label ?? 'Starter'}
            detail="Pulled from the centralized workspace billing snapshot"
            tone="warning"
          />
        </PageStatStrip>
      </PageHero>

      <PageSection
        eyebrow="Plan Catalog"
        title="One centralized source of plan behavior"
        description="Plan rules now stay in one shared Build definition so the app does not drift into mixed messaging about checkout, upgrades, or enterprise posture."
      >
        <PageActionGrid>
          {plans.map((plan) => (
            <PageActionTile
              key={plan.id}
              eyebrow={
                <>
                  {plan.label}
                  {' '}
                  <PageTag tone={plan.selfServe ? 'success' : 'info'}>
                    {plan.selfServe ? 'self-serve' : 'managed'}
                  </PageTag>
                </>
              }
              title={<strong>{plan.monthlyPriceLabel}</strong>}
              detail={`${plan.summary} ${plan.seatLabel}. ${plan.storageLabel}.`}
              context={plan.features.join(' · ')}
              to={plan.selfServe ? `/signup?plan=${plan.id}` : `/get-started?plan=${plan.id}`}
              tone={
                plan.highlight === 'recommended'
                  ? 'success'
                  : plan.highlight === 'growth'
                    ? 'info'
                    : plan.highlight === 'premium'
                      ? 'warning'
                      : 'neutral'
              }
            />
          ))}
        </PageActionGrid>
      </PageSection>

      <PageSection
        eyebrow="Billing Trust"
        title="Current workspace posture"
        description="The same centralized plan definitions now drive internal billing language too, so Enterprise no longer reads half self-serve and half sales-led."
      >
        <BillingTrustCard snapshot={billingSnapshot} />
      </PageSection>

      <PageSection
        eyebrow="Feature Comparison"
        title="What's included in each plan"
        description="Every plan includes the core project management toolkit. Pro and Enterprise unlock financial depth, team management, and admin controls."
      >
        <div className="pricing-comparison-table-wrap">
          <table className="pricing-comparison-table">
            <thead>
              <tr>
                <th>Feature</th>
                {plans.map((plan) => (
                  <th key={plan.id}>{plan.label}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {FEATURE_MATRIX.map((row, index) => {
                const showCategory =
                  index === 0 || FEATURE_MATRIX[index - 1].category !== row.category
                return (
                  <React.Fragment key={`${row.category}-${row.feature}`}>
                    {showCategory ? (
                      <tr className="pricing-category-row">
                        <td colSpan={5}>
                          <strong>{row.category}</strong>
                        </td>
                      </tr>
                    ) : null}
                    <tr>
                      <td>{row.feature}</td>
                      <td className={row.starter === 'Yes' ? 'pricing-cell-yes' : row.starter === '—' ? 'pricing-cell-no' : ''}>
                        {row.starter}
                      </td>
                      <td className={row.pro === 'Yes' ? 'pricing-cell-yes' : row.pro === '—' ? 'pricing-cell-no' : ''}>
                        {row.pro}
                      </td>
                      <td className={row.enterprise === 'Yes' ? 'pricing-cell-yes' : row.enterprise === '—' ? 'pricing-cell-no' : ''}>
                        {row.enterprise}
                      </td>
                      <td className={row.custom === 'Yes' ? 'pricing-cell-yes' : row.custom === '—' ? 'pricing-cell-no' : ''}>
                        {row.custom}
                      </td>
                    </tr>
                  </React.Fragment>
                )
              })}
            </tbody>
          </table>
        </div>
      </PageSection>

      <PageSection
        eyebrow="Questions"
        title="Frequently asked"
        description="Common questions about Build plans, pricing, and how things work."
      >
        <PricingFaq />
      </PageSection>

      <PageSection
        eyebrow="Checkout Rules"
        title="How plan changes now behave"
        description="The app now keeps plan language disciplined: self-serve where it should be, managed only where it truly needs support."
      >
        <div className="workspace-card-list">
          {plans.map((plan) => (
            <div className="page-inline-state" key={plan.id}>
              <strong>{plan.label}</strong>
              <p>{getBuildPlanActionLabel(billingSnapshot.activePlanId, plan.id)}</p>
            </div>
          ))}
        </div>
      </PageSection>

      <PageSection
        eyebrow="Ready?"
        title="Start building today"
        description="Every plan includes a 14-day free trial. No credit card required."
      >
        <PageActionBar>
          <Link className="button" to="/signup">
            Sign Up Free
          </Link>
          <Link className="button button-secondary" to="/demo">
            See Demo Flow
          </Link>
          <Link className="button button-secondary" to="/get-started">
            Get Started Guide
          </Link>
        </PageActionBar>
      </PageSection>
    </PageShell>
  )
}

/* ------------------------------------------------------------------ */
/*  FAQ accordion component                                            */
/* ------------------------------------------------------------------ */

function PricingFaq() {
  const [openId, setOpenId] = useState<string | null>(null)

  return (
    <div className="pricing-faq">
      {FAQ_ITEMS.map((item) => (
        <button
          key={item.id}
          type="button"
          className={`pricing-faq-item${openId === item.id ? ' open' : ''}`}
          onClick={() => setOpenId(openId === item.id ? null : item.id)}
        >
          <div className="pricing-faq-question">
            <strong>{item.question}</strong>
            <span className="pricing-faq-toggle">{openId === item.id ? '−' : '+'}</span>
          </div>
          {openId === item.id ? (
            <p className="pricing-faq-answer">{item.answer}</p>
          ) : null}
        </button>
      ))}
    </div>
  )
}
