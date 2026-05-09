import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import PermitActionWorkspace, {
  type PermitActionId,
} from '../components/permits/PermitActionWorkspace'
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
import type { BuildPermitFocus } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import type {
  PermitInspectionWorkspaceItem,
  PermitWorkspaceItem,
} from '../lib/services/contracts'
import { formatCompactDate, formatLongDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectDetailPath,
  getProjectScopedModulePath,
} from '../utils/projectDetailRouting'

const focusFilters: Array<{ id: BuildPermitFocus; label: string }> = [
  { id: 'all', label: 'All Permits' },
  { id: 'scheduled', label: 'Scheduled' },
  { id: 'corrections', label: 'Corrections' },
  { id: 'expiring', label: 'Expiring Soon' },
  { id: 'final-approval', label: 'Final Approval' },
  { id: 'document-watch', label: 'Document Watch' },
]

const permitViews = [
  { id: 'queue', label: 'Permit Queue' },
  { id: 'inspections', label: 'Inspections' },
  { id: 'corrections', label: 'Corrections' },
  { id: 'project', label: 'By Project' },
] as const

type PermitViewMode = (typeof permitViews)[number]['id']

function groupPermitsByProject(items: PermitWorkspaceItem[]) {
  const groups = new Map<
    string,
    {
      projectId: string
      label: string
      clientName: string
      currentPhase: string
      permits: PermitWorkspaceItem[]
    }
  >()

  items.forEach((item) => {
    const existing = groups.get(item.permit.projectId)

    if (existing) {
      groups.set(item.permit.projectId, {
        ...existing,
        permits: [...existing.permits, item],
      })
      return
    }

    groups.set(item.permit.projectId, {
      projectId: item.permit.projectId,
      label: item.permit.projectName,
      clientName: item.clientName,
      currentPhase: item.currentPhase,
      permits: [item],
    })
  })

  return [...groups.values()]
    .map((group) => ({
      ...group,
      scheduled: group.permits.reduce((total, item) => total + item.scheduledInspectionCount, 0),
      corrections: group.permits.reduce((total, item) => total + item.correctionCount, 0),
      expiringSoon: group.permits.filter((item) => item.expiringSoon).length,
      finalApprovalPending: group.permits.filter((item) => item.finalApprovalPending).length,
      documentWatch: group.permits.filter((item) => item.documentWatch).length,
    }))
    .sort((left, right) => {
      if (left.corrections !== right.corrections) {
        return right.corrections - left.corrections
      }

      if (left.scheduled !== right.scheduled) {
        return right.scheduled - left.scheduled
      }

      return left.label.localeCompare(right.label)
    })
}

export default function Permits() {
  const [searchParams, setSearchParams] = useSearchParams()
  const [query, setQuery] = useState('')
  const [focus, setFocus] = useState<BuildPermitFocus>('all')
  const [viewMode, setViewMode] = useState<PermitViewMode>('queue')
  const [selectedId, setSelectedId] = useState<string | null>(null)
  const [activeAction, setActiveAction] = useState<PermitActionId | null>(null)
  const deferredQuery = useDeferredValue(query)
  const scopedProjectId = searchParams.get('project') ?? undefined
  const { active: fieldModeActive } = useBuildFieldMode()

  const setProjectScope = (projectId?: string) => {
    const nextParams = new URLSearchParams(searchParams)

    if (projectId) {
      nextParams.set('project', projectId)
    } else {
      nextParams.delete('project')
    }

    setSearchParams(nextParams)
  }

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.permits.getPermitWorkspace({
        search: deferredQuery.trim() || undefined,
        focus,
        projectId: scopedProjectId,
      }),
    [deferredQuery, focus, scopedProjectId],
  )

  useEffect(() => {
    if (!value?.permits.length) {
      setSelectedId(null)
      return
    }

    if (!selectedId || !value.permits.some((entry) => entry.permit.id === selectedId)) {
      setSelectedId(value.permits[0].permit.id)
    }
  }, [selectedId, value])

  useEffect(() => {
    if ((fieldModeActive || scopedProjectId) && viewMode === 'project') {
      setViewMode('queue')
    }
  }, [fieldModeActive, scopedProjectId, viewMode])

  const groupedByProject = useMemo(
    () => (value ? groupPermitsByProject(value.permits) : []),
    [value],
  )

  const selectedProjectIdFromPermit =
    value?.permits.find((entry) => entry.permit.id === selectedId)?.permit.projectId ?? null

  const selectedProjectGroup = useMemo(() => {
    if (!groupedByProject.length) {
      return null
    }

    if (scopedProjectId) {
      return groupedByProject.find((group) => group.projectId === scopedProjectId) ?? null
    }

    if (selectedProjectIdFromPermit) {
      return (
        groupedByProject.find((group) => group.projectId === selectedProjectIdFromPermit) ?? null
      )
    }

    return groupedByProject[0] ?? null
  }, [groupedByProject, scopedProjectId, selectedProjectIdFromPermit])

  const recentPermitDocs = useMemo(() => {
    if (!value) {
      return []
    }

    return Array.from(
      new Map(
        value.permits
          .flatMap((permit) =>
            permit.linkedDocuments.map((document) => ({
              ...document,
              permitId: permit.permit.id,
              permitType: permit.permit.permitType,
              projectName: permit.permit.projectName,
            })),
          )
          .map((document) => [document.id, document]),
      ).values(),
    )
      .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
      .slice(0, 6)
  }, [value])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading permits" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Permit data is not available in the current provider mode"
          detail={
            error ??
            'The permit workspace could not be prepared in the current provider mode. Keep Build in mock mode until a dedicated backend exists.'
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

  const selectedPermit =
    value.permits.find((entry) => entry.permit.id === selectedId) ?? value.permits[0] ?? null
  const noResults =
    !loading && value.permits.length === 0 && Boolean(deferredQuery.trim() || focus !== 'all')
  const emptyState = !loading && value.permits.length === 0 && !deferredQuery.trim() && focus === 'all'
  const scopedProjectName =
    selectedPermit?.permit.projectName ??
    value.projectSnapshots.find((project) => project.projectId === scopedProjectId)?.projectName ??
    null
  const visiblePermitViews =
    fieldModeActive || scopedProjectId
      ? permitViews.filter((entry) => entry.id !== 'project')
      : permitViews

  const focusCounts: Record<BuildPermitFocus, number> = {
    all: value.summary.totalPermits,
    scheduled: value.summary.scheduledInspections,
    corrections: value.summary.correctionItems,
    expiring: value.summary.expiringSoon,
    'final-approval': value.summary.finalApprovalPending,
    'document-watch': value.summary.documentWatch,
  }

  const statusItems: ProjectsStatusItem[] = [
    { id: 'total', label: 'Visible', value: String(value.summary.totalPermits), detail: 'Current permit rows', tone: value.summary.totalPermits ? 'info' : 'neutral' },
    { id: 'active', label: 'Active', value: String(value.summary.activePermits), detail: 'Open permit posture', tone: value.summary.activePermits ? 'neutral' : 'success' },
    { id: 'scheduled', label: 'Scheduled', value: String(value.summary.scheduledInspections), detail: 'Inspection windows', tone: value.summary.scheduledInspections ? 'warning' : 'success' },
    { id: 'corrections', label: 'Corrections', value: String(value.summary.correctionItems), detail: 'Open revisit work', tone: value.summary.correctionItems ? 'danger' : 'success' },
    { id: 'expiring', label: 'Expiring', value: String(value.summary.expiringSoon), detail: 'Near-term renewals', tone: value.summary.expiringSoon ? 'warning' : 'success' },
    { id: 'final', label: 'Final Approval', value: String(value.summary.finalApprovalPending), detail: 'Closeout pressure', tone: value.summary.finalApprovalPending ? 'warning' : 'success' },
    { id: 'docs', label: 'Doc Watch', value: String(value.summary.documentWatch), detail: 'Packet gaps', tone: value.summary.documentWatch ? 'warning' : 'success' },
  ]

  const viewMeta = {
    queue: {
      eyebrow: 'Active Workspace',
      title: scopedProjectId ? 'Project Permit Queue' : 'Permit Queue',
      subtitle: scopedProjectId
        ? 'Permit rows, inspection timing, packet gaps, and final approval posture stay tied to one project.'
        : 'Review permit posture by project so filing, inspection windows, and correction follow-through stay attached to the right job.',
      sectionTitle: scopedProjectId ? 'Scoped Permit Queue' : 'Project Permit Queue',
      sectionSubtitle: scopedProjectId
        ? 'This queue is narrowed to one project so permit follow-through stays easier to manage.'
        : 'The active lane groups visible permit rows by project so compliance work does not collapse into one blended list.',
    },
    inspections: {
      eyebrow: 'Inspection Watch',
      title: 'Inspection Queue',
      subtitle: 'Upcoming inspections, result posture, correction pressure, and permit linkage in one contractor-first inspection lane.',
      sectionTitle: 'Inspection Queue',
      sectionSubtitle: 'These inspection rows stay tied back to permits so prep, result tracking, and reinspection follow-through do not drift apart.',
    },
    corrections: {
      eyebrow: 'Correction Watch',
      title: 'Correction And Revisit Lane',
      subtitle: 'Keep failed inspections, open corrections, and missing sign-off visible until the job is clean again.',
      sectionTitle: 'Correction Lane',
      sectionSubtitle: 'Rows here still carry correction pressure, reinspection planning, or unresolved AHJ response.',
    },
    project: {
      eyebrow: 'Project Coverage',
      title: 'Project Permit Coverage',
      subtitle: 'Review permit and inspection posture by project so compliance pressure still reads like part of the job instead of a detached admin queue.',
      sectionTitle: 'Project Coverage',
      sectionSubtitle: 'This lane groups permit posture by job so open permits, scheduled inspections, and correction load stay project-linked.',
    },
  }[viewMode]

  const selectedProjectPath = selectedPermit
    ? getProjectDetailPath(selectedPermit.permit.projectId, 'Permits')
    : '/projects'
  const selectedDocumentsPath = selectedPermit
    ? getProjectScopedModulePath('/documents', selectedPermit.permit.projectId)
    : '/documents'
  const selectedLogsPath = selectedPermit
    ? getProjectScopedModulePath('/logs', selectedPermit.permit.projectId)
    : '/logs'

  const renderPermitRow = (entry: PermitWorkspaceItem) => (
    <ProjectsWorkspaceFeedRow
      key={entry.permit.id}
      eyebrow={`${entry.permit.projectName} · ${entry.currentPhase}`}
      title={
        <span className="row-title">
          <span>{entry.permit.permitType}</span>
          <Badge tone={entry.attentionTone}>{entry.permit.status}</Badge>
          {entry.correctionCount > 0 ? <PageTag tone="danger">{entry.correctionCount} corrections</PageTag> : null}
          {entry.documentWatch ? <PageTag tone="warning">doc watch</PageTag> : null}
        </span>
      }
      detail={`${entry.clientName} · Permit #${entry.permit.permitNumber} · ${entry.permit.issuedBy} · expires ${formatCompactDate(entry.permit.expirationDate)}`}
      meta={
        <>
          <span>{entry.scheduledInspectionCount} scheduled</span>
          <span>{entry.passedInspectionCount} passed</span>
          <span>{entry.linkedDocuments.length} linked docs</span>
        </>
      }
      side={
        <div className="permits-feed-side">
          <strong>{entry.finalApprovalPending ? 'final approval watch' : 'steady'}</strong>
          <span>{entry.closeoutLinked ? 'closeout linked' : 'active production'}</span>
          <div className="permits-feed-actions">
            <button
              className={entry.permit.id === selectedId ? 'button' : 'button button-secondary'}
              onClick={() => setSelectedId(entry.permit.id)}
              type="button"
            >
              {entry.permit.id === selectedId ? 'Previewing' : 'Preview'}
            </button>
          </div>
        </div>
      }
    />
  )

  const renderInspectionRow = (inspection: PermitInspectionWorkspaceItem, label?: string) => (
    <ProjectsWorkspaceFeedRow
      key={`${label ?? 'inspection'}-${inspection.id}`}
      eyebrow={`${inspection.projectName} · ${inspection.permitType}`}
      title={
        <span className="row-title">
          <span>{inspection.inspectionType}</span>
          <Badge tone={inspection.attentionTone}>{inspection.result}</Badge>
          {inspection.correctionCount > 0 ? <PageTag tone="danger">{inspection.correctionCount} corrections</PageTag> : null}
          {label ? <PageTag tone={inspection.attentionTone}>{label}</PageTag> : null}
        </span>
      }
      detail={`${formatCompactDate(inspection.scheduledDate)} · ${inspection.inspectorNotes}`}
      meta={
        <>
          <span>{inspection.documentCount} docs</span>
          <span>{inspection.reinspectionDate ? `Reinspect ${formatCompactDate(inspection.reinspectionDate)}` : 'No reinspection date'}</span>
        </>
      }
      side={
        <div className="permits-feed-side">
          <strong>{inspection.permitStatus}</strong>
          <span>{inspection.closeoutLinked ? 'closeout linked' : 'active permit'}</span>
          <div className="permits-feed-actions">
            <button
              className={inspection.permitId === selectedId ? 'button' : 'button button-secondary'}
              onClick={() => setSelectedId(inspection.permitId)}
              type="button"
            >
              {inspection.permitId === selectedId ? 'Previewing' : 'Open Permit'}
            </button>
          </div>
        </div>
      }
    />
  )

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Permits & Inspections"
          subtitle={
            scopedProjectId && scopedProjectName
              ? `${scopedProjectName} is scoped here, so permits, inspections, correction items, and packet coverage stay centered on one project instead of the full compliance queue.`
              : fieldModeActive
                ? 'Execution-first permit workspace for scheduled inspections, correction follow-through, permit packets, and final approval posture across active jobs.'
                : 'Project-linked permit records, scheduled inspections, correction follow-through, and packet coverage in one contractor-first compliance workspace.'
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
                onClick={() => {
                  setActiveAction(fieldModeActive ? 'schedule-inspection' : 'stage-permit')
                  setFocus(fieldModeActive ? 'scheduled' : 'all')
                  setViewMode(fieldModeActive ? 'inspections' : 'queue')
                }}
                type="button"
              >
                {fieldModeActive ? 'Schedule Inspection' : 'Stage Permit'}
              </button>
              <button
                className="button button-secondary"
                onClick={() => {
                  setActiveAction('log-result')
                  setViewMode('inspections')
                }}
                type="button"
              >
                Log Result
              </button>
              <button
                className="button button-secondary"
                onClick={() => {
                  setActiveAction('capture-correction')
                  setFocus('corrections')
                  setViewMode('corrections')
                }}
                type="button"
              >
                Capture Correction
              </button>
              <button
                className="button button-secondary"
                onClick={() => {
                  setActiveAction('final-approval')
                  setFocus('final-approval')
                }}
                type="button"
              >
                Final Approval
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
                {visiblePermitViews.map((entry) => {
                  const count =
                    entry.id === 'inspections'
                      ? value.inspections.length
                      : entry.id === 'corrections'
                        ? value.correctionLane.length
                        : entry.id === 'project'
                          ? value.projectSnapshots.length
                          : value.permits.length

                  return (
                    <button
                      key={entry.id}
                      className={
                        entry.id === viewMode
                          ? 'projects-mode-button active'
                          : 'projects-mode-button'
                      }
                      onClick={() => setViewMode(entry.id)}
                      type="button"
                    >
                      <span>{entry.label}</span>
                      <Badge tone="neutral">{count}</Badge>
                    </button>
                  )
                })}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Focus</span>
              <div className="projects-mode-list">
                {focusFilters.map((entry) => (
                  <button
                    key={entry.id}
                    className={
                      entry.id === focus ? 'projects-mode-button active' : 'projects-mode-button'
                    }
                    onClick={() => setFocus(entry.id)}
                    type="button"
                  >
                    <span>{entry.label}</span>
                    <Badge tone="neutral">{focusCounts[entry.id]}</Badge>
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
                  onClick={() => setProjectScope(undefined)}
                  type="button"
                >
                  <span>All Projects</span>
                  <Badge tone="neutral">{value.projectSnapshots.length}</Badge>
                </button>
                {value.projectSnapshots.map((project) => (
                  <button
                    key={project.projectId}
                    className={
                      project.projectId === scopedProjectId
                        ? 'projects-mode-button active'
                        : 'projects-mode-button'
                    }
                    onClick={() => {
                      setProjectScope(project.projectId)
                      if (viewMode === 'project') {
                        setViewMode('queue')
                      }
                    }}
                    type="button"
                  >
                    <span>{project.projectName}</span>
                    <Badge tone="neutral">{project.openPermits + project.correctionItems}</Badge>
                  </button>
                ))}
              </div>
            </div>

            <div className="projects-mode-group">
              <span className="projects-mode-group-title">Workflow</span>
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Scope"
                  title={
                    <strong>
                      {scopedProjectId ? scopedProjectName ?? 'Project scoped' : 'All projects'}
                    </strong>
                  }
                  detail={
                    scopedProjectId
                      ? 'Permit rows, inspection windows, and doc watch are narrowed to one project.'
                      : 'Queues stay grouped by project so permits are easier to manage without blending jobs together.'
                  }
                  side={
                    scopedProjectId ? (
                      <Link
                        className="button button-secondary"
                        to={getProjectDetailPath(scopedProjectId, 'Permits')}
                      >
                        Back To Project
                      </Link>
                    ) : (
                      <PageTag tone="neutral">{value.summary.totalPermits} rows</PageTag>
                    )
                  }
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Mode"
                  title={<strong>{fieldModeActive ? 'Field compact mode' : 'Office mode'}</strong>}
                  detail="The same permit service stays active, but the route can still lean toward field timing or office compliance review."
                />
              </ProjectsWorkspaceFeed>
            </div>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow={viewMeta.eyebrow}
            title={viewMeta.title}
            subtitle={viewMeta.subtitle}
            actions={
              <>
                <div className="projects-search-shell">
                  <span>Search</span>
                  <input
                    aria-label="Search permits"
                    className="projects-search-input"
                    onChange={(event) => setQuery(event.target.value)}
                    placeholder="Search project, permit type, permit number, AHJ, inspection, correction, upload, or permit note"
                    value={query}
                  />
                </div>
                <div className="projects-pane-toolbar-controls">
                  {scopedProjectId ? (
                    <button
                      className="button button-secondary"
                      onClick={() => setProjectScope(undefined)}
                      type="button"
                    >
                      Clear Scope
                    </button>
                  ) : null}
                  <button className="button button-secondary" onClick={refresh} type="button">
                    Refresh
                  </button>
                </div>
              </>
            }
          >
            {activeAction ? (
              <ProjectsPanelSection
                title="Action Workspace"
                subtitle="Keep permit staging, inspection timing, result logging, correction capture, and final approval work compact until you explicitly open the next compliance move."
                actions={
                  <button
                    className="button button-secondary"
                    onClick={() => setActiveAction(null)}
                    type="button"
                  >
                    Close Action
                  </button>
                }
              >
                <div className="permits-action-surface">
                  <PermitActionWorkspace
                    actionId={activeAction}
                    selectedPermit={selectedPermit}
                    view={value}
                  />
                </div>
              </ProjectsPanelSection>
            ) : null}

            {noResults ? (
              <ProjectsPanelSection
                title="No visible permit rows"
                subtitle="The current search and focus controls returned no compliance rows."
              >
                <PageInlineState
                  tone="neutral"
                  title="Reset the active workbench controls"
                  detail="Clear the search term, widen the focus lane, or remove the current project scope to restore visible permit rows."
                />
              </ProjectsPanelSection>
            ) : emptyState ? (
              <ProjectsPanelSection
                title="No permit rows are staged yet"
                subtitle="This workspace does not currently have any local permit or inspection records to manage."
              >
                <PageInlineState
                  tone="neutral"
                  title="Stage the first permit"
                  detail="Add a permit, inspection, or correction record so the compliance workspace has a real queue to operate from."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                <ProjectsPanelSection
                  title={viewMeta.sectionTitle}
                  subtitle={viewMeta.sectionSubtitle}
                  actions={
                    selectedPermit ? (
                      <div className="projects-inline-actions">
                        <Link className="button button-secondary" to={selectedProjectPath}>
                          Open Project
                        </Link>
                        <Link className="button button-secondary" to={selectedDocumentsPath}>
                          Project Docs
                        </Link>
                      </div>
                    ) : undefined
                  }
                >
                  {viewMode === 'inspections' ? (
                    value.inspections.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.inspections.map((inspection) => renderInspectionRow(inspection))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No inspections in scope"
                        detail="Widen the current controls or stage more permit rows to populate the inspection lane."
                      />
                    )
                  ) : viewMode === 'corrections' ? (
                    value.correctionLane.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.correctionLane.map((inspection) =>
                          renderInspectionRow(inspection, 'correction'),
                        )}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="success"
                        title="No correction-watch rows"
                        detail="There are no correction-marked inspections in the current visible result set."
                      />
                    )
                  ) : viewMode === 'project' ? (
                    value.projectSnapshots.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.projectSnapshots.map((project) => (
                          <ProjectsWorkspaceFeedRow
                            key={project.projectId}
                            eyebrow={project.currentPhase}
                            title={<strong>{project.projectName}</strong>}
                            detail={`${project.clientName} · ${project.openPermits} open permits · ${project.scheduledInspections} scheduled inspections`}
                            meta={
                              <>
                                <span>{project.correctionItems} corrections</span>
                                <span>{project.finalApprovalPending} final approval</span>
                                <span>{project.expiringSoon} expiring soon</span>
                              </>
                            }
                            to={`/permits?project=${project.projectId}`}
                            side={
                              <div className="permits-feed-side">
                                <strong>{project.openPermits} open</strong>
                                <span>{project.correctionItems} corrections</span>
                                <Link
                                  className="button button-secondary"
                                  to={getProjectDetailPath(project.projectId, 'Permits')}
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
                        title="No project-level permit coverage is visible"
                        detail="Project rollups will appear here once permit rows exist in the current scope."
                      />
                    )
                  ) : scopedProjectId ? (
                    value.permits.length ? (
                      <ProjectsWorkspaceFeed>
                        {value.permits.map((entry) => renderPermitRow(entry))}
                      </ProjectsWorkspaceFeed>
                    ) : (
                      <PageInlineState
                        tone="neutral"
                        title="No scoped permit rows are visible"
                        detail="This project does not currently have any permit rows matching the current controls."
                      />
                    )
                  ) : groupedByProject.length ? (
                    <div className="permits-project-groups">
                      {groupedByProject.map((group) => (
                        <section className="permits-project-group" key={group.projectId}>
                          <div className="permits-project-group-head">
                            <div>
                              <strong>{group.label}</strong>
                              <p>
                                {group.clientName} · {group.currentPhase}
                              </p>
                            </div>
                            <div className="permits-project-group-actions">
                              <button
                                className="button button-secondary"
                                onClick={() => setProjectScope(group.projectId)}
                                type="button"
                              >
                                Scope Queue
                              </button>
                              <Link
                                className="button button-secondary"
                                to={getProjectDetailPath(group.projectId, 'Permits')}
                              >
                                Open Project
                              </Link>
                            </div>
                          </div>
                          <div className="permits-metric-grid">
                            <div>
                              <span className="project-micro-label">Open permits</span>
                              <strong>{group.permits.length}</strong>
                            </div>
                            <div>
                              <span className="project-micro-label">Scheduled</span>
                              <strong>{group.scheduled}</strong>
                            </div>
                            <div>
                              <span className="project-micro-label">Corrections</span>
                              <strong>{group.corrections}</strong>
                            </div>
                            <div>
                              <span className="project-micro-label">Doc watch</span>
                              <strong>{group.documentWatch}</strong>
                            </div>
                          </div>
                          <ProjectsWorkspaceFeed compact>
                            {group.permits.map((entry) => renderPermitRow(entry))}
                          </ProjectsWorkspaceFeed>
                        </section>
                      ))}
                    </div>
                  ) : (
                    <PageInlineState
                      tone="neutral"
                      title="No permit queue rows are visible"
                      detail="The current scope does not have any permit rows to show in the active queue."
                    />
                  )}
                </ProjectsPanelSection>

                <ProjectsPanelSection
                  title={
                    viewMode === 'queue'
                      ? 'Inspection, Correction, And File Watch'
                      : 'Project Coverage'
                  }
                  subtitle={
                    viewMode === 'queue'
                      ? 'Keep the strongest support lanes close without turning compliance review back into a stack of cards.'
                      : 'Keep permit pressure tied to projects so corrections, expiring permits, and packet gaps stay job-aware.'
                  }
                >
                  {viewMode === 'queue' ? (
                    <div className="permits-watch-grid">
                      <div className="permits-watch-column">
                        <span className="projects-mode-group-title">Inspection Watch</span>
                        {value.inspections.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.inspections
                              .filter(
                                (inspection) =>
                                  inspection.result === 'Scheduled' ||
                                  inspection.result === 'Pending' ||
                                  inspection.correctionCount > 0,
                              )
                              .slice(0, 4)
                              .map((inspection) =>
                                renderInspectionRow(inspection, 'inspection'),
                              )}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No inspection watch rows"
                            detail="The current permit set does not have any inspection pressure to surface right now."
                          />
                        )}
                      </div>

                      <div className="permits-watch-column">
                        <span className="projects-mode-group-title">Correction Watch</span>
                        {value.correctionLane.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {value.correctionLane
                              .slice(0, 4)
                              .map((inspection) =>
                                renderInspectionRow(inspection, 'correction'),
                              )}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="success"
                            title="No correction-watch rows"
                            detail="No inspection in the visible result set is currently carrying open correction pressure."
                          />
                        )}
                      </div>

                      <div className="permits-watch-column">
                        <span className="projects-mode-group-title">Recent Permit Docs</span>
                        {recentPermitDocs.length ? (
                          <ProjectsWorkspaceFeed compact>
                            {recentPermitDocs.slice(0, 4).map((document) => (
                              <ProjectsWorkspaceFeedRow
                                key={document.id}
                                eyebrow={document.projectName}
                                title={
                                  <span className="row-title">
                                    <span>{document.name}</span>
                                    <PageTag
                                      tone={
                                        document.readiness === 'ready' ? 'success' : 'warning'
                                      }
                                    >
                                      {document.readiness}
                                    </PageTag>
                                  </span>
                                }
                                detail={`${document.permitType} · ${document.sourceLabel}`}
                                side={<span>{formatCompactDate(document.uploadedOn)}</span>}
                              />
                            ))}
                          </ProjectsWorkspaceFeed>
                        ) : (
                          <PageInlineState
                            tone="neutral"
                            title="No permit docs in scope"
                            detail="Permit packets, reports, and correction support files will surface here once they exist in the current result set."
                          />
                        )}
                      </div>
                    </div>
                  ) : (
                    <ProjectsWorkspaceFeed>
                      {value.projectSnapshots.map((project) => (
                        <ProjectsWorkspaceFeedRow
                          key={`coverage-${project.projectId}`}
                          eyebrow={project.currentPhase}
                          title={<strong>{project.projectName}</strong>}
                          detail={`${project.clientName} · ${project.openPermits} open permits · ${project.scheduledInspections} scheduled inspections`}
                          meta={
                            <>
                              <span>{project.correctionItems} corrections</span>
                              <span>{project.finalApprovalPending} final approval</span>
                            </>
                          }
                          to={getProjectDetailPath(project.projectId, 'Permits')}
                          side={
                            <PageTag
                              tone={
                                project.correctionItems > 0 || project.finalApprovalPending > 0
                                  ? 'warning'
                                  : 'success'
                              }
                            >
                              {project.correctionItems > 0 || project.finalApprovalPending > 0
                                ? 'watch'
                                : 'steady'}
                            </PageTag>
                          }
                        />
                      ))}
                    </ProjectsWorkspaceFeed>
                  )}
                </ProjectsPanelSection>
              </>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Permit"
              subtitle="Permit posture, inspection history, and linked project follow-through for the active row."
            >
              {selectedPermit ? (
                <div className="permits-selected-summary">
                  <div className="row-title">
                    <strong>{selectedPermit.permit.permitType}</strong>
                    <Badge tone={selectedPermit.attentionTone}>{selectedPermit.permit.status}</Badge>
                    {selectedPermit.expiringSoon ? (
                      <PageTag tone="warning">expiring soon</PageTag>
                    ) : null}
                    {selectedPermit.finalApprovalPending ? (
                      <PageTag tone="info">final approval</PageTag>
                    ) : null}
                    {selectedPermit.documentWatch ? (
                      <PageTag tone="warning">doc watch</PageTag>
                    ) : null}
                  </div>
                  <div className="permits-metric-grid">
                    <div>
                      <span className="project-micro-label">Permit #</span>
                      <strong>{selectedPermit.permit.permitNumber}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Issued by</span>
                      <strong>{selectedPermit.permit.issuedBy}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Expires</span>
                      <strong>{formatCompactDate(selectedPermit.permit.expirationDate)}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Current phase</span>
                      <strong>{selectedPermit.currentPhase}</strong>
                    </div>
                  </div>
                  <p className="projects-workspace-feed-row-detail">
                    {selectedPermit.permit.projectName} · {selectedPermit.clientName} · submitted{' '}
                    {formatLongDate(selectedPermit.permit.submissionDate)}
                    {selectedPermit.permit.approvalDate
                      ? ` · approved ${formatLongDate(selectedPermit.permit.approvalDate)}`
                      : ' · approval still pending'}
                  </p>
                  <div className="project-context-actions">
                    <Link className="button button-secondary" to={selectedProjectPath}>
                      Open Project
                    </Link>
                    <Link className="button button-secondary" to={selectedDocumentsPath}>
                      Project Docs
                    </Link>
                    <Link className="button button-secondary" to={selectedLogsPath}>
                      Project Logs
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No permit selected"
                  detail="Pick a permit row to restore permit posture, inspection history, and project follow-through."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Inspection Timeline"
              subtitle="Result history, correction posture, and reinspection timing for the active permit."
            >
              {selectedPermit?.inspections.length ? (
                <ProjectsWorkspaceFeed compact>
                  {selectedPermit.inspections.map((inspection) => (
                    <ProjectsWorkspaceFeedRow
                      key={`selected-${inspection.id}`}
                      eyebrow={inspection.permitType}
                      title={
                        <span className="row-title">
                          <span>{inspection.inspectionType}</span>
                          <Badge tone={inspection.attentionTone}>{inspection.result}</Badge>
                          {inspection.correctionCount > 0 ? (
                            <PageTag tone="danger">{inspection.correctionCount} corrections</PageTag>
                          ) : null}
                        </span>
                      }
                      detail={inspection.inspectorNotes}
                      meta={
                        <>
                          <span>{formatCompactDate(inspection.scheduledDate)}</span>
                          <span>{inspection.documentCount} docs</span>
                        </>
                      }
                      side={
                        <span>
                          {inspection.reinspectionDate
                            ? `Reinspect ${formatCompactDate(inspection.reinspectionDate)}`
                            : 'No reinspection date'}
                        </span>
                      }
                    />
                  ))}
                </ProjectsWorkspaceFeed>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No linked inspections"
                  detail="Inspection rows will surface here as the selected permit grows beyond its initial local record."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Project Permit Watch"
              subtitle="Permit posture for the currently scoped or selected project without leaving the compliance queue."
            >
              {selectedProjectGroup ? (
                <div className="permits-selected-summary">
                  <div className="row-title">
                    <strong>{selectedProjectGroup.label}</strong>
                    <PageTag
                      tone={
                        selectedProjectGroup.corrections > 0 ||
                        selectedProjectGroup.finalApprovalPending > 0 ||
                        selectedProjectGroup.expiringSoon > 0
                          ? 'warning'
                          : 'success'
                      }
                    >
                      {selectedProjectGroup.corrections > 0 ||
                      selectedProjectGroup.finalApprovalPending > 0 ||
                      selectedProjectGroup.expiringSoon > 0
                        ? 'watch'
                        : 'steady'}
                    </PageTag>
                  </div>
                  <div className="permits-metric-grid">
                    <div>
                      <span className="project-micro-label">Open permits</span>
                      <strong>{selectedProjectGroup.permits.length}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Scheduled</span>
                      <strong>{selectedProjectGroup.scheduled}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Corrections</span>
                      <strong>{selectedProjectGroup.corrections}</strong>
                    </div>
                    <div>
                      <span className="project-micro-label">Doc watch</span>
                      <strong>{selectedProjectGroup.documentWatch}</strong>
                    </div>
                  </div>
                  <div className="project-context-actions">
                    <button
                      className="button button-secondary"
                      onClick={() => setProjectScope(selectedProjectGroup.projectId)}
                      type="button"
                    >
                      {scopedProjectId === selectedProjectGroup.projectId
                        ? 'Project Scoped'
                        : 'Scope Queue'}
                    </button>
                    <Link
                      className="button button-secondary"
                      to={getProjectDetailPath(selectedProjectGroup.projectId, 'Permits')}
                    >
                      Open Project
                    </Link>
                  </div>
                </div>
              ) : (
                <PageInlineState
                  tone="neutral"
                  title="No project watch is loaded"
                  detail="Select a permit row or apply a project scope to restore project-specific permit posture."
                />
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Execution Posture"
              subtitle="The route is real, but permit writes, uploads, and remote coordination still stay local-only."
            >
              <ProjectsWorkspaceFeed compact>
                <ProjectsWorkspaceFeedRow
                  eyebrow="Writes"
                  title={<strong>Live permit writes remain blocked</strong>}
                  detail="Permit creation, approval changes, and remote inspection coordination were not activated in this pass."
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Files"
                  title={<strong>Packets stay metadata-first</strong>}
                  detail="Permit packets and inspection files still behave as local metadata posture until Build has its own storage backend."
                />
                <ProjectsWorkspaceFeedRow
                  eyebrow="Backend"
                  title={<strong>Build-only backend later</strong>}
                  detail="Future compliance storage and access control must use Build resources only, never Volt reuse."
                />
                {error ? (
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Warning"
                    title={<strong>Provider warning returned</strong>}
                    detail={error}
                  />
                ) : null}
              </ProjectsWorkspaceFeed>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
