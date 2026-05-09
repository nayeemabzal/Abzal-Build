import React, { Suspense, lazy, useDeferredValue, useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import BuildUploadQueueCard from '../components/uploads/BuildUploadQueueCard'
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
import type { BuildDocumentAggregate, BuildDocumentFocus, BuildDocumentReadiness } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate, formatLongDate } from '../utils/format'
import { getProjectDetailPath, getProjectScopedModulePath } from '../utils/projectDetailRouting'
import { getTristateTone, getVisibilityTone } from '../utils/toneMappers'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

function getReadinessTone(readiness: BuildDocumentReadiness) {
  if (readiness === 'ready') return 'success' as const
  if (readiness === 'watch') return 'warning' as const
  return 'danger' as const
}

const DocumentPreviewWorkspace = lazy(
  () => import('../components/documents/DocumentPreviewWorkspace'),
)

const documentViews = ['List', 'Gallery'] as const
const workspaceViews = [
  { id: 'library', label: 'Library' },
  { id: 'projects', label: 'Projects' },
  { id: 'activity', label: 'Activity' },
  { id: 'governance', label: 'Governance' },
] as const

type DocumentViewMode = (typeof documentViews)[number]
type DocumentWorkspaceView = (typeof workspaceViews)[number]['id']

const documentFocusOptions: BuildDocumentFocus[] = [
  'all',
  'critical',
  'permits',
  'cost-docs',
  'signed',
  'photos',
  'missing',
]

function getBucketTone(bucketKey: BuildDocumentAggregate['bucketKey']) {
  if (bucketKey === 'field-photos') return 'info' as const
  if (bucketKey === 'closeout-files') return 'success' as const
  if (bucketKey === 'client-files') return 'warning' as const
  return 'neutral' as const
}

function getHealthTone(status: 'healthy' | 'watch' | 'missing') {
  if (status === 'healthy') return 'success' as const
  if (status === 'watch') return 'warning' as const
  return 'danger' as const
}

function getGovernanceLaneLabel(
  lane:
    | 'critical-watch'
    | 'owner-share-review'
    | 'private-finance'
    | 'hub-rollup'
    | 'audit-watch',
) {
  if (lane === 'critical-watch') return 'critical watch'
  if (lane === 'owner-share-review') return 'owner-share review'
  if (lane === 'private-finance') return 'private finance'
  if (lane === 'hub-rollup') return 'hub rollup'
  return 'audit watch'
}

function getWorkspaceCopy(
  view: DocumentWorkspaceView,
  fieldModeActive: boolean,
  scopedProjectName: string | null,
  companyEntry: boolean,
) {
  if (view === 'projects') {
    return {
      title: scopedProjectName ? 'Project File Room' : 'Project File Rooms',
      subtitle: scopedProjectName
        ? `${scopedProjectName} stays scoped here so packet gaps, proof, and closeout files stay tied to one job.`
        : 'File rooms grouped by project purpose, not by flat upload date alone.',
    }
  }

  if (view === 'activity') {
    return {
      title: 'Recent File Activity',
      subtitle:
        'Uploads, generated PDFs, and audit movement stay visible as file operations instead of disappearing into storage.',
    }
  }

  if (view === 'governance') {
    return {
      title: 'Governance Watch',
      subtitle: companyEntry
        ? 'Company-opened governance posture stays connected to defaults, audit watch, and owner-share review.'
        : 'Critical visibility, audit watch, and owner-share posture stay connected to the live document control lane.',
    }
  }

  return {
    title: fieldModeActive ? 'Field File Room' : 'Document Library',
    subtitle: fieldModeActive
      ? 'Photo proof, permit packets, and field-ready records stay easy to scan without the heavier office stack.'
      : 'Permits, packets, signed PDFs, billing backup, and field photos in one active file room.',
  }
}

export default function Documents() {
  const [searchParams] = useSearchParams()
  const searchSignature = searchParams.toString()
  const companyEntry = searchParams.get('entry') === 'company'
  const requestedFocus = documentFocusOptions.includes(
    (searchParams.get('focus') ?? 'all') as BuildDocumentFocus,
  )
    ? ((searchParams.get('focus') ?? 'all') as BuildDocumentFocus)
    : 'all'
  const requestedCategory = searchParams.get('category') ?? 'all'
  const requestedViewMode = documentViews.includes(
    (searchParams.get('view') ?? 'List') as DocumentViewMode,
  )
    ? ((searchParams.get('view') ?? 'List') as DocumentViewMode)
    : 'List'
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildDocumentFocus>(requestedFocus)
  const [category, setCategory] = useState(requestedCategory)
  const [viewMode, setViewMode] = useState<DocumentViewMode>(requestedViewMode)
  const [workspaceView, setWorkspaceView] = useState<DocumentWorkspaceView>(
    companyEntry ? 'governance' : 'library',
  )
  const [selectedId, setSelectedId] = useState('')
  const deferredQuery = useDeferredValue(query)
  const scopedProjectId = searchParams.get('project') ?? undefined
  const { active: fieldModeActive } = useBuildFieldMode()

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.documents.getDocumentHub({
        search: deferredQuery.trim() || undefined,
        focus,
        category: category === 'all' ? undefined : category,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, category, scopedProjectId],
  )

  useEffect(() => {
    setFocus(requestedFocus)
    setCategory(requestedCategory)
    setViewMode(requestedViewMode)
  }, [requestedCategory, requestedFocus, requestedViewMode, searchSignature])

  useEffect(() => {
    if (!value?.documents.length) {
      setSelectedId('')
      return
    }

    if (!value.documents.some((document) => document.id === selectedId)) {
      setSelectedId(value.documents[0].id)
    }
  }, [selectedId, value])

  useEffect(() => {
    if (!fieldModeActive) {
      return
    }

    if (focus === 'cost-docs') {
      setFocus('photos')
    }

    if (workspaceView === 'governance') {
      setWorkspaceView('library')
    }
  }, [fieldModeActive, focus, workspaceView])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading documents" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Document data is not available in the current provider mode"
          detail={
            error ??
            'The document service could not return a local document hub. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedDocument = value.documents.find((document) => document.id === selectedId) ?? null
  const selectedDrilldown =
    value.documentDrilldowns.find((entry) => entry.documentId === selectedId) ?? null
  const noResults =
    !loading &&
    Boolean(deferredQuery.trim() || category !== 'all' || focus !== 'all') &&
    value.documents.length === 0
  const emptyState = !loading && !deferredQuery.trim() && value.documents.length === 0
  const scopedProjectName =
    selectedDocument?.projectName ??
    value.projectHubs.find((project) => project.projectId === scopedProjectId)?.projectName ??
    null
  const selectedProjectId = selectedDocument?.projectId ?? scopedProjectId
  const readyDocumentCount = value.documents.filter((document) => document.readiness === 'ready').length
  const visibleFocusSummary = fieldModeActive
    ? value.focusSummary.filter((entry) => entry.id !== 'cost-docs')
    : value.focusSummary
  const visibleProjectHubs = scopedProjectId
    ? value.projectHubs.filter((entry) => entry.projectId === scopedProjectId)
    : value.projectHubs
  const statusItems: ProjectsStatusItem[] = [
    { id: 'visible', label: 'Visible Docs', value: String(value.summary.totalDocuments), detail: 'current workspace result', tone: 'info' },
    { id: 'projects', label: 'Project Hubs', value: String(value.summary.projectHubCount), detail: 'scoped file rooms', tone: 'neutral' },
    { id: 'permits', label: 'Permit Docs', value: String(value.summary.permitDocuments), detail: 'permit and inspection files', tone: value.summary.permitDocuments > 0 ? 'warning' : 'success' },
    { id: 'ready', label: 'Ready', value: String(readyDocumentCount), detail: 'packet-ready files', tone: readyDocumentCount > 0 ? 'success' : 'neutral' },
    { id: 'missing', label: 'Missing Critical', value: String(value.summary.missingCriticalDocuments), detail: 'files still blocking handoff', tone: value.summary.missingCriticalDocuments > 0 ? 'danger' : 'success' },
  ]
  const workspaceCopy = getWorkspaceCopy(workspaceView, fieldModeActive, scopedProjectName, companyEntry)

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Documents"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} is scoped here, so packets, proof, and closeout files stay tied to one job.`
              : fieldModeActive
                ? 'Field-first file control for permit packets, proof photos, and project records.'
                : 'Project file rooms, packet control, upload recovery, and audit watch in one workspace.'
          }
          meta={
            <>
              <PageTag tone="neutral">{getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
              {scopedProjectName ? <PageTag tone="info">{scopedProjectName}</PageTag> : null}
            </>
          }
          actions={
            <div className="button-row">
              <button
                className="button"
                type="button"
                onClick={() => {
                  setWorkspaceView('library')
                  setFocus(fieldModeActive ? 'photos' : 'missing')
                  setViewMode(fieldModeActive ? 'Gallery' : 'List')
                }}
              >
                {fieldModeActive ? 'Photo Evidence' : 'Review Missing Docs'}
              </button>
              <button
                className="button button-secondary"
                type="button"
                onClick={() => {
                  setWorkspaceView('library')
                  setFocus('permits')
                  setCategory('Inspection Docs')
                  setViewMode('List')
                }}
              >
                Permit Packets
              </button>
              {!fieldModeActive ? (
                <button
                  className="button button-secondary"
                  type="button"
                  onClick={() => {
                    setWorkspaceView('activity')
                    setFocus('signed')
                    setViewMode('List')
                  }}
                >
                  Owner Packets
                </button>
              ) : null}
              {selectedProjectId ? (
                <Link className="button button-secondary" to={getProjectDetailPath(selectedProjectId, 'Docs')}>
                  Project Docs
                </Link>
              ) : null}
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Workspace" subtitle="Keep one document control lane active.">
              <div className="projects-mode-list">
                {workspaceViews
                  .filter((entry) => !(fieldModeActive && entry.id === 'governance'))
                  .map((entry) => (
                    <button
                      key={entry.id}
                      className={`projects-mode-button${entry.id === workspaceView ? ' active' : ''}`}
                      type="button"
                      onClick={() => setWorkspaceView(entry.id)}
                    >
                      {entry.label}
                    </button>
                  ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Focus" subtitle="Filter the file room by job purpose.">
              <div className="projects-mode-list">
                {visibleFocusSummary.map((entry) => (
                  <button
                    key={entry.id}
                    className={`projects-mode-button${entry.id === focus ? ' active' : ''}`}
                    type="button"
                    onClick={() => {
                      setFocus(entry.id)
                      if (entry.id === 'photos') {
                        setViewMode('Gallery')
                        setWorkspaceView('library')
                      }
                    }}
                  >
                    {entry.label} ({entry.count})
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Display" subtitle="Keep the library in list or gallery mode.">
              <div className="projects-mode-list">
                {documentViews.map((entry) => (
                  <button
                    key={entry}
                    className={`projects-mode-button${entry === viewMode ? ' active' : ''}`}
                    type="button"
                    onClick={() => {
                      setViewMode(entry)
                      setWorkspaceView('library')
                    }}
                  >
                    {entry}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Categories" subtitle="Group files by working packet type.">
              <div className="projects-mode-list">
                <button
                  className={`projects-mode-button${category === 'all' ? ' active' : ''}`}
                  type="button"
                  onClick={() => setCategory('all')}
                >
                  All Categories
                </button>
                {value.categoryBreakdown.slice(0, 8).map((entry) => (
                  <button
                    key={entry.category}
                    className={`projects-mode-button${entry.category === category ? ' active' : ''}`}
                    type="button"
                    onClick={() => setCategory(entry.category)}
                  >
                    {entry.category} ({entry.count})
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Scope" subtitle="Keep documents tied back to the right project.">
              <div className="projects-inline-actions">
                {scopedProjectId ? (
                  <>
                    <Link className="button button-secondary" to={getProjectDetailPath(scopedProjectId, 'Docs')}>
                      Back To Project
                    </Link>
                    <Link className="button button-secondary" to="/documents">
                      All Projects
                    </Link>
                  </>
                ) : (
                  <Link className="button button-secondary" to="/projects">
                    Project Queue
                  </Link>
                )}
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="File Room"
            title={workspaceCopy.title}
            subtitle={workspaceCopy.subtitle}
            actions={
              <div className="button-row">
                <button className="button button-secondary" type="button" onClick={refresh}>
                  Refresh
                </button>
                {companyEntry && !fieldModeActive ? (
                  <Link className="button button-secondary" to="/company-workspace">
                    Company Workspace
                  </Link>
                ) : null}
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search documents</span>
                <input
                  aria-label="Search documents"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search file name, project, client, source record, uploader, or packet note"
                  type="search"
                />
              </label>
            </div>

            {loading ? (
              <PageInlineState
                tone="info"
                title="Refreshing file room"
                detail="The local document service is recalculating file-room scope, upload posture, and packet health."
              />
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No files match the current controls"
                subtitle="Adjust the search, focus, or category controls to bring the file room back into view."
              >
                <PageStatePanel
                  kind="no-results"
                  eyebrow="No Results"
                  title="The current document controls returned no files"
                  detail="Reset the finder or widen the scope to restore the document workspace."
                />
              </ProjectsPanelSection>
            ) : null}

            {emptyState ? (
              <ProjectsPanelSection
                title="No files are staged yet"
                subtitle="The workspace shell is ready for future backend swaps, but there are no local document rows in view yet."
              >
                <PageStatePanel
                  kind="empty"
                  eyebrow="Empty State"
                  title="The file room is still waiting on staged records"
                  detail="Uploads, generated packets, and linked project files will appear here as the local provider expands."
                />
              </ProjectsPanelSection>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'library' ? (
              <>
                <ProjectsPanelSection
                  title={viewMode === 'Gallery' ? 'Gallery' : 'Document Library'}
                  subtitle={
                    viewMode === 'Gallery'
                      ? 'Photo and file thumbnails stay visible beside the selected preview.'
                      : 'The active file queue stays grouped around packet use, not a generic file list.'
                  }
                >
                  <div className="documents-workspace-grid">
                    <div className={viewMode === 'Gallery' ? 'documents-gallery-grid' : 'documents-list-stack'}>
                      {value.documents.map((document) =>
                        viewMode === 'Gallery' ? (
                          <button
                            key={document.id}
                            className={`documents-gallery-card${selectedId === document.id ? ' documents-gallery-card-active' : ''}`}
                            type="button"
                            onClick={() => setSelectedId(document.id)}
                          >
                            <div className="documents-gallery-copy">
                              <div className="row-title">
                                <strong>{document.name}</strong>
                                <PageTag tone={getReadinessTone(document.readiness)}>{document.readiness}</PageTag>
                              </div>
                              <p className="helper-text">{document.projectName ?? document.clientName ?? document.sourceLabel}</p>
                              <div className="documents-list-row-context">
                                <span>{document.category}</span>
                                <span>{formatCompactDate(document.uploadedOn)}</span>
                              </div>
                            </div>
                          </button>
                        ) : (
                          <button
                            key={document.id}
                            className={`documents-list-row${selectedId === document.id ? ' documents-list-row-active' : ''}`}
                            type="button"
                            onClick={() => setSelectedId(document.id)}
                          >
                            <div className="documents-list-row-main">
                              <div className="row-title">
                                <strong>{document.name}</strong>
                                <PageTag tone={getReadinessTone(document.readiness)}>{document.readiness}</PageTag>
                                <PageTag tone={getBucketTone(document.bucketKey)}>{document.bucketKey}</PageTag>
                              </div>
                              <p className="helper-text">{document.projectName ?? document.clientName ?? document.sourceLabel}</p>
                              <div className="documents-list-row-context">
                                <span>{document.category}</span>
                                <span>{document.sourceLabel}</span>
                                <span>{document.uploadedBy}</span>
                                <span>{formatCompactDate(document.uploadedOn)}</span>
                              </div>
                            </div>
                            <div className="documents-list-row-side">
                              <PageTag tone={document.projectLevelVisible ? 'info' : 'neutral'}>
                                {document.projectLevelVisible ? 'project hub' : 'record only'}
                              </PageTag>
                              <span>{document.visibilityDraft}</span>
                            </div>
                          </button>
                        ),
                      )}
                    </div>

                    <Suspense
                      fallback={
                        <PageInlineState
                          tone="info"
                          title="Loading preview workspace"
                          detail="The selected file preview now opens on demand."
                        />
                      }
                    >
                      <DocumentPreviewWorkspace
                        document={selectedDocument}
                        drilldown={selectedDrilldown}
                        onSelectSibling={setSelectedId}
                      />
                    </Suspense>
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Upload Recovery"
                  subtitle="Mobile-safe upload recovery stays inside the active file room instead of hiding in a separate admin surface."
                >
                  <BuildUploadQueueCard
                    moduleKey="documents"
                    projectId={scopedProjectId}
                    projectName={scopedProjectName ?? undefined}
                    title="Document Upload Queue"
                    subtitle="Stage project photos, PDFs, signed packets, receipts, and attachments with local recovery-safe draft handling."
                  />
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'projects' ? (
              <>
                <ProjectsPanelSection
                  title={scopedProjectName ? `${scopedProjectName} File Room` : 'Project File Rooms'}
                  subtitle="Project packets stay grouped by job purpose so missing files and closeout posture are easier to manage."
                >
                  <ProjectsWorkspaceFeed>
                    {visibleProjectHubs.map((project) => (
                      <ProjectsWorkspaceFeedRow
                        key={project.projectId}
                        to={getProjectScopedModulePath('/documents', project.projectId)}
                        eyebrow={project.currentPhase}
                        title={project.projectName}
                        detail={`${project.clientName} · ${project.documentCount} files · ${project.missingItems.length} missing items`}
                        meta={
                          <>
                            <span>{project.permitDocumentCount} permit files</span>
                            <span>{project.photoDocumentCount} photos</span>
                            <span>{project.latestUpload ? `latest ${formatCompactDate(project.latestUpload)}` : 'no recent upload'}</span>
                          </>
                        }
                        side={<PageTag tone={getHealthTone(project.health)}>{project.health}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Missing File Watch"
                  subtitle="The missing-file lane stays tied to the project file room instead of a generic alert list."
                >
                  <ProjectsWorkspaceFeed>
                    {value.healthChecks.slice(0, 8).map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        to={entry.projectId ? getProjectScopedModulePath('/documents', entry.projectId) : undefined}
                        title={entry.title}
                        detail={entry.detail}
                        side={<PageTag tone={getHealthTone(entry.status)}>{entry.status}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'activity' ? (
              <>
                <ProjectsPanelSection
                  title="Recent File Activity"
                  subtitle="Uploads, generated packets, and file movement stay visible as document operations."
                >
                  <ProjectsWorkspaceFeed>
                    {value.recentUploads.slice(0, 10).map((document) => (
                      <ProjectsWorkspaceFeedRow
                        key={document.id}
                        eyebrow={document.projectName ?? document.clientName ?? document.sourceLabel}
                        title={document.name}
                        detail={`${document.category} · ${document.uploadedBy}`}
                        meta={
                          <>
                            <span>{formatLongDate(document.uploadedOn)}</span>
                            <span>{document.sourceType}</span>
                            <span>{document.fileType}</span>
                          </>
                        }
                        side={<PageTag tone={getReadinessTone(document.readiness)}>{document.readiness}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Audit Trail"
                  subtitle="Recent visibility and packet movement stays tied back to real file activity."
                >
                  <ProjectsWorkspaceFeed>
                    {value.auditTrail.slice(0, 10).map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        eyebrow={entry.documentName ?? entry.actorName}
                        title={entry.title}
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.actorName}</span>
                            <span>{formatLongDate(entry.date)}</span>
                          </>
                        }
                        side={<PageTag tone={getTristateTone(entry.status)}>{entry.status}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}

            {!noResults && !emptyState && workspaceView === 'governance' ? (
              <>
                <ProjectsPanelSection
                  title="Permission Watch"
                  subtitle="Visibility and audit posture stay grouped as a working lane instead of a detached admin report."
                >
                  <div className="projects-board-grid">
                    {value.permissionLanes.map((entry) => (
                      <div className="projects-board-card" key={entry.id}>
                        <div className="projects-board-card-header">
                          <span className="projects-board-card-eyebrow">{entry.label}</span>
                          <strong>{entry.count} files</strong>
                        </div>
                        <p className="helper-text">{entry.detail}</p>
                        <div className="projects-board-card-actions">
                          <PageTag tone={getHealthTone(entry.status)}>{entry.status}</PageTag>
                        </div>
                      </div>
                    ))}
                  </div>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Governance Queue"
                  subtitle="Critical watch, owner-share review, and audit watch stay tied to document-level movement."
                >
                  <ProjectsWorkspaceFeed>
                    {value.governanceQueue.slice(0, 10).map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        eyebrow={getGovernanceLaneLabel(entry.lane)}
                        title={entry.title}
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.projectName ?? 'company record'}</span>
                            <span>{formatLongDate(entry.updatedAt)}</span>
                          </>
                        }
                        side={<PageTag tone={getTristateTone(entry.status)}>{entry.status}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title="Share Investigations"
                  subtitle="Share-risk rows stay visible as governed document work, not a generic exception list."
                >
                  <ProjectsWorkspaceFeed>
                    {value.shareInvestigations.slice(0, 8).map((entry) => (
                      <ProjectsWorkspaceFeedRow
                        key={entry.id}
                        eyebrow={entry.ownerLabel}
                        title={entry.title}
                        detail={entry.detail}
                        meta={
                          <>
                            <span>{entry.visibility}</span>
                            <span>{formatLongDate(entry.updatedAt)}</span>
                          </>
                        }
                        side={<PageTag tone={getTristateTone(entry.status)}>{entry.status}</PageTag>}
                      />
                    ))}
                  </ProjectsWorkspaceFeed>
                </ProjectsPanelSection>
              </>
            ) : null}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection title="Workspace State" subtitle="Keep scope and packet posture visible.">
              <div className="stack">
                <div className="detail-item">
                  <span>Focus</span>
                  <strong>{focus}</strong>
                </div>
                <div className="detail-item">
                  <span>Category</span>
                  <strong>{category === 'all' ? 'All Categories' : category}</strong>
                </div>
                <div className="detail-item">
                  <span>Display</span>
                  <strong>{viewMode}</strong>
                </div>
                <div className="detail-item">
                  <span>Recent uploads</span>
                  <strong>{value.summary.recentUploads}</strong>
                </div>
              </div>
            </ProjectsPanelSection>

            {selectedDocument ? (
              <ProjectsPanelSection title="Selected File" subtitle="Current packet context and next move.">
                <div className="stack">
                  <div className="row-title">
                    <strong>{selectedDocument.name}</strong>
                    <Badge tone={getReadinessTone(selectedDocument.readiness)}>{selectedDocument.readiness}</Badge>
                  </div>
                  <p className="helper-text">{selectedDocument.projectName ?? selectedDocument.clientName ?? selectedDocument.sourceLabel}</p>
                  <div className="page-pill-row">
                    <PageTag tone={getBucketTone(selectedDocument.bucketKey)}>{selectedDocument.bucketKey}</PageTag>
                    <PageTag tone={getVisibilityTone(selectedDocument.visibilityDraft)}>{selectedDocument.visibilityDraft}</PageTag>
                    {selectedDocument.isSigned ? <PageTag tone="success">signed</PageTag> : null}
                    {selectedDocument.isPermitDocument ? <PageTag tone="warning">permit</PageTag> : null}
                  </div>
                  <div className="projects-inline-actions">
                    {selectedDocument.projectId ? (
                      <Link className="button button-secondary" to={getProjectDetailPath(selectedDocument.projectId, 'Docs')}>
                        Open Project
                      </Link>
                    ) : null}
                    {selectedDocument.clientId ? (
                      <Link className="button button-secondary" to={`/clients/${selectedDocument.clientId}`}>
                        Open Client
                      </Link>
                    ) : null}
                  </div>
                </div>
              </ProjectsPanelSection>
            ) : null}

            <ProjectsPanelSection title="Missing File Watch" subtitle="The strongest packet gaps still visible in scope.">
              <ProjectsWorkspaceFeed compact>
                {value.healthChecks.slice(0, 5).map((entry) => (
                  <ProjectsWorkspaceFeedRow
                    key={entry.id}
                    title={entry.title}
                    detail={entry.detail}
                    side={<PageTag tone={getHealthTone(entry.status)}>{entry.status}</PageTag>}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Storage Watch" subtitle="Bucket posture stays tied to the active file room.">
              <ProjectsWorkspaceFeed compact>
                {value.storageBuckets.map((bucket) => (
                  <ProjectsWorkspaceFeedRow
                    key={bucket.key}
                    eyebrow={bucket.visibility}
                    title={bucket.key}
                    detail={bucket.note}
                    meta={
                      <>
                        <span>{bucket.pathPattern}</span>
                        <span>{bucket.linkedModules.length} linked modules</span>
                      </>
                    }
                    side={<PageTag tone={getVisibilityTone(bucket.visibility)}>{bucket.visibility}</PageTag>}
                  />
                ))}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>

            {companyEntry && !fieldModeActive ? (
              <ProjectsPanelSection title="Company Handoff" subtitle="Keep company controls connected to the file room.">
                <div className="projects-inline-actions">
                  <Link className="button button-secondary" to="/company-workspace">
                    Company Workspace
                  </Link>
                  <Link className="button button-secondary" to="/settings?entry=company&editor=document-governance">
                    Governance Defaults
                  </Link>
                </div>
              </ProjectsPanelSection>
            ) : null}
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
