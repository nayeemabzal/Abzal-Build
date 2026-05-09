import React from 'react'
import { Link } from 'react-router-dom'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageDataRow,
  PageHero,
  PageSection,
  PageShell,
  PageSplitLayout,
  PageStatStrip,
  PageStat,
  PageTag,
} from '../components/page/PageKit'

// ---------------------------------------------------------------------------
// Demo Flow — interactive guided walkthrough
// ---------------------------------------------------------------------------
// A pitch-ready page that walks a prospective user through the full Build
// lifecycle in 8 steps: Lead → Preconstruction → Estimate → Schedule →
// Execute → Finance → Punch/QA → Closeout. Each step links to the real
// page, shows what the module does, and highlights the key features.
// ---------------------------------------------------------------------------

interface DemoStep {
  id: string
  number: number
  phase: string
  title: string
  route: string
  description: string
  highlights: string[]
  duration: string
  roleLabel: string
}

const DEMO_STEPS: DemoStep[] = [
  {
    id: 'lead',
    number: 1,
    phase: 'Pre-Sale',
    title: 'Capture the Lead',
    route: '/clients',
    description:
      'A new prospect reaches out about a kitchen remodel. Add them to the client directory, tag their project type, and set a follow-up date.',
    highlights: [
      'Client lifecycle tracking',
      'Contact history and notes',
      'Property list per client',
      'Follow-up date reminders',
    ],
    duration: '2 min',
    roleLabel: 'Office',
  },
  {
    id: 'precon',
    number: 2,
    phase: 'Preconstruction',
    title: 'Scope the Project',
    route: '/preconstruction',
    description:
      'Walk the site, capture photos and measurements, define the scope of work, and create a preconstruction record that feeds directly into estimating.',
    highlights: [
      'Site walk documentation',
      'Scope definition',
      'Photo and field note capture',
      'Direct feed into estimates',
    ],
    duration: '5 min',
    roleLabel: 'Field + Office',
  },
  {
    id: 'estimate',
    number: 3,
    phase: 'Estimating',
    title: 'Build the Estimate',
    route: '/estimates',
    description:
      'Line-item estimating with cost groups, markup controls, allowances, and alternates. Generate both an internal cost breakdown and a customer-facing proposal.',
    highlights: [
      'Grouped line items with cost codes',
      'Markup and margin controls',
      'Allowance and alternate management',
      'Customer proposal PDF export',
    ],
    duration: '10 min',
    roleLabel: 'Office',
  },
  {
    id: 'schedule',
    number: 4,
    phase: 'Planning',
    title: 'Schedule the Work',
    route: '/schedule',
    description:
      'Build a milestone schedule with predecessor dependencies, assign crews, and flag the critical path. The schedule feeds into daily logs and field dispatch.',
    highlights: [
      'Milestone dependencies',
      'Critical path analysis',
      'Crew and vendor assignments',
      'Calendar integration ready',
    ],
    duration: '5 min',
    roleLabel: 'Office',
  },
  {
    id: 'execute',
    number: 5,
    phase: 'Execution',
    title: 'Run the Job',
    route: '/projects',
    description:
      'The project is live. Daily logs, field photos, permit tracking, RFIs, and crew time all flow into a unified project command workspace.',
    highlights: [
      'Daily log capture (weather, crew, notes)',
      'Permit and inspection tracking',
      'RFI and submittal management',
      'Real-time project health dashboard',
    ],
    duration: 'Ongoing',
    roleLabel: 'Field',
  },
  {
    id: 'finance',
    number: 6,
    phase: 'Finance',
    title: 'Invoice and Track Costs',
    route: '/finance',
    description:
      'Progress invoicing, expense tracking, change orders, and purchase orders. Finance snapshots show budget vs. actual at every phase.',
    highlights: [
      'Progress and milestone invoicing',
      'Expense capture with receipt attach',
      'Change order workflow',
      'Budget vs. actual tracking',
    ],
    duration: '5 min/week',
    roleLabel: 'Office',
  },
  {
    id: 'punch',
    number: 7,
    phase: 'Quality',
    title: 'Punch List and QA',
    route: '/punch-list',
    description:
      'Walk the site with the client, log punch items by room and trade, assign responsible parties, and track completion through final sign-off.',
    highlights: [
      'Room-by-room punch items',
      'Photo documentation',
      'Trade and assignee tracking',
      'Completion percentage dashboard',
    ],
    duration: '3 min/item',
    roleLabel: 'Field',
  },
  {
    id: 'closeout',
    number: 8,
    phase: 'Closeout',
    title: 'Close Out and Deliver',
    route: '/closeout',
    description:
      'Assemble the turnover package — warranties, as-builts, lien waivers, final photos. Generate the client project report and archive the project.',
    highlights: [
      'Warranty tracking and claims',
      'Turnover document assembly',
      'Client project report generation',
      'Project archival workflow',
    ],
    duration: '10 min',
    roleLabel: 'Office',
  },
]

type StepId = (typeof DEMO_STEPS)[number]['id']

export default function DemoFlow() {
  const [activeStepId, setActiveStepId] = React.useState<StepId>('lead')
  const activeStep = DEMO_STEPS.find((s) => s.id === activeStepId) ?? DEMO_STEPS[0]
  const activeIndex = DEMO_STEPS.findIndex((s) => s.id === activeStepId)
  const [completedSteps, setCompletedSteps] = React.useState<Set<StepId>>(new Set())

  const completedCount = completedSteps.size
  const progressPercent = Math.round((completedCount / DEMO_STEPS.length) * 100)

  function markCompleteAndAdvance() {
    setCompletedSteps((prev) => {
      const next = new Set(prev)
      next.add(activeStepId)
      return next
    })
    if (activeIndex < DEMO_STEPS.length - 1) {
      setActiveStepId(DEMO_STEPS[activeIndex + 1].id)
    }
  }

  function resetDemo() {
    setCompletedSteps(new Set())
    setActiveStepId('lead')
  }

  return (
    <PageShell>
      <PageHero
        eyebrow="Product Demo"
        title="End-to-End Project Lifecycle"
        description="Walk through a complete construction project from first contact to final closeout. Each step links to the actual module so you can explore the real interface."
        actions={
          <PageActionBar>
            <button
              type="button"
              className="button"
              onClick={resetDemo}
            >
              Reset Demo
            </button>
            <Link className="button button-secondary" to="/">
              Back to Dashboard
            </Link>
            <Link className="button button-secondary" to="/signup">
              Sign Up Free
            </Link>
          </PageActionBar>
        }
      >
        <PageStatStrip>
          <PageStat
            label="Progress"
            value={`${completedCount} / ${DEMO_STEPS.length}`}
            detail={`${progressPercent}% complete`}
            tone={completedCount === DEMO_STEPS.length ? 'success' : 'info'}
          />
          <PageStat
            label="Current Step"
            value={activeStep.title}
            detail={activeStep.phase}
            tone="neutral"
          />
          <PageStat
            label="Time Estimate"
            value={activeStep.duration}
            detail={activeStep.roleLabel}
            tone="neutral"
          />
          <PageStat
            label="Lifecycle Phase"
            value={activeStep.phase}
            detail={`Step ${activeStep.number} of ${DEMO_STEPS.length}`}
            tone="neutral"
          />
        </PageStatStrip>
      </PageHero>

      {/* Progress bar */}
      <section className="page-section" style={{ paddingBlock: '0' }}>
        <div
          style={{
            display: 'flex',
            gap: '2px',
            height: '4px',
            borderRadius: '2px',
            overflow: 'hidden',
          }}
        >
          {DEMO_STEPS.map((step) => (
            <div
              key={step.id}
              style={{
                flex: 1,
                background: completedSteps.has(step.id)
                  ? 'var(--color-success, #22c55e)'
                  : step.id === activeStepId
                    ? 'var(--color-accent, #3b82f6)'
                    : 'var(--color-border, #333)',
                transition: 'background 0.2s',
              }}
            />
          ))}
        </div>
      </section>

      <PageSplitLayout
        main={
          <>
            {/* Step timeline list */}
            <PageSection
              eyebrow="Walkthrough"
              title="Project Lifecycle Steps"
              description="Select a step to see details. Mark it complete to advance."
            >
              <div className="workspace-card-list">
                {DEMO_STEPS.map((step) => {
                  const isActive = step.id === activeStepId
                  const isCompleted = completedSteps.has(step.id)
                  return (
                    <PageDataRow
                      key={step.id}
                      eyebrow={
                        <span style={{ display: 'flex', gap: '6px', alignItems: 'center' }}>
                          <span
                            style={{
                              display: 'inline-flex',
                              alignItems: 'center',
                              justifyContent: 'center',
                              width: '22px',
                              height: '22px',
                              borderRadius: '50%',
                              fontSize: '11px',
                              fontWeight: 700,
                              background: isCompleted
                                ? 'var(--color-success, #22c55e)'
                                : isActive
                                  ? 'var(--color-accent, #3b82f6)'
                                  : 'var(--color-border, #333)',
                              color: isCompleted || isActive ? '#fff' : 'var(--color-text-muted, #999)',
                            }}
                          >
                            {isCompleted ? '✓' : step.number}
                          </span>
                          {step.phase}
                        </span>
                      }
                      title={<strong>{step.title}</strong>}
                      detail={step.description}
                      meta={
                        <span style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                          <PageTag tone={isCompleted ? 'success' : isActive ? 'info' : 'neutral'}>
                            {isCompleted ? 'complete' : isActive ? 'current' : 'upcoming'}
                          </PageTag>
                          <PageTag tone="neutral">{step.duration}</PageTag>
                          <PageTag tone="neutral">{step.roleLabel}</PageTag>
                        </span>
                      }
                      onClick={() => setActiveStepId(step.id)}
                      active={isActive}
                    />
                  )
                })}
              </div>
            </PageSection>
          </>
        }
        side={
          <div className="page-section">
            {/* Active step detail */}
            <div className="page-section-header">
              <div className="page-section-copy">
                <p className="page-section-eyebrow">
                  Step {activeStep.number} — {activeStep.phase}
                </p>
                <h2 className="page-section-title">{activeStep.title}</h2>
                <p className="page-section-description">{activeStep.description}</p>
              </div>
            </div>

            <div className="page-section-body">
              {/* Highlights */}
              <div style={{ marginBottom: '16px' }}>
                <p
                  style={{
                    fontSize: '11px',
                    fontWeight: 600,
                    textTransform: 'uppercase',
                    letterSpacing: '0.05em',
                    color: 'var(--color-text-muted, #999)',
                    marginBottom: '8px',
                  }}
                >
                  Key Features
                </p>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
                  {activeStep.highlights.map((h) => (
                    <div
                      key={h}
                      style={{
                        padding: '8px 10px',
                        background: 'var(--color-surface-raised, #1a1a1a)',
                        borderRadius: '6px',
                        fontSize: '13px',
                        color: 'var(--color-text, #e5e5e5)',
                        borderLeft: '3px solid var(--color-accent, #3b82f6)',
                      }}
                    >
                      {h}
                    </div>
                  ))}
                </div>
              </div>

              {/* Actions */}
              <PageActionGrid>
                <PageActionTile
                  eyebrow="Explore"
                  title={<strong>Open Module</strong>}
                  detail={`Go to the ${activeStep.title.toLowerCase()} page and explore the interface.`}
                  to={activeStep.route}
                  tone="info"
                />
                <PageActionTile
                  eyebrow="Progress"
                  title={
                    <strong>
                      {completedSteps.has(activeStepId) ? 'Already Complete' : 'Mark Complete'}
                    </strong>
                  }
                  detail={
                    completedSteps.has(activeStepId)
                      ? 'This step is already marked as done.'
                      : 'Mark this step done and advance to the next one.'
                  }
                  onClick={completedSteps.has(activeStepId) ? undefined : markCompleteAndAdvance}
                  tone={completedSteps.has(activeStepId) ? 'success' : 'warning'}
                />
              </PageActionGrid>

              {/* Quick links to related modules */}
              {activeStep.id === 'execute' ? (
                <div style={{ marginTop: '16px' }}>
                  <p
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--color-text-muted, #999)',
                      marginBottom: '8px',
                    }}
                  >
                    Related Modules
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {[
                      { label: 'Daily Logs', to: '/logs' },
                      { label: 'Permits', to: '/permits' },
                      { label: 'RFIs & Submittals', to: '/rfi-submittals' },
                      { label: 'Crew Time', to: '/crew-time' },
                      { label: 'Field Capture', to: '/field-capture' },
                      { label: 'Documents', to: '/documents' },
                    ].map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        style={{
                          padding: '6px 10px',
                          fontSize: '13px',
                          color: 'var(--color-accent, #3b82f6)',
                          textDecoration: 'none',
                          borderRadius: '4px',
                        }}
                      >
                        {link.label} →
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {activeStep.id === 'finance' ? (
                <div style={{ marginTop: '16px' }}>
                  <p
                    style={{
                      fontSize: '11px',
                      fontWeight: 600,
                      textTransform: 'uppercase',
                      letterSpacing: '0.05em',
                      color: 'var(--color-text-muted, #999)',
                      marginBottom: '8px',
                    }}
                  >
                    Related Modules
                  </p>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
                    {[
                      { label: 'Invoices', to: '/invoices' },
                      { label: 'Expenses', to: '/expenses' },
                      { label: 'Change Orders', to: '/change-orders' },
                      { label: 'Purchase Orders', to: '/purchase-orders' },
                      { label: 'Project Outcomes', to: '/project-outcomes' },
                    ].map((link) => (
                      <Link
                        key={link.to}
                        to={link.to}
                        style={{
                          padding: '6px 10px',
                          fontSize: '13px',
                          color: 'var(--color-accent, #3b82f6)',
                          textDecoration: 'none',
                          borderRadius: '4px',
                        }}
                      >
                        {link.label} →
                      </Link>
                    ))}
                  </div>
                </div>
              ) : null}

              {/* Completion summary */}
              {completedCount === DEMO_STEPS.length ? (
                <div
                  style={{
                    marginTop: '20px',
                    padding: '16px',
                    background: 'var(--color-success-bg, #052e16)',
                    borderRadius: '8px',
                    border: '1px solid var(--color-success, #22c55e)',
                    textAlign: 'center',
                  }}
                >
                  <p style={{ fontSize: '15px', fontWeight: 600, color: 'var(--color-success, #22c55e)' }}>
                    Demo Complete
                  </p>
                  <p
                    style={{
                      fontSize: '13px',
                      color: 'var(--color-text-muted, #999)',
                      marginTop: '4px',
                    }}
                  >
                    You've walked through the entire Build lifecycle — from lead capture to project
                    closeout.
                  </p>
                </div>
              ) : null}
            </div>
          </div>
        }
      />
    </PageShell>
  )
}
