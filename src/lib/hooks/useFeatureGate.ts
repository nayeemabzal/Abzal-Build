import type { BuildFeatureFlagRecord, BuildModuleKey, BuildPlanId } from '../data/backendTypes'
import { getBuildPlan, getBuildPlans } from '../../config/buildPlans'
import { useBuildView } from './useBuildView'

/**
 * Feature gate status for a single module.
 *
 * - `loading`  — workspace shell is still being fetched
 * - `error`    — workspace shell failed to load
 * - `unknown`  — workspace shell loaded, but no flag exists for this module
 *                (treated as allowed; a missing flag should not block a user)
 * - `enabled`  — flag present and enabled; user can access the module
 * - `disabled` — flag present and disabled, not upgrade-related
 *                (e.g. an admin-draft turn-off)
 * - `locked`   — flag present and locked; module is blocked pending a plan
 *                change or admin action
 */
export type FeatureGateStatus =
  | 'loading'
  | 'error'
  | 'unknown'
  | 'enabled'
  | 'disabled'
  | 'locked'

export interface FeatureGateResult {
  status: FeatureGateStatus
  flag: BuildFeatureFlagRecord | null
  activePlanId: BuildPlanId | null
  /**
   * Human-readable label for the next plan a user could move to to unlock
   * the module. `null` when unknown (flag missing, no self-serve path, or
   * already on the highest self-serve plan).
   */
  suggestedPlanLabel: string | null
  error: string | null
  refresh: () => void
}

/**
 * Determine whether a module should render. Works off the workspace shell
 * feature flags that already exist in the repository — does not fabricate
 * backend completeness, does not introduce new data paths.
 *
 * Usage:
 *
 * ```tsx
 * const gate = useFeatureGate('estimates')
 * if (gate.status === 'locked') return <FeatureGatePanel gate={gate} />
 * ```
 *
 * Intentionally additive. Pages can continue to use `useBuildView` as they
 * already do; this hook layers a plan-gate check on top without changing
 * their existing loading/empty patterns.
 */
export function useFeatureGate(moduleKey: BuildModuleKey): FeatureGateResult {
  const { value, loading, error, refresh } = useBuildView(
    (provider) => provider.services.workspace.getWorkspaceShellView(),
    [moduleKey],
  )

  if (loading && !value) {
    return {
      status: 'loading',
      flag: null,
      activePlanId: null,
      suggestedPlanLabel: null,
      error: null,
      refresh,
    }
  }

  if (!value) {
    return {
      status: 'error',
      flag: null,
      activePlanId: null,
      suggestedPlanLabel: null,
      error: error ?? 'The workspace shell could not be loaded.',
      refresh,
    }
  }

  const activePlanId = value.billingSnapshot.activePlanId
  const flag = value.featureFlags.find((entry) => entry.moduleKey === moduleKey) ?? null

  if (!flag) {
    return {
      status: 'unknown',
      flag: null,
      activePlanId,
      suggestedPlanLabel: null,
      error: null,
      refresh,
    }
  }

  if (flag.locked) {
    return {
      status: 'locked',
      flag,
      activePlanId,
      suggestedPlanLabel: pickSuggestedPlanLabel(activePlanId, flag),
      error: null,
      refresh,
    }
  }

  if (!flag.enabled) {
    return {
      status: 'disabled',
      flag,
      activePlanId,
      suggestedPlanLabel: null,
      error: null,
      refresh,
    }
  }

  return {
    status: 'enabled',
    flag,
    activePlanId,
    suggestedPlanLabel: null,
    error: null,
    refresh,
  }
}

/**
 * Pick the next self-serve plan above the active one. This is a deliberate
 * best-effort — the backend does not yet carry an explicit
 * "required plan" per module flag, so we default to "next tier up".
 *
 * Returns `null` when no plan change would plausibly help (e.g. already on
 * the highest self-serve plan, or active plan is unknown).
 */
function pickSuggestedPlanLabel(
  activePlanId: BuildPlanId | null,
  flag: BuildFeatureFlagRecord,
): string | null {
  // `admin-draft` locks come from internal controls, not plan capacity.
  if (flag.source === 'admin-draft') {
    return null
  }

  const plans = getBuildPlans()
  const selfServePlans = plans.filter((plan) => plan.selfServe)
  if (selfServePlans.length === 0) {
    return null
  }

  if (!activePlanId) {
    return selfServePlans[0]?.label ?? null
  }

  const activeIndex = selfServePlans.findIndex((plan) => plan.id === activePlanId)
  if (activeIndex < 0) {
    // Active plan is managed/custom — there is no self-serve upgrade path.
    return null
  }
  if (activeIndex >= selfServePlans.length - 1) {
    // Already on the top self-serve tier.
    return null
  }

  const nextPlan = selfServePlans[activeIndex + 1]
  return nextPlan?.label ?? getBuildPlan(nextPlan?.id ?? 'pro').label
}
