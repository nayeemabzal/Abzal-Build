import type { BuildBillingSnapshot, BuildPlanId } from '../lib/data/backendTypes'

export interface BuildPlanDefinition {
  id: BuildPlanId
  label: string
  monthlyPriceLabel: string
  annualPriceLabel: string
  seatLabel: string
  storageLabel: string
  selfServe: boolean
  highlight: 'recommended' | 'growth' | 'premium' | 'managed'
  summary: string
  ctaLabel: string
  features: string[]
}

const buildPlans: BuildPlanDefinition[] = [
  {
    id: 'starter',
    label: 'Starter',
    monthlyPriceLabel: '$39 / month',
    annualPriceLabel: '$31 / month billed annually',
    seatLabel: '1 office seat + 2 field seats',
    storageLabel: '25 GB storage',
    selfServe: true,
    highlight: 'recommended',
    summary: 'Self-serve setup for solo builders and lean renovation teams.',
    ctaLabel: 'Start Starter',
    features: [
      'Project queue, documents, schedule, and field capture',
      'Owner updates, daily logs, permits, and punch basics',
      'Project-linked budgeting and billing posture',
    ],
  },
  {
    id: 'pro',
    label: 'Pro',
    monthlyPriceLabel: '$129 / month',
    annualPriceLabel: '$109 / month billed annually',
    seatLabel: '4 office seats + 8 field seats',
    storageLabel: '150 GB storage',
    selfServe: true,
    highlight: 'growth',
    summary: 'Self-serve operations workspace for active contractor and remodel teams.',
    ctaLabel: 'Choose Pro',
    features: [
      'Team, vendors, purchase orders, crew time, and communications',
      'Budget-only, hybrid, and revenue project financial modes',
      'Learning Center, templates, and company rollout controls',
    ],
  },
  {
    id: 'enterprise',
    label: 'Enterprise',
    monthlyPriceLabel: '$349 / month',
    annualPriceLabel: '$299 / month billed annually',
    seatLabel: '12 office seats + 25 field seats',
    storageLabel: '600 GB storage',
    selfServe: true,
    highlight: 'premium',
    summary: 'Self-serve scale for larger builders that still want direct checkout and plan control.',
    ctaLabel: 'Start Enterprise',
    features: [
      'Expanded seats and storage',
      'Priority rollout guides and deeper admin readiness',
      'Higher-volume project, document, and field-proof posture',
    ],
  },
  {
    id: 'custom',
    label: 'Custom',
    monthlyPriceLabel: 'Tailored pricing',
    annualPriceLabel: 'Managed agreement',
    seatLabel: 'Custom seat design',
    storageLabel: 'Custom storage and rollout',
    selfServe: false,
    highlight: 'managed',
    summary: 'Support-led rollout for tailored controls, migration help, or custom service needs.',
    ctaLabel: 'Talk To Build',
    features: [
      'Managed rollout planning',
      'Tailored storage and support posture',
      'Custom implementation and migration guidance',
    ],
  },
]

const planRank: Record<BuildPlanId, number> = {
  starter: 1,
  pro: 2,
  enterprise: 3,
  custom: 4,
}

export function getBuildPlans() {
  return buildPlans
}

export function getBuildPlan(planId: BuildPlanId) {
  return buildPlans.find((plan) => plan.id === planId) ?? buildPlans[0]
}

export function isSelfServeBuildPlan(planId: BuildPlanId) {
  return getBuildPlan(planId).selfServe
}

export function getBuildPlanChangeDirection(
  currentPlanId: BuildPlanId,
  nextPlanId: BuildPlanId,
) {
  if (currentPlanId === nextPlanId) {
    return 'current' as const
  }

  if (planRank[nextPlanId] > planRank[currentPlanId]) {
    return 'upgrade' as const
  }

  return 'downgrade' as const
}

export function getBuildPlanActionLabel(
  currentPlanId: BuildPlanId | null,
  nextPlanId: BuildPlanId,
) {
  const plan = getBuildPlan(nextPlanId)

  if (!currentPlanId) {
    return plan.selfServe ? plan.ctaLabel : 'Request Custom Rollout'
  }

  if (currentPlanId === nextPlanId) {
    return 'Current Plan'
  }

  const direction = getBuildPlanChangeDirection(currentPlanId, nextPlanId)

  if (!plan.selfServe) {
    return 'Request Managed Change'
  }

  if (direction === 'upgrade') {
    return `Upgrade To ${plan.label}`
  }

  return `Move To ${plan.label}`
}

export function getBuildPlanStatusNote(snapshot: BuildBillingSnapshot) {
  const plan = getBuildPlan(snapshot.activePlanId)

  if (snapshot.contactModel === 'managed' || !plan.selfServe) {
    return 'Custom remains managed-only. Starter, Pro, and Enterprise stay self-serve.'
  }

  if (snapshot.status === 'trialing' && snapshot.trialEndsAt) {
    return `${plan.label} is self-serve and still in trial through ${snapshot.trialEndsAt}.`
  }

  if (snapshot.status === 'past-due') {
    return `${plan.label} stays self-serve, but billing attention is needed before storage and seat growth continue cleanly.`
  }

  return `${plan.label} is active under the self-serve plan model with direct upgrade and billing control.`
}
