import React, { useDeferredValue, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import BillingTrustCard from '../components/workspace/BillingTrustCard'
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
  PageTag,
} from '../components/page/PageKit'
import { learningCenterArticles } from '../data/learningCenterCatalog'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'

const sectionFilters = [
  { id: 'all', label: 'All Topics' },
  { id: 'start', label: 'Launch' },
  { id: 'field', label: 'Field' },
  { id: 'projects', label: 'Projects' },
  { id: 'financials', label: 'Financials' },
  { id: 'workspace', label: 'Workspace' },
] as const

type SectionFilter = (typeof sectionFilters)[number]['id']

const difficultyFilters = [
  { id: 'any', label: 'Any Level' },
  { id: 'beginner', label: 'Beginner' },
  { id: 'intermediate', label: 'Intermediate' },
  { id: 'advanced', label: 'Advanced' },
] as const

type DifficultyFilter = (typeof difficultyFilters)[number]['id']

export default function LearningCenter() {
  const [section, setSection] = useState<SectionFilter>('all')
  const [difficulty, setDifficulty] = useState<DifficultyFilter>('any')
  const [query, setQuery] = useState('')
  const deferredQuery = useDeferredValue(query)
  const { active: fieldModeActive } = useBuildFieldMode()
  const { value, loading, error, refresh } = useBuildView(
    (provider) => provider.services.workspace.getWorkspaceShellView(),
    [],
  )

  const filteredArticles = useMemo(() => {
    if (!value) {
      return []
    }

    const term = deferredQuery.trim().toLowerCase()

    return learningCenterArticles.filter((article) => {
      if (section !== 'all' && article.section !== section) {
        return false
      }

      if (difficulty !== 'any' && article.difficulty !== difficulty) {
        return false
      }

      if (fieldModeActive && article.audience === 'office') {
        return false
      }

      if (
        article.planIds?.length &&
        !article.planIds.includes(value.billingSnapshot.activePlanId)
      ) {
        return false
      }

      if (!term) {
        return true
      }

      return `${article.title} ${article.summary} ${article.bullets.join(' ')}`
        .toLowerCase()
        .includes(term)
    })
  }, [deferredQuery, difficulty, fieldModeActive, section, value])

  const selectedArticle = filteredArticles[0] ?? null

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'topics',
      label: 'Topics',
      value: String(learningCenterArticles.length),
      detail: 'Compact rollout, field, and financial-mode guides',
      tone: 'info',
    },
    {
      id: 'visible',
      label: 'Visible',
      value: String(filteredArticles.length),
      detail: fieldModeActive ? 'Field mode is simplifying help to execution-first topics' : 'Current plan and search filters are active',
      tone: 'success',
    },
    {
      id: 'plan',
      label: 'Plan',
      value: value?.billingSnapshot.activePlanId ?? '—',
      detail: 'Help surface is now aware of the centralized plan catalog',
      tone: 'warning',
    },
    {
      id: 'mode',
      label: 'Mode',
      value: fieldModeActive ? 'Field' : 'Office',
      detail: 'Learning stays contextual instead of becoming a giant scroll trap',
      tone: 'neutral',
    },
  ]

  // Loading state
  if (!value && loading) {
    return (
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Learning Center"
          subtitle="Preparing Learning Center"
        />
      </ProjectsWorkspaceShell>
    )
  }

  // Error state
  if (!value) {
    return (
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Learning Center"
          subtitle="Learning Center is not available in the current provider mode"
        />
        <div style={{ padding: '2rem' }}>
          <div className="page-inline-state page-tone-warning">
            <strong>Provider State</strong>
            <p>
              {error ?? 'The workspace service could not return the local shell view for contextual help.'}
            </p>
            <PageActionBar compact>
              <button className="button" type="button" onClick={refresh}>
                Retry Local View
              </button>
            </PageActionBar>
          </div>
        </div>
      </ProjectsWorkspaceShell>
    )
  }

  return (
    <ProjectsWorkspaceShell>
      <ProjectsCommandHeader
        title="Learning Center"
        subtitle="Compact, contextual help for rollout, field execution, project workbench use, and plan trust. This stays visible in the shell because product guidance is part of Build's value, not a hidden afterthought."
        actions={
          <PageActionBar>
            <Link className="button" to="/projects">
              Open Projects
            </Link>
            <Link className="button button-secondary" to="/company-workspace">
              Company Workspace
            </Link>
            <Link className="button button-secondary" to="/pricing">
              Pricing
            </Link>
          </PageActionBar>
        }
      />

      <ProjectsStatusStrip items={statusItems} />

      <div className="projects-workspace-layout">
        <ProjectsModeRail>
          <div className="projects-mode-rail-section">
            <div className="page-filter-row">
              {sectionFilters.map((filter) => (
                <button
                  key={filter.id}
                  className={filter.id === section ? 'chip chip-active' : 'chip'}
                  onClick={() => setSection(filter.id)}
                  type="button"
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="projects-mode-rail-section">
            <div className="page-filter-row">
              {difficultyFilters.map((filter) => (
                <button
                  key={filter.id}
                  className={filter.id === difficulty ? 'chip chip-active' : 'chip'}
                  onClick={() => setDifficulty(filter.id)}
                  type="button"
                >
                  {filter.label}
                </button>
              ))}
            </div>
          </div>

          <div className="projects-mode-rail-section">
            <input
              className="search-input"
              placeholder="Search rollout, field, finance, upload, or workspace guidance"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          {fieldModeActive && (
            <div className="projects-mode-rail-indicator">
              <span className="page-inline-state page-tone-info">
                <strong>Field Mode Active</strong>
              </span>
            </div>
          )}
        </ProjectsModeRail>

        <ProjectsActivePane
          eyebrow="Guides"
          title="Pick the next article and move straight into the right workflow"
          subtitle="Help content now stays compact on mobile and uses the same dense row language as the rest of the app."
        >
          <ProjectsWorkspaceFeed compact>
            {filteredArticles.length > 0 ? (
              filteredArticles.map((article) => (
                <ProjectsWorkspaceFeedRow
                  key={article.id}
                  to={article.route}
                  eyebrow={
                    <span className="row-title">
                      <span>{article.section}</span>
                      <PageTag tone={article.audience === 'field' ? 'info' : 'neutral'}>
                        {article.audience}
                      </PageTag>
                      {article.difficulty && (
                        <PageTag
                          tone={
                            article.difficulty === 'beginner'
                              ? 'success'
                              : article.difficulty === 'intermediate'
                                ? 'warning'
                                : 'danger'
                          }
                        >
                          {article.difficulty}
                        </PageTag>
                      )}
                    </span>
                  }
                  title={article.title}
                  detail={article.summary}
                  meta={
                    <span className="learning-feed-meta">
                      {article.readTimeMinutes && (
                        <span className="learning-read-time">{article.readTimeMinutes} min read</span>
                      )}
                      <span>{article.bullets[0]}</span>
                    </span>
                  }
                />
              ))
            ) : (
              <div className="page-inline-state page-tone-neutral">
                <strong>No Results</strong>
                <p>Reset the topic or search filter to bring rollout and workflow guidance back into view.</p>
              </div>
            )}
          </ProjectsWorkspaceFeed>
        </ProjectsActivePane>

        <ProjectsContextRail>
          {selectedArticle ? (
            <>
              <ProjectsPanelSection title={selectedArticle.title}>
                {(selectedArticle.readTimeMinutes || selectedArticle.difficulty) && (
                  <div className="learning-detail-meta">
                    {selectedArticle.readTimeMinutes && (
                      <PageTag tone="neutral">{selectedArticle.readTimeMinutes} min read</PageTag>
                    )}
                    {selectedArticle.difficulty && (
                      <PageTag
                        tone={
                          selectedArticle.difficulty === 'beginner'
                            ? 'success'
                            : selectedArticle.difficulty === 'intermediate'
                              ? 'warning'
                              : 'danger'
                        }
                      >
                        {selectedArticle.difficulty}
                      </PageTag>
                    )}
                  </div>
                )}
                <div className="page-inline-state page-tone-info">
                  <p>{selectedArticle.summary}</p>
                </div>

                <div className="workspace-card-list">
                  {selectedArticle.bullets.map((bullet) => (
                    <div className="page-inline-state" key={bullet}>
                      <strong>Key Move</strong>
                      <p>{bullet}</p>
                    </div>
                  ))}
                </div>

                <PageActionBar compact>
                  <Link className="button" to={selectedArticle.route}>
                    Open Linked Surface
                  </Link>
                </PageActionBar>
              </ProjectsPanelSection>

              <ProjectsPanelSection title="Plan Trust">
                <BillingTrustCard snapshot={value.billingSnapshot} compact />
              </ProjectsPanelSection>
            </>
          ) : (
            <ProjectsPanelSection title="No Selection">
              <div className="page-inline-state page-tone-neutral">
                <p>Select an article from the list to view details.</p>
              </div>
            </ProjectsPanelSection>
          )}
        </ProjectsContextRail>
      </div>
    </ProjectsWorkspaceShell>
  )
}
