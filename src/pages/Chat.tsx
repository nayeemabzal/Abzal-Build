import React, { useDeferredValue, useMemo, useState } from 'react'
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
import type {
  BuildChatFocus,
  BuildChatMessageRecord,
  BuildChatThreadType,
} from '../lib/data/backendTypes'
import { useBuildFieldMode } from '../lib/fieldMode/BuildFieldModeContext'
import { useBuildView } from '../lib/hooks/useBuildView'
import {
  getBuildProviderDetail,
  getBuildProviderLabel,
} from '../lib/providers/providerPresentation'
import { formatCompactDate } from '../utils/format'
import { getProjectDetailPath } from '../utils/projectDetailRouting'
import { SkeletonWorkspace } from '../components/SkeletonLoader'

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
  if (diffDays === 0) {
    return d.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  }
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return d.toLocaleDateString(undefined, { weekday: 'short' })
  return formatCompactDate(iso)
}

export default function Chat() {
  const { active: fieldModeActive } = useBuildFieldMode()
  const [query, setQuery] = useState('')
  const [focusFilter, setFocusFilter] = useState<BuildChatFocus>('all')
  const [typeFilter, setTypeFilter] = useState<BuildChatThreadType | 'all'>('all')
  const [activeThreadId, setActiveThreadId] = useState<string | null>(null)
  const deferredQuery = useDeferredValue(query)

  const { value, loading, error, provider, refresh } = useBuildView(
    (buildProvider) =>
      buildProvider.services.chat.getChatWorkspace({
        search: deferredQuery.trim() || undefined,
        focus: focusFilter,
        threadType: typeFilter,
      }),
    [deferredQuery, focusFilter, typeFilter],
  )

  // Fetch messages for active thread
  const { value: threadMessages } = useBuildView(
    (buildProvider) => {
      const threadId = activeThreadId ?? value?.activeThreadId
      if (!threadId) return Promise.resolve([])
      return buildProvider.services.chat.getThreadMessages(threadId)
    },
    [activeThreadId, value?.activeThreadId],
  )

  const currentThreadId = activeThreadId ?? value?.activeThreadId ?? null
  const currentThread = value?.threads.find((t) => t.thread.id === currentThreadId) ?? null
  const messages: BuildChatMessageRecord[] = threadMessages ?? []

  /* Attachment inventory for current thread messages */
  const threadAttachments = useMemo(() => {
    if (!messages.length) return []
    return messages
      .flatMap((m) => m.attachments.map((a) => ({ ...a, senderName: m.sender.displayName, sentAt: m.createdAt })))
      .sort((a, b) => new Date(b.sentAt).getTime() - new Date(a.sentAt).getTime())
  }, [messages])

  /* Mention frequency in current thread */
  const threadMentionStats = useMemo(() => {
    if (!messages.length) return []
    const counts = new Map<string, { name: string; count: number }>()
    for (const m of messages) {
      for (const mention of m.mentions) {
        const existing = counts.get(mention.userId)
        if (existing) {
          existing.count++
        } else {
          counts.set(mention.userId, { name: mention.displayName, count: 1 })
        }
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count)
  }, [messages])

  /* Participant role breakdown for current thread */
  const participantRoleBreakdown = useMemo(() => {
    if (!currentThread) return []
    const byRole = new Map<string, number>()
    for (const p of currentThread.thread.participants) {
      byRole.set(p.role, (byRole.get(p.role) ?? 0) + 1)
    }
    return Array.from(byRole.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([role, count]) => ({ role, count }))
  }, [currentThread])

  /* Message volume per sender in current thread */
  const senderActivity = useMemo(() => {
    if (!messages.length) return []
    const counts = new Map<string, { name: string; role: string; count: number }>()
    for (const m of messages) {
      const existing = counts.get(m.sender.userId)
      if (existing) {
        existing.count++
      } else {
        counts.set(m.sender.userId, { name: m.sender.displayName, role: m.sender.role, count: 1 })
      }
    }
    return Array.from(counts.values()).sort((a, b) => b.count - a.count)
  }, [messages])

  if (!value && loading) {
    return (
      <PageShell>
        <SkeletonWorkspace label="Loading chat" />
      </PageShell>
    )
  }

  if (!value) {
    return (
      <PageShell>
        <PageStatePanel
          kind="locked"
          eyebrow="Provider State"
          title="Chat is not available in the current provider mode"
          detail={error ?? 'The chat service could not return data in the current provider mode.'}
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
      id: 'threads',
      label: 'Threads',
      value: String(value.summary.totalThreads),
      detail: 'total',
      tone: 'info',
    },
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
      detail: 'across threads',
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
      id: 'resolved',
      label: 'Resolved',
      value: String(value.summary.resolvedCount),
      detail: 'closed',
      tone: 'success',
    },
  ]

  return (
    <PageShell>
      <ProjectsWorkspaceShell>
        <ProjectsCommandHeader
          title="Chat"
          subtitle={fieldModeActive ? 'Quick field messages, RFIs, and crew coordination.' : 'Project-threaded messaging — RFIs, billing, schedule, punch, and general conversations.'}
          meta={
            <>
              <PageTag tone={fieldModeActive ? 'info' : 'neutral'}>{fieldModeActive ? 'field mode' : getBuildProviderLabel(provider)}</PageTag>
              <PageTag tone="neutral">{getBuildProviderDetail(provider)}</PageTag>
            </>
          }
          actions={
            <div className="button-row">
              <button className="button" type="button" onClick={refresh}>
                Refresh
              </button>
              <Link className="button button-secondary" to="/">
                Dashboard
              </Link>
            </div>
          }
        />

        <ProjectsStatusStrip items={statusItems} />

        <div className="projects-workspace-body">
          {/* Mode Rail — Focus + Thread Types */}
          <ProjectsModeRail>
            <ProjectsPanelSection title="Focus" subtitle="Filter threads.">
              <div className="projects-mode-list">
                {value.focusLanes.map((lane) => (
                  <button
                    key={lane.id}
                    className={`projects-mode-button${focusFilter === lane.id ? ' active' : ''}`}
                    type="button"
                    onClick={() => setFocusFilter(lane.id)}
                  >
                    <span>{lane.label}</span>
                    {lane.count > 0 ? <Badge tone="info">{lane.count}</Badge> : null}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Thread Type" subtitle="By category.">
              <div className="projects-mode-list">
                {value.threadTypeLanes.map((lane) => (
                  <button
                    key={lane.id}
                    className={`projects-mode-button${typeFilter === lane.id ? ' active' : ''}`}
                    type="button"
                    onClick={() => setTypeFilter(lane.id)}
                  >
                    <span>{lane.label}</span>
                    {lane.count > 0 ? <Badge tone="neutral">{lane.count}</Badge> : null}
                  </button>
                ))}
              </div>
            </ProjectsPanelSection>

            <ProjectsPanelSection title="Projects" subtitle="Thread coverage.">
              <div className="projects-mode-list">
                {value.projectCoverage.map((proj) => (
                  <Link
                    key={proj.projectId}
                    className="projects-mode-button"
                    to={getProjectDetailPath(proj.projectId, 'Chat')}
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

          {/* Active Pane — Thread list + messages */}
          <ProjectsActivePane
            eyebrow="Messaging"
            title="Threads"
            subtitle={`${value.threads.length} thread${value.threads.length === 1 ? '' : 's'} visible`}
            actions={
              <div className="button-row">
                <button className="button button-secondary" type="button" onClick={refresh}>
                  Refresh
                </button>
              </div>
            }
          >
            <div className="projects-pane-toolbar">
              <label className="projects-search-shell">
                <span>Search threads</span>
                <input
                  aria-label="Search threads"
                  className="projects-search-input"
                  value={query}
                  onChange={(event) => setQuery(event.target.value)}
                  placeholder="Search by thread title, project, or participant"
                  type="search"
                />
              </label>
            </div>

            {value.threads.length === 0 ? (
              <ProjectsPanelSection
                title="No threads match"
                subtitle="Adjust the focus or type filters, or start a new thread from a project workspace."
              >
                <PageStatePanel
                  kind="empty"
                  eyebrow="No Results"
                  title="No threads in this view"
                  detail="Chat threads will appear once conversations are started on projects."
                />
              </ProjectsPanelSection>
            ) : (
              <>
                {/* Thread list */}
                <ProjectsPanelSection
                  title="Thread List"
                  subtitle="Select a thread to view messages."
                >
                  <div className="workspace-card-list">
                    {value.threads.map((summary) => {
                      const t = summary.thread
                      const isActive = t.id === currentThreadId
                      return (
                        <PageDataRow
                          key={t.id}
                          active={isActive}
                          onClick={() => setActiveThreadId(t.id)}
                          eyebrow={t.projectName}
                          title={
                            <div className="row-title">
                              <strong>{t.title}</strong>
                              <PageTag tone={THREAD_TYPE_TONE[t.threadType]}>{t.threadType}</PageTag>
                              {t.status === 'resolved' ? <PageTag tone="success">resolved</PageTag> : null}
                              {t.pinnedAt ? <PageTag tone="info">pinned</PageTag> : null}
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

                {/* Message pane */}
                {currentThread ? (
                  <ProjectsPanelSection
                    title={currentThread.thread.title}
                    subtitle={`${currentThread.thread.projectName} · ${currentThread.thread.threadType} · ${messages.length} message${messages.length === 1 ? '' : 's'}`}
                    actions={
                      <div className="button-row">
                        {currentThread.thread.status === 'open' ? (
                          <PageTag tone="info">Open</PageTag>
                        ) : (
                          <PageTag tone="success">Resolved</PageTag>
                        )}
                      </div>
                    }
                  >
                    <div className="chat-message-list">
                      {messages.map((message) => (
                        <div
                          key={message.id}
                          className={`chat-message${message.sender.userId === 'u-001' ? ' chat-message-own' : ''}`}
                        >
                          <div className="chat-message-header">
                            <strong className="chat-message-sender">{message.sender.displayName}</strong>
                            <span className="chat-message-role">{message.sender.role}</span>
                            <span className="chat-message-time">{formatMessageTime(message.createdAt)}</span>
                          </div>
                          <div className="chat-message-body">
                            <p>{message.body}</p>
                          </div>
                          {message.attachments.length > 0 ? (
                            <div className="chat-message-attachments">
                              {message.attachments.map((att) => (
                                <span key={att.id} className="chat-attachment-pill">
                                  {att.fileName}
                                </span>
                              ))}
                            </div>
                          ) : null}
                          {message.mentions.length > 0 ? (
                            <div className="chat-message-mentions">
                              {message.mentions.map((m) => (
                                <Badge key={m.userId} tone="info">@{m.displayName}</Badge>
                              ))}
                            </div>
                          ) : null}
                        </div>
                      ))}
                    </div>

                    {/* Composer */}
                    <div className="chat-composer">
                      <textarea
                        className="input chat-composer-input"
                        placeholder="Type a message... (composer is read-only in mock mode)"
                        rows={2}
                        readOnly
                      />
                      <div className="chat-composer-actions">
                        <button className="button button-sm" type="button" disabled>
                          Send
                        </button>
                        <span className="helper-text">Composer will activate with a live backend.</span>
                      </div>
                    </div>
                  </ProjectsPanelSection>
                ) : null}
              </>
            )}
          </ProjectsActivePane>

          {/* Context Rail — Selected thread details */}
          <ProjectsContextRail>
            {/* ── Thread Detail ────────────────────────────────── */}
            {currentThread ? (
              <ProjectsPanelSection
                title="Thread Detail"
                subtitle={currentThread.thread.title}
              >
                <div className="stack">
                  <div className="row-title">
                    <strong>{currentThread.thread.title}</strong>
                    <PageTag tone={THREAD_TYPE_TONE[currentThread.thread.threadType]}>
                      {currentThread.thread.threadType}
                    </PageTag>
                  </div>
                  <div className="finance-linked-context-grid">
                    <div>
                      <span className="helper-text">Project</span>
                      <strong>{currentThread.thread.projectName}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Status</span>
                      <PageTag tone={currentThread.thread.status === 'open' ? 'info' : currentThread.thread.status === 'resolved' ? 'success' : 'neutral'}>{currentThread.thread.status}</PageTag>
                    </div>
                    <div>
                      <span className="helper-text">Participants</span>
                      <strong>{currentThread.participantCount}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Messages</span>
                      <strong>{messages.length}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Unread</span>
                      <strong style={currentThread.unreadCount > 0 ? { color: 'var(--tone-warning)' } : undefined}>{currentThread.unreadCount}</strong>
                    </div>
                    <div>
                      <span className="helper-text">Last Activity</span>
                      <strong>{formatMessageTime(currentThread.lastActivityDate)}</strong>
                    </div>
                  </div>
                  {currentThread.thread.linkedRecordId ? (
                    <PageInlineState
                      tone="info"
                      title={`Linked to ${currentThread.thread.linkedRecordType}`}
                      detail={`Record: ${currentThread.thread.linkedRecordId}`}
                    />
                  ) : null}
                  {currentThread.thread.pinnedAt ? (
                    <PageInlineState
                      tone="info"
                      title="Pinned thread"
                      detail={`Pinned ${formatCompactDate(currentThread.thread.pinnedAt)}`}
                    />
                  ) : null}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Participant Roster with Roles ───────────────── */}
            {currentThread ? (
              <ProjectsPanelSection
                title="Participants"
                subtitle={`${currentThread.thread.participants.length} people in this thread.`}
              >
                {/* Role breakdown */}
                {participantRoleBreakdown.length > 0 ? (
                  <div className="finance-linked-context-grid" style={{ marginBottom: 'var(--space-sm)' }}>
                    {participantRoleBreakdown.map(({ role, count }) => (
                      <div key={role}>
                        <span className="helper-text">{role}</span>
                        <strong>{count}</strong>
                      </div>
                    ))}
                  </div>
                ) : null}
                <div className="workspace-card-list">
                  {currentThread.thread.participants.map((p) => (
                    <PageDataRow
                      key={p.userId}
                      eyebrow={p.role}
                      title={p.displayName}
                      detail={
                        p.role === 'owner' ? 'Company owner — full access'
                        : p.role === 'gc-admin' ? 'GC administrator'
                        : p.role === 'project-manager' ? 'Project manager'
                        : p.role === 'field-lead' ? 'Field supervisor'
                        : p.role === 'subcontractor' ? 'Trade subcontractor'
                        : p.role === 'client' ? 'Client stakeholder'
                        : 'View-only access'
                      }
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Sender Activity ─────────────────────────────── */}
            {senderActivity.length > 0 ? (
              <ProjectsPanelSection
                title="Message Activity"
                subtitle="Who is talking the most in this thread."
              >
                <div className="workspace-card-list">
                  {senderActivity.slice(0, 6).map((s) => (
                    <PageDataRow
                      key={s.name}
                      eyebrow={s.role}
                      title={
                        <div className="row-title">
                          <span>{s.name}</span>
                          <Badge tone="info">{s.count} msg{s.count === 1 ? '' : 's'}</Badge>
                        </div>
                      }
                      detail={`${Math.round((s.count / messages.length) * 100)}% of thread messages`}
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Mention Tracking ────────────────────────────── */}
            {threadMentionStats.length > 0 ? (
              <ProjectsPanelSection
                title="Mention Tracking"
                subtitle="Who has been @mentioned in this thread."
              >
                <div className="workspace-card-list">
                  {threadMentionStats.map((m) => (
                    <PageDataRow
                      key={m.name}
                      eyebrow={`${m.count} mention${m.count === 1 ? '' : 's'}`}
                      title={
                        <div className="row-title">
                          <span>@{m.name}</span>
                          {m.count >= 3 ? <PageTag tone="warning">frequently tagged</PageTag> : null}
                        </div>
                      }
                      detail={m.count >= 3 ? 'This person is heavily referenced — likely a key decision-maker.' : 'Tagged in thread discussion'}
                    />
                  ))}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Attachment Gallery ──────────────────────────── */}
            {threadAttachments.length > 0 ? (
              <ProjectsPanelSection
                title="Attachments"
                subtitle={`${threadAttachments.length} file${threadAttachments.length === 1 ? '' : 's'} shared in this thread.`}
              >
                <div className="workspace-card-list">
                  {threadAttachments.slice(0, 8).map((a) => (
                    <PageDataRow
                      key={a.id}
                      eyebrow={`${a.senderName} · ${formatMessageTime(a.sentAt)}`}
                      title={a.fileName}
                      detail={
                        a.fileName.endsWith('.pdf') ? 'PDF document'
                        : a.fileName.endsWith('.png') || a.fileName.endsWith('.jpg') ? 'Image file'
                        : a.fileName.endsWith('.xlsx') || a.fileName.endsWith('.csv') ? 'Spreadsheet'
                        : 'File attachment'
                      }
                    />
                  ))}
                  {threadAttachments.length > 8 ? (
                    <PageInlineState title={`+${threadAttachments.length - 8} more`} detail="Additional attachments not shown" />
                  ) : null}
                </div>
              </ProjectsPanelSection>
            ) : null}

            {/* ── Workspace State ─────────────────────────────── */}
            <ProjectsPanelSection
              title="Workspace State"
              subtitle="Chat provider posture."
            >
              <div className="finance-linked-context-grid">
                <div>
                  <span className="helper-text">Provider</span>
                  <strong>{getBuildProviderLabel(provider)}</strong>
                </div>
                <div>
                  <span className="helper-text">Mode</span>
                  <strong>{getBuildProviderDetail(provider)}</strong>
                </div>
                <div>
                  <span className="helper-text">Focus</span>
                  <strong>{value.focusLanes.find((l) => l.id === focusFilter)?.label ?? 'All'}</strong>
                </div>
                <div>
                  <span className="helper-text">Type</span>
                  <strong>{typeFilter === 'all' ? 'All Types' : typeFilter}</strong>
                </div>
              </div>
            </ProjectsPanelSection>
          </ProjectsContextRail>
        </div>
      </ProjectsWorkspaceShell>
    </PageShell>
  )
}
