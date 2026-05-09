import React from 'react'
import { Link } from 'react-router-dom'
import { PageActionBar, PageShell, PageStatePanel } from './PageKit'
import type { FeatureGateResult } from '../../lib/hooks/useFeatureGate'

interface FeatureGatePanelProps {
  /**
   * Result from `useFeatureGate(moduleKey)`. The panel renders the correct
   * state (loading / error / locked / disabled) based on `gate.status`.
   */
  gate: FeatureGateResult
  /**
   * Human-readable label for the module (e.g. "Communications",
   * "Estimates"). Used in titles and CTAs.
   */
  moduleLabel: string
  /**
   * Optional wrapper — when true, wraps the PageStatePanel in a PageShell.
   * Useful when the gate is the entire page (no workspace shell rendered).
   * Default: true.
   */
  wrapInShell?: boolean
  /**
   * Optional link to the pricing page. Defaults to `/pricing`, which
   * already exists in the route table. Pass `null` to omit the upgrade CTA.
   */
  pricingPath?: string | null
}

/**
 * Renders a PageStatePanel matching the gate's status. Purely additive —
 * it composes existing PageKit primitives and adds no new design
 * vocabulary. Pages can continue to handle `enabled` and `unknown`
 * themselves and only fall through to this component when the gate blocks.
 */
export function FeatureGatePanel({
  gate,
  moduleLabel,
  wrapInShell = true,
  pricingPath = '/pricing',
}: FeatureGatePanelProps) {
  const panel = buildPanel(gate, moduleLabel, pricingPath)
  if (!panel) {
    return null
  }

  if (!wrapInShell) {
    return panel
  }

  return <PageShell>{panel}</PageShell>
}

function buildPanel(
  gate: FeatureGateResult,
  moduleLabel: string,
  pricingPath: string | null,
): React.ReactElement | null {
  switch (gate.status) {
    case 'enabled':
    case 'unknown':
      // Nothing to render — the caller should show the module content.
      return null

    case 'loading':
      return (
        <PageStatePanel
          kind="loading"
          eyebrow="Checking Access"
          title={`Checking access to ${moduleLabel}`}
          detail="Loading the local workspace shell so we can confirm this module is available under the active plan."
        />
      )

    case 'error':
      return (
        <PageStatePanel
          kind="locked"
          eyebrow="Workspace State"
          title="Workspace access is unavailable right now"
          detail={gate.error ?? 'The local workspace shell could not be loaded to verify module access.'}
          actions={
            <PageActionBar compact>
              <button className="button" type="button" onClick={gate.refresh}>
                Retry Local View
              </button>
            </PageActionBar>
          }
        />
      )

    case 'locked':
      return (
        <PageStatePanel
          kind="upgrade"
          eyebrow={gate.suggestedPlanLabel ? 'Upgrade Required' : 'Locked'}
          title={
            gate.suggestedPlanLabel
              ? `${moduleLabel} is available on ${gate.suggestedPlanLabel}`
              : `${moduleLabel} is locked in the current workspace`
          }
          detail={
            gate.flag?.note?.trim()
              ? gate.flag.note
              : gate.suggestedPlanLabel
                ? `Move to ${gate.suggestedPlanLabel} to unlock ${moduleLabel} for this workspace.`
                : `${moduleLabel} is locked. Check admin feature controls or contact support to unlock.`
          }
          actions={
            pricingPath && gate.suggestedPlanLabel ? (
              <PageActionBar compact>
                <Link className="button" to={pricingPath}>
                  View Plans
                </Link>
              </PageActionBar>
            ) : undefined
          }
        />
      )

    case 'disabled':
      return (
        <PageStatePanel
          kind="locked"
          eyebrow="Module Disabled"
          title={`${moduleLabel} is turned off for this workspace`}
          detail={
            gate.flag?.note?.trim()
              ? gate.flag.note
              : `${moduleLabel} has been disabled by an admin. Enable it from the Admin workspace to restore access.`
          }
          actions={
            <PageActionBar compact>
              <Link className="button" to="/admin">
                Open Admin
              </Link>
            </PageActionBar>
          }
        />
      )

    default:
      return null
  }
}
