import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import Badge from '../components/Badge'
import {
  ProjectsActivePane,
  ProjectsCommandHeader,
  ProjectsContextRail,
  ProjectsModeRail,
  ProjectsPanelSection,
  ProjectsStatusStrip,
  ProjectsWorkspaceShell,
  type ProjectsStatusItem,
} from '../components/projects/ProjectsWorkspaceLayout'
import {
  PageDataRow,
  PageInlineState,
  PageShell,
  PageStatePanel,
  PageTag,
} from '../components/page/PageKit'
import type { BuildChatThreadType } from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate } from '../utils/format'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

type InboxFilter = 'all' | 'unread' | 'mentions' | 'pinned'
type SelectedThreadId = string | null

const THREAD_TYPE_TONE: Record<BuildChatThreadType, 'info' | 'warning' | 'success' | 'danger' | 'neutral'> = {
  general: 'neutral',
  rfi: 'info',
  'change-order': 'warning',
  schedule: 'info',
  billing: 'warning',
  punch: 'danger',
  closeout: 'success',
  safety: 'danger',
}

function formatMessageTime(iso: string): string {
  const d = new Date(iso)
  const now = new Date()
  const diffMs = now.getTime() - d.getTime()
  const diffDays = Math.floor(diffMs / (1000 * 60 * 60 * 24))
  if (diffDays === 0) return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return d.toLocaleDateString(undefined, { weekday: 'short' })
  return formatCompactDate(iso)
}

export default function Inbox() {
  const { active: fieldModeActive } = useBuildFieldMode()
  const [filter, setFilter] = useState<InboxFilter>('all')
  const [selectedThreadId, setSelectedThreadId] = useState<SelectedThreadId>(null)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) => buildProvider.services.chat.getChatWorkspace(),
    [],
  )

  const filteredThreads = useMemo(() => {
    if (!value) return []
    return value.threads.filter((summary) => {
      if (filter === 'unread') return summary.unreadCount > 0
      if (filter === 'mentions') return summary.unreadCount > 0 // simplified
      if (filter === 'pinned') return summary.thread.pinnedAt !== null
      return true
    })
  }, [value, filter])

  const selectedThread = useMemo(() => {
    if (!selectedThreadId || !value) return null
    return value.threads.find((s) => s.thread.id === selectedThreadId) ?? null
  }, [value, selectedThreadId])

  /* Thread type distribution across all inbox threads */
  const threadTypeDistribution = useMemo(() => {
    if (!value) return []
    const counts = new Map<string, number>()
    for (const s of value.threads) {
      const t = s.thread.threadType
      counts.set(t, (counts.get(t) ?? 0) + 1)
    }
    return Array.from(counts.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([type, count]) => ({ type, count }))
  }, [value])

  /* Priority threads — unread safety, punch, RFI, or change-order threads */
  const priorityThreads = useMemo(() => {
    if (!value) return []
    const priorityTypes = new Set(['safety', 'punch', 'rfi', 'change-order'])
    return value.threads
      .filter((s) => s.unreadCount > 0 && priorityTypes.has(s.thread.threadType))
      .sort((a, b) => {
        const weight: Record<string, number> = { safety: 4, punch: 3, rfi: 2, 'change-order': 1 }
        return (weight[b.thread.threadType] ?? 0) - (weight[a.thread.threadType] ?? 0)
      })
      .slice(0, 5)
  }, [value])

  /* Per-project activity breakdown */
  const projectActivityStats = useMemo(() => {
    if (!value) return []
    const stats = new Map<string, { name: string; total: number; unread: number; types: Set<string> }>()
    for (const s of value.threads) {
      const pid = s.thread.projectId
      const existing = stats.get(pid)
      if (existing) {
        existing.total++
        existing.unread += s.unreadCount > 0 ? 1 : 0
        existing.types.add(s.thread.threadType)
      } else {
        stats.set(pid, {
          name: s.thread.projectName,
          total: 1,
          unread: s.unreadCount > 0 ? 1 : 0,
          types: new Set([s.thread.threadType]),
        })
      }
    }
    return Array.from(stats.entries())
      .map(([id, s]) => ({ id, ...s, typeCount: s.types.size }))
      .sort((a, b) => b.unread - a.unread || b.total - a.total)
  }, [value])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading inbox" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Inbox not available"
          detail={error ?? 'Chat service could not return inbox data.'}
          actions={
            <div className="projects-inline-actions">
              <button className="button" type="button" onClick={refresh}>
                Retry
              </button>
            </div>
          }
        />
      </PageShell>
    )
  }

  const statusItems: ProjectsStatusItem[] = [
    {
      id: 'unread',
      label: 'Unread',
      value: String(value.summary.unreadThreads),
      detail: 'threads',
      tone: value.summary.unreadThreads > 0 ? 'warning' : 'success',
    },
    {
      id: 'mentions',
      label: 'Mentions',
      value: String(value.summary.mentionCount),
      detail: 'across projects',
      tone: value.summary.mentionCount > 0 ? 'info' : 'neutral',
    },
    {
      id: 'pinned',
      label: 'Pinned',
      value: String(value.summary.pinnedCount),
      detail: 'bookmarked',
      tone: value.summary.pinnedCount > 0 ? 'info' : 'neutral',
    },
    {
      id: 'projects',
      label: 'Projects',
      value: String(value.projectCoverage.length),
      detail: 'with threads',
      tone: 'info',
    },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Inbox"
          subtitle={fieldModeActive ? 'Unread messages and mentions across your jobs.' : 'Cross-project triage — unread threads, mentions, and pinned conversations.'}
          meta={
            <>
              <PageTag tone={fieldModeActive ? 'info' : 'neutral'}>{fieldModeActive ? 'field mode' : getBuildProviderLabel(provider)}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <Link className="button" to="/chat">
                Open Chat
              </Link>
              <button className="button button-secondary" type="button" onClick={refresh}>
                Refresh
              </button>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          <ProjectsModeRail>
            <ProjectsPanelSection title="Filter" subtitle="Inbox scope.">
              <div className="projects-mode-list">
                {(['all', 'unread', 'mentions', 'pinned'] as InboxFilter[]).map((f) => (
                  <button
                    key={f}
                    className={`projects-mode-button${filter === f ? ' active' : ''}`}
                    type="button"
                    onClick={() => setFilter(f)}
                  >
                    {f === 'all' ? 'All Threads' : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="By Project" subtitle="Thread distribution.">
              <div className="projects-mode-list">
                {value.projectCoverage.map((proj) => (
                  <Link
                    key={proj.projectId}
                    className="projects-mode-button"
                    to={`/chat?project=${proj.projectId}`}
                  >
                    <span>{proj.projectName}</span>
                    {proj.unreadCount > 0 ? (
                      <Badge tone="warning">{proj.unreadCount}</Badge>
                    ) : (
                      <Badge tone="neutral">{proj.threadCount}</Badge>
                    )}
                  </Link>
                ))}
              </div>
            </ProjectsPanelSection>
          </ProjectsModeRail>

          <ProjectsActivePane
            eyebrow="Inbox"
            title="Message Triage"
            subtitle={`${filteredThreads.length} thread${filteredThreads.length === 1 ? '' : 's'} in this view`}
          >
            {filteredThreads.length === 0 ? (
              <ProjectsPanelSection
                title="Inbox is clear"
                subtitle="No threads match the current filter."
              >
                <PageStatePanel
                  kind="empty"
                  eyebrow="Caught Up"
                  title={filter === 'all' ? 'No chat threads yet' : 'Nothing in this filter'}
                  detail={
                    filter === 'unread'
                      ? 'All threads are read — you are caught up.'
                      : 'Adjust the filter or start new threads from project workspaces.'
                  }
                />
              </ProjectsPanelSection>
            ) : (
              <ProjectsPanelSection
                title="Threads"
                subtitle="Sorted by last activity, pinned threads first."
              >
                <div className="workspace-card-list">
                  {filteredThreads.map((summary) => {
                    const t = summary.thread
                    const isSelected = selectedThreadId === t.id
                    const isPriority = summary.unreadCount > 0 && ['safety', 'punch', 'rfi', 'change-order'].includes(t.threadType)
                    return (
                      <PageDataRow
                        key={t.id}
                        onClick={() => setSelectedThreadId(isSelected ? null : t.id)}
                        eyebrow={t.projectName}
                        title={
                          <div className="row-title">
                            <strong style={isSelected ? { textDecoration: 'underline' } : undefined}>{t.title}</strong>
                            <PageTag tone={THREAD_TYPE_TONE[t.threadType]}>{t.threadType}</PageTag>
                            {t.pinnedAt ? <PageTag tone="info">pinned</PageTag> : null}
                            {isPriority ? <PageTag tone="danger">priority</PageTag> : null}
                            {summary.unreadCount > 0 ? (
                              <Badge tone="warning">{summary.unreadCount}</Badge>
                            ) : null}
                          </div>
                        }
                        detail={
                          summary.lastMessagePreview
                            ? `${summary.lastSenderName}: ${summary.lastMessagePreview}`
                            : 'No messages yet'
                        }
                        meta={
                          <>
                            <span>{summary.participantCount} participant{summary.participantCount === 1 ? '' : 's'}</span>
                            <span>{formatMessageTime(summary.lastActivityDate)}</span>
                          </>
                        }
                      />
                    )
                  })}
                </div>
              </ProjectsPanelSection>
            )}
          </ProjectsActivePane>

          <ProjectsContextRail>
            {/* ── Selected Thread Preview ─────────────────────── */}
            {selectedThread ? (
              <ProjectsPanelSection
                title="Thread Preview"
                subtitle={selectedThread.thread.projectName}
              >
                <div className="finance-linked-context-grid">
                  <div>
                    <span className="helper-text">Title</span>
                    <strong>{selectedThread.thread.title}</strong>
                  </div>
                  <div>
                    <span className="helper-text">Type</span>
                    <PageTag tone={THREAD_TYPE_TONE[selectedThread.thread.threadType]}>{selectedThread.thread.threadType}</PageTag>
                  </div>
                  <div>
                    <span className="helper-text">Status</span>
                    <PageTag tone={selectedThread.thread.status === 'open' ? 'info' : selectedThread.thread.status === 'resolved' ? 'success' : 'neutral'}>{selectedThread.thread.status}</PageTag>
                  </div>
                  <div>
                    <span className="helper-text">Unread</span>
                    <strong>{selectedThread.unreadCount}</strong>
                  </div>
                </div>

                {/* Participant roster */}
                <div style={{ marginTop: 'var(--space-sm)' }}>
                  <span className="helper-text" style={{ marginBottom: 'var(--space-xs)', display: 'block' }}>Participants ({selectedThread.thread.participants.length})</span>
                  <div className="workspace-card-list">
                    {selectedThread.thread.participants.slice(0, 6).map((p) => (
                      <PageDataRow
                        key={p.userId}
                        eyebrow={p.role}
                        title={p.displayName}
                        detail={p.role === 'subcontractor' ? 'Trade contact' : p.role === 'client' ? 'Client stakeholder' : 'Internal team'}
                      />
                    ))}
                    {selectedThread.thread.participants.length > 6 ? (
                      <PageInlineState title={`+${selectedThread.thread.participants.length - 6} more`} detail="Additional participants not shown" />
                    ) : null}
                  </div>
                </div>

                {/* Last message snippet */}
                {selectedThread.lastMessagePreview ? (
                  <div style={{ marginTop: 'var(--space-sm)' }}>
                    <span className="helper-text" style={{ marginBottom: 'var(--space-xs)', display: 'block' }}>Last Message</span>
                    <div className="detail-text" style={{ padding: 'var(--space-xs)', background: 'var(--surface-raised)', borderRadius: 'var(--radius-sm)' }}>
                      <strong>{selectedThread.lastSenderName}</strong>
                      <span style={{ marginLeft: 'var(--space-xs)', opacity: 0.6 }}>{formatMessageTime(selectedThread.lastActivityDate)}</span>
                      <p style={{ margin: 'var(--space-xs) 0 0' }}>{selectedThread.lastMessagePreview}</p>
                    </div>
                  </div>
                ) : null}

                {/* Linked record */}
                {selectedThread.thread.linkedRecordId ? (
                  <div style={{ marginTop: 'var(--space-sm)' }}>
                    <PageInlineState title={`Linked ${selectedThread.thread.linkedRecordType ?? 'record'}`} detail={selectedThread.thread.linkedRecordId.slice(0, 8) + '…'} />
                  </div>
                ) : null}

                <div style={{ marginTop: 'var(--space-sm)' }}>
                  <Link className="button" to="/chat">Open in Chat</Link>
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Priority Threads ────────────────────────────── */}
            {priorityThreads.length > 0 ? (
              <ProjectsPanelSection
                title="Priority Threads"
                subtitle="Unread safety, punch, RFI, and change-order threads."
              >
                <div className="workspace-card-list">
                  {priorityThreads.map((s) => (
                    <PageDataRow
                      key={s.thread.id}
                      onClick={() => setSelectedThreadId(s.thread.id)}
                      eyebrow={s.thread.projectName}
                      title={
                        <div className="row-title">
                          <strong>{s.thread.title}</strong>
                          <PageTag tone={THREAD_TYPE_TONE[s.thread.threadType]}>{s.thread.threadType}</PageTag>
                          <Badge tone="warning">{s.unreadCount}</Badge>
                        </div>
                      }
                      detail={s.lastMessagePreview ? `${s.lastSenderName}: ${s.lastMessagePreview}` : 'No messages yet'}
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Inbox Summary ───────────────────────────────── */}
            <ProjectsPanelSection
              title="Inbox Summary"
              subtitle="Quick stats across all projects."
            >
              <div className="finance-linked-context-grid">
                <div>
                  <span className="helper-text">Total Threads</span>
                  <strong>{value.summary.totalThreads}</strong>
                </div>
                <div>
                  <span className="helper-text">Open</span>
                  <strong>{value.summary.openThreads}</strong>
                </div>
                <div>
                  <span className="helper-text">Unread</span>
                  <strong style={value.summary.unreadThreads > 0 ? { color: 'var(--tone-warning)' } : undefined}>{value.summary.unreadThreads}</strong>
                </div>
                <div>
                  <span className="helper-text">Resolved</span>
                  <strong>{value.summary.resolvedCount}</strong>
                </div>
                <div>
                  <span className="helper-text">Mentions</span>
                  <strong style={value.summary.mentionCount > 0 ? { color: 'var(--tone-info)' } : undefined}>{value.summary.mentionCount}</strong>
                </div>
                <div>
                  <span className="helper-text">Archived</span>
                  <strong>{value.summary.archivedCount}</strong>
                </div>
              </div>
            </ProjectsPanelSection>

            {/* ── Thread Type Distribution ────────────────────── */}
            {threadTypeDistribution.length > 0 ? (
              <ProjectsPanelSection
                title="Thread Types"
                subtitle="Distribution by category."
              >
                <div className="workspace-card-list">
                  {threadTypeDistribution.map(({ type, count }) => (
                    <PageDataRow
                      key={type}
                      eyebrow={`${count} thread${count === 1 ? '' : 's'}`}
                      title={
                        <div className="row-title">
                          <span>{type}</span>
                          <PageTag tone={THREAD_TYPE_TONE[type as BuildChatThreadType] ?? 'neutral'}>{Math.round((count / value.threads.length) * 100)}%</PageTag>
                        </div>
                      }
                      detail={
                        type === 'safety' ? 'Safety-critical threads — triage first'
                        : type === 'punch' ? 'Punch list discussions'
                        : type === 'rfi' ? 'Requests for information'
                        : type === 'change-order' ? 'Scope and cost changes'
                        : type === 'billing' ? 'Payment and invoice threads'
                        : type === 'schedule' ? 'Timeline coordination'
                        : type === 'closeout' ? 'Turnover and warranty'
                        : 'General discussion'
                      }
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Project Activity Stats ──────────────────────── */}
            {projectActivityStats.length > 0 ? (
              <ProjectsPanelSection
                title="Project Activity"
                subtitle="Thread volume and urgency by project."
              >
                <div className="workspace-card-list">
                  {projectActivityStats.slice(0, 6).map((proj) => (
                    <PageDataRow
                      key={proj.id}
                      onClick={() => setFilter('all')}
                      eyebrow={`${proj.typeCount} thread type${proj.typeCount === 1 ? '' : 's'}`}
                      title={
                        <div className="row-title">
                          <span>{proj.name}</span>
                          {proj.unread > 0 ? <Badge tone="warning">{proj.unread} unread</Badge> : null}
                        </div>
                      }
                      detail={`${proj.total} thread${proj.total === 1 ? '' : 's'} total`}
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Quick Actions ───────────────────────────────── */}
            <ProjectsPanelSection
              title="Quick Actions"
              subtitle="Navigate to chat or projects."
            >
              <div className="projects-mode-list">
                <Link className="projects-mode-button active" to="/chat">
                  Full Chat Workspace
                </Link>
                <Link className="projects-mode-button" to="/projects">
                  Projects
                </Link>
                <Link className="projects-mode-button" to="/communications">
                  Communications
                </Link>
              </div>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
