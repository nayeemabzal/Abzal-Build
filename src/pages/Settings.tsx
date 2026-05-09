import React, { Suspense, lazy, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import Card from '../components/Card'
import ProgressBar from '../components/ProgressBar'
import BillingTrustCard from '../components/workspace/BillingTrustCard'
import type { SettingsEditorKey } from '../components/settings/SettingsTemplateWorkspace'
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
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageDataRow,
  PageInlineState,
  PageSection,
  PageStatePanel,
  PageTag,
} from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { getTristateTone, getRouteTone, getOverrideTone, getFeatureTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const SettingsTemplateWorkspace = lazy(
  () => import('../components/settings/SettingsTemplateWorkspace'),
)

type SettingsViewId = 'setup' | 'defaults' | 'architecture' | 'access' | 'editor'

export default function Settings() {
  const [searchParams] = useSearchParams()
  const [viewId, setViewId] = useState<SettingsViewId>('setup')
  const companyEntry = searchParams.get('entry') === 'company'
  const requestedEditor = searchParams.get('editor')
  const focusedEditor = useMemo(() => {
    const allowedEditors: SettingsEditorKey[] = [
      'phase-template',
      'documents',
      'budget',
      'estimate-template',
      'estimate-markup',
      'estimate-proposal',
      'finance-preset',
      'schedule-preset',
      'document-governance',
      'owner-update',
      'approval-request',
      'billing-follow-up',
      'closeout-packet',
    ]

    return allowedEditors.includes(requestedEditor as SettingsEditorKey)
      ? (requestedEditor as SettingsEditorKey)
      : null
  }, [requestedEditor])

  // Auto-switch to editor view when focusedEditor is set
  const effectiveViewId = focusedEditor ? 'editor' : viewId

  const { value, loading, error, provider, refresh } = useBuildView(
    async (buildProvider) => {
      const [settings, communications, companyWorkspace, estimateWorkspace] = await Promise.all([
        buildProvider.services.workspace.getSettingsWorkspaceView(),
        buildProvider.services.communications.getCommunicationWorkspace(),
        buildProvider.services.workspace.getCompanyWorkspaceView(),
        buildProvider.services.estimates.getEstimateWorkspace(),
      ])

      return {
        settings,
        communications,
        companyWorkspace,
        estimateWorkspace,
      }
    },
    [],
  )

  if (!value && loading) {
    return (
      <ProjectsWorkspaceShell>
        <SkeletonWorkspace label="Loading settings" />
      </ProjectsWorkspaceShell>
    )
  }

  if (!value) {
    return (
      <ProjectsWorkspaceShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Company settings are not available in the current provider mode"
          detail={
            error ??
            'The workspace service could not return a local settings workspace in the current mode.'
          }
          actions={
            <PageActionBar compact>
              <button className="button" onClick={refresh} type="button">
                Retry Local View
              </button>
            </PageActionBar>
          }
        />
      </ProjectsWorkspaceShell>
    )
  }

  const settings = value.settings
  const communications = value.communications
  const companyWorkspace = value.companyWorkspace
  const estimateWorkspace = value.estimateWorkspace

  const templateGroups = [
    {
      title: 'Phase template set',
      detail: settings.defaults.phaseTemplateSet,
    },
    {
      title: 'Estimator template set',
      detail: settings.defaults.estimateTemplateSet,
    },
    {
      title: 'Estimate markup profiles',
      detail: settings.defaults.estimateMarkupProfileKeys.join(', '),
    },
    {
      title: 'Estimate proposal defaults',
      detail: settings.defaults.estimateProposalTermKeys.join(', '),
    },
    {
      title: 'Document categories',
      detail: settings.defaults.documentCategorySet.join(', '),
    },
    {
      title: 'Budget categories',
      detail: settings.defaults.budgetCategorySet.join(', '),
    },
    {
      title: 'Communication presets',
      detail: settings.defaults.communicationPresetKeys.join(', '),
    },
    {
      title: 'Finance presets',
      detail: settings.defaults.financePresetKeys.join(', '),
    },
    {
      title: 'Schedule presets',
      detail: settings.defaults.schedulePresetKeys.join(', '),
    },
    {
      title: 'Document governance presets',
      detail: settings.defaults.documentGovernanceKeys.join(', '),
    },
  ]

  const templateWatch = communications.templates.filter(
    (entry) => entry.pendingWorkflowCount > 0 || entry.watchCount > 0,
  )
  const blockedWorkflows = communications.workflows.filter(
    (entry) => entry.workflow.status === 'locked' || entry.attentionTone === 'danger',
  )
  const actionableSetupItems = companyWorkspace.setupChecklist.filter(
    (item) => item.status !== 'ready',
  )
  const actionableEstimateRows = estimateWorkspace.items.filter(
    (item) => item.focusTone !== 'success',
  )

  const setupEditorLanes = [
    {
      key: 'phase-template' as SettingsEditorKey,
      eyebrow: 'Phases',
      title: 'Tune Phase Templates',
      detail: 'Refine the default construction sequence, handoff rule, and kickoff structure for new jobs.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'workspace-pages')?.detail,
      tone: 'info' as const,
    },
    {
      key: 'estimate-template' as SettingsEditorKey,
      eyebrow: 'Estimator',
      title: 'Set Estimator Starter Templates',
      detail: 'Keep remodel, flipper, handyman, and trade-neutral estimating packs ready before proposal work begins.',
      context: `${estimateWorkspace.templates.length} template rows and ${estimateWorkspace.summary.quickCount} quick-estimate examples are already staged locally.`,
      tone: 'info' as const,
    },
    {
      key: 'estimate-markup' as SettingsEditorKey,
      eyebrow: 'Pricing',
      title: 'Tune Markup And Labor Defaults',
      detail: 'Keep markup profiles, labor-rate posture, and sell-price logic aligned before live estimator persistence exists.',
      context: `${estimateWorkspace.markupProfiles.length} markup profiles are available in the current estimator library.`,
      tone: 'warning' as const,
    },
    {
      key: 'estimate-proposal' as SettingsEditorKey,
      eyebrow: 'Proposal',
      title: 'Set Proposal Assumptions And Terms',
      detail: 'Define the default assumptions, exclusions, and proposal terms that keep customer output cleaner than the internal estimate.',
      context: `${settings.defaults.estimateDefaultAssumptions.length} assumptions and ${settings.defaults.estimateDefaultExclusions.length} exclusions are staged locally.`,
      tone: 'success' as const,
    },
    {
      key: 'documents' as SettingsEditorKey,
      eyebrow: 'Documents',
      title: 'Refine Document Categories',
      detail: 'Bring required document categories and watch rules closer to permit, finance, and closeout needs.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'document-depth')?.detail,
      tone: 'warning' as const,
    },
    {
      key: 'budget' as SettingsEditorKey,
      eyebrow: 'Finance',
      title: 'Tighten Budget Watch Rules',
      detail: 'Align default budget categories and watch rules before deeper finance execution exists.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'finance-depth')?.detail,
      tone: 'warning' as const,
    },
    {
      key: 'finance-preset' as SettingsEditorKey,
      eyebrow: 'Finance',
      title: 'Build Report Pack Defaults',
      detail: 'Stage collections cadence, report sections, and finance-watch defaults in one place.',
      context: 'Extend finance controls beyond budget categories while keeping the app local-only.',
      tone: 'success' as const,
    },
    {
      key: 'schedule-preset' as SettingsEditorKey,
      eyebrow: 'Schedule',
      title: 'Tune Coordination Presets',
      detail: 'Prepare inspection, delivery, and site-access notice defaults for the schedule layer.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'schedule-presets')?.detail,
      tone: 'info' as const,
    },
    {
      key: 'document-governance' as SettingsEditorKey,
      eyebrow: 'Documents',
      title: 'Set Governance Rules',
      detail: 'Define visibility, critical-doc, and audit-watch posture for the document hub.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'document-depth')?.detail,
      tone: 'warning' as const,
    },
    {
      key: 'owner-update' as SettingsEditorKey,
      eyebrow: 'Communications',
      title: 'Advance Owner Update Preset',
      detail: 'Carry setup follow-through into owner messaging, approval packets, and billing reminders.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'communication-presets')?.detail,
      tone: 'success' as const,
    },
    {
      key: 'approval-request' as SettingsEditorKey,
      eyebrow: 'Approvals',
      title: 'Tune Approval Packet Preset',
      detail: 'Keep decision packets aligned to selections, change orders, and owner signoff posture.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'communication-presets')?.detail,
      tone: 'info' as const,
    },
    {
      key: 'billing-follow-up' as SettingsEditorKey,
      eyebrow: 'Billing',
      title: 'Refine Billing Follow-Up Preset',
      detail: 'Keep collections reminders aligned to finance packet readiness and receivable watch posture.',
      context: companyWorkspace.setupChecklist.find((item) => item.id === 'communication-presets')?.detail,
      tone: 'warning' as const,
    },
    {
      key: 'closeout-packet' as SettingsEditorKey,
      eyebrow: 'Closeout',
      title: 'Prepare Closeout Packet Defaults',
      detail: 'Set the turnover intro and packet section order before live owner-share delivery exists.',
      context: 'Keep turnover messaging aligned to closeout and warranty workflow posture.',
      tone: 'neutral' as const,
    },
  ]

  const heroDescription = companyEntry
    ? 'Opened from Company Workspace, this settings surface now acts like the routed defaults and controls hub behind the business layer instead of a detached admin page.'
    : 'Page-based company settings for defaults, templates, estimator posture, finance and schedule preset lanes, document-governance posture, role/access readiness, feature posture, and oversight links so Build feels like a full sibling platform instead of a popup-only scaffold.'

  // Convert PageStat items to ProjectsStatusItem array
  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'template-groups',
      label: 'Template Groups',
      value: String(settings.summary.templateGroups),
      detail: 'Page-based settings groups now visible in the company layer',
      tone: 'info',
    },
    {
      id: 'estimate-templates',
      label: 'Estimate Templates',
      value: String(estimateWorkspace.templates.length),
      detail: 'Starter estimate assemblies staged for the embedded estimator',
      tone: 'info',
    },
    {
      id: 'ready-presets',
      label: 'Ready Presets',
      value: String(communications.summary.readyTemplates),
      detail: 'Communication templates ready for local-only staging',
      tone: 'success',
    },
    {
      id: 'markup-profiles',
      label: 'Markup Profiles',
      value: String(estimateWorkspace.markupProfiles.length),
      detail: 'Estimator pricing profiles now visible in company defaults',
      tone: 'warning',
    },
    {
      id: 'active-users',
      label: 'Active Users',
      value: String(settings.summary.activeUsers),
      detail: 'User accounts currently active in the local company model',
      tone: 'success',
    },
    {
      id: 'guard-ready-routes',
      label: 'Guard Ready Routes',
      value: String(settings.summary.guardReadyRoutes),
      detail: 'Routes already structured for role-based gating later',
      tone: 'warning',
    },
    {
      id: 'override-ready',
      label: 'Override Ready',
      value: String(settings.summary.overrideReadyControls),
      detail: 'Feature-control previews already staged locally',
      tone: 'success',
    },
    {
      id: 'setup-progress',
      label: 'Setup Progress',
      value: `${companyWorkspace.setupProgress.completionPercent}%`,
      detail: companyWorkspace.setupProgress.nextStepLabel,
      tone: companyWorkspace.setupProgress.blockedStages > 0 ? 'warning' : 'success',
    },
    {
      id: 'active-plan',
      label: 'Active Plan',
      value: settings.billingSnapshot.activePlanId,
      detail: `${settings.billingSnapshot.contactModel} ${settings.billingSnapshot.interval} posture`,
      tone: 'success',
    },
    {
      id: 'locked-controls',
      label: 'Locked Controls',
      value: String(settings.summary.lockedControls),
      detail: 'Controls that still need backend/auth maturity before use',
      tone: 'danger',
    },
  ]

  return (
    <ProjectsWorkspaceShell>
      <ProjectsCommandHeader
        title="Settings And Controls"
        subtitle={heroDescription}
        actions={
          <PageActionBar>
            <Link className="button" to="/company-workspace">
              Company Workspace
            </Link>
            {companyEntry ? (
              <Link
                className="button button-secondary"
                to="/documents?entry=company&focus=signed&view=List"
              >
                Business Records
              </Link>
            ) : null}
            <Link className="button button-secondary" to="/team">
              Team
            </Link>
            <Link className="button button-secondary" to="/communications">
              Communications
            </Link>
            <Link className="button button-secondary" to="/pricing">
              Plan And Billing
            </Link>
            <Link className="button button-secondary" to="/admin">
              Admin
            </Link>
            <span className="shell-status-chip shell-status-chip-light">
              {getBuildProviderLabel(provider)}
            </span>
            <span className="shell-status-chip shell-status-chip-light">
              {getBuildProviderDetail(provider)}
            </span>
          </PageActionBar>
        }
      />

      <ProjectsStatusStrip items={statusItems} />

      <div className="projects-workspace-body">
        <ProjectsModeRail>
          <div className="projects-mode-rail-buttons">
            <button
              className={`projects-mode-button ${effectiveViewId === 'setup' ? 'active' : ''}`}
              onClick={() => setViewId('setup')}
              type="button"
            >
              Setup
            </button>
            <button
              className={`projects-mode-button ${effectiveViewId === 'defaults' ? 'active' : ''}`}
              onClick={() => setViewId('defaults')}
              type="button"
            >
              Defaults
            </button>
            <button
              className={`projects-mode-button ${effectiveViewId === 'architecture' ? 'active' : ''}`}
              onClick={() => setViewId('architecture')}
              type="button"
            >
              Architecture
            </button>
            <button
              className={`projects-mode-button ${effectiveViewId === 'access' ? 'active' : ''}`}
              onClick={() => setViewId('access')}
              type="button"
            >
              Access
            </button>
            <button
              className={`projects-mode-button ${effectiveViewId === 'editor' ? 'active' : ''}`}
              onClick={() => setViewId('editor')}
              type="button"
            >
              Editor
            </button>
          </div>

          <div className="projects-mode-rail-actions">
            <Link className="mode-rail-quick-link" to="/company-workspace">
              Company Workspace
            </Link>
            <Link className="mode-rail-quick-link" to="/team">
              Team
            </Link>
            <Link className="mode-rail-quick-link" to="/communications">
              Communications
            </Link>
            <Link className="mode-rail-quick-link" to="/pricing">
              Plan And Billing
            </Link>
          </div>
        </ProjectsModeRail>

        <ProjectsActivePane
          title={
            effectiveViewId === 'setup'
              ? 'Setup Execution'
              : effectiveViewId === 'defaults'
                ? 'Editable Defaults'
                : effectiveViewId === 'architecture'
                  ? 'Settings Architecture'
                  : effectiveViewId === 'access'
                    ? 'Access Readiness'
                    : 'Focused Editor'
          }
          subtitle={
            effectiveViewId === 'setup'
              ? 'Turn setup progress into editable defaults work'
              : effectiveViewId === 'defaults'
                ? 'Local-only template and default staging'
                : effectiveViewId === 'architecture'
                  ? 'Page-based company settings structure'
                  : effectiveViewId === 'access'
                    ? 'Route, permissions, and company page posture'
                    : undefined
          }
          actions={
            effectiveViewId === 'editor' && focusedEditor ? (
              <PageActionBar compact>
                <Link className="button button-secondary" to="/settings">
                  Clear Focus
                </Link>
              </PageActionBar>
            ) : undefined
          }
        >
          {effectiveViewId === 'setup' && (
            <div>
              {companyEntry ? (
                <PageSection
                  eyebrow="Company Handoff"
                  title="Continue company defaults and control work"
                  description="This settings view was opened from Company Workspace, so document governance, reusable defaults, and routed oversight stay tied to the business hub."
                >
                  <div className="dashboard-secondary-grid">
                    <Card
                      title="Company-linked next moves"
                      subtitle="Use routed surfaces for the deeper admin work instead of turning Settings into a catch-all summary wall."
                    >
                      <div className="workspace-card-list">
                        <PageDataRow
                          to="/documents?entry=company&focus=signed&view=List"
                          eyebrow="Documents"
                          title={<strong>Open business records and owner packets</strong>}
                          detail="Use Documents for packet review, upload recovery, storage watch, and shared company record visibility."
                          side={<PageTag tone="info">records</PageTag>}
                        />
                        <PageDataRow
                          to="/activity?entry=company&lane=workspace"
                          eyebrow="Activity"
                          title={<strong>Inspect company movement</strong>}
                          detail="Use Activity for deeper review of workspace events instead of repeating that history inside Settings."
                          side={<PageTag tone="warning">history</PageTag>}
                        />
                        <PageDataRow
                          to="/company-workspace"
                          eyebrow="Workspace"
                          title={<strong>Return to Company Workspace</strong>}
                          detail="Go back to the company hub for billing trust, setup posture, and routed business-layer overview."
                          side={<PageTag tone="neutral">hub</PageTag>}
                        />
                      </div>
                    </Card>

                    <Card
                      title="Recommended company editors"
                      subtitle="The strongest next settings work still lives in focused editors, not broad summary cards."
                    >
                      <div className="workspace-card-list">
                        <PageDataRow
                          to="/settings?entry=company&editor=estimate-template"
                          eyebrow="Estimator"
                          title={<strong>Estimator templates and markup defaults</strong>}
                          detail="Tune starter estimate packs, markup profiles, and proposal assumptions from the shared company defaults layer."
                          side={<PageTag tone="info">estimating</PageTag>}
                        />
                        <PageDataRow
                          to="/settings?entry=company&editor=document-governance"
                          eyebrow="Documents"
                          title={<strong>Document governance defaults</strong>}
                          detail="Refine visibility, critical-doc rules, and audit-watch posture for company-level records."
                          side={<PageTag tone="warning">governance</PageTag>}
                        />
                        <PageDataRow
                          to="/settings?entry=company&editor=finance-preset"
                          eyebrow="Finance"
                          title={<strong>Billing and report defaults</strong>}
                          detail="Keep self-serve billing trust and finance follow-through aligned with the company admin layer."
                          side={<PageTag tone="success">finance</PageTag>}
                        />
                        <PageDataRow
                          to="/settings?entry=company&editor=owner-update"
                          eyebrow="Communications"
                          title={<strong>Owner and admin message presets</strong>}
                          detail="Tune the shared outbound defaults that support company-level owner and office follow-through."
                          side={<PageTag tone="info">messages</PageTag>}
                        />
                      </div>
                    </Card>
                  </div>
                </PageSection>
              ) : null}

              <PageSection
                eyebrow="Billing"
                title="Plan and billing alignment"
                description="Plan definitions now stay centralized so settings, workspace billing helpers, and future signup flows all mirror the same self-serve posture."
              >
                <BillingTrustCard snapshot={settings.billingSnapshot} compact />
              </PageSection>

              <div className="dashboard-secondary-grid">
                <Card title="Setup Progress" subtitle="Shared company setup posture carried into Settings.">
                  <div className="stack">
                    <ProgressBar
                      value={companyWorkspace.setupProgress.completionPercent}
                      label="Company setup"
                    />
                    <div className="mini-stat-grid">
                      <div className="phase-mini-stat">
                        <span>Ready</span>
                        <strong>{companyWorkspace.setupProgress.readyStages}</strong>
                      </div>
                      <div className="phase-mini-stat">
                        <span>Watch</span>
                        <strong>{companyWorkspace.setupProgress.watchStages}</strong>
                      </div>
                      <div className="phase-mini-stat">
                        <span>Blocked</span>
                        <strong>{companyWorkspace.setupProgress.blockedStages}</strong>
                      </div>
                      <div className="phase-mini-stat">
                        <span>Total</span>
                        <strong>{companyWorkspace.setupProgress.totalStages}</strong>
                      </div>
                    </div>
                  </div>
                </Card>

                <Card title="Next Setup Move" subtitle="Settings is now part of the actionable company setup path.">
                  <div className="stack">
                    <PageInlineState
                      tone={focusedEditor ? 'info' : 'warning'}
                      title={
                        focusedEditor
                          ? `Focused editor: ${focusedEditor}`
                          : companyWorkspace.setupProgress.nextStepLabel
                      }
                      detail={
                        focusedEditor
                          ? 'This editor was opened from the setup lane so you can continue the next recommended company-default task.'
                          : companyWorkspace.setupProgress.nextStepDetail
                      }
                    />
                    <PageActionBar compact>
                      {companyWorkspace.setupProgress.nextStepRoute ? (
                        <Link className="button" to={companyWorkspace.setupProgress.nextStepRoute}>
                          Open Next Setup Step
                        </Link>
                      ) : null}
                      <Link className="button button-secondary" to="/company-workspace">
                        Open Workspace
                      </Link>
                    </PageActionBar>
                  </div>
                </Card>
              </div>

              <PageActionGrid>
                {setupEditorLanes.map((entry) => (
                  <PageActionTile
                    key={entry.key}
                    eyebrow={entry.eyebrow}
                    title={<strong>{entry.title}</strong>}
                    detail={entry.detail}
                    context={entry.context}
                    to={`/settings?editor=${entry.key}`}
                    active={focusedEditor === entry.key}
                    tone={entry.tone}
                  />
                ))}
              </PageActionGrid>

              <div className="workspace-card-list">
                {actionableSetupItems.map((item) => (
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
                    side={<PageTag tone="neutral">{item.route ? 'Open setup step' : 'Blocked'}</PageTag>}
                  />
                ))}
              </div>
            </div>
          )}

          {effectiveViewId === 'defaults' && (
            <div>
              {focusedEditor ? (
                <PageInlineState
                  tone="info"
                  title="Setup-focused editor"
                  detail={`The defaults studio is currently focused on ${focusedEditor}. This keeps company setup and editable defaults tied together without adding live save behavior.`}
                />
              ) : null}

              <Suspense
                fallback={
                  <PageInlineState
                    tone="info"
                    title="Loading defaults studio"
                    detail="The heavier settings editor now loads only when the editable defaults workspace is on screen."
                  />
                }
              >
                <SettingsTemplateWorkspace
                  settings={settings}
                  communicationTemplates={communications.templates}
                  estimateTemplates={estimateWorkspace.templates}
                  markupProfiles={estimateWorkspace.markupProfiles}
                  initialEditor={focusedEditor}
                />
              </Suspense>

              <div className="workspace-split-grid">
                <PageSection
                  eyebrow="Defaults"
                  title="Workspace defaults, presets, and module posture"
                  description="Draft defaults now live inside page sections so the company layer has clear structure before any backend-backed save flow is introduced."
                >
                  <div className="dashboard-secondary-grid">
                    <div className="project-grid compact-grid">
                      {templateGroups.map((group) => (
                        <Card key={group.title} title={group.title} subtitle="Local draft setting">
                          <p className="helper-text">{group.detail}</p>
                        </Card>
                      ))}
                    </div>

                    <Card title="Module Posture" subtitle="Shared-core controls and modules visible in current settings.">
                      <div className="workspace-card-list">
                        {settings.featureFlags.map((entry) => (
                          <PageDataRow
                            key={entry.id}
                            title={
                              <div className="row-title">
                                <strong>{entry.moduleKey}</strong>
                                <Badge tone={getFeatureTone(entry.enabled, entry.locked)}>
                                  {entry.locked ? 'locked' : entry.enabled ? 'enabled' : 'draft'}
                                </Badge>
                              </div>
                            }
                            detail={entry.note}
                            side={<PageTag tone="neutral">{entry.source}</PageTag>}
                          />
                        ))}
                      </div>
                    </Card>
                  </div>
                </PageSection>
              </div>
            </div>
          )}

          {effectiveViewId === 'architecture' && (
            <div>
              <PageSection
                eyebrow="Settings Architecture"
                title="Page-based company settings structure"
                description="These sections define the company management layer by page and responsibility instead of weak popup-only patterns, now including broader preset coverage for finance, schedule, and document governance."
              >
                <div className="workspace-feature-grid">
                  {settings.settingsSections.map((section) => (
                    <Card key={section.id} title={section.title} subtitle="Company settings section">
                      <div className="stack">
                        <Badge tone={getTristateTone(section.status)}>{section.status}</Badge>
                        <p className="helper-text">{section.detail}</p>
                      </div>
                    </Card>
                  ))}
                </div>
              </PageSection>
            </div>
          )}

          {effectiveViewId === 'access' && (
            <div>
              <PageSection
                eyebrow="Access Readiness"
                title="Route, permissions, and company page posture"
                description="Route protection and permissions are still local-only drafts, but the structure is now visible in page form instead of hidden in notes."
              >
                <div className="dashboard-secondary-grid">
                  <Card title="Route Access Drafts" subtitle="Current page family posture for future role-based gating.">
                    <div className="workspace-card-list">
                      {settings.routeAccess.map((entry) => (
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
                  </Card>

                  <Card title="Access Policies" subtitle="Draft role/module posture now visible in the settings architecture.">
                    <div className="workspace-card-list">
                      {settings.accessPolicies.map((entry) => (
                        <PageDataRow
                          key={entry.id}
                          title={
                            <div className="row-title">
                              <strong>{entry.role}</strong>
                              <Badge
                                tone={
                                  entry.accessLevel === 'admin'
                                    ? 'warning'
                                    : entry.accessLevel === 'write'
                                      ? 'info'
                                      : 'neutral'
                                }
                              >
                                {entry.accessLevel}
                              </Badge>
                              <PageTag tone="neutral">{entry.moduleKey}</PageTag>
                            </div>
                          }
                          detail={entry.note}
                        />
                      ))}
                    </div>
                  </Card>
                </div>
              </PageSection>
            </div>
          )}

          {effectiveViewId === 'editor' && (
            <div>
              {focusedEditor ? (
                <PageInlineState
                  tone="info"
                  title="Setup-focused editor"
                  detail={`The defaults studio is currently focused on ${focusedEditor}. This keeps company setup and editable defaults tied together without adding live save behavior.`}
                />
              ) : null}

              <Suspense
                fallback={
                  <PageInlineState
                    tone="info"
                    title="Loading defaults studio"
                    detail="The heavier settings editor now loads only when the editable defaults workspace is on screen."
                  />
                }
              >
                <SettingsTemplateWorkspace
                  settings={settings}
                  communicationTemplates={communications.templates}
                  estimateTemplates={estimateWorkspace.templates}
                  markupProfiles={estimateWorkspace.markupProfiles}
                  initialEditor={focusedEditor}
                />
              </Suspense>
            </div>
          )}
        </ProjectsActivePane>

        <ProjectsContextRail>
          <ProjectsPanelSection
            title="Estimating Watch"
            subtitle="Company defaults should stay connected to real estimating pressure, not live in a vacuum."
          >
            <div className="workspace-card-list">
              {actionableEstimateRows.length ? (
                actionableEstimateRows.slice(0, 4).map((item) => (
                  <PageDataRow
                    key={item.estimate.id}
                    to={`/estimates/${item.estimate.id}${item.estimate.projectId ? `?project=${item.estimate.projectId}` : ''}`}
                    title={
                      <div className="row-title">
                        <strong>{item.estimate.title}</strong>
                        <Badge tone={getTristateTone(item.focusTone === 'danger' ? 'blocked' : item.focusTone === 'warning' ? 'watch' : 'ready')}>
                          {item.estimate.status}
                        </Badge>
                      </div>
                    }
                    detail={item.attentionNote}
                    meta={
                      <>
                        <span>{item.estimate.groupingMode}</span>
                        <span>{item.activeVersion.name}</span>
                      </>
                    }
                    side={<PageTag tone={item.focusTone}>{item.internalBudgetMode ? 'budget' : 'proposal'}</PageTag>}
                  />
                ))
              ) : (
                <PageStatePanel
                  kind="empty"
                  eyebrow="Estimating Watch"
                  title="No estimate defaults are currently under pressure"
                  detail="As estimating grows, this lane will keep company defaults tied to real grouped pricing, markup, and proposal posture."
                />
              )}
            </div>
          </ProjectsPanelSection>

          <ProjectsPanelSection
            title="Feature Control Readiness"
            subtitle="Preview-ready and locked controls in the current local model."
          >
            <div className="workspace-card-list">
              {settings.featureOverrides.map((entry) => (
                <PageDataRow
                  key={entry.id}
                  title={
                    <div className="row-title">
                      <strong>{entry.label}</strong>
                      <Badge tone={getOverrideTone(entry.state)}>{entry.state}</Badge>
                    </div>
                  }
                  detail={entry.note}
                  side={<PageTag tone="neutral">{entry.moduleKey}</PageTag>}
                />
              ))}
            </div>
          </ProjectsPanelSection>

          <ProjectsPanelSection
            title="Template Watch"
            subtitle="Presets or packets that still need a stronger local-only draft posture."
          >
            <div className="workspace-card-list">
              {templateWatch.length ? (
                templateWatch.map((entry) => (
                  <PageDataRow
                    key={entry.template.id}
                    title={
                      <div className="row-title">
                        <strong>{entry.template.title}</strong>
                        <Badge tone={getTristateTone(entry.template.status === 'ready' ? 'ready' : entry.template.status === 'watch' ? 'watch' : 'blocked')}>
                          {entry.template.status}
                        </Badge>
                      </div>
                    }
                    detail={entry.template.note}
                    meta={
                      <>
                        <span>{entry.pendingWorkflowCount} pending workflows</span>
                        <span>{entry.linkedProjectCount} linked jobs</span>
                      </>
                    }
                  />
                ))
              ) : (
                <PageStatePanel
                  kind="empty"
                  eyebrow="Template Watch"
                  title="No presets are currently in watch mode"
                  detail="As template workflow depth grows, this lane will keep the editable defaults workspace tied to active owner, billing, and closeout communication pressure."
                />
              )}
            </div>
          </ProjectsPanelSection>

          <ProjectsPanelSection title="Locked State" subtitle="Limited capabilities">
            <PageStatePanel
              kind="locked"
              eyebrow="Locked State"
              title="Live settings execution and route gating remain blocked"
              detail="The company settings layer now has proper page structure and local-only editor posture, but live save execution, auth-backed gating, invites, and audit-backed change history still remain intentionally blocked."
            >
              <ul className="page-state-list">
                <li>No backend auth or invite flow was introduced.</li>
                <li>No route gating is enforced by runtime auth yet.</li>
                <li>No settings changes are persisted to a live backend.</li>
              </ul>
            </PageStatePanel>
          </ProjectsPanelSection>

          <ProjectsPanelSection title="Upgrade State" subtitle="Future capabilities">
            <PageStatePanel
              kind="upgrade"
              eyebrow="Upgrade State"
              title="Template history, outbound delivery, and investigations still remain"
              detail="Settings now has a real editable defaults studio, but audit-backed change history, live communication sends, and permission-backed admin investigations still need the next maturity wave."
            >
              <ul className="page-state-list">
                <li>Per-user permission overrides are still readiness-only.</li>
                <li>Blocked workflows still depend on local-only template posture.</li>
                <li>Investigations and export tooling are still not built.</li>
              </ul>
            </PageStatePanel>
          </ProjectsPanelSection>

          {blockedWorkflows.length ? (
            <ProjectsPanelSection
              title="Blocked Workflow Watch"
              subtitle="Preset and outbound flows still waiting on a real backend"
            >
              <div className="workspace-card-list">
                {blockedWorkflows.map((entry) => (
                  <PageDataRow
                    key={entry.workflow.id}
                    title={
                      <div className="row-title">
                        <strong>{entry.workflow.title}</strong>
                        <Badge tone="danger">{entry.workflow.status}</Badge>
                      </div>
                    }
                    detail={entry.workflow.note}
                    meta={
                      <>
                        <span>{entry.workflow.channel}</span>
                        <span>{entry.workflow.linkedRecordLabel}</span>
                        <span>{entry.nextActionLabel}</span>
                      </>
                    }
                  />
                ))}
              </div>
            </ProjectsPanelSection>
          ) : null}
        </ProjectsContextRail>
      </div>
    </ProjectsWorkspaceShell>
  )
}
