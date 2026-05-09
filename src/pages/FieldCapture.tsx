import React, { Suspense, lazy, useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import BuildUploadQueueCard from '../components/uploads/BuildUploadQueueCard'
import type { FieldCaptureActionId } from '../components/fieldCapture/FieldCaptureActionWorkspace'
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
import type { BuildFieldCaptureFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type { FieldCaptureWorkspaceItem } from '../lib/services/contracts'
import { formatCompactDate, formatLongDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'

const FieldCaptureActionWorkspace = lazy(
  () => import('../components/fieldCapture/FieldCaptureActionWorkspace'),
)

const focusFilters: Array<{ id: BuildFieldCaptureFocus; label: string }> = [
  { id: 'all', label: 'All Captures' },
  { id: 'ready-offline', label: 'Ready Offline' },
  { id: 'markup-watch', label: 'Markup Watch' },
  { id: 'sync-watch', label: 'Sync Watch' },
  { id: 'inspection-proof', label: 'Inspection Proof' },
  { id: 'delivery-proof', label: 'Delivery Proof' },
  { id: 'punch-proof', label: 'Punch Proof' },
  { id: 'walkthrough', label: 'Walkthrough' },
]

const viewModes = [
  { id: 'queue', label: 'Capture Queue' },
  { id: 'offline', label: 'Offline Lane' },
  { id: 'sync', label: 'Sync Watch' },
  { id: 'project', label: 'By Project' },
] as const

type FieldCaptureViewMode = (typeof viewModes)[number]['id']

function getCaptureAttentionLabel(item: FieldCaptureWorkspaceItem) {
  if (item.syncWatch) return 'sync watch'
  if (item.markupWatch) return 'markup watch'
  if (item.inspectionProof) return 'inspection proof'
  if (item.deliveryProof) return 'delivery proof'
  if (item.punchProof) return 'punch proof'
  if (item.readyOffline) return 'ready offline'
  return 'proof ready'
}

function getCaptureNextMove(item: FieldCaptureWorkspaceItem) {
  if (item.syncWatch) return 'review sync'
  if (item.markupWatch) return 'finish markup'
  if (item.readyOffline) return 'take to field'
  return 'link proof'
}

export default function FieldCapture() {
  const [searchParams, setSearchParams] = useSearchParams()
  const scopedProjectId = searchParams.get('project') ?? undefined
  const [focus, setFocus] = useState<BuildFieldCaptureFocus>('all')
  const [viewMode, setViewMode] = useState<FieldCaptureViewMode>('queue')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<FieldCaptureActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()

  const setProjectScope = (projectId?: string) => {
    const next = new URLSearchParams(searchParams)
    if (projectId) {
      next.set('project', projectId)
    } else {
      next.delete('project')
    }
    setSearchParams(next)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.fieldCapture.getFieldCaptureWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  useEffect(() => {
    if (!value?.items.length) {
      setSelectedId(null)
      return
    }
    if (!selectedId || !value.items.some((item) => item.capture.id === selectedId)) {
      setSelectedId(value.items[0].capture.id)
    }
  }, [selectedId, value])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading field capture" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Field capture data is not available"
          detail={
            error ??
            'The field-capture service could not return a local proof workspace. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedItem =
    value.items.find((item) => item.capture.id === selectedId) ?? value.items[0] ?? null
  const noResults =
    !loading && value.items.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.items.length === 0 && !deferredQuery.trim() && focus === 'all'
  const scopedProjectName =
    value.projectCoverage.find((project) => project.projectId === scopedProjectId)?.projectName ??
    selectedItem?.capture.projectName ??
    null
  const focusCounts = Object.fromEntries(value.focusSummary.map((row) => [row.id, row.count])) as Record<
    BuildFieldCaptureFocus,
    number
  >
  const selectedProjectCoverage =
    value.projectCoverage.find((project) => project.projectId === selectedItem?.capture.projectId) ??
    value.projectCoverage.find((project) => project.projectId === scopedProjectId) ??
    null

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'captures',
      label: 'Visible',
      value: String(value.summary.totalCaptures),
      detail: 'Current proof rows',
      tone: value.summary.totalCaptures ? 'info' : 'neutral',
    },
    {
      id: 'offline',
      label: 'Ready Offline',
      value: String(value.summary.readyOfflineCount),
      detail: 'Field kits staged',
      tone: value.summary.readyOfflineCount ? 'info' : 'neutral',
    },
    {
      id: 'markup',
      label: 'Markup Watch',
      value: String(value.summary.markupWatchCount),
      detail: 'Sets needing review',
      tone: value.summary.markupWatchCount ? 'warning' : 'success',
    },
    {
      id: 'sync',
      label: 'Sync Watch',
      value: String(value.summary.syncWatchCount),
      detail: 'Handoff pressure',
      tone: value.summary.syncWatchCount ? 'danger' : 'success',
    },
    {
      id: 'photos',
      label: 'Photos',
      value: String(value.summary.photoCount),
      detail: 'Visible media count',
      tone: 'neutral',
    },
    {
      id: 'projects',
      label: 'Projects',
      value: String(value.summary.activeProjects),
      detail: 'Jobs covered',
      tone: 'neutral',
    },
  ]

  const selectedProjectPath = selectedItem
    ? getProjectDetailPath(selectedItem.capture.projectId, selectedItem.punchProof ? 'Punch List' : 'Logs')
    : '/projects'
  const selectedDocumentsPath = selectedItem
    ? getProjectScopedModulePath('/documents', selectedItem.capture.projectId)
    : '/documents'
  const selectedLogsPath = selectedItem
    ? getProjectScopedModulePath('/logs', selectedItem.capture.projectId)
    : '/logs'

  const renderCaptureRow = (item: FieldCaptureWorkspaceItem) => (
    <ProjectsWorkspaceFeedRow
      key={item.capture.id}
      eyebrow={`${item.capture.projectName} · ${item.capture.phase}`}
      title={
        <span className="row-title">
          <span>{item.capture.title}</span>
          <Badge tone={item.attentionTone}>{getCaptureAttentionLabel(item)}</Badge>
          <PageTag
            tone={
              item.inspectionProof
                ? 'info'
                : item.deliveryProof
                  ? 'warning'
                  : item.punchProof
                    ? 'danger'
                    : 'neutral'
            }
          >
            {item.capture.captureType}
          </PageTag>
        </span>
      }
      detail={item.attentionNote}
      meta={
        <>
          <span>{formatCompactDate(item.capture.captureDate)}</span>
          <span>{item.capture.photoCount} photos</span>
          <span>{item.capture.markupCount} markups</span>
          <span>{item.capture.documentCoverageCount} docs</span>
        </>
      }
      side={
        <div className="field-capture-feed-side">
          <strong>{getCaptureNextMove(item)}</strong>
          <span>{item.capture.status}</span>
          <div className="field-capture-feed-actions">
            <button
              className={item.capture.id === selectedId ? 'button' : 'button button-secondary'}
              type="button"
              onClick={() => setSelectedId(item.capture.id)}
            >
              {item.capture.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderCompactCaptureRow = (
    item: FieldCaptureWorkspaceItem,
    label: string,
    tone: 'neutral' | 'info' | 'warning' | 'danger',
  ) => (
    <ProjectsWorkspaceFeedRow
      key={`${label}-${item.capture.id}`}
      eyebrow={formatCompactDate(item.capture.captureDate)}
      title={
        <span className="row-title">
          <span>{item.capture.title}</span>
          <PageTag tone={tone}>{label}</PageTag>
        </span>
      }
      detail={`${item.capture.projectName} · ${item.capture.phase}`}
      side={
        <button
          className={item.capture.id === selectedId ? 'button' : 'button button-secondary'}
          type="button"
          onClick={() => setSelectedId(item.capture.id)}
        >
          {item.capture.id === selectedId ? 'Previewing' : 'Preview'}
        </button>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Field Capture"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} is scoped here, so photo sets, proof packets, and markup/sync watch stay tied to one project instead of drifting into a detached media queue.`
              : fieldModeActive
                ? 'Execution-first proof workspace for progress photos, inspection backup, delivery proof, and punch evidence across active work.'
                : 'Project-linked offline-ready proof workspace for progress photos, inspection backup, delivery proof, walkthrough kits, and punch evidence.'
          }
          meta={
            <>
              <span className="shell-status-chip shell-status-chip-light">
                {getBuildProviderLabel(provider)}
              </span>
              <span className="shell-status-chip shell-status-chip-light">
                {getBuildProviderDetail(provider)}
              </span>
              {scopedProjectId ? (
                <span className="shell-status-chip shell-status-chip-light">Project scoped</span>
              ) : null}
            </>
          }
          actions={
            <>
              <button
                className="button"
                type="button"
                onClick={() => {
                  setActiveAction('stage-offline-kit')
                  setFocus('ready-offline')
                  setViewMode('offline')
                }}
              >
                Stage Offline Kit
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('markup-photo-set')
                  setFocus('markup-watch')
                  setViewMode('queue')
                }}
              >
                Markup Photo Set
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setActiveAction('review-sync')
                  setFocus('sync-watch')
                  setViewMode('sync')
                }}
              >
                Review Sync
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => setActiveAction('link-proof')}
              >
                {fieldModeActive ? 'Project Proof' : 'Link Proof'}
              </button>
            </>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Views</span>
              <div className="projects-mode-list">
                {viewModes.map((view) => (
                  <button
                    key={view.id}
                    className={
                      view.id === viewMode ? 'projects-mode-button active' : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setViewMode(view.id)}
                  >
                    <span>{view.label}</span>
                    <Badge tone="neutral">
                      {view.id === 'offline'
                        ? value.readyLane.length
                        : view.id === 'sync'
                          ? value.syncLane.length
                          : view.id === 'project'
                            ? value.projectCoverage.length
                            : value.items.length}
                    </Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {focusFilters.map((filter) => (
                  <button
                    key={filter.id}
                    className={
                      filter.id === focus
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setFocus(filter.id)}
                  >
                    <span>{filter.label}</span>
                    <Badge tone="neutral">{focusCounts[filter.id] ?? 0}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Projects</span>
              <div className="projects-mode-list">
                <button
                  className={
                    !scopedProjectId ? 'projects-mode-button active' : 'projects-mode-button'
                  }
                  type="button"
                  onClick={() => setProjectScope(undefined)}
                >
                  <span>All Projects</span>
                  <Badge tone="neutral">{value.projectCoverage.length}</Badge>
                </button>
                {value.projectCoverage.slice(0, 5).map((project) => (
                  <button
                    key={project.projectId}
                    className={
                      scopedProjectId === project.projectId
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    type="button"
                    onClick={() => setProjectScope(project.projectId)}
                  >
                    <span>{project.projectName}</span>
                    <Badge tone="neutral">{project.photoCount}</Badge>
                  </button>
                ))}
              </div>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={
              viewMode === 'offline'
                ? 'Offline Lane'
                : viewMode === 'sync'
                  ? 'Sync Watch'
                  : viewMode === 'project'
                    ? 'Project Coverage'
                    : 'Active Workspace'
            }
            title={
              viewMode === 'offline'
                ? 'Offline Field Kits'
                : viewMode === 'sync'
                  ? 'Sync Watch'
                  : viewMode === 'project'
                    ? 'Project Proof Coverage'
                    : 'Field Capture Queue'
            }
            subtitle={
              viewMode === 'offline'
                ? 'Capture sets already staged for field use before sync or markup follow-through starts.'
                : viewMode === 'sync'
                  ? 'Proof rows where local capture still needs a cleaner sync, packet, or record-linking next move.'
                  : viewMode === 'project'
                    ? 'Project-first grouping so field proof still reads like part of the job story, not a media archive.'
                    : 'Keep field proof review row-first so progress photos, inspection backup, and punch evidence stay operational.'
            }
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search field capture"
                    className="projects-search-input"
                    type="search"
                    value={query}
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, title, device, phase, note, or proof type"
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? (
                    <Link className="button button-secondary" to="/field-capture">
                      Clear Scope
                    </Link>
                  ) : null}
                  <button className="button button-secondary" type="button" onClick={refresh}>
                    Refresh
                  </button>
                </div>
              </>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep offline staging, markup review, sync watch, and proof linking close to the live queue instead of pushing them into a separate page stage."
                actions={
                  <button
                    className="button button-secondary"
                    type="button"
                    onClick={() => setActiveAction(null)}
                  >
                    Close Action
                  </button>
                }
              >
                <div className="field-capture-action-surface">
                  <Suspense
                    fallback={
                      <PageInlineState
                        tone="info"
                        title="Loading field-capture action workspace"
                        detail="The local-only action lane is being prepared without leaving the active proof queue."
                      />
                    }
                  >
                    <FieldCaptureActionWorkspace
                      actionId={activeAction}
                      selectedItem={selectedItem}
                      view={value}
                    />
                  </Suspense>
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No matching capture sets"
                subtitle="Adjust search, focus, or project scope to reopen the visible proof queue."
              >
                <PageInlineState
                  tone="warning"
                  title="No field proof matched the current filters"
                  detail="The current search and focus combination hides every capture row. Clear scope or switch back to the broader queue to continue review."
                />
              </ProjectsPanelSection>
            ) : emptyState ? (
              <ProjectsPanelSection
                title="Field capture queue is empty"
                subtitle="The newer shell is ready, but there is no local proof data in the current scope yet."
              >
                <PageInlineState
                  tone="neutral"
                  title="No field-capture rows are available yet"
                  detail="Once capture sets exist, this route will separate offline kits, markup watch, sync pressure, and project proof coverage from one active workbench."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={
                    viewMode === 'offline'
                      ? 'Offline-Ready Proof Queue'
                      : viewMode === 'sync'
                        ? 'Sync And Packet Watch'
                        : viewMode === 'project'
                          ? 'Project Proof Coverage'
                          : 'Visible Capture Queue'
                  }
                  subtitle={
                    viewMode === 'offline'
                      ? 'Keep staged proof packets close to project, phase, and next handoff before the crew loses context.'
                      : viewMode === 'sync'
                        ? 'Resolve proof rows that still need a stronger sync owner, document link, or packet cleanup.'
                        : viewMode === 'project'
                          ? 'Manage field proof by job so uploads, markup, and linked records stay separated naturally by project.'
                          : 'Review capture rows in a denser field-proof queue with the active project and next move still visible.'
                  }
                  actions={
                    selectedItem ? (
                      <>
                        <Link className="button button-secondary" to={selectedProjectPath}>
                          Open Project
                        </Link>
                        <Link className="button button-secondary" to={selectedDocumentsPath}>
                          Project Docs
                        </Link>
                      </>
                    ) : undefined
                  }
                >
                  {viewMode === 'offline' ? (
                    value.readyLane.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.readyLane.map((item) =>
                          renderCompactCaptureRow(item, 'ready offline', 'info'),
                        )}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No offline kits are waiting"
                        detail="The visible proof queue is not currently carrying any staged offline field packets."
                      />
                    )
                  ) : viewMode === 'sync' ? (
                    value.syncLane.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.syncLane.map((item) =>
                          renderCompactCaptureRow(item, 'sync watch', 'danger'),
                        )}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No sync-watch proof rows"
                        detail="The visible capture scope is not currently carrying sync or packet handoff pressure."
                      />
                    )
                  ) : viewMode === 'project' ? (
                    value.projectCoverage.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.projectCoverage.map((project) => (
                          <ProjectsWorkspaceFeedRow
                            key={project.projectId}
                            eyebrow={project.currentPhase}
                            title={<strong>{project.projectName}</strong>}
                            detail={`${project.clientName} · ${project.photoCount} photos across active proof sets`}
                            meta={
                              <>
                                <span>{project.readyOfflineCount} ready offline</span>
                                <span>{project.markupWatchCount} markup watch</span>
                                <span>{project.syncWatchCount} sync watch</span>
                              </>
                            }
                            to={`/field-capture?project=${project.projectId}`}
                            side={
                              <div className="field-capture-feed-side">
                                <strong>{project.photoCount} photos</strong>
                                <span>
                                  {project.syncWatchCount || project.markupWatchCount
                                    ? 'watch'
                                    : 'steady'}
                                </span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDetailPath(project.projectId, 'Docs')}
                                >
                                  Project Lane
                                </Link>
                              </div>
                            }
                          />
                        ))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No project proof coverage is visible"
                        detail="Project-grouped field proof will appear here once the visible scope has capture rows."
                      />
                    )
                  ) : value.items.length ? (
                    <ProjectsWorkspaceFeed>{value.items.map((item) => renderCaptureRow(item))}</ProjectsWorkspaceFeed>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No field proof rows are visible"
                      detail="The current queue scope does not have any capture sets to show in the active lane."
                    />
                  )}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Offline, Markup, And Project Watch"
                  subtitle="Keep the strongest support lanes visible without turning the route back into a card wall."
                >
                  <div className="field-capture-watch-grid">
                    <div className="field-capture-watch-column">
                      <span className="projects-mode-group-title">Ready Offline</span>
                      {value.readyLane.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.readyLane
                            .slice(0, 4)
                            .map((item) => renderCompactCaptureRow(item, 'ready offline', 'info'))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="neutral"
                          title="No offline kits staged"
                          detail="Offline-ready proof sets will surface here once they are queued for field use."
                        />
                      )}
                    </div>

                    <div className="field-capture-watch-column">
                      <span className="projects-mode-group-title">Markup Watch</span>
                      {value.markupLane.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.markupLane
                            .slice(0, 4)
                            .map((item) => renderCompactCaptureRow(item, 'markup watch', 'warning'))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="success"
                          title="No markup-watch rows"
                          detail="The visible proof queue is not currently carrying markup follow-through pressure."
                        />
                      )}
                    </div>

                    <div className="field-capture-watch-column">
                      <span className="projects-mode-group-title">
                        {viewMode === 'project' ? 'Sync Watch' : 'Project Coverage'}
                      </span>
                      {viewMode === 'project' ? (
                        value.syncLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.syncLane
                              .slice(0, 4)
                              .map((item) => renderCompactCaptureRow(item, 'sync watch', 'danger'))}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="success"
                            title="No sync-watch rows"
                            detail="The current scope does not have sync or packet handoff pressure."
                          />
                        )
                      ) : value.projectCoverage.length ? (
                        <ProjectsWorkspaceFeed compact>
                          {value.projectCoverage.slice(0, 4).map((project) => (
                            <ProjectsWorkspaceFeedRow
                              key={`coverage-${project.projectId}`}
                              eyebrow={project.currentPhase}
                              title={<strong>{project.projectName}</strong>}
                              detail={`${project.photoCount} photos · ${project.readyOfflineCount} offline-ready`}
                              side={
                                <PageTag
                                  tone={
                                    project.syncWatchCount
                                      ? 'danger'
                                      : project.markupWatchCount
                                        ? 'warning'
                                        : 'success'
                                  }
                                >
                                  {project.syncWatchCount
                                    ? 'sync watch'
                                    : project.markupWatchCount
                                      ? 'markup watch'
                                      : 'steady'}
                                </PageTag>
                              }
                            />
                          ))}
                        </ProjectsWorkspaceFeed>
                      ) : (
                        <PageInlineState
                          tone="neutral"
                          title="No project coverage rows"
                          detail="Project proof coverage will surface here once capture rows exist in the visible scope."
                        />
                      )}
                    </div>
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Field Upload Queue"
                  subtitle="Keep staged photos, PDFs, and document backup moving through the same local-only recovery stack."
                >
                  <BuildUploadQueueCard
                    moduleKey="field-capture"
                    projectId={scopedProjectId}
                    projectName={scopedProjectName ?? undefined}
                    title="Field Proof Uploads"
                    subtitle="Stage field photos, inspection backup, punch proof, and closeout support files with recovery, retry, and interrupted-upload awareness."
                    accept="image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv"
                  />
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Proof Set"
              subtitle="Keep the active field packet tied to project, phase, and the next owner record."
            >
              {selectedItem ? (
                <div className="field-capture-selected-summary">
                  <div className="row-title">
                    <strong>{selectedItem.capture.title}</strong>
                    <Badge tone={selectedItem.attentionTone}>
                      {getCaptureAttentionLabel(selectedItem)}
                    </Badge>
                    <PageTag tone={selectedItem.readyOffline ? 'info' : 'neutral'}>
                      {selectedItem.capture.status}
                    </PageTag>
                  </div>
                  <div className="field-capture-metric-grid">
                    <div>
                      <span className="project-micro-label">Photos</span>
                      <strong>{selectedItem.capture.photoCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Markups</span>
                      <strong>{selectedItem.capture.markupCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Notes</span>
                      <strong>{selectedItem.capture.noteCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Docs</span>
                      <strong>{selectedItem.capture.documentCoverageCount}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedItem.capture.projectName} · {selectedItem.capture.phase} ·{' '}
                    {formatLongDate(selectedItem.capture.captureDate)} · {selectedItem.capture.note}
                  </p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={selectedProjectPath}>
                      Open Project
                    </Link>
                    <Link className="button button-secondary" to={selectedDocumentsPath}>
                      Review Docs
                    </Link>
                    <Link className="button button-secondary" to={selectedLogsPath}>
                      Review Logs
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No proof set selected"
                  detail="Pick a field-capture row to restore its linked records, sync posture, and project follow-through."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Linked Records"
              subtitle="Proof should stay close to the log, permit, punch item, and document record that owns it next."
            >
              {selectedItem?.linkedRecords.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.linkedRecords.map((record) => (
                    <ProjectsWorkspaceFeedRow
                      key={`${record.linkedRecordType}-${record.id}`}
                      eyebrow={record.linkedRecordType}
                      title={<strong>{record.label}</strong>}
                      detail={record.detail}
                      to={record.route}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No linked records resolved"
                  detail="The active proof set still needs a clearer owner record in logs, permits, punch, or documents."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Workflow Paths"
              subtitle="Keep the next project, document, and log move close to the active proof set."
            >
              {selectedItem?.workflowPaths.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedItem.workflowPaths.map((path) => (
                    <ProjectsWorkspaceFeedRow
                      key={path.id}
                      eyebrow={path.status}
                      title={
                        <span className="row-title">
                          <span>{path.label}</span>
                          <PageTag
                            tone={
                              path.status === 'blocked'
                                ? 'danger'
                                : path.status === 'watch'
                                  ? 'warning'
                                  : 'success'
                            }
                          >
                            {path.status}
                          </PageTag>
                        </span>
                      }
                      detail={path.detail}
                      to={path.route}
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No workflow paths loaded"
                  detail="Related project, document, permit, and log handoffs will appear here when the active proof row carries them."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Project Proof Watch"
              subtitle="Keep the active job's proof posture visible without leaving the queue."
            >
              {selectedProjectCoverage ? (
                <div className="field-capture-selected-summary">
                  <div className="field-capture-metric-grid">
                    <div>
                      <span className="project-micro-label">Project</span>
                      <strong>{selectedProjectCoverage.projectName}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Phase</span>
                      <strong>{selectedProjectCoverage.currentPhase}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Offline</span>
                      <strong>{selectedProjectCoverage.readyOfflineCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Sync Watch</span>
                      <strong>{selectedProjectCoverage.syncWatchCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Markup Watch</span>
                      <strong>{selectedProjectCoverage.markupWatchCount}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Photos</span>
                      <strong>{selectedProjectCoverage.photoCount}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedProjectCoverage.clientName} · proof stays grouped by job so permits,
                    logs, punch, and closeout keep the right evidence packet.
                  </p>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No project proof watch is loaded"
                  detail="Apply a project scope or pick a capture row to restore focused project proof posture."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Execution Posture"
              subtitle="Keep the newer field shell honest about what is staged locally versus what still waits on a future backend."
            >
              <PageInlineState
                tone={value.summary.syncWatchCount ? 'warning' : 'info'}
                title={
                  value.summary.syncWatchCount
                    ? 'Proof sync still needs explicit review'
                    : 'Local proof routing is steady'
                }
                detail="This route keeps field capture project-linked, offline-aware, and upload-recovery ready, but it still does not activate live mobile sync, remote storage, or backend-backed proof delivery."
              />
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
