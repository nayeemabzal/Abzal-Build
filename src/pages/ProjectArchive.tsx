import React, { useDeferredValue, useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Badge from '../components/Badge'
import ProjectQueueRow from '../components/projects/ProjectQueueRow'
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
} from '../components/projects/ProjectsWorkspaceLayout'
import { PageShell, PageStatePanel, PageTag } from '../components/page/PageKit'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import { formatCompactDate, formatCurrency } from '../utils/format'
import { getProjectDetailPath } from '../utils/projectDetailRouting'
import { SkeletonWorkspace } from '../components/SkeletonLoader'
import {
  getProjectPrimaryMetric,
  getProjectWatchMetric,
  supportsRevenueTracking,
} from '../utils/projectFinancialMode'
import {
  getProjectArchiveCandidates,
  getProjectOpenTask,
  getProjectWorkbenchNextAction,
} from '../utils/projectWorkbench'

const TODAY = '2026-03-23'
const archiveFilters = ['All Candidates', 'Ready To Archive', 'Needs Follow-Through'] as const

type ArchiveFilter = (typeof archiveFilters)[number]

function isArchiveFilter(value: string | null | undefined): value is ArchiveFilter {
  return archiveFilters.includes(value as ArchiveFilter)
}

export default function ProjectArchive() {
  const [searchParams, setSearchParams] = useSearchParams()
  const { active: fieldModeActive } = useBuildFieldMode()
  const searchKey = searchParams.toString()
  const [filter, setFilter] = useState<ArchiveFilter>(() =>
    isArchiveFilter(searchParams.get('filter'))
      ? (searchParams.get('filter') as ArchiveFilter)
      : 'All Candidates',
  )
  const [selectedProjectId, setSelectedProjectId] = useState(searchParams.get('project') ?? '')
  const [query, setQuery] = useState(searchParams.get('query') ?? '')
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, refresh } = useBuildView(
    (provider) => provider.services.projects.getProjectQueue(),
    [],
  )

  const allProjects = value?.items ?? []
  const archiveCandidates = useMemo(() => getProjectArchiveCandidates(allProjects), [allProjects])

  const visibleCandidates = useMemo(() => {
    const term = deferredQuery.trim().toLowerCase()

    return archiveCandidates.filter(({ project, readiness }) => {
      if (filter === 'Ready To Archive' && readiness.status !== 'ready') {
        return false
      }

      if (filter === 'Needs Follow-Through' && readiness.status !== 'watch') {
        return false
      }

      if (!term) {
        return true
      }

      return `${project.name} ${project.clientName} ${project.address} ${project.currentPhase} ${project.siteLead} ${project.projectNumber} ${readiness.detail}`
        .toLowerCase()
        .includes(term)
    })
  }, [archiveCandidates, deferredQuery, filter])

  useEffect(() => {
    const nextParams = new URLSearchParams(searchKey)

    if (filter === 'All Candidates') {
      nextParams.delete('filter')
    } else {
      nextParams.set('filter', filter)
    }

    if (selectedProjectId) {
      nextParams.set('project', selectedProjectId)
    } else {
      nextParams.delete('project')
    }

    if (query.trim()) {
      nextParams.set('query', query.trim())
    } else {
      nextParams.delete('query')
    }

    if (nextParams.toString() !== searchKey) {
      setSearchParams(nextParams, { replace: true })
    }
  }, [filter, query, searchKey, selectedProjectId, setSearchParams])

  useEffect(() => {
    const fallbackProjectId = visibleCandidates[0]?.project.id ?? archiveCandidates[0]?.project.id ?? ''

    if (
      selectedProjectId &&
      visibleCandidates.some((entry) => entry.project.id === selectedProjectId)
    ) {
      return
    }

    if (selectedProjectId !== fallbackProjectId) {
      setSelectedProjectId(fallbackProjectId)
    }
  }, [archiveCandidates, selectedProjectId, visibleCandidates])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading project archive" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Archive workspace is not available in the current provider mode"
          detail={
            error ??
            'The project service could not return archive-ready jobs in the current local mode.'
          }
          actions={
            <div className="button-row">
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
              <Link className="button button-secondary" to="/projects">
                Project Queue
              </Link>
            </div>
          }
        />
      </PageShell>
    )
  }

  const selectedCandidate =
    visibleCandidates.find((entry) => entry.project.id === selectedProjectId) ??
    visibleCandidates[0] ??
    archiveCandidates[0] ??
    null
  const selectedProject = selectedCandidate?.project ?? null
  const selectedReadiness = selectedCandidate?.readiness ?? null
  const selectedNextAction = selectedProject
    ? getProjectWorkbenchNextAction(selectedProject, TODAY)
    : null
  const selectedOpenTask = selectedProject ? getProjectOpenTask(selectedProject) : null
  const selectedOpenPunchItems = selectedProject
    ? selectedProject.punchItems.filter((item) => item.status !== 'Closed').length
    : 0
  const selectedOpenPermits = selectedProject
    ? selectedProject.permits.filter((permit) => permit.status !== 'Approved').length
    : 0
  const selectedDocumentCount = selectedProject?.documents.length ?? 0
  const selectedLogsCount = selectedProject?.logs.length ?? 0
  const selectedMoneyMetric = selectedProject ? getProjectPrimaryMetric(selectedProject) : null
  const selectedWatchMetric = selectedProject ? getProjectWatchMetric(selectedProject) : null
  const archiveReadyCount = archiveCandidates.filter((entry) => entry.readiness.status === 'ready').length
  const archiveWatchCount = archiveCandidates.length - archiveReadyCount
  const noResults = Boolean(deferredQuery.trim()) && visibleCandidates.length === 0

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Completed / Archive"
          subtitle={
            fieldModeActive
              ? 'Keep near-finish jobs, punch pressure, closeout packets, and final proof visible without leaving Projects.'
              : 'Completed and closeout-ready jobs stay inside the Projects family so archive follow-through feels like part of the main workbench.'
          }
          meta={
            <>
              <PageTag tone="neutral">{archiveCandidates.length} archive candidates</PageTag>
              <PageTag tone={archiveReadyCount ? 'success' : 'neutral'}>
                {archiveReadyCount} ready
              </PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <Link className="button button-secondary" to="/projects">
                Project Queue
              </Link>
              {selectedProject ? (
                <Link
                  className="button button-secondary"
                  to={getProjectDetailPath(selectedProject.id, 'Overview')}
                >
                  Workspace
                </Link>
              ) : null}
              {selectedProject ? (
                <Link className="button" to={getProjectDetailPath(selectedProject.id, 'Closeout')}>
                  Open Closeout
                </Link>
              ) : null}
            </div>
          }
        />

        <ProjectsStatusStrip
          items={[
            {
              id: 'candidates',
              label: 'Archive Candidates',
              value: `${archiveCandidates.length}`,
              detail: 'completed or near-complete jobs',
              tone: 'info',
            },
            {
              id: 'ready',
              label: 'Ready To Archive',
              value: `${archiveReadyCount}`,
              detail: 'clean closeout posture',
              tone: archiveReadyCount ? 'success' : 'neutral',
            },
            {
              id: 'watch',
              label: 'Needs Follow-Through',
              value: `${archiveWatchCount}`,
              detail: 'punch, records, or money watch',
              tone: archiveWatchCount ? 'warning' : 'success',
            },
            {
              id: 'visible',
              label: 'Visible Results',
              value: `${visibleCandidates.length}`,
              detail: 'current search and filter view',
              tone: 'neutral',
            },
          ]}
        />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection
              title="Archive Views"
              subtitle="Keep one closeout lens active at a time."
            >
              <div className="projects-mode-list">
                {archiveFilters.map((item) => (
                  <button
                    key={item}
                    className={`projects-mode-button${item === filter ? ' active' : ''}`}
                    onClick={() => setFilter(item)}
                    type="button"
                  >
                    {item}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Search" subtitle="Project, client, phase, site lead, or closeout detail.">
              <label className="projects-search-shell">
                <span>Search archive queue</span>
                <input
                  className="projects-search-input"
                  placeholder="Search archive queue"
                  type="search"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                />
              </label>
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Selected Actions"
              subtitle="Keep finish-side follow-through close to the current spotlight."
            >
              {selectedProject ? (
                <div className="projects-mode-list">
                  <Link className="projects-mode-button active" to={getProjectDetailPath(selectedProject.id, 'Closeout')}>
                    Closeout Lane
                  </Link>
                  <Link className="projects-mode-button" to={getProjectDetailPath(selectedProject.id, 'Punch List')}>
                    Punch Lane
                  </Link>
                  <Link className="projects-mode-button" to={getProjectDetailPath(selectedProject.id, 'Docs')}>
                    Final Records
                  </Link>
                </div>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select a project to open closeout follow-through.</p>
                </div>
              )}
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Projects"
            title="Archive Workbench"
            subtitle="One finish-side workspace for closeout review, punch pressure, final records, and archive readiness."
            actions={
              selectedProject ? (
                <div className="button-row">
                  <button className="button button-secondary" type="button" onClick={() => setSelectedProjectId(selectedProject.id)}>
                    Spotlighted
                  </button>
                  <Link className="button button-secondary" to={getProjectDetailPath(selectedProject.id, 'Punch List')}>
                    Punch
                  </Link>
                  <Link className="button" to={getProjectDetailPath(selectedProject.id, 'Closeout')}>
                    Open Closeout
                  </Link>
                </div>
              ) : undefined
            }
          >
            <div className="projects-spotlight-surface">
              <div className="projects-spotlight-header">
                <div>
                  <span className="projects-spotlight-eyebrow">Archive Spotlight</span>
                  <h3>{selectedProject?.name ?? 'No closeout project selected'}</h3>
                  <p>
                    {selectedProject && selectedReadiness
                      ? selectedReadiness.detail
                      : 'Choose an archive candidate to keep punch, permits, and records visible while finishing the job.'}
                  </p>
                </div>
                {selectedProject ? (
                  <div className="projects-inline-actions">
                    <Link className="button button-secondary" to={getProjectDetailPath(selectedProject.id, 'Docs')}>
                      Records
                    </Link>
                    <Link className="button" to={getProjectDetailPath(selectedProject.id, 'Closeout')}>
                      Finish Move
                    </Link>
                  </div>
                ) : null}
              </div>

              <div className="projects-spotlight-strip">
                <div className="projects-spotlight-strip-item">
                  <span>Archive posture</span>
                  <strong>
                    {selectedReadiness?.status === 'ready'
                      ? 'Ready'
                      : selectedReadiness?.status === 'watch'
                        ? 'Watching'
                        : 'No spotlight'}
                  </strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Punch</span>
                  <strong>{selectedOpenPunchItems} open</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Permits</span>
                  <strong>{selectedOpenPermits} open</strong>
                </div>
                <div className="projects-spotlight-strip-item">
                  <span>Records</span>
                  <strong>{selectedDocumentCount} docs</strong>
                </div>
              </div>
            </div>

            <ProjectsPanelSection
              title="Archive Queue"
              subtitle="Completed and closeout-ready jobs stay dense and project-linked."
            >
              {noResults ? (
                <PageStatePanel
                  kind="no-results"
                  eyebrow="Archive Queue"
                  title="No archive candidates match the current search"
                  detail="Adjust the search term or reset the archive filter to restore completed and closeout-ready jobs."
                  actions={
                    <div className="button-row">
                      <button className="button" onClick={() => setQuery('')} type="button">
                        Clear Search
                      </button>
                      <button
                        className="button button-secondary"
                        onClick={() => setFilter('All Candidates')}
                        type="button"
                      >
                        Reset Filter
                      </button>
                    </div>
                  }
                />
              ) : visibleCandidates.length ? (
                <div className="projects-pane-results">
                  {visibleCandidates.map(({ project, readiness }) => (
                    <ProjectQueueRow
                      key={project.id}
                      project={project}
                      to={getProjectDetailPath(project.id, 'Closeout')}
                      active={project.id === selectedProject?.id}
                      className="page-data-row-emphasis"
                      metrics={[
                        { label: 'Phase', value: project.currentPhase },
                        { label: 'Closeout', value: `${readiness.readyCount}/8 ready` },
                        {
                          label: supportsRevenueTracking(project.financialMode)
                            ? 'Receivable Watch'
                            : 'Budget Left',
                          value: supportsRevenueTracking(project.financialMode)
                            ? formatCurrency(project.finance.outstandingReceivables)
                            : formatCurrency(project.finance.remainingBudget),
                        },
                      ]}
                      context={readiness.detail}
                      signals={[
                        {
                          label: `${project.percentComplete}% complete`,
                          tone: readiness.status === 'ready' ? 'success' : 'warning',
                        },
                        {
                          label: `${project.punchItems.filter((item) => item.status !== 'Closed').length} punch`,
                          tone: project.punchItems.filter((item) => item.status !== 'Closed').length
                            ? 'warning'
                            : 'success',
                        },
                        {
                          label: `${project.documents.length} docs`,
                          tone: 'info',
                        },
                      ]}
                      actions={
                        <div className="project-queue-row-actions">
                          <button
                            className={
                              project.id === selectedProject?.id
                                ? 'button'
                                : 'button button-secondary'
                            }
                            onClick={() => setSelectedProjectId(project.id)}
                            type="button"
                          >
                            {project.id === selectedProject?.id ? 'Previewing' : 'Preview'}
                          </button>
                          <Link
                            className="button button-secondary"
                            to={getProjectDetailPath(project.id, 'Closeout')}
                          >
                            Open Closeout
                          </Link>
                          <Link
                            className="button button-secondary"
                            to={getProjectDetailPath(project.id, 'Overview')}
                          >
                            Workspace
                          </Link>
                        </div>
                      }
                    />
                  ))}
                </div>
              ) : (
                <div className="projects-empty-pane">
                  <strong>No closeout or completed jobs are currently visible</strong>
                  <p>
                    Archive candidates will appear here once projects move into closeout posture or pass the archive threshold.
                  </p>
                </div>
              )}
            </ProjectsPanelSection>
          </ProjectsActivePane>

          <ProjectsContextRail>
            <ProjectsPanelSection
              title="Selected Project"
              subtitle="The current closeout spotlight stays linked to money, progress, and final records."
            >
              {selectedProject && selectedReadiness ? (
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    title={selectedProject.clientName}
                    detail={selectedProject.address}
                    meta={
                      <>
                        <span>{selectedProject.currentPhase}</span>
                        <span>{selectedProject.siteLead}</span>
                      </>
                    }
                    side={<PageTag tone="neutral">{selectedProject.financialMode}</PageTag>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Primary watch"
                    title={selectedMoneyMetric?.label ?? 'Primary metric'}
                    detail={selectedReadiness.detail}
                    meta={<span>{selectedProject.projectNumber}</span>}
                    side={<strong>{formatCurrency(selectedMoneyMetric?.value ?? 0)}</strong>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Finish posture"
                    title={`${selectedProject.percentComplete}% complete`}
                    detail={`${selectedOpenPunchItems} punch · ${selectedOpenPermits} permit watch · ${selectedLogsCount} logs`}
                    side={
                      <Badge tone={selectedReadiness.status === 'ready' ? 'success' : 'warning'}>
                        {selectedReadiness.status === 'ready' ? 'ready' : 'watch'}
                      </Badge>
                    }
                  />
                </ProjectsWorkspaceFeed>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select a closeout-ready project to restore the archive briefing rail.</p>
                </div>
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Finish Watch"
              subtitle="Keep punch, permits, records, and field memory visible before archive handoff."
            >
              {selectedProject ? (
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Punch"
                    title={`${selectedOpenPunchItems} open punch items`}
                    detail="Use the punch lane for final walkthrough issues, trade return work, and verification pressure."
                    to={getProjectDetailPath(selectedProject.id, 'Punch List')}
                    side={<Badge tone={selectedOpenPunchItems ? 'warning' : 'success'}>punch</Badge>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Records"
                    title={`${selectedDocumentCount} linked project documents`}
                    detail="Closeout packets, warranty items, and final proof still resolve through the project document lane."
                    to={getProjectDetailPath(selectedProject.id, 'Docs')}
                    side={<Badge tone="info">docs</Badge>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Permits"
                    title={`${selectedOpenPermits} permit or inspection items`}
                    detail="Final approvals and signoff still need a clean finish before the job is treated as archived."
                    to={getProjectDetailPath(selectedProject.id, 'Permits')}
                    side={<Badge tone={selectedOpenPermits ? 'warning' : 'success'}>permits</Badge>}
                  />
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Field memory"
                    title={`${selectedLogsCount} daily logs on record`}
                    detail="The log lane keeps final field proof, owner updates, and last-mile delivery context visible."
                    to={getProjectDetailPath(selectedProject.id, 'Logs')}
                    side={<Badge tone="neutral">logs</Badge>}
                  />
                </ProjectsWorkspaceFeed>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>No selected archive project to inspect yet.</p>
                </div>
              )}
            </ProjectsPanelSection>

            <ProjectsPanelSection
              title="Next Move"
              subtitle="The clearest remaining action before this project can fall out of the active workbench."
            >
              {selectedProject ? (
                <ProjectsWorkspaceFeed compact>
                  <ProjectsWorkspaceFeedRow
                    eyebrow="Follow-through"
                    title={selectedNextAction?.label ?? selectedProject.nextMilestone}
                    detail={
                      selectedNextAction?.detail ??
                      `${selectedProject.currentPhase} still carries the clearest finish-side handoff.`
                    }
                    to={getProjectDetailPath(selectedProject.id, selectedNextAction?.tab ?? 'Closeout')}
                    side={
                      selectedOpenTask ? (
                        <PageTag tone={selectedOpenTask.dueDate <= TODAY ? 'danger' : 'warning'}>
                          {formatCompactDate(selectedOpenTask.dueDate)}
                        </PageTag>
                      ) : selectedWatchMetric ? (
                        <PageTag tone="neutral">{formatCurrency(selectedWatchMetric.value)}</PageTag>
                      ) : (
                        <PageTag tone="neutral">ready</PageTag>
                      )
                    }
                  />
                </ProjectsWorkspaceFeed>
              ) : (
                <div className="projects-empty-pane compact">
                  <p>Select a project to restore the next archive move.</p>
                </div>
              )}
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
