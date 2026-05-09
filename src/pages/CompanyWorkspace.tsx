import React from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import BillingTrustCard from '../components/workspace/BillingTrustCard'
import {
  getBuildPlan,
  getBuildPlanActionLabel,
  getBuildPlans,
} from '../config/buildPlans'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageDataRow,
  PageInlineState,
  PageSection,
  PageShell,
  PageSplitLayout,
  PageStateGrid,
  PageStatePanel,
  PageStat,
  PageTag,
} from '../components/page/PageKit'
import {
  ProjectsWorkspaceShell,
  ProjectsCommandHeader,
  ProjectsStatusStrip,
  ProjectsModeRail,
  ProjectsActivePane,
  ProjectsContextRail,
  ProjectsPanelSection,
  ProjectsWorkspaceFeed,
  ProjectsWorkspaceFeedRow,
} from '../components/projects/ProjectsWorkspaceLayout'
import type { ProjectsStatusItem } from '../components/projects/ProjectsWorkspaceLayout'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency, formatLongDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getTristateTone,
  getFeatureTone,
  getRouteTone,
  getOverrideTone,
  getSeverityTone,
  getBillingStatusTone,
  getUsageTone,
} from '../utils/toneMappers'

type CompanyWorkspaceSectionId =
  | 'overview'
  | 'billing'
  | 'defaults'
  | 'controls'
  | 'oversight'

const COMPANY_WORKSPACE_SECTIONS: Array<{
  id: CompanyWorkspaceSectionId
  label: string
  detail: string
}> = [
  {
    id: 'overview',
    label: 'Overview',
    detail: 'Profile, setup progress, plan trust, and team posture.',
  },
  {
    id: 'billing',
    label: 'Plan & Billing',
    detail: 'Plan rules, seat and storage headroom, and billing trust.',
  },
  {
    id: 'defaults',
    label: 'Defaults',
    detail: 'Schedule, finance, document, and communication defaults for new work.',
  },
  {
    id: 'controls',
    label: 'Controls',
    detail: 'Module posture, route readiness, and admin-preview controls.',
  },
  {
    id: 'oversight',
    label: 'Oversight',
    detail: 'Recent events, workspace signals, and blocked admin states.',
  },
]

export default function CompanyWorkspace() {
  const { value, loading, error, refresh } = useBuildView(
    async (provider) => {
      const [companyWorkspace, estimateWorkspace] = await Promise.all([
        provider.services.workspace.getCompanyWorkspaceView(),
        provider.services.estimates.getEstimateWorkspace(),
      ])

      return {
        ...companyWorkspace,
        estimateWorkspace,
      }
    },
    [],
  )
  const [activeSection, setActiveSection] =
    React.useState<CompanyWorkspaceSectionId>('overview')

  // Sub-tabs inside the Defaults lane. Split the long card stack into
  // focused sub-surfaces so Defaults stops feeling like a long-scroll
  // admin page. Canonical-pattern item: sub-tabs inside lanes.
  type DefaultsSubTab = 'identity' | 'operational' | 'estimating' | 'documents'
  const DEFAULTS_SUB_TABS: Array<{ id: DefaultsSubTab; label: string; detail: string }> = [
    { id: 'identity', label: 'Identity', detail: 'Legal name, trade, timezone, provider posture.' },
    { id: 'operational', label: 'Operational', detail: 'Schedule, finance, communication defaults + preset watch.' },
    { id: 'estimating', label: 'Estimating', detail: 'Estimate templates, markup posture, proposal framing.' },
    { id: 'documents', label: 'Documents', detail: 'Company packets, policy records, document governance.' },
  ]
  const [activeDefaultsTab, setActiveDefaultsTab] =
    React.useState<DefaultsSubTab>('identity')

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading company workspace" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Company workspace is not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return a company overview in the current local mode.'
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

  const ownerAndAdminAccounts = value.userAccounts.filter(
    (entry) => entry.accountType === 'owner-admin' || entry.accountType === 'office-admin',
  )
  const setupWatchItems = value.setupChecklist.filter((item) => item.status !== 'ready')
  const presetWatchItems = value.presetLanes.slice(0, 6)
  const nextSetupItem =
    value.setupChecklist.find((item) => item.label === value.setupProgress.nextStepLabel) ?? null
  const currentPlan = getBuildPlan(value.billingSnapshot.activePlanId)
  const seatUsageTone = getUsageTone(
    value.billingSnapshot.billableSeatCount,
    value.billingSnapshot.seatAllowance,
  )
  const storageUsageTone = getUsageTone(
    value.billingSnapshot.storageUsedGb,
    value.billingSnapshot.storageAllowanceGb,
  )
  const seatUsagePercent = value.billingSnapshot.seatAllowance
    ? Math.round(
        (value.billingSnapshot.billableSeatCount / value.billingSnapshot.seatAllowance) * 100,
      )
    : 0
  const storageUsagePercent = value.billingSnapshot.storageAllowanceGb
    ? Math.round(
        (value.billingSnapshot.storageUsedGb / value.billingSnapshot.storageAllowanceGb) * 100,
      )
    : 0
  const settingsPresetCount =
    value.defaults.financePresetKeys.length +
    value.defaults.schedulePresetKeys.length +
    value.defaults.documentGovernanceKeys.length +
    value.defaults.communicationPresetKeys.length
  const businessDocumentControlCount =
    value.defaults.documentGovernanceKeys.length + value.defaults.communicationPresetKeys.length
  const estimatingDefaultCount =
    value.defaults.estimateMarkupProfileKeys.length + value.defaults.estimateProposalTermKeys.length
  const estimateWorkspace = value.estimateWorkspace
  const estimateWatchItems = estimateWorkspace.items.filter(
    (item) => item.focusTone !== 'success',
  )
  const adminSurfaceCount = 4
  const setupPreviewItems = (setupWatchItems.length
    ? setupWatchItems
    : value.setupChecklist.slice(0, 4)
  ).slice(0, 4)

  // Build status strip items
  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'active-projects',
      label: 'Active Projects',
      value: String(value.summary.activeProjects),
      detail: 'Current work still tied to live contractor delivery',
      tone: 'info',
    },
    {
      id: 'office-users',
      label: 'Office Users',
      value: String(value.summary.officeUsers),
      detail: 'Owner/admin accounts shaping company-side controls',
      tone: 'neutral',
    },
    {
      id: 'setup-progress',
      label: 'Setup Progress',
      value: `${value.setupProgress.completionPercent}%`,
      detail: `${value.setupProgress.readyStages} ready, ${value.setupProgress.watchStages} watch`,
      tone: value.setupProgress.blockedStages > 0 ? 'warning' : 'success',
    },
    {
      id: 'active-plan',
      label: 'Active Plan',
      value: currentPlan.label,
      detail: `${value.billingSnapshot.contactModel} ${value.billingSnapshot.interval} billing`,
      tone: getBillingStatusTone(value.billingSnapshot.status),
    },
    {
      id: 'seats',
      label: 'Seats',
      value: `${value.billingSnapshot.billableSeatCount}/${value.billingSnapshot.seatAllowance}`,
      detail: `${seatUsagePercent}% of current seat envelope`,
      tone: seatUsageTone,
    },
    {
      id: 'storage',
      label: 'Storage',
      value: `${value.billingSnapshot.storageUsedGb}/${value.billingSnapshot.storageAllowanceGb} GB`,
      detail: `${storageUsagePercent}% of pooled workspace storage`,
      tone: storageUsageTone,
    },
    {
      id: 'pending-approvals',
      label: 'Pending Approvals',
      value: String(value.summary.pendingApprovals),
      detail: 'Owner/client approvals still visible at company level',
      tone: value.summary.pendingApprovals > 0 ? 'warning' : 'success',
    },
    {
      id: 'estimate-templates',
      label: 'Estimate Templates',
      value: String(estimateWorkspace.templates.length),
      detail: 'Starter template packs now visible from the company layer',
      tone: 'info',
    },
    {
      id: 'markup-profiles',
      label: 'Markup Profiles',
      value: String(estimateWorkspace.markupProfiles.length),
      detail: 'Pricing defaults staged for the embedded estimator',
      tone: 'warning',
    },
    {
      id: 'upcoming-inspections',
      label: 'Upcoming Inspections',
      value: String(value.summary.upcomingInspections),
      detail: 'Permits and inspections still flowing through active work',
      tone: value.summary.upcomingInspections > 0 ? 'info' : 'neutral',
    },
    {
      id: 'guard-ready-routes',
      label: 'Guard Ready Routes',
      value: String(value.summary.guardReadyRoutes),
      detail: 'Company surfaces already structured for route gating later',
      tone: 'warning',
    },
    {
      id: 'admin-ready-controls',
      label: 'Admin Ready Controls',
      value: String(value.summary.adminReadyControls),
      detail: 'Feature and oversight controls already staged for admin review',
      tone: 'info',
    },
  ]

  return (
    <ProjectsWorkspaceShell>
      <ProjectsCommandHeader
        title="Company Workspace"
        subtitle="Identity, defaults, team access, plan trust, and admin oversight."
        actions={
          <PageActionBar>
            <Link className="button" to="/team">
              Team
            </Link>
            <Link className="button button-secondary" to="/settings?entry=company">
              Settings
            </Link>
            <Link className="button button-secondary" to="/activity?entry=company&lane=workspace">
              Activity
            </Link>
            <Link className="button button-secondary" to="/pricing">
              Pricing
            </Link>
          </PageActionBar>
        }
      />

      <ProjectsStatusStrip items={statusItems} />

      <div className="projects-workspace-body">
        <ProjectsModeRail>
          <div className="projects-mode-rail-buttons">
            {COMPANY_WORKSPACE_SECTIONS.map((section) => (
              <button
                key={section.id}
                type="button"
                className={activeSection === section.id ? 'tab-button tab-button-active' : 'tab-button'}
                onClick={() => setActiveSection(section.id)}
                aria-pressed={activeSection === section.id}
              >
                {section.label}
              </button>
            ))}
          </div>
          <div className="projects-mode-rail-note">
            {COMPANY_WORKSPACE_SECTIONS.find((s) => s.id === activeSection)?.detail}
          </div>
        </ProjectsModeRail>

        <ProjectsActivePane title={COMPANY_WORKSPACE_SECTIONS.find((s) => s.id === activeSection)?.label || 'Overview'}>
          {activeSection === 'overview' && (
            <>
              <div className="workspace-compact-actions">
                <PageActionGrid>
                  <PageActionTile
                    eyebrow="Setup"
                    title={<strong>Resume Company Rollout</strong>}
                    detail={value.setupProgress.nextStepDetail}
                    context={value.setupProgress.nextStepLabel}
                    to={value.setupProgress.nextStepRoute ?? '/company-workspace'}
                    tone={value.setupProgress.blockedStages > 0 ? 'danger' : 'warning'}
                  />
                  <PageActionTile
                    eyebrow="Team & Access"
                    title={<strong>Open Team And Access</strong>}
                    detail="Review employees, office users, seat posture, and access coverage without leaving the company layer."
                    context={`${ownerAndAdminAccounts.length} owner/admin account${
                      ownerAndAdminAccounts.length === 1 ? '' : 's'
                    } already staged`}
                    to="/team"
                    tone="info"
                  />
                  <PageActionTile
                    eyebrow="Defaults"
                    title={<strong>Tune Reusable Defaults</strong>}
                    detail="Keep estimating, communication presets, finance controls, schedule defaults, and document governance aligned before new projects start."
                    context={`${settingsPresetCount + estimatingDefaultCount} preset and estimating controls visible across the current workspace`}
                    onClick={() => setActiveSection('defaults')}
                    tone="success"
                  />
                  <PageActionTile
                    eyebrow="Plan & Billing"
                    title={<strong>Review Plan And Storage</strong>}
                    detail="Keep seats, storage, and self-serve billing posture visible from the same company workspace."
                    context={`${value.billingSnapshot.billableSeatCount}/${value.billingSnapshot.seatAllowance} seats · ${value.billingSnapshot.storageUsedGb}/${value.billingSnapshot.storageAllowanceGb} GB`}
                    onClick={() => setActiveSection('billing')}
                    tone={getBillingStatusTone(value.billingSnapshot.status)}
                  />
                  <PageActionTile
                    eyebrow="Oversight"
                    title={<strong>Inspect Company Signals</strong>}
                    detail="See workspace activity, admin-ready controls, and cross-module signals without bouncing between settings notes."
                    context={`${value.summary.guardReadyRoutes} guard-ready routes · ${value.summary.adminReadyControls} admin-ready controls`}
                    onClick={() => setActiveSection('oversight')}
                    tone="warning"
                  />
                </PageActionGrid>
              </div>

              {/* Admin readiness tiles — ported from Volt 2026-04-18 */}
              <div className="workspace-readiness-grid">
                <div className="workspace-readiness-tile" data-tone={value.setupProgress.completionPercent >= 80 ? 'success' : 'warning'}>
                  <span className="workspace-readiness-label">Identity</span>
                  <strong className="workspace-readiness-value">{value.setupProgress.completionPercent >= 80 ? 'Ready' : 'Needs Work'}</strong>
                  <span className="workspace-readiness-detail">
                    {value.setupProgress.completionPercent >= 80
                      ? 'Company identity and setup are in good shape'
                      : `${value.setupProgress.completionPercent}% setup — identity is still incomplete`}
                  </span>
                </div>
                <div className="workspace-readiness-tile" data-tone={ownerAndAdminAccounts.length > 0 ? 'info' : 'warning'}>
                  <span className="workspace-readiness-label">Team Access</span>
                  <strong className="workspace-readiness-value">
                    {ownerAndAdminAccounts.length > 0 ? `${ownerAndAdminAccounts.length} Admin${ownerAndAdminAccounts.length === 1 ? '' : 's'}` : 'None'}
                  </strong>
                  <span className="workspace-readiness-detail">
                    {ownerAndAdminAccounts.length > 0 ? 'Owner/admin accounts already staged' : 'No admin accounts — invite your first user'}
                  </span>
                </div>
                <div className="workspace-readiness-tile" data-tone={settingsPresetCount > 0 ? 'success' : 'neutral'}>
                  <span className="workspace-readiness-label">Defaults</span>
                  <strong className="workspace-readiness-value">
                    {settingsPresetCount > 0 ? 'Ready' : 'Review'}
                  </strong>
                  <span className="workspace-readiness-detail">
                    {settingsPresetCount > 0
                      ? `${settingsPresetCount + estimatingDefaultCount} preset controls active`
                      : 'Starter defaults need review before new projects start'}
                  </span>
                </div>
                <div className="workspace-readiness-tile" data-tone={getBillingStatusTone(value.billingSnapshot.status)}>
                  <span className="workspace-readiness-label">Billing</span>
                  <strong className="workspace-readiness-value">
                    {currentPlan.label}
                  </strong>
                  <span className="workspace-readiness-detail">
                    {`${value.billingSnapshot.billableSeatCount} seat${value.billingSnapshot.billableSeatCount === 1 ? '' : 's'} · ${value.billingSnapshot.storageUsedGb} GB`}
                  </span>
                </div>
              </div>

              {/* Inline team roster — keep access visible without leaving the workspace */}
              <Card title="Team Roster" subtitle={`${value.employees.length} team members · ${ownerAndAdminAccounts.length} admin accounts`}>
                <div className="stack">
                  <div className="workspace-card-list">
                    {value.employees.slice(0, 6).map((emp) => {
                      const account = value.userAccounts.find((ua) => ua.employeeId === emp.id)
                      return (
                        <PageDataRow
                          key={emp.id}
                          to="/team"
                          title={
                            <div className="row-title">
                              <strong>{emp.displayName}</strong>
                              <Badge tone={account?.status === 'active' ? 'success' : account?.status === 'invited' ? 'warning' : 'neutral'}>
                                {account?.status ?? 'no account'}
                              </Badge>
                              <PageTag tone="neutral">{emp.role}</PageTag>
                            </div>
                          }
                          detail={`${emp.email} · ${emp.laborClass ?? emp.role}`}
                          side={
                            account ? (
                              <PageTag tone={account.accountType === 'owner-admin' ? 'info' : 'neutral'}>
                                {account.accountType}
                              </PageTag>
                            ) : (
                              <PageTag tone="warning">invite pending</PageTag>
                            )
                          }
                        />
                      )
                    })}
                  </div>
                  {value.employees.length > 6 ? (
                    <PageInlineState
                      tone="neutral"
                      title={`${value.employees.length - 6} more team members`}
                      detail="Open the full Team surface for complete roster, access, and seat coverage."
                    />
                  ) : null}
                  <PageActionBar compact>
                    <Link className="button" to="/team">Full Team Roster</Link>
                    <Link className="button button-secondary" to="/settings?entry=company&editor=access">Access Policies</Link>
                  </PageActionBar>
                </div>
              </Card>

              {/* Document governance inline — keep packet + storage posture visible */}
              <Card title="Document Governance" subtitle={`${businessDocumentControlCount} active controls · ${value.billingSnapshot.storageUsedGb}/${value.billingSnapshot.storageAllowanceGb} GB storage`}>
                <div className="stack">
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span>Visible docs</span>
                      <strong>{value.summary.visibleDocuments}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Governance keys</span>
                      <strong>{value.defaults.documentGovernanceKeys.length}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Communication presets</span>
                      <strong>{value.defaults.communicationPresetKeys.length}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Storage used</span>
                      <strong>{storageUsagePercent}%</strong>
                    </div>
                  </div>
                  {value.defaults.documentGovernanceKeys.length > 0 ? (
                    <div className="page-pill-row">
                      {value.defaults.documentGovernanceKeys.map((key) => (
                        <span className="chip chip-static" key={key}>{key}</span>
                      ))}
                    </div>
                  ) : null}
                  <PageActionBar compact>
                    <Link className="button" to="/documents?entry=company&focus=signed&view=List">Open Documents</Link>
                    <Link className="button button-secondary" to="/settings?entry=company&editor=document-governance">Governance Settings</Link>
                  </PageActionBar>
                </div>
              </Card>

              <div className="dashboard-secondary-grid">
                <Card title="Company Setup Progress" subtitle="How far the local company layer has moved toward live readiness.">
                  <div className="stack">
                    <ProgressBar value={value.setupProgress.completionPercent} label="Shared-core setup" />
                    <div className="mini-stat-grid">
                      <div className="phase-mini-stat">
                        <span>Ready</span>
                        <strong>{value.setupProgress.readyStages}</strong>
                      </div>
                      <div className="phase-mini-stat">
                        <span>Watch</span>
                        <strong>{value.setupProgress.watchStages}</strong>
                      </div>
                      <div className="phase-mini-stat">
                        <span>Blocked</span>
                        <strong>{value.setupProgress.blockedStages}</strong>
                      </div>
                      <div className="phase-mini-stat">
                        <span>Total Stages</span>
                        <strong>{value.setupProgress.totalStages}</strong>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card title="Next Recommended Move" subtitle="Use this to keep the setup order visible between passes.">
                  <div className="stack">
                    <PageStatePanel
                      kind={value.setupProgress.blockedStages > 0 ? 'upgrade' : 'empty'}
                      eyebrow="Next Setup Step"
                      title={value.setupProgress.nextStepLabel}
                      detail={value.setupProgress.nextStepDetail}
                      actions={
                        <PageActionBar compact>
                          {value.setupProgress.nextStepRoute ? (
                            <Link className="button" to={value.setupProgress.nextStepRoute}>
                              Open Related Surface
                            </Link>
                          ) : null}
                          <Link className="button button-secondary" to="/settings?entry=company">
                            Review Defaults
                          </Link>
                        </PageActionBar>
                      }
                    />
                  </div>
                </Card>
              </div>

              <div className="workspace-card-list">
                {value.setupChecklist.map((item) => (
                  <PageDataRow
                    key={item.id}
                    to={item.route}
                    title={
                      <div className="row-title">
                        <strong>{item.label}</strong>
                        <Badge tone={getTristateTone(item.status)}>{item.status}</Badge>
                      </div>
                    }
                    detail={item.detail}
                    side={
                      item.route ? <PageTag tone="neutral">Open</PageTag> : <PageTag tone="neutral">Blocked</PageTag>
                    }
                  />
                ))}
              </div>

              <div className="workspace-feature-grid workspace-feature-grid-single">
                <Card
                  title="Admin Surface Handoff"
                  subtitle="Use routed company surfaces for deeper control work instead of overloading this page."
                >
                  <div className="stack">
                    <div className="workspace-card-list">
                      <PageDataRow
                        to="/team"
                        eyebrow="Team"
                        title={<strong>People, seats, and office coverage</strong>}
                        detail="Review owner/admin accounts, field users, and seat posture from the dedicated team surface."
                        side={<PageTag tone="info">people</PageTag>}
                      />
                      <PageDataRow
                        to="/settings?entry=company&editor=document-governance"
                        eyebrow="Settings"
                        title={<strong>Defaults, templates, and route posture</strong>}
                        detail="Open the shared defaults hub for finance, schedule, communication, and route-ready controls."
                        side={<PageTag tone="success">defaults</PageTag>}
                      />
                      <PageDataRow
                        to="/communications?entry=company&view=templates&focus=owner-updates"
                        eyebrow="Communications"
                        title={<strong>Message presets and shared follow-through</strong>}
                        detail="Keep office-side communication templates, handoff sequences, and shared outreach visible."
                        side={<PageTag tone="neutral">messages</PageTag>}
                      />
                      <PageDataRow
                        to="/activity?entry=company&lane=admin"
                        eyebrow="Activity"
                        title={<strong>Admin-ready history and review</strong>}
                        detail="Use the routed activity surface for deeper audit-style review instead of repeating every event here."
                        side={<PageTag tone="warning">oversight</PageTag>}
                      />
                    </div>
                    <div className="detail-grid">
                      <div className="detail-item">
                        <span>Enabled modules</span>
                        <strong>{value.summary.enabledModules}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Locked modules</span>
                        <strong>{value.summary.lockedModules}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Guard-ready routes</span>
                        <strong>{value.summary.guardReadyRoutes}</strong>
                      </div>
                      <div className="detail-item">
                        <span>Admin surfaces</span>
                        <strong>{adminSurfaceCount}</strong>
                      </div>
                    </div>
                    <PageActionBar compact>
                      <Link className="button" to="/settings?entry=company&editor=document-governance">
                        Open Settings
                      </Link>
                      <Link className="button button-secondary" to="/team">
                        Open Team
                      </Link>
                    </PageActionBar>
                  </div>
                </Card>
              </div>
            </>
          )}


          {activeSection === 'billing' && (
            <PageSplitLayout
              main={
                <div className="page-stack">
                  <BillingTrustCard snapshot={value.billingSnapshot} />
                  <Card
                    title="Plan Rules Stay Centralized"
                    subtitle="This is the same Build plan posture now used across pricing, signup, and workspace billing helpers."
                  >
                    <div className="workspace-card-list">
                      {getBuildPlans().map((plan) => (
                        <PageDataRow
                          key={plan.id}
                          title={
                            <div className="row-title">
                              <strong>{plan.label}</strong>
                              <PageTag tone={plan.selfServe ? 'success' : 'info'}>
                                {plan.selfServe ? 'self-serve' : 'managed'}
                              </PageTag>
                              {plan.id === value.billingSnapshot.activePlanId ? (
                                <Badge tone="success">current</Badge>
                              ) : null}
                            </div>
                          }
                          detail={plan.summary}
                          meta={
                            <>
                              <span>{plan.seatLabel}</span>
                              <span>{plan.storageLabel}</span>
                            </>
                          }
                        />
                      ))}
                    </div>
                  </Card>
                </div>
              }
              side={
                <div className="page-stack">
                  <Card
                    title="Capacity Watch"
                    subtitle="Seat and storage posture stays visible from the same company admin layer."
                  >
                    <div className="workspace-card-list">
                      <PageDataRow
                        eyebrow="Current plan"
                        title={<strong>{currentPlan.label}</strong>}
                        detail={`${value.billingSnapshot.contactModel} ${value.billingSnapshot.interval} billing`}
                        side={
                          <Badge tone={getBillingStatusTone(value.billingSnapshot.status)}>
                            {value.billingSnapshot.status}
                          </Badge>
                        }
                      />
                      <PageDataRow
                        eyebrow="Seats"
                        title={
                          <strong>{`${value.billingSnapshot.billableSeatCount} / ${value.billingSnapshot.seatAllowance}`}</strong>
                        }
                        detail={`${seatUsagePercent}% of the current seat envelope is in use.`}
                        side={<PageTag tone={seatUsageTone}>{seatUsageTone}</PageTag>}
                      />
                      <PageDataRow
                        eyebrow="Storage"
                        title={
                          <strong>{`${value.billingSnapshot.storageUsedGb} / ${value.billingSnapshot.storageAllowanceGb} GB`}</strong>
                        }
                        detail={`${storageUsagePercent}% of the current pooled workspace allowance is in use.`}
                        side={<PageTag tone={storageUsageTone}>{storageUsageTone}</PageTag>}
                      />
                      <PageDataRow
                        eyebrow="Next invoice"
                        title={
                          <strong>
                            {value.billingSnapshot.nextInvoiceDate
                              ? formatLongDate(value.billingSnapshot.nextInvoiceDate)
                              : 'No invoice date staged'}
                          </strong>
                        }
                        detail={value.billingSnapshot.note}
                      />
                    </div>
                  </Card>

                  <PageStatePanel
                    kind={
                      value.billingSnapshot.contactModel === 'managed' ? 'upgrade' : 'empty'
                    }
                    eyebrow="Billing Trust"
                    title={
                      value.billingSnapshot.contactModel === 'managed'
                        ? 'Custom stays managed on purpose'
                        : `${currentPlan.label} stays self-serve`
                    }
                    detail={
                      value.billingSnapshot.contactModel === 'managed'
                        ? 'Custom rollout stays support-led for tailored controls, migration help, or special storage and service posture.'
                        : 'Starter, Pro, and Enterprise no longer need a sales-led detour. The company workspace keeps that billing posture visible and consistent.'
                    }
                  />
                </div>
              }
            />
          )}

          {activeSection === 'defaults' && (
            <>
              <div className="tab-bar workspace-sub-tab-bar">
                {DEFAULTS_SUB_TABS.map((subTab) => (
                  <button
                    key={subTab.id}
                    type="button"
                    onClick={() => setActiveDefaultsTab(subTab.id)}
                    className={
                      activeDefaultsTab === subTab.id ? 'tab-button tab-button-active' : 'tab-button'
                    }
                    aria-pressed={activeDefaultsTab === subTab.id}
                  >
                    {subTab.label}
                  </button>
                ))}
              </div>
              <PageInlineState
                tone="info"
                title={DEFAULTS_SUB_TABS.find((tab) => tab.id === activeDefaultsTab)?.label ?? 'Defaults'}
                detail={
                  DEFAULTS_SUB_TABS.find((tab) => tab.id === activeDefaultsTab)?.detail ??
                  'Defaults that shape new work.'
                }
              />
              <div className="workspace-feature-grid workspace-feature-grid-single">
              {activeDefaultsTab === 'identity' && (
              <Card title={value.workspace.displayName} subtitle="Local draft workspace identity">
                <div className="stack">
                  <div className="detail-grid">
                    <div className="detail-item">
                      <span>Legal name</span>
                      <strong>{value.workspace.legalName}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Status</span>
                      <strong>{value.workspace.status}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Trade</span>
                      <strong>{value.workspace.trade}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Timezone</span>
                      <strong>{value.workspace.timezone}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Currency</span>
                      <strong>{value.workspace.currency}</strong>
                    </div>
                    <div className="detail-item">
                      <span>Provider mode</span>
                      <strong>{value.workspace.activeProviderMode}</strong>
                    </div>
                  </div>

                  <PageInlineState
                    tone="info"
                    title="Company identity now sits closer to defaults and rollout"
                    detail="That keeps the page behaving more like a real company hub instead of a settings bucket with project-adjacent cards."
                  />

                  <PageActionBar compact>
                    <Link className="button" to="/settings?entry=company">
                      Open Settings
                    </Link>
                    <Link className="button button-secondary" to="/team">
                      Review Team
                    </Link>
                  </PageActionBar>
                </div>
              </Card>
              )}

              {activeDefaultsTab === 'operational' && (
              <Card title="Operational Defaults" subtitle="Current workspace-wide draft configuration">
                <div className="stack">
                  <div className="page-pill-row">
                    {value.defaults.scheduleViews.map((item) => (
                      <span className="chip chip-static" key={item}>
                        {item}
                      </span>
                    ))}
                  </div>
                  <p className="helper-text">
                    Phase template set: <strong>{value.defaults.phaseTemplateSet}</strong>
                  </p>
                  <p className="helper-text">
                    Budget categories: {value.defaults.budgetCategorySet.join(', ')}
                  </p>
                  <p className="helper-text">
                    Estimator template set: <strong>{value.defaults.estimateTemplateSet}</strong>
                  </p>
                  <p className="helper-text">
                    Estimator grouping modes: {value.defaults.estimateGroupingModes.join(', ')}
                  </p>
                  <p className="helper-text">
                    Markup profiles: {value.defaults.estimateMarkupProfileKeys.join(', ')}
                  </p>
                  <p className="helper-text">
                    Client tags: {value.defaults.clientTags.join(', ')}
                  </p>
                  <p className="helper-text">
                    Communication presets: {value.defaults.communicationPresetKeys.join(', ')}
                  </p>
                  <p className="helper-text">
                    Finance presets: {value.defaults.financePresetKeys.join(', ')}
                  </p>
                  <p className="helper-text">
                    Schedule presets: {value.defaults.schedulePresetKeys.join(', ')}
                  </p>
                  <p className="helper-text">
                    Document governance: {value.defaults.documentGovernanceKeys.join(', ')}
                  </p>
                  <PageActionBar compact>
                    <Link className="button" to="/settings?entry=company&editor=phase-template">
                      Tune Defaults
                    </Link>
                    <Link className="button button-secondary" to="/settings?entry=company&editor=estimate-template">
                      Estimator Defaults
                    </Link>
                  </PageActionBar>
                </div>
              </Card>
              )}

              {activeDefaultsTab === 'estimating' && (
              <Card
                title="Estimating Defaults"
                subtitle="Keep Build estimating templates, markup posture, and proposal framing inside the company layer behind projects."
              >
                <div className="stack">
                  <PageInlineState
                    tone="info"
                    title="Estimator defaults now sit beside the other company presets"
                    detail="That keeps grouped estimating, labor-rate posture, markup profiles, and proposal framing attached to the business layer instead of buried inside one project or estimate route."
                  />
                  <div className="workspace-card-list">
                    <PageDataRow
                      to="/settings?entry=company&editor=estimate-template"
                      eyebrow="Templates"
                      title={<strong>Starter estimate template pack</strong>}
                      detail={`${estimateWorkspace.templates.length} template rows are staged for remodel, flipper, handyman, and broader construction pricing.`}
                      meta={
                        <>
                          <span>{value.defaults.estimateTemplateSet}</span>
                          <span>{value.defaults.estimateGroupingModes.join(' · ')}</span>
                        </>
                      }
                      side={<PageTag tone="info">templates</PageTag>}
                    />
                    <PageDataRow
                      to="/settings?entry=company&editor=estimate-markup"
                      eyebrow="Pricing"
                      title={<strong>Markup and labor defaults</strong>}
                      detail={`${estimateWorkspace.markupProfiles.length} markup profiles are visible, and ${value.defaults.estimateLaborRateDefaults.length} labor-rate defaults are staged locally.`}
                      meta={<span>{value.defaults.estimateMarkupProfileKeys.join(', ')}</span>}
                      side={<PageTag tone="warning">pricing</PageTag>}
                    />
                    <PageDataRow
                      to="/settings?entry=company&editor=estimate-proposal"
                      eyebrow="Proposal"
                      title={<strong>Assumptions, exclusions, and proposal terms</strong>}
                      detail={`${value.defaults.estimateDefaultAssumptions.length} assumptions, ${value.defaults.estimateDefaultExclusions.length} exclusions, and ${value.defaults.estimateProposalTermKeys.length} proposal defaults are ready for company-side review.`}
                      side={<PageTag tone="success">output</PageTag>}
                    />
                    <PageDataRow
                      to="/estimates"
                      eyebrow="Estimator"
                      title={<strong>Open embedded estimator</strong>}
                      detail={`${estimateWatchItems.length} estimate row${estimateWatchItems.length === 1 ? '' : 's'} currently need watch or follow-through.`}
                      meta={
                        <>
                          <span>{estimateWorkspace.summary.quickCount} quick</span>
                          <span>{estimateWorkspace.summary.detailedCount} detailed</span>
                        </>
                      }
                      side={<PageTag tone={estimateWatchItems.length ? 'warning' : 'neutral'}>workspace</PageTag>}
                    />
                  </div>
                  <PageActionBar compact>
                    <Link className="button" to="/settings?entry=company&editor=estimate-template">
                      Open Estimator Defaults
                    </Link>
                    <Link className="button button-secondary" to="/estimates">
                      Estimator Workspace
                    </Link>
                  </PageActionBar>
                </div>
              </Card>
              )}

              {activeDefaultsTab === 'documents' && (
              <Card
                title="Business Documents & Workspace Records"
                subtitle="Keep company packets, policy records, and document governance routed instead of buried."
              >
                <div className="stack">
                  <PageInlineState
                    tone="info"
                    title="Business records now sit closer to defaults and company oversight"
                    detail="That keeps licensing, storage, packet controls, and document governance acting like part of the business hub instead of a detached document page."
                  />
                  <div className="workspace-card-list">
                    <PageDataRow
                      to="/documents?entry=company&focus=signed&view=List"
                      eyebrow="Documents"
                      title={<strong>Company packets and shared records</strong>}
                      detail="Open the main document workspace for business records, packet review, upload recovery, and storage posture."
                      meta={
                        <>
                          <span>{value.workspace.activeProviderMode}</span>
                          <span>{value.billingSnapshot.storageUsedGb}/{value.billingSnapshot.storageAllowanceGb} GB</span>
                        </>
                      }
                      side={
                        <PageTag tone={businessDocumentControlCount > 0 ? 'info' : 'neutral'}>
                          {businessDocumentControlCount} controls
                        </PageTag>
                      }
                    />
                    <PageDataRow
                      to="/activity?entry=company&lane=documents"
                      eyebrow="Activity"
                      title={<strong>Review workspace record movement</strong>}
                      detail="Keep company-side events, routed admin follow-through, and document-linked visibility in one place."
                      meta={
                        <>
                          <span>{value.activityEvents.length} recent events</span>
                          <span>{value.summary.guardReadyRoutes} guard-ready routes</span>
                        </>
                      }
                      side={<PageTag tone="neutral">history</PageTag>}
                    />
                  </div>
                  <PageActionBar compact>
                    <Link className="button" to="/documents?entry=company&focus=signed&view=List">
                      Open Documents
                    </Link>
                    <Link className="button button-secondary" to="/activity?entry=company&lane=documents">
                      Review Activity
                    </Link>
                  </PageActionBar>
                </div>
              </Card>
              )}

              {activeDefaultsTab === 'operational' && (
              <Card
                title="Preset Watch"
                subtitle="Shared defaults now point at concrete finance, schedule, document, and communication pressure."
              >
                <div className="workspace-card-list">
                  {presetWatchItems.map((lane) => (
                    <PageDataRow
                      key={lane.id}
                      to={lane.route}
                      title={
                        <div className="row-title">
                          <strong>{lane.title}</strong>
                          <Badge tone={getTristateTone(lane.status)}>{lane.status}</Badge>
                        </div>
                      }
                      detail={lane.detail}
                      meta={
                        lane.previewItems.length ? (
                          <>
                            {lane.previewItems.slice(0, 2).map((item) => (
                              <span key={item}>{item}</span>
                            ))}
                          </>
                        ) : (
                          <span>No active preview items</span>
                        )
                      }
                      side={
                        <PageTag tone={lane.metricValue > 0 ? 'warning' : 'neutral'}>
                          {lane.metricValue} {lane.metricLabel.toLowerCase()}
                        </PageTag>
                      }
                    />
                  ))}
                </div>
              </Card>
              )}
              </div>
            </>
          )}

          {activeSection === 'controls' && (
            <div className="workspace-split-grid">
              <div>
                <div className="workspace-card-list">
                  {value.featureFlags.map((feature) => (
                    <article className="workspace-feature-card" key={feature.id}>
                      <div className="workspace-card-head">
                        <div className="row-title">
                          <strong>{feature.moduleKey}</strong>
                          <Badge tone={getFeatureTone(feature.enabled, feature.locked)}>
                            {feature.locked ? 'Locked' : feature.enabled ? 'Enabled' : 'Draft'}
                          </Badge>
                          <PageTag tone="neutral">{feature.source}</PageTag>
                        </div>
                      </div>
                      <p className="helper-text">{feature.note}</p>
                    </article>
                  ))}
                </div>

                <div className="workspace-card-list">
                  {value.featureOverrides.map((entry) => (
                    <PageDataRow
                      key={entry.id}
                      title={
                        <div className="row-title">
                          <strong>{entry.label}</strong>
                          <Badge tone={getOverrideTone(entry.state)}>{entry.state}</Badge>
                          <PageTag tone="neutral">{entry.audience}</PageTag>
                        </div>
                      }
                      detail={entry.note}
                      meta={
                        <>
                          <span>{entry.moduleKey}</span>
                          <span>{entry.previewWindow ?? 'No preview window set'}</span>
                        </>
                      }
                    />
                  ))}
                </div>

                <div className="workspace-card-list">
                  {value.routeAccess.map((entry) => (
                    <PageDataRow
                      key={entry.id}
                      title={
                        <div className="row-title">
                          <strong>{entry.label}</strong>
                          <Badge tone={getRouteTone(entry.state)}>{entry.state}</Badge>
                          <PageTag tone="neutral">{entry.minimumRole}</PageTag>
                        </div>
                      }
                      detail={entry.note}
                      meta={
                        <>
                          <span>{entry.route}</span>
                          <span>{entry.moduleKey}</span>
                        </>
                      }
                    />
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeSection === 'oversight' && (
            <div>
              <div className="stack">
                {value.recentSignals.map((signal) => (
                  <PageDataRow
                    key={signal.id}
                    title={
                      <div className="row-title">
                        <strong>{signal.title}</strong>
                        <Badge tone={signal.tone}>{signal.moduleLabel}</Badge>
                      </div>
                    }
                    detail={signal.detail}
                    meta={<span>{formatCompactDate(signal.date)}</span>}
                  />
                ))}
              </div>

              <PageStateGrid className="dashboard-secondary-grid">
                <PageStatePanel
                  kind="locked"
                  eyebrow="Locked State"
                  title="Live company controls are still intentionally blocked"
                  detail="The company page family now exists, but live invite execution, route enforcement, backend-backed admin changes, and remote audit history remain blocked until Abzal Build gets its own authorized backend."
                >
                  <ul className="page-state-list">
                    <li>No live auth or invite execution was introduced.</li>
                    <li>No route gating is enforced by runtime auth yet.</li>
                    <li>No company controls write to a real backend.</li>
                  </ul>
                </PageStatePanel>

                <PageStatePanel
                  kind="upgrade"
                  eyebrow="Upgrade State"
                  title="Workspace visibility is stronger than execution"
                  detail="Setup progress, routed controls, and admin-preview structure are much clearer now, but audit-backed history, timed previews, and backend-backed execution still need the dedicated Build backend."
                >
                  <ul className="page-state-list">
                    <li>Setup progress is local-only and does not persist to a live backend.</li>
                    <li>Admin preview structure is visible, but not executable.</li>
                    <li>Per-user overrides and change history still remain future work.</li>
                  </ul>
                </PageStatePanel>
              </PageStateGrid>
            </div>
          )}
        </ProjectsActivePane>

        <ProjectsContextRail>
          <ProjectsPanelSection title="Next Recommended Move" subtitle="Use this to keep the setup order visible between passes.">
            <div className="stack">
              <PageStatePanel
                kind={value.setupProgress.blockedStages > 0 ? 'upgrade' : 'empty'}
                eyebrow="Next Setup Step"
                title={value.setupProgress.nextStepLabel}
                detail={value.setupProgress.nextStepDetail}
                actions={
                  <PageActionBar compact>
                    {value.setupProgress.nextStepRoute ? (
                      <Link className="button" to={value.setupProgress.nextStepRoute}>
                        Open Related Surface
                      </Link>
                    ) : null}
                    <Link className="button button-secondary" to="/settings?entry=company">
                      Review Defaults
                    </Link>
                  </PageActionBar>
                }
              />
            </div>
          </ProjectsPanelSection>

          <ProjectsPanelSection title="Owner / Admin Accounts" subtitle="Who is already positioned for company-side controls.">
            <div className="workspace-card-list">
              {ownerAndAdminAccounts.map((entry) => (
                <PageDataRow
                  key={entry.id}
                  title={<strong>{entry.displayName}</strong>}
                  detail={`${entry.email} · ${entry.accountType}`}
                  side={
                    <Badge tone={entry.status === 'invited' ? 'warning' : 'success'}>
                      {entry.status}
                    </Badge>
                  }
                />
              ))}
            </div>
          </ProjectsPanelSection>

          <ProjectsPanelSection title="Recent Company Events" subtitle="Admin-, access-, and workspace-level movement now visible in one place.">
            <div className="workspace-card-list">
              {value.activityEvents.slice(0, 6).map((entry) => (
                <PageDataRow
                  key={entry.id}
                  eyebrow={formatCompactDate(entry.eventDate)}
                  title={
                    <div className="row-title">
                      <strong>{entry.summary}</strong>
                      <Badge tone={getSeverityTone(entry.severity)}>{entry.severity}</Badge>
                    </div>
                  }
                  detail={entry.detail}
                  side={<PageTag tone="neutral">{entry.moduleKey}</PageTag>}
                />
              ))}
            </div>
          </ProjectsPanelSection>
        </ProjectsContextRail>
      </div>
    </ProjectsWorkspaceShell>
  )
}
