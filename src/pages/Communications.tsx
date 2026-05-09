import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Card from '../components/Card'
import {
  PageActionBar,
  PageActionGrid,
  PageActionTile,
  PageDataRow,
  PageInlineState,
  PageStatePanel,
  PageTag,
  PageWorkspaceStage,
} from '../components/page/PageKit'
import { FeatureGatePanel } from '../components/page/FeatureGatePanel'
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
import { CommunicationActionWorkspace } from '../components/communications/CommunicationActionWorkspace'
import { CommunicationDetailPanel } from '../components/communications/CommunicationDetailPanel'
import { useBuildView } from '../lib/hooks/useBuildView'
import { useFeatureGate } from '../lib/hooks/useFeatureGate'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type {
  CommunicationTemplateView,
  CommunicationWorkflowView,
  InvestigationItemView,
} from '../lib/services/contracts'
import { formatCompactDate } from '../utils/format'
import { getProjectDetailPath } from '../utils/projectDetailRouting'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

type CommunicationViewMode = 'workflow' | 'templates' | 'projects' | 'governance'
type CommunicationSelectionKind = 'workflow' | 'template'
type CommunicationActionId =
  | 'new-template'
  | 'stage-owner-update'
  | 'request-approval'
  | 'billing-follow-up'
  | 'schedule-notice'

const communicationFocusOptions = [
  'all',
  'owner-updates',
  'approvals',
  'billing',
  'schedule',
  'closeout',
  'internal',
  'watch',
] as const

const communicationViewModes: CommunicationViewMode[] = [
  'workflow',
  'templates',
  'projects',
  'governance',
]

function getStatusTone(status: string) {
  if (status === 'ready' || status === 'sent') return 'success' as const
  if (status === 'scheduled') return 'info' as const
  if (status === 'watch' || status === 'pending-approval') return 'warning' as const
  if (status === 'locked') return 'danger' as const
  return 'neutral' as const
}

function getCategoryLabel(category: string) {
  if (category === 'owner-update') return 'Owner Update'
  if (category === 'approval-request') return 'Approval Request'
  if (category === 'billing-follow-up') return 'Billing Follow-Up'
  if (category === 'schedule-notice') return 'Schedule Notice'
  if (category === 'closeout-packet') return 'Closeout Packet'
  return 'Internal Handoff'
}

function getInvestigationTone(entry: InvestigationItemView) {
  if (entry.status === 'blocked' || entry.severity === 'danger') return 'danger' as const
  if (entry.status === 'watch' || entry.severity === 'warning') return 'warning' as const
  if (entry.severity === 'success') return 'success' as const
  if (entry.severity === 'info') return 'info' as const
  return 'neutral' as const
}

export default function Communications() {
  const [searchParams] = useSearchParams()
  const searchSignature = searchParams.toString()
  const companyEntry = searchParams.get('entry') === 'company'
  const requestedFocus = communicationFocusOptions.includes(
    (searchParams.get('focus') ?? 'all') as (typeof communicationFocusOptions)[number],
  )
    ? ((searchParams.get('focus') ?? 'all') as (typeof communicationFocusOptions)[number])
    : 'all'
  const requestedViewMode = communicationViewModes.includes(
    (searchParams.get('view') ?? 'workflow') as CommunicationViewMode,
  )
    ? ((searchParams.get('view') ?? 'workflow') as CommunicationViewMode)
    : 'workflow'
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<
    'all' | 'owner-updates' | 'approvals' | 'billing' | 'schedule' | 'closeout' | 'internal' | 'watch'
  >(requestedFocus)
  const [viewMode, setViewMode] = useState<CommunicationViewMode>(requestedViewMode)
  const [selectionKind, setSelectionKind] = useState<CommunicationSelectionKind>('workflow')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<CommunicationActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const scopedProjectId = searchParams.get('project') ?? undefined

  // Plan-tier gate for Communications. Short-circuits only when locked or
  // disabled; other states pass through to the existing load path.
  const communicationsGate = useFeatureGate('communications')

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.communications.getCommunicationWorkspace({
        search: deferredQuery,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  const templates = value?.templates ?? []
  const workflows = value?.workflows ?? []

  const selectedTemplate = useMemo(
    () =>
      selectionKind === 'template'
        ? templates.find((entry) => entry.template.id === selectedId) ?? null
        : null,
    [selectedId, selectionKind, templates],
  )
  const selectedWorkflow = useMemo(
    () =>
      selectionKind === 'workflow'
        ? workflows.find((entry) => entry.workflow.id === selectedId) ?? null
        : null,
    [selectedId, selectionKind, workflows],
  )

  useEffect(() => {
    setFocus(requestedFocus)
    setViewMode(requestedViewMode)
    setActiveAction(null)
  }, [requestedFocus, requestedViewMode, searchSignature])

  useEffect(() => {
    if (viewMode === 'templates') {
      if (!templates.length) {
        if (workflows.length) {
          setSelectionKind('workflow')
          setSelectedId(workflows[0].workflow.id)
        } else {
          setSelectedId(null)
        }
        return
      }

      if (selectionKind !== 'template' || !templates.some((entry) => entry.template.id === selectedId)) {
        setSelectionKind('template')
        setSelectedId(templates[0].template.id)
      }
      return
    }

    if (!workflows.length) {
      if (templates.length) {
        setSelectionKind('template')
        setSelectedId(templates[0].template.id)
      } else {
        setSelectedId(null)
      }
      return
    }

    if (selectionKind !== 'workflow' || !workflows.some((entry) => entry.workflow.id === selectedId)) {
      setSelectionKind('workflow')
      setSelectedId(workflows[0].workflow.id)
    }
  }, [selectedId, selectionKind, templates, viewMode, workflows])

  if (communicationsGate.status === 'locked' || communicationsGate.status === 'disabled') {
    return <FeatureGatePanel gate={communicationsGate} moduleLabel="Communications" />
  }

  if (!value && loading) {
    return (
      <ProjectsWorkspaceShell>
        <SkeletonWorkspace label="Loading communications" />
      </ProjectsWorkspaceShell>
    )
  }

  if (!value) {
    return (
      <ProjectsWorkspaceShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Communications are not available in the current provider mode"
          detail={
            error ??
            'The communication service could not return the local template and workflow workspace.'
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

  const noResults =
    (Boolean(deferredQuery.trim()) || focus !== 'all') &&
    workflows.length === 0 &&
    templates.length === 0
  const isEmpty =
    value.summary.templates === 0 &&
    value.workflows.length === 0 &&
    value.templateSets.length === 0 &&
    value.auditTrail.length === 0
  const scopedProjectName =
    value.projectCoverage.find((entry) => entry.projectId === scopedProjectId)?.projectName ??
    selectedWorkflow?.workflow.projectName ??
    null

  function selectWorkflow(entry: CommunicationWorkflowView) {
    setSelectionKind('workflow')
    setSelectedId(entry.workflow.id)
  }

  function selectTemplate(entry: CommunicationTemplateView) {
    setSelectionKind('template')
    setSelectedId(entry.template.id)
  }

  // Convert PageStat items to ProjectsStatusItem
  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'templates',
      label: 'Templates',
      value: String(value.summary.templates),
      detail: 'Local template rows in the communication library',
      tone: 'info',
    },
    {
      id: 'ready-templates',
      label: 'Ready Templates',
      value: String(value.summary.readyTemplates),
      detail: 'Templates ready for local workflow staging',
      tone: 'success',
    },
    {
      id: 'locked-templates',
      label: 'Locked Templates',
      value: String(value.summary.lockedTemplates),
      detail: 'Template rows intentionally blocked until company controls mature',
      tone: value.summary.lockedTemplates > 0 ? 'danger' : 'neutral',
    },
    {
      id: 'pending-approvals',
      label: 'Pending Approvals',
      value: String(value.summary.pendingApprovals),
      detail: 'Owner decisions still waiting on response',
      tone: value.summary.pendingApprovals > 0 ? 'warning' : 'success',
    },
    {
      id: 'scheduled-sends',
      label: 'Scheduled Sends',
      value: String(value.summary.scheduledSends),
      detail: 'Workflows already staged to go out later',
      tone: 'info',
    },
    {
      id: 'due-today',
      label: 'Due Today',
      value: String(value.summary.dueToday),
      detail: 'Communication items that need attention now',
      tone: value.summary.dueToday > 0 ? 'warning' : 'neutral',
    },
    {
      id: 'sent-this-week',
      label: 'Sent This Week',
      value: String(value.summary.sentThisWeek),
      detail: 'Recent outbound movement captured locally',
      tone: 'success',
    },
    {
      id: 'blocked-workflows',
      label: 'Blocked Workflows',
      value: String(value.summary.blockedWorkflows),
      detail: 'Packet-light or intentionally blocked delivery items',
      tone: value.summary.blockedWorkflows > 0 ? 'danger' : 'success',
    },
  ]

  const headerSubtitle = scopedProjectId && scopedProjectName
    ? `${scopedProjectName} is scoped here, so owner updates, approval requests, billing follow-ups, and schedule notices stay centered on one project instead of the full communication workspace.`
    : companyEntry
      ? 'Opened from Company Workspace, this communication hub now keeps owner updates, admin notices, approval packets, and billing follow-through tied to the business layer instead of acting like a detached messaging console.'
      : 'Template and outbound workflow control for owner updates, approval requests, billing follow-ups, schedule notices, and closeout packet readiness. This keeps the company layer operational instead of leaving communication logic trapped in notes and placeholders.'

  const headerActions = (
    <PageActionBar>
      {scopedProjectId ? (
        <>
          <Link className="button button-secondary" to={getProjectDetailPath(scopedProjectId)}>
            Back To Project
          </Link>
          <Link className="button button-secondary" to="/communications">
            All Projects
          </Link>
        </>
      ) : null}
      <Link className="button" to={companyEntry ? '/settings?entry=company' : '/settings'}>
        Settings
      </Link>
      <Link className="button button-secondary" to="/company-workspace">
        Workspace
      </Link>
      <Link
        className="button button-secondary"
        to={companyEntry ? '/activity?entry=company&lane=workspace' : '/activity'}
      >
        Activity
      </Link>
      <span className="shell-status-chip shell-status-chip-light">
        {getBuildProviderLabel(provider)}
      </span>
      <span className="shell-status-chip shell-status-chip-light">
        {getBuildProviderDetail(provider)}
      </span>
    </PageActionBar>
  )

  return (
    <ProjectsWorkspaceShell>
      <ProjectsCommandHeader
        title="Communications"
        subtitle={headerSubtitle}
        actions={headerActions}
      />

      <ProjectsStatusStrip items={statusItems} />

      <div className="projects-workspace-body">
        <ProjectsModeRail>
          <div className="projects-mode-rail-section">
            <div className="projects-toolbar-grid">
              <input
                aria-label="Search communications"
                className="search-input search-input-strong"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Search template, project, client, owner..."
                value={query}
              />
            </div>
          </div>

          <div className="projects-mode-rail-section">
            <div className="projects-mode-rail-label">View Mode</div>
            {communicationViewModes.map((mode) => (
              <button
                key={mode}
                className={viewMode === mode ? 'chip chip-active' : 'chip'}
                onClick={() => setViewMode(mode)}
                type="button"
              >
                {mode === 'workflow'
                  ? 'Workflow Queue'
                  : mode === 'templates'
                    ? 'Templates'
                    : mode === 'projects'
                      ? 'By Project'
                      : 'Governance'}
              </button>
            ))}
          </div>

          <div className="projects-mode-rail-section">
            <div className="projects-mode-rail-label">Focus</div>
            <div className="page-filter-row">
              {value.focusLanes.map((lane) => (
                <button
                  key={lane.id}
                  className={lane.id === focus ? 'chip chip-active' : 'chip'}
                  onClick={() => setFocus(lane.id)}
                  type="button"
                  title={lane.label}
                >
                  {lane.label} ({lane.count})
                </button>
              ))}
            </div>
          </div>

          <div className="projects-mode-rail-section">
            <div className="projects-mode-rail-label">Quick Actions</div>
            <PageActionGrid>
              <PageActionTile
                eyebrow="Templates"
                title={<strong>Create Template</strong>}
                detail="Stage a reusable message body and placeholders without live delivery."
                context="Keeps company messaging consistent before backend-backed send flows exist."
                onClick={() => setActiveAction('new-template')}
                active={activeAction === 'new-template'}
                tone="info"
              />
              <PageActionTile
                eyebrow="Owners"
                title={<strong>Stage Owner Update</strong>}
                detail="Prepare progress, next steps, and linked packet context for owners."
                context="Built for homeowners, investors, owner-builders, and commercial project owners."
                onClick={() => setActiveAction('stage-owner-update')}
                active={activeAction === 'stage-owner-update'}
                tone="success"
              />
              <PageActionTile
                eyebrow="Approvals"
                title={<strong>Request Approval</strong>}
                detail="Stage selection, allowance, or scope decision packets."
                context="Keep packet-backed owner decisions visible outside project tabs."
                onClick={() => setActiveAction('request-approval')}
                active={activeAction === 'request-approval'}
                tone="warning"
              />
              <PageActionTile
                eyebrow="Billing"
                title={<strong>Billing Follow-Up</strong>}
                detail="Prepare invoice reminders and collections posture."
                context="Finance and communication workflows stay linked without becoming generic accounting software."
                onClick={() => setActiveAction('billing-follow-up')}
                active={activeAction === 'billing-follow-up'}
                tone="danger"
              />
              <PageActionTile
                eyebrow="Schedule"
                title={<strong>Stage Notice</strong>}
                detail="Prepare inspection or field-timing notices with access context."
                context="Keep inspections, deliveries, and owner notices aligned with the Schedule surface."
                onClick={() => setActiveAction('schedule-notice')}
                active={activeAction === 'schedule-notice'}
                tone="neutral"
              />
            </PageActionGrid>
          </div>
        </ProjectsModeRail>

        <ProjectsActivePane
          eyebrow="Workspace"
          title={
            viewMode === 'workflow'
              ? 'Communication workflow queue'
              : viewMode === 'templates'
                ? 'Template library'
                : viewMode === 'projects'
                  ? 'Project communication coverage'
                  : 'Template governance and audit posture'
          }
          subtitle={
            viewMode === 'workflow'
              ? 'Review next owner-facing and internal communication moves with linked project, finance, and packet context.'
              : viewMode === 'templates'
                ? 'Keep reusable communication bodies, placeholder sets, and outbound posture visible in one surface.'
                : viewMode === 'projects'
                  ? 'Spot which projects carry the most communication pressure right now.'
                  : 'See blocked-delivery posture, template families, and audit-ready movement without waiting for a live backend.'
          }
          actions={
            <PageActionBar compact>
              <button className="button button-secondary" onClick={refresh} type="button">
                Refresh Local View
              </button>
            </PageActionBar>
          }
        >
          {isEmpty ? (
            <PageStatePanel
              kind="empty"
              eyebrow="No Communication Data"
              title="No local communication records are staged yet"
              detail="Add template and workflow drafts to populate this surface without connecting to any live send service."
            />
          ) : noResults ? (
            <PageStatePanel
              kind="empty"
              eyebrow="No Results"
              title="No communication records match the current filters"
              detail="Adjust the search or focus lane to bring templates and workflows back into view."
              actions={
                <PageActionBar compact>
                  <button className="button" onClick={() => setQuery('')} type="button">
                    Clear Search
                  </button>
                  <button className="button button-secondary" onClick={() => setFocus('all')} type="button">
                    Reset Focus
                  </button>
                </PageActionBar>
              }
            />
          ) : viewMode === 'templates' ? (
            <div className="communication-template-grid">
              {templates.map((entry) => (
                <button
                  className={`communication-template-card${
                    selectionKind === 'template' && selectedId === entry.template.id
                      ? ' communication-template-card-active'
                      : ''
                  }`}
                  key={entry.template.id}
                  onClick={() => selectTemplate(entry)}
                  type="button"
                >
                  <div className="communication-template-head">
                    <div className="stack">
                      <strong>{entry.template.title}</strong>
                      <span className="helper-text">{entry.template.cadenceLabel}</span>
                    </div>
                    <PageTag tone={getStatusTone(entry.template.status)}>{entry.template.status}</PageTag>
                  </div>
                  <p className="helper-text">{entry.template.bodyPreview}</p>
                  <div className="page-pill-row">
                    <PageTag tone="neutral">{getCategoryLabel(entry.template.category)}</PageTag>
                    <PageTag tone="neutral">{entry.template.channel}</PageTag>
                    <PageTag tone="info">{entry.usageCount} workflows</PageTag>
                    <PageTag tone={entry.watchCount > 0 ? 'warning' : 'success'}>
                      {entry.watchCount > 0 ? `${entry.watchCount} watch` : 'steady'}
                    </PageTag>
                  </div>
                </button>
              ))}
            </div>
          ) : viewMode === 'projects' ? (
            <div className="communication-project-grid">
              {value.projectCoverage.map((entry) => (
                <button
                  className="communication-project-card"
                  key={entry.projectId}
                  onClick={() => {
                    const match = workflows.find((workflow) => workflow.workflow.projectId === entry.projectId)
                    if (match) {
                      selectWorkflow(match)
                    }
                  }}
                  type="button"
                >
                  <div className="communication-project-card-head">
                    <div className="stack">
                      <strong>{entry.projectName}</strong>
                      <span className="helper-text">{entry.clientName}</span>
                    </div>
                    <PageTag tone={entry.watchItems > 0 ? 'warning' : 'success'}>
                      {entry.watchItems > 0 ? `${entry.watchItems} watch` : 'steady'}
                    </PageTag>
                  </div>
                  <div className="communication-project-card-metrics">
                    <div>
                      <span>Pending</span>
                      <strong>{entry.pendingItems}</strong>
                    </div>
                    <div>
                      <span>Scheduled</span>
                      <strong>{entry.scheduledItems}</strong>
                    </div>
                    <div>
                      <span>Sent This Week</span>
                      <strong>{entry.sentThisWeek}</strong>
                    </div>
                    <div>
                      <span>Next Touch</span>
                      <strong>{entry.nextTouchDate ? formatCompactDate(entry.nextTouchDate) : 'TBD'}</strong>
                    </div>
                  </div>
                </button>
              ))}
            </div>
          ) : viewMode === 'governance' ? (
            <div className="stack">
              <div className="communication-template-grid">
                {value.templateSets.map((entry) => (
                  <article className="communication-template-card" key={entry.id}>
                    <div className="communication-template-head">
                      <div className="stack">
                        <strong>{entry.label}</strong>
                        <span className="helper-text">{entry.detail}</span>
                      </div>
                      <PageTag
                        tone={
                          entry.lockedCount > 0 ? 'danger' : entry.watchCount > 0 ? 'warning' : 'success'
                        }
                      >
                        {entry.lockedCount > 0 ? 'blocked posture' : entry.watchCount > 0 ? 'watch' : 'steady'}
                      </PageTag>
                    </div>
                    <div className="page-pill-row">
                      <PageTag tone="info">{entry.templateCount} templates</PageTag>
                      <PageTag tone="success">{entry.readyCount} ready</PageTag>
                      <PageTag tone={entry.lockedCount > 0 ? 'danger' : 'neutral'}>
                        {entry.lockedCount} locked
                      </PageTag>
                      <PageTag tone={entry.pendingWorkflowCount > 0 ? 'warning' : 'neutral'}>
                        {entry.pendingWorkflowCount} pending
                      </PageTag>
                    </div>
                    <div className="communication-project-card-metrics">
                      <div>
                        <span>Channels</span>
                        <strong>{entry.channels.join(', ')}</strong>
                      </div>
                      <div>
                        <span>Audiences</span>
                        <strong>{entry.audiences.join(', ')}</strong>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <ProjectsWorkspaceFeed>
                {value.auditTrail.map((entry) => (
                  <ProjectsWorkspaceFeedRow
                    key={entry.id}
                    eyebrow={formatCompactDate(entry.date)}
                    title={
                      <div className="row-title">
                        <strong>{entry.title}</strong>
                        <PageTag tone={getInvestigationTone(entry)}>{entry.status}</PageTag>
                        <PageTag tone="neutral">{entry.moduleKey}</PageTag>
                      </div>
                    }
                    detail={`${entry.sourceLabel} · ${entry.ownerLabel} · ${entry.detail}`}
                    side={
                      entry.relatedRoute ? (
                        <Link className="button button-secondary" to={entry.relatedRoute}>
                          Open
                        </Link>
                      ) : (
                        <PageTag tone="neutral">{entry.targetLabel ?? 'Local only'}</PageTag>
                      )
                    }
                  />
                ))}

                {value.auditTrail.length === 0 ? (
                  <PageInlineState
                    tone="success"
                    title="No communication governance issues are currently staged"
                    detail="Blocked sends, packet-light workflows, and locked template rows will appear here when the local workspace needs attention."
                  />
                ) : null}
              </ProjectsWorkspaceFeed>
            </div>
          ) : (
            <div className="communication-queue">
              {workflows.map((entry) => (
                <button
                  className={`communication-row${
                    selectionKind === 'workflow' && selectedId === entry.workflow.id
                      ? ' communication-row-active'
                      : ''
                  }`}
                  key={entry.workflow.id}
                  onClick={() => selectWorkflow(entry)}
                  type="button"
                >
                  <div className="communication-row-main">
                    <div className="stack">
                      <strong>{entry.workflow.title}</strong>
                      <span className="helper-text">
                        {entry.workflow.projectName ?? 'No project linked'} ·{' '}
                        {entry.workflow.clientName ?? 'No client linked'}
                      </span>
                    </div>
                    <p className="helper-text">{entry.workflow.note}</p>
                    <div className="page-pill-row">
                      <PageTag tone={getStatusTone(entry.workflow.status)}>{entry.workflow.status}</PageTag>
                      <PageTag tone="neutral">{getCategoryLabel(entry.workflow.category)}</PageTag>
                      <PageTag tone="neutral">{entry.workflow.channel}</PageTag>
                      <PageTag tone={entry.workflow.packetReady ? 'success' : 'warning'}>
                        {entry.workflow.packetReady ? 'packet ready' : 'packet watch'}
                      </PageTag>
                    </div>
                  </div>
                  <div className="communication-row-side">
                    <span>{entry.workflow.ownerName}</span>
                    <span>
                      {entry.workflow.dueDate ? `Due ${formatCompactDate(entry.workflow.dueDate)}` : 'No due date'}
                    </span>
                    <PageTag tone={entry.attentionTone}>{entry.nextActionLabel}</PageTag>
                  </div>
                </button>
              ))}
            </div>
          )}
        </ProjectsActivePane>

        <ProjectsContextRail>
          <ProjectsPanelSection
            title="Selected Detail"
            subtitle="Communication context"
          >
            <CommunicationDetailPanel
              selectedTemplate={selectedTemplate}
              selectedWorkflow={selectedWorkflow}
            />
          </ProjectsPanelSection>

          <ProjectsPanelSection
            title="Recent Deliveries"
            subtitle="Recent local outbound movement"
          >
            <ProjectsWorkspaceFeed compact>
              {value.recentDeliveries.map((entry) => (
                <ProjectsWorkspaceFeedRow
                  key={entry.workflow.id}
                  title={
                    <div className="row-title">
                      <strong>{entry.workflow.title}</strong>
                      <PageTag tone={getStatusTone(entry.workflow.status)}>{entry.workflow.status}</PageTag>
                    </div>
                  }
                  detail={[
                    entry.workflow.projectName,
                    entry.workflow.clientName,
                    entry.workflow.lastSentAt ? `Sent ${formatCompactDate(entry.workflow.lastSentAt)}` : null,
                  ]
                    .filter(Boolean)
                    .join(' · ')}
                  side={<PageTag tone="neutral">{getCategoryLabel(entry.workflow.category)}</PageTag>}
                />
              ))}

              {value.recentDeliveries.length === 0 ? (
                <PageInlineState
                  tone="neutral"
                  title="No recent local deliveries"
                  detail="Sent history will start appearing here as local communication workflows are staged and marked delivered."
                />
              ) : null}
            </ProjectsWorkspaceFeed>
          </ProjectsPanelSection>

          <ProjectsPanelSection
            title="Governance Watch"
            subtitle="Blocked and admin-visible delivery posture"
          >
            <ProjectsWorkspaceFeed compact>
              {value.auditTrail.slice(0, 5).map((entry) => (
                <ProjectsWorkspaceFeedRow
                  key={entry.id}
                  eyebrow={formatCompactDate(entry.date)}
                  title={
                    <div className="row-title">
                      <strong>{entry.title}</strong>
                      <PageTag tone={getInvestigationTone(entry)}>{entry.status}</PageTag>
                    </div>
                  }
                  detail={`${entry.ownerLabel} · ${entry.sourceLabel}`}
                  side={<PageTag tone="neutral">{entry.moduleKey}</PageTag>}
                />
              ))}

              {value.auditTrail.length === 0 ? (
                <PageInlineState
                  tone="success"
                  title="No blocked delivery posture is currently staged"
                  detail="Locked templates, blocked packets, and admin-visible workflow issues will surface here when they need company attention."
                />
              ) : null}
            </ProjectsWorkspaceFeed>
          </ProjectsPanelSection>
        </ProjectsContextRail>
      </div>

      <PageWorkspaceStage
        eyebrow="Workflow Action"
        title="Local-only communication staging"
        description="These actions shape future messaging and packet posture without sending anything live."
        active={Boolean(activeAction)}
        actions={
          activeAction ? (
            <PageActionBar compact>
              <button className="button button-secondary" onClick={() => setActiveAction(null)} type="button">
                Close Workspace
              </button>
            </PageActionBar>
          ) : undefined
        }
        emptyTitle="Choose a communication action to open the workflow stage"
        emptyDetail="Keep Communications in compact review mode until you need to stage a template, owner update, approval request, billing follow-up, or schedule notice."
      >
        {activeAction ? (
          <CommunicationActionWorkspace
            action={activeAction}
            selectedTemplate={selectedTemplate}
            selectedWorkflow={selectedWorkflow}
          />
        ) : null}
      </PageWorkspaceStage>

      {companyEntry && !scopedProjectId ? (
        <div className="dashboard-secondary-grid">
          <Card
            title="Company-linked follow-through"
            subtitle="Use the routed company surfaces when messaging pressure points back into records, defaults, or oversight."
          >
            <div className="workspace-card-list">
              <PageDataRow
                to="/company-workspace"
                eyebrow="Workspace"
                title={<strong>Return to Company Workspace</strong>}
                detail="Go back to the company hub for setup posture, billing trust, and routed company oversight."
                side={<PageTag tone="neutral">hub</PageTag>}
              />
              <PageDataRow
                to="/settings?entry=company&editor=owner-update"
                eyebrow="Settings"
                title={<strong>Refine company messaging presets</strong>}
                detail="Tune owner-update, approval, and billing-follow-up defaults from the routed defaults studio."
                side={<PageTag tone="success">presets</PageTag>}
              />
              <PageDataRow
                to="/activity?entry=company&lane=workspace"
                eyebrow="Activity"
                title={<strong>Inspect company movement</strong>}
                detail="Review workspace-level communication movement and admin watch without leaving the company layer."
                side={<PageTag tone="warning">activity</PageTag>}
              />
            </div>
          </Card>

          <Card
            title="Suggested company communication lanes"
            subtitle="The route can now open in a better company posture instead of always starting broad."
          >
            <div className="workspace-card-list">
              <PageDataRow
                to="/communications?entry=company&view=templates&focus=owner-updates"
                eyebrow="Templates"
                title={<strong>Owner update templates</strong>}
                detail="Focus the routed company view on reusable owner updates and business-facing message posture."
                side={<PageTag tone="info">owners</PageTag>}
              />
              <PageDataRow
                to="/communications?entry=company&view=workflow&focus=approvals"
                eyebrow="Approvals"
                title={<strong>Approval requests and packet watch</strong>}
                detail="Review decision packets and approval follow-through from a company-aware workflow view."
                side={<PageTag tone="warning">approvals</PageTag>}
              />
              <PageDataRow
                to="/communications?entry=company&view=workflow&focus=billing"
                eyebrow="Billing"
                title={<strong>Billing follow-up posture</strong>}
                detail="Keep receivable messaging visible from the same company-admin continuity path."
                side={<PageTag tone="danger">billing</PageTag>}
              />
            </div>
          </Card>
        </div>
      ) : null}

      <div className="page-section">
        <div className="page-section-header">
          <div className="page-section-copy">
            <span className="page-section-eyebrow">Preset Coverage</span>
            <h2>Shared defaults and communication alignment</h2>
            <p>These lanes keep communication presets tied to the same editable defaults system that Settings and company setup already use.</p>
          </div>
        </div>
        <div className="workspace-card-list">
          {value.presetLanes.map((lane) => (
            <PageDataRow
              key={lane.id}
              title={
                <div className="row-title">
                  <strong>{lane.title}</strong>
                  <PageTag
                    tone={
                      lane.status === 'blocked'
                        ? 'danger'
                        : lane.status === 'watch'
                          ? 'warning'
                          : 'success'
                    }
                  >
                    {lane.status}
                  </PageTag>
                </div>
              }
              detail={
                <div className="stack">
                  <span>{lane.detail}</span>
                  {lane.previewItems.length ? (
                    <div className="page-pill-row">
                      {lane.previewItems.map((item) => (
                        <span className="chip chip-static" key={`${lane.id}-${item}`}>
                          {item}
                        </span>
                      ))}
                    </div>
                  ) : null}
                </div>
              }
              meta={
                <>
                  <span>{lane.metricLabel}</span>
                  <span>{lane.metricValue}</span>
                </>
              }
              side={
                <Link className="button button-secondary" to={lane.route}>
                  Open Preset
                </Link>
              }
            />
          ))}
        </div>
      </div>

      <PageStatePanel
        kind="upgrade"
        eyebrow="Upgrade State"
        title="This is communication governance readiness, not live delivery execution"
        detail="Template families, blocked-delivery posture, recent sends, and audit-ready workflow context now exist in repo reality, but real outbound delivery, remote sharing, and backend-backed communication investigations still remain blocked."
      >
        <ul className="page-state-list">
          <li>No live email, SMS, or portal-packet delivery was introduced.</li>
          <li>No remote owner-share or backend-backed outbound history was introduced.</li>
          <li>The page is now structured so future delivery controls can plug in without a company-layer redesign.</li>
        </ul>
      </PageStatePanel>
    </ProjectsWorkspaceShell>
  )
}
