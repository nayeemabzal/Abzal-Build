import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import ClientActionWorkspace from '../components/clients/ClientActionWorkspace'
import {
  ProjectsActivePane,
  ProjectsCommandHeader,
  ProjectsContextRail,
  ProjectsModeRail,
  ProjectsPanelSection,
  ProjectsStatusStrip,
  ProjectsWorkspaceFeed,
  ProjectsWorkspaceFeedRow,
  ProjectsWorkspaceShell,
  type ProjectsStatusItem,
} from '../components/projects/ProjectsWorkspaceLayout'
import { PageInlineState, PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { buildClientInsights, type ClientInsight } from '../utils/clientInsights'
import {
  buildClientSummaryStats,
  clientFilters,
  clientQuickActions,
  clientSorts,
  clientViews,
  compareClientInsights,
  getClientStatusTone,
  getClientTypeTone,
  matchesClientFilter,
  type ClientDirectoryFilter,
  type ClientDirectoryView,
  type ClientQuickActionId,
  type ClientSortMode,
} from '../utils/clientPresentation'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { getProjectDetailPath } from '../utils/projectDetailRouting'
import { getFilteredPresetWatchRows } from '../utils/presetWatch'
import { getLifecycleTone, getTristateTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

const workspaceViews = [
  { id: 'queue', label: 'Queue' },
  { id: 'approvals', label: 'Approvals' },
  { id: 'balances', label: 'Balance Watch' },
  { id: 'activity', label: 'Recent Touches' },
] as const

type ClientWorkspaceView = (typeof workspaceViews)[number]['id']

function getWorkspaceCopy(view: ClientWorkspaceView) {
  if (view === 'approvals') {
    return {
      title: 'Approval Watch',
      subtitle: 'Approvals and next moves in one view.',
    }
  }

  if (view === 'balances') {
    return {
      title: 'Balance Watch',
      subtitle: 'Balances and follow-up grouped by client.',
    }
  }

  if (view === 'activity') {
    return {
      title: 'Recent Relationship Touches',
      subtitle: 'Movement, notes, and project touches.',
    }
  }

  return {
    title: 'Client Directory',
    subtitle: 'Clients tied to live jobs and approvals.',
  }
}

function renderClientDirectoryRow(
  insight: ClientInsight,
  selectedClientId: string | null,
  setSelectedClientId: (clientId: string) => void,
  setActiveAction: (actionId: ClientQuickActionId) => void,
) {
  return (
    <article
      className={
        insight.client.id === selectedClientId
          ? 'client-directory-row client-directory-row-active'
          : 'client-directory-row'
      }
      key={insight.client.id}
    >
      <div className="client-row-head">
        <div className="stack">
          <div className="client-row-title">
            <strong>{insight.client.name}</strong>
            <Badge tone={getClientStatusTone(insight.client.status)}>{insight.client.status}</Badge>
            <PageTag tone={getClientTypeTone(insight.client.type)}>{insight.client.type}</PageTag>
            <PageTag tone={getLifecycleTone(insight.client.lifecycleStage)}>
              {insight.client.lifecycleStage}
            </PageTag>
          </div>
          <div className="client-row-meta">
            <span>{insight.client.relationshipOwner}</span>
            <span>{insight.client.email}</span>
            <span>{insight.client.phone}</span>
            <span>{insight.client.preferredContactMethod}</span>
          </div>
        </div>

        <div className="client-row-actions">
          <button
            className="button button-secondary"
            onClick={() => setSelectedClientId(insight.client.id)}
            type="button"
          >
            Focus
          </button>
          <Link className="button button-secondary" to={`/clients/${insight.client.id}`}>
            Open
          </Link>
          <button
            className="button button-secondary"
            onClick={() => {
              setSelectedClientId(insight.client.id)
              setActiveAction('request-approval')
            }}
            type="button"
          >
            Approval
          </button>
        </div>
      </div>

      <div className="client-row-detail-grid">
        <div className="detail-item">
          <span>Linked jobs</span>
          <strong>{insight.linkedProjectCount}</strong>
        </div>
        <div className="detail-item">
          <span>Active jobs</span>
          <strong>{insight.activeProjects}</strong>
        </div>
        <div className="detail-item">
          <span>Pending approvals</span>
          <strong>{insight.pendingApprovals}</strong>
        </div>
        <div className="detail-item">
          <span>Open balance</span>
          <strong>{formatCurrency(insight.outstandingBalance)}</strong>
        </div>
      </div>

      <div className="page-pill-row">
        {insight.client.tags.map((tag) => (
          <span className="chip chip-static" key={`${insight.client.id}-${tag}`}>
            {tag}
          </span>
        ))}
        {insight.primaryProject ? (
          <span className="chip chip-static">{insight.primaryProject.name}</span>
        ) : null}
      </div>

      <p className="helper-text">{insight.client.lastTouchSummary}</p>
    </article>
  )
}

function renderClientCard(
  insight: ClientInsight,
  selectedClientId: string | null,
  setSelectedClientId: (clientId: string) => void,
) {
  return (
    <article
      className={
        insight.client.id === selectedClientId
          ? 'client-directory-row client-directory-row-active client-card'
          : 'client-directory-row client-card'
      }
      key={insight.client.id}
    >
      <div className="client-card-head">
        <strong>{insight.client.name}</strong>
        <Badge tone={getClientStatusTone(insight.client.status)}>{insight.client.status}</Badge>
        <PageTag tone={getClientTypeTone(insight.client.type)}>{insight.client.type}</PageTag>
      </div>

      <p className="helper-text">{insight.client.lastTouchSummary}</p>

      <div className="client-card-meta">
        <span>{insight.client.relationshipOwner}</span>
        <span>{insight.linkedProjectCount} jobs</span>
        <span>{formatCurrency(insight.outstandingBalance)} open</span>
      </div>
    </article>
  )
}

export default function Clients() {
  const [query, setQuery] = useState('')
  const [filter, setFilter] = useState<ClientDirectoryFilter>('All')
  const [view, setView] = useState<ClientDirectoryView>('Directory')
  const [workspaceView, setWorkspaceView] = useState<ClientWorkspaceView>('queue')
  const [sortMode, setSortMode] = useState<ClientSortMode>('Recent Touch')
  const [selectedClientId, setSelectedClientId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<ClientQuickActionId>('add-client')
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    async (buildProvider) => {
      const [directory, projectQueue, companyWorkspace] = await Promise.all([
        buildProvider.services.clients.getClientDirectory(),
        buildProvider.services.projects.getProjectQueue(),
        buildProvider.services.workspace.getCompanyWorkspaceView(),
      ])

      return {
        directory,
        projects: projectQueue.items,
        companyWorkspace,
      }
    },
    [],
  )

  const directoryRows = value?.directory.rows ?? []
  const projectRows = value?.projects ?? []
  const companyWorkspace = value?.companyWorkspace

  const insights = useMemo(
    () => buildClientInsights(directoryRows, projectRows),
    [directoryRows, projectRows],
  )

  const visibleClients = useMemo(() => {
    const term = deferredQuery.trim().toLowerCase()

    return [...insights]
      .filter((entry) => matchesClientFilter(filter, entry))
      .filter((entry) => {
        if (!term) {
          return true
        }

        return [
          entry.client.name,
          entry.client.type,
          entry.client.email,
          entry.client.phone,
          entry.client.billingContact,
          entry.client.preferredContactMethod,
          entry.client.communicationNotes,
          entry.client.lastTouchSummary,
          entry.client.recentActivity,
          entry.client.relationshipOwner,
          entry.client.lifecycleStage,
          ...entry.client.propertyList,
          ...entry.client.tags,
          ...entry.client.notes.map((note) => `${note.title} ${note.detail}`),
          ...entry.client.documents.map((document) => `${document.name} ${document.category}`),
          ...entry.linkedProjects.map((project) => `${project.name} ${project.address}`),
        ]
          .join(' ')
          .toLowerCase()
          .includes(term)
      })
      .sort((left, right) => compareClientInsights(sortMode, left, right))
  }, [deferredQuery, filter, insights, sortMode])

  const selectedClient =
    insights.find((entry) => entry.client.id === selectedClientId) ??
    visibleClients[0] ??
    insights[0]

  const selectedClientPresetWatchRows = useMemo(() => {
    if (!selectedClient || !companyWorkspace) {
      return []
    }

    return getFilteredPresetWatchRows(
      [
        selectedClient.client.name,
        ...selectedClient.linkedProjects.map((project) => project.name),
      ],
      companyWorkspace,
    )
  }, [companyWorkspace, selectedClient])

  const stats = useMemo(() => buildClientSummaryStats(insights), [insights])
  const approvalQueue = useMemo(
    () =>
      [...insights]
        .filter((entry) => entry.pendingApprovals > 0)
        .sort((left, right) => right.pendingApprovals - left.pendingApprovals)
        .slice(0, 8),
    [insights],
  )
  const balanceWatch = useMemo(
    () =>
      [...insights]
        .filter((entry) => entry.outstandingBalance > 0)
        .sort((left, right) => right.outstandingBalance - left.outstandingBalance)
        .slice(0, 8),
    [insights],
  )
  const recentTouches = useMemo(
    () =>
      [...insights]
        .sort((left, right) => right.client.lastTouchDate.localeCompare(left.client.lastTouchDate))
        .slice(0, 8),
    [insights],
  )

  useEffect(() => {
    if (!visibleClients.length) {
      return
    }

    if (!selectedClientId || !visibleClients.some((entry) => entry.client.id === selectedClientId)) {
      setSelectedClientId(visibleClients[0].client.id)
    }
  }, [selectedClientId, visibleClients])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading clients" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Client data is not available in the current provider mode"
          detail={
            error ??
            'The client service could not return a local relationship workspace. Keep Build in mock mode until a dedicated backend exists.'
          }
          actions={
            <div className="projects-inline-actions">
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const isFiltering = query !== deferredQuery
  const noResults = !isFiltering && !visibleClients.length && insights.length > 0
  const emptyState = !insights.length
  const activeActionDefinition =
    clientQuickActions.find((entry) => entry.id === activeAction) ?? clientQuickActions[0]
  const statusItems: ProjectsStatusItem[] = [
    { id: 'total', label: 'Total Clients', value: String(stats.totalClients), detail: 'visible rows', tone: 'info' },
    { id: 'active', label: 'Active', value: String(stats.activeClients), detail: 'on live jobs', tone: 'success' },
    { id: 'approvals', label: 'Pending Approvals', value: String(stats.pendingApprovals), detail: 'awaiting decision', tone: stats.pendingApprovals ? 'warning' : 'success' },
    { id: 'balance', label: 'Outstanding', value: formatCurrency(stats.outstandingBalances), detail: 'receivables open', tone: stats.outstandingBalances ? 'warning' : 'success' },
    { id: 'risk', label: 'At Risk', value: String(stats.atRiskAccounts), detail: 'at risk', tone: stats.atRiskAccounts ? 'danger' : 'success' },
  ]
  const workspaceCopy = getWorkspaceCopy(workspaceView)

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Clients"
          subtitle="Relationship-first client control for homeowners, investors, builders, and project owners tied back to live work."
          meta={
            <>
              <PageTag tone="neutral">{getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
              <PageTag tone="info">{visibleClients.length} in view</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button className="button" type="button" onClick={() => setActiveAction('add-client')}>
                Add Client
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('create-project')}
              >
                Create Project
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('request-approval')}
              >
                Request Approval
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Workspace" subtitle="Keep one relationship lane active.">
              <div className="projects-mode-list">
                {workspaceViews.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === workspaceView ? ' active' : ''}`}
                    onClick={() => setWorkspaceView(entry.id)}
                    type="button"
                  >
                    {entry.label}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Filter" subtitle="Narrow the relationship queue by posture.">
              <div className="projects-mode-list">
                {clientFilters.map((entry) => (
                  <button
                    key={entry}
                    className={`projects-mode-button${entry === filter ? ' active' : ''}`}
                    onClick={() => setFilter(entry)}
                    type="button"
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Sort" subtitle="Change the order of the visible client set.">
              <div className="projects-mode-list">
                {clientSorts.map((entry) => (
                  <button
                    key={entry}
                    className={`projects-mode-button${entry === sortMode ? ' active' : ''}`}
                    onClick={() => setSortMode(entry)}
                    type="button"
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Display" subtitle="Switch the queue between row and card views.">
              <div className="projects-mode-list">
                {clientViews.map((entry) => (
                  <button
                    key={entry}
                    className={`projects-mode-button${entry === view ? ' active' : ''}`}
                    onClick={() => setView(entry)}
                    type="button"
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Quick Jumps" subtitle="Keep related relationship routes close.">
              <div className="projects-inline-actions">
                <Link className="button button-secondary" to="/projects">
                  Projects
                </Link>
                <Link className="button button-secondary" to="/documents">
                  Documents
                </Link>
                <Link className="button button-secondary" to="/communications">
                  Communications
                </Link>
                <button className="button button-secondary" type="button" onClick={refresh}>
                  Refresh
                </button>
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Relationship Workspace"
            title={workspaceCopy.title}
            subtitle={workspaceCopy.subtitle}
            actions={
              <div className="button-row">
                {selectedClient ? (
                  <Link className="button button-secondary" to={`/clients/${selectedClient.client.id}`}>
                    Open Client
                  </Link>
                ) : null}
                {selectedClient?.primaryProject ? (
                  <Link
                    className="button button-secondary"
                    to={getProjectDetailPath(selectedClient.primaryProject.id)}
                  >
                    Open Project
                  </Link>
                ) : null}
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search clients</span>
                <input
                  aria-label="Search clients"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search client, project, jobsite, tag, note, or relationship owner"
                  type="search"
                />
              </label>
            </div>

            {isFiltering ? (
              <PageInlineState
                tone="info"
                title="Updating relationship queue"
                detail="The directory is syncing to the deferred search so the client workspace stays responsive."
              />
            ) : null}

            {selectedClient ? (
              <ProjectsPanelSection
                title={activeActionDefinition.title}
                subtitle={activeActionDefinition.detail}
              >
                <ClientActionWorkspace
                  actionId={activeAction}
                  insights={insights}
                  selectedClient={selectedClient}
                />
              </ProjectsPanelSection>
            ) : null}
            
            {noResults ? (
              <ProjectsPanelSection
                title="No clients match the current controls"
                subtitle="Reset the search or widen the filter to restore the relationship queue."
              >
                <PageStatePanel
                  kind="no-results"
                  eyebrow="No Results"
                  title="The current client controls returned no rows"
                  detail="Clear the search or change the filter to bring the client workspace back into view."
                />
              </ProjectsPanelSection>
            ) : null}

            {emptyState ? (
              <ProjectsPanelSection
                title="No clients are staged yet"
                subtitle="The workspace shell is ready, but there are no local relationship rows to display."
              >
                <PageStatePanel
                  kind="empty"
                  eyebrow="Empty State"
                  title="No client records are currently staged"
                  detail="Add local client drafts or expand the provider data to bring the people layer into view."
                />
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'queue' ? (
              <ProjectsPanelSection
                title={view === 'Directory' ? 'Relationship Directory' : 'Client Cards'}
                subtitle="Owners, investors, and project clients stay tied back to jobs, approvals, and billing posture."
              >
                {view === 'Directory' ? (
                  <div className="client-directory-list">
                    {visibleClients.map((insight) =>
                      renderClientDirectoryRow(
                        insight,
                        selectedClientId,
                        setSelectedClientId,
                        setActiveAction,
                      ),
                    )}
                  </div>
                ) : (
                  <div className="client-card-list">
                    {visibleClients.map((insight) =>
                      renderClientCard(insight, selectedClientId, setSelectedClientId),
                    )}
                  </div>
                )}
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'approvals' ? (
              <ProjectsPanelSection
                title="Approval Queue"
                subtitle="Client approvals, change decisions, and next signoff moves in one approval lane."
              >
                <ProjectsWorkspaceFeed>
                  {approvalQueue.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.client.id}
                      to={`/clients/${entry.client.id}`}
                      eyebrow={entry.client.relationshipOwner}
                      title={entry.client.name}
                      detail={`${entry.pendingApprovals} approvals pending · ${entry.primaryProject?.name ?? 'No primary project yet'}`}
                      meta={
                        <>
                          <span>{entry.client.nextFollowUpDate ? formatCompactDate(entry.client.nextFollowUpDate) : 'No follow-up date'}</span>
                          <span>{entry.client.lastTouchSummary}</span>
                        </>
                      }
                      side={<PageTag tone="warning">{entry.pendingApprovals} pending</PageTag>}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'balances' ? (
              <ProjectsPanelSection
                title="Receivable Watch"
                subtitle="Open balance, billed posture, and next money move tied back to the client relationship."
              >
                <ProjectsWorkspaceFeed>
                  {balanceWatch.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.client.id}
                      to={`/clients/${entry.client.id}`}
                      eyebrow={entry.primaryProject?.name ?? entry.client.lifecycleStage}
                      title={entry.client.name}
                      detail={`${formatCurrency(entry.outstandingBalance)} open · ${formatCurrency(entry.totalReceived)} collected`}
                      meta={
                        <>
                          <span>{formatCurrency(entry.totalBilled)} billed</span>
                          <span>{entry.linkedProjectCount} linked jobs</span>
                        </>
                      }
                      side={
                        <PageTag tone={entry.atRiskAccount ? 'warning' : 'success'}>
                          {entry.atRiskAccount ? 'watch' : 'healthy'}
                        </PageTag>
                      }
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'activity' ? (
              <ProjectsPanelSection
                title="Recent Relationship Touches"
                subtitle="Keep the freshest owner and project-linked touches visible in one relationship activity lane."
              >
                <ProjectsWorkspaceFeed>
                  {recentTouches.map((entry) => (
                    <ProjectsWorkspaceFeedRow
                      key={entry.client.id}
                      to={`/clients/${entry.client.id}`}
                      eyebrow={entry.client.lastTouchDate ? formatCompactDate(entry.client.lastTouchDate) : 'No last touch'}
                      title={entry.client.name}
                      detail={entry.client.lastTouchSummary}
                      meta={
                        <>
                          <span>{entry.client.relationshipOwner}</span>
                          <span>{entry.nextMilestone ? `Next milestone ${formatCompactDate(entry.nextMilestone.nextMilestoneDate)}` : 'No next milestone'}</span>
                        </>
                      }
                      side={
                        <PageTag tone={entry.repeatClient ? 'info' : 'neutral'}>
                          {entry.repeatClient ? 'repeat' : 'standard'}
                        </PageTag>
                      }
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              </ProjectsPanelSection>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            {selectedClient ? (
              <ProjectsPanelSection
                title={selectedClient.client.name}
                subtitle="Selected relationship, owner posture, and next move."
              >
                <div className="stack">
                  <div className="row-title">
                    <strong>{selectedClient.client.name}</strong>
                    <Badge tone={getClientStatusTone(selectedClient.client.status)}>
                      {selectedClient.client.status}
                    </Badge>
                    <PageTag tone={getClientTypeTone(selectedClient.client.type)}>
                      {selectedClient.client.type}
                    </PageTag>
                  </div>
                  <p className="helper-text">{selectedClient.client.lastTouchSummary}</p>
                  <div className="page-pill-row">
                    <PageTag tone={getLifecycleTone(selectedClient.client.lifecycleStage)}>
                      {selectedClient.client.lifecycleStage}
                    </PageTag>
                    {selectedClient.repeatClient ? <PageTag tone="info">repeat client</PageTag> : null}
                    {selectedClient.atRiskAccount ? <PageTag tone="warning">watch</PageTag> : null}
                  </div>
                  <div className="detail-item">
                    <span>Relationship owner</span>
                    <strong>{selectedClient.client.relationshipOwner}</strong>
                  </div>
                  <div className="detail-item">
                    <span>Primary jobsite</span>
                    <strong>{selectedClient.client.propertyList[0] ?? 'No jobsite staged'}</strong>
                  </div>
                  <div className="projects-inline-actions">
                    <button
                      className="button button-secondary"
                      onClick={() => setActiveAction('add-note')}
                      type="button"
                    >
                      Add Note
                    </button>
                    <button
                      className="button button-secondary"
                      onClick={() => setActiveAction('upload-doc')}
                      type="button"
                    >
                      Upload Doc
                    </button>
                  </div>
                </div>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection title="Linked Project Watch" subtitle="The projects currently shaping the selected client relationship.">
              <ProjectsWorkspaceFeed compact>
                {(selectedClient?.linkedProjects ?? []).slice(0, 5).map((project) => (
                  <ProjectsWorkspaceFeedRow
                    key={project.id}
                    to={getProjectDetailPath(project.id)}
                    eyebrow={project.currentPhase}
                    title={project.name}
                    detail={`${project.status} · ${project.address}`}
                    meta={
                      <>
                        <span>{formatCurrency(project.finance.outstandingReceivables)} open</span>
                        <span>{project.nextMilestone}</span>
                      </>
                    }
                    side={
                      <PageTag
                        tone={
                          project.health === 'At Risk'
                            ? 'danger'
                            : project.health === 'Watch'
                              ? 'warning'
                              : 'success'
                        }
                      >
                        {project.health}
                      </PageTag>
                    }
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Preset Watch" subtitle="Defaults and communication presets still touching this relationship.">
              <ProjectsWorkspaceFeed compact>
                {selectedClientPresetWatchRows.slice(0, 5).map((entry) => (
                  <ProjectsWorkspaceFeedRow
                    key={entry.id}
                    to={entry.route}
                    title={entry.title}
                    detail={entry.detail}
                    meta={
                      <>
                        <span>{entry.metricLabel}</span>
                        <span>{entry.metricValue}</span>
                      </>
                    }
                    side={<PageTag tone={getTristateTone(entry.status)}>{entry.status}</PageTag>}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
