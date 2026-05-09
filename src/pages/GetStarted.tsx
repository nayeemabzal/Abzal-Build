import React, { Suspense, lazy, useState } from 'react'
import { createPortal } from 'react-dom'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageHero,
  PageSection,
  PageShell,
  PageSplitLayout,
  PageTag,
} from '../components/page/PageKit'
import {
  getBuildPlan,
  getBuildPlanActionLabel,
  getBuildPlans,
  isSelfServeBuildPlan,
} from '../config/buildPlans'

const NewProjectWizard = lazy(
  () => import('../components/projects/NewProjectWizard'),
)

/* ------------------------------------------------------------------ */
/*  Onboarding steps                                                   */
/* ------------------------------------------------------------------ */

interface OnboardingStep {
  id: string
  number: number
  title: string
  detail: string
  route: string
  actionLabel: string
  duration: string
  completed: boolean
}

const ONBOARDING_STEPS: OnboardingStep[] = [
  {
    id: 'company',
    number: 1,
    title: 'Set Up Your Company',
    detail:
      'Configure your company name, logo, address, and default settings. This information appears on proposals, invoices, and reports.',
    route: '/company-workspace',
    actionLabel: 'Company Workspace',
    duration: '2 min',
    completed: false,
  },
  {
    id: 'project',
    number: 2,
    title: 'Create Your First Project',
    detail:
      'Use the New Project wizard to set up a project with client info, scope, and budget targets. This is the heart of Build — everything revolves around projects.',
    route: '/projects',
    actionLabel: 'Open Projects',
    duration: '3 min',
    completed: false,
  },
  {
    id: 'estimate',
    number: 3,
    title: 'Build an Estimate',
    detail:
      'Create a quick budget or detailed estimate for your project. Add line items by trade, phase, or area — then generate a proposal to send to the client.',
    route: '/estimates',
    actionLabel: 'Open Estimator',
    duration: '5 min',
    completed: false,
  },
  {
    id: 'team',
    number: 4,
    title: 'Add Your Team',
    detail:
      'Invite team members and assign roles. Field crew get a streamlined mobile view. Office staff see the full dashboard with financial controls.',
    route: '/team',
    actionLabel: 'Manage Team',
    duration: '2 min',
    completed: false,
  },
  {
    id: 'vendors',
    number: 5,
    title: 'Add Vendors & Subs',
    detail:
      'Track your subcontractors and material suppliers. Monitor insurance expiration, compliance docs, and payment terms — all tied to projects.',
    route: '/vendors',
    actionLabel: 'Manage Vendors',
    duration: '3 min',
    completed: false,
  },
  {
    id: 'explore',
    number: 6,
    title: 'Explore the Full Platform',
    detail:
      'Walk through the complete lifecycle: schedule, permits, daily logs, field capture, finance, change orders, punch list, and closeout. See how everything connects.',
    route: '/demo',
    actionLabel: 'Demo Flow',
    duration: '5 min',
    completed: false,
  },
]

/* ------------------------------------------------------------------ */
/*  Quick reference cards                                              */
/* ------------------------------------------------------------------ */

const QUICK_REFS = [
  {
    id: 'lifecycle',
    title: 'Project Lifecycle',
    detail: 'Lead → Preconstruction → Estimate → Schedule → Execute → Finance → Punch/QA → Closeout',
    route: '/demo',
    tone: 'info' as const,
  },
  {
    id: 'financial-modes',
    title: 'Financial Modes',
    detail: 'Revenue Project (client billing), Budget-Only (flips/rehabs), or Hybrid (cost-plus / owner-builder)',
    route: '/pricing',
    tone: 'success' as const,
  },
  {
    id: 'field-mode',
    title: 'Field Mode',
    detail: 'Toggle field mode for a streamlined mobile view — hides financials, prioritizes tasks, logs, and inspections',
    route: '/admin',
    tone: 'warning' as const,
  },
  {
    id: 'modules',
    title: '30+ Modules',
    detail: 'Projects, Estimates, Schedule, Permits, Logs, Finance, Documents, Tasks, Punch, Closeout, and more',
    route: '/projects',
    tone: 'neutral' as const,
  },
]

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function GetStarted() {
  const [searchParams] = useSearchParams()
  const [wizardOpen, setWizardOpen] = useState(false)
  const [activeStep, setActiveStep] = useState<string>('company')
  const requestedPlanId = searchParams.get('plan')
  const selectedPlan = getBuildPlan(
    requestedPlanId === 'starter' ||
      requestedPlanId === 'pro' ||
      requestedPlanId === 'enterprise' ||
      requestedPlanId === 'custom'
      ? requestedPlanId
      : 'starter',
  )
  const currentStep = ONBOARDING_STEPS.find((step) => step.id === activeStep) ?? ONBOARDING_STEPS[0]

  return (
    <PageShell>
      <PageHero
        eyebrow="Welcome to Abzal Build"
        title="Get Started"
        description="Set up your workspace, create your first project, and explore the platform. Each step takes a few minutes — you can come back anytime."
        actions={
          <PageActionBar>
            <button className="button" type="button" onClick={() => setWizardOpen(true)}>
              Create First Project
            </button>
            <Link className="button button-secondary" to="/demo">
              See Demo Flow
            </Link>
            <Link className="button button-secondary" to="/company-workspace">
              Company Workspace
            </Link>
          </PageActionBar>
        }
      >
        <PageActionGrid>
          <PageActionTile
            eyebrow="Your Plan"
            title={<strong>{selectedPlan.label}</strong>}
            detail={`${selectedPlan.monthlyPriceLabel} · ${selectedPlan.seatLabel}`}
            context={selectedPlan.features.slice(0, 3).join(' · ')}
            tone="info"
          />
          <PageActionTile
            eyebrow="Setup Progress"
            title={<strong>Getting started</strong>}
            detail="Complete the steps below to set up your workspace and build your first project."
            context={`${ONBOARDING_STEPS.length} steps · ~20 minutes total`}
            tone="warning"
          />
        </PageActionGrid>
      </PageHero>

      <PageSection
        eyebrow="Setup Guide"
        title="Step-by-step onboarding"
        description="Work through these steps in order, or jump to any step that's relevant right now."
      >
        <PageSplitLayout
          main={
            <div className="onboarding-step-detail">
              <span className="onboarding-step-detail-eyebrow">
                Step {currentStep.number} of {ONBOARDING_STEPS.length}
              </span>
              <h3 className="onboarding-step-detail-title">{currentStep.title}</h3>
              <p className="onboarding-step-detail-body">{currentStep.detail}</p>
              <div className="onboarding-step-detail-actions">
                {currentStep.id === 'project' ? (
                  <button className="button" type="button" onClick={() => setWizardOpen(true)}>
                    Create Project
                  </button>
                ) : (
                  <Link className="button" to={currentStep.route}>
                    {currentStep.actionLabel}
                  </Link>
                )}
                {currentStep.number < ONBOARDING_STEPS.length ? (
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => {
                      const nextStep = ONBOARDING_STEPS[currentStep.number]
                      if (nextStep) setActiveStep(nextStep.id)
                    }}
                  >
                    Next Step
                  </button>
                ) : null}
              </div>
            </div>
          }
          side={
            <div className="onboarding-step-list">
              {ONBOARDING_STEPS.map((step) => (
                <button
                  key={step.id}
                  type="button"
                  className={`onboarding-step-item${step.id === activeStep ? ' active' : ''}`}
                  onClick={() => setActiveStep(step.id)}
                >
                  <span className={`onboarding-step-number${step.id === activeStep ? ' active' : ''}`}>
                    {step.number}
                  </span>
                  <div className="onboarding-step-text">
                    <strong>{step.title}</strong>
                    <span>{step.duration}</span>
                  </div>
                </button>
              ))}
            </div>
          }
        />
      </PageSection>

      <PageSection
        eyebrow="Quick Reference"
        title="Key concepts"
        description="The fundamentals of how Build works."
      >
        <PageActionGrid>
          {QUICK_REFS.map((ref) => (
            <PageActionTile
              key={ref.id}
              eyebrow="Reference"
              title={<strong>{ref.title}</strong>}
              detail={ref.detail}
              to={ref.route}
              tone={ref.tone}
            />
          ))}
        </PageActionGrid>
      </PageSection>

      <PageSection
        eyebrow="Plan Details"
        title="Available plans"
        description="Build offers Starter, Pro, and Enterprise as self-serve paths, plus Custom for managed rollouts."
      >
        <div className="workspace-card-list">
          {getBuildPlans().map((plan) => (
            <div className="page-inline-state" key={plan.id}>
              <strong>{plan.label}</strong>
              <p>
                <PageTag tone={isSelfServeBuildPlan(plan.id) ? 'success' : 'info'}>
                  {isSelfServeBuildPlan(plan.id) ? 'self-serve' : 'managed'}
                </PageTag>
              </p>
              <p>{plan.summary}</p>
            </div>
          ))}
        </div>
      </PageSection>

      {wizardOpen
        ? createPortal(
            <Suspense fallback={null}>
              <NewProjectWizard onClose={() => setWizardOpen(false)} />
            </Suspense>,
            document.body,
          )
        : null}
    </PageShell>
  )
}
