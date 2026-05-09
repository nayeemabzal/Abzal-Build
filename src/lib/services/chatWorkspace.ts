import type {
  BuildChatAttachment,
  BuildChatFocus,
  BuildChatMention,
  BuildChatMessageRecord,
  BuildChatMessageStatus,
  BuildChatParticipant,
  BuildChatQuery,
  BuildChatThreadRecord,
  BuildChatThreadStatus,
  BuildChatThreadType,
} from '../data/backendTypes'
import type {
  ChatService,
  ChatThreadSummaryView,
  ChatWorkspaceView,
} from './contracts'

/* ── Seed participants ─────────────────────────────────────── */

const SEED_PARTICIPANTS: BuildChatParticipant[] = [
  { userId: 'u-001', displayName: 'Nayeem Abzal', role: 'owner' },
  { userId: 'u-002', displayName: 'Jordan Lee', role: 'project-manager' },
  { userId: 'u-003', displayName: 'Maria Torres', role: 'field-lead' },
  { userId: 'u-004', displayName: 'Alex Chen', role: 'gc-admin' },
  { userId: 'u-005', displayName: 'Pinnacle Electric', role: 'subcontractor' },
  { userId: 'u-006', displayName: 'Dave Rivera', role: 'client' },
]

function participant(id: string): BuildChatParticipant {
  return SEED_PARTICIPANTS.find((p) => p.userId === id) ?? SEED_PARTICIPANTS[0]
}

/* ── Seed messages ─────────────────────────────────────────── */

function msg(
  partial: {
    id: string
    threadId: string
    projectId: string
    senderId: string
    body: string
    createdAt: string
    mentions?: BuildChatMention[]
    attachments?: BuildChatAttachment[]
    status?: BuildChatMessageStatus
  },
): BuildChatMessageRecord {
  const sender = participant(partial.senderId)
  return {
    id: partial.id,
    threadId: partial.threadId,
    projectId: partial.projectId,
    sender,
    body: partial.body,
    mentions: partial.mentions ?? [],
    attachments: partial.attachments ?? [],
    status: partial.status ?? 'read',
    createdAt: partial.createdAt,
    updatedAt: partial.createdAt,
  }
}

const SEED_MESSAGES: BuildChatMessageRecord[] = [
  // Thread 1: Maple Ridge general
  msg({ id: 'm-001', threadId: 't-001', projectId: 'p-maple-ridge', senderId: 'u-002', body: 'Foundation pour is scheduled for Monday — are we good on the rebar delivery?', createdAt: '2026-04-17T09:15:00Z' }),
  msg({ id: 'm-002', threadId: 't-001', projectId: 'p-maple-ridge', senderId: 'u-003', body: 'Rebar is staged in Lot B. Crane arrives 6 AM Monday.', createdAt: '2026-04-17T09:22:00Z' }),
  msg({ id: 'm-003', threadId: 't-001', projectId: 'p-maple-ridge', senderId: 'u-001', body: 'Good. @Jordan Lee make sure the inspector is confirmed for Tuesday.', createdAt: '2026-04-17T10:05:00Z', mentions: [{ userId: 'u-002', displayName: 'Jordan Lee', offset: 6, length: 10 }] }),

  // Thread 2: Maple Ridge RFI
  msg({ id: 'm-004', threadId: 't-002', projectId: 'p-maple-ridge', senderId: 'u-003', body: "RFI-023: Can we substitute 4\" PVC for the spec'd cast iron in the basement run? Cost delta is ~$2,400.", createdAt: '2026-04-16T14:00:00Z' }),
  msg({ id: 'm-005', threadId: 't-002', projectId: 'p-maple-ridge', senderId: 'u-001', body: "Send the submittal. If engineer signs off we'll process a CO.", createdAt: '2026-04-16T15:30:00Z' }),

  // Thread 3: Lakewood billing
  msg({ id: 'm-006', threadId: 't-003', projectId: 'p-lakewood', senderId: 'u-004', body: 'Draw 4 packet is ready. @Dave Rivera please review and approve by Friday.', createdAt: '2026-04-15T11:00:00Z', mentions: [{ userId: 'u-006', displayName: 'Dave Rivera', offset: 27, length: 11 }] }),
  msg({ id: 'm-007', threadId: 't-003', projectId: 'p-lakewood', senderId: 'u-006', body: 'Reviewing now. The retention math on line 14 looks off — can you double check?', createdAt: '2026-04-15T14:20:00Z' }),
  msg({ id: 'm-008', threadId: 't-003', projectId: 'p-lakewood', senderId: 'u-004', body: 'Fixed. Updated PDF attached.', createdAt: '2026-04-15T16:45:00Z', attachments: [{ id: 'a-001', fileName: 'Draw4_Revised.pdf', fileType: 'application/pdf', fileSizeBytes: 245000, url: '#' }] }),

  // Thread 4: Cedar Point punch
  msg({ id: 'm-009', threadId: 't-004', projectId: 'p-cedar-point', senderId: 'u-003', body: 'Punch walk completed. 14 items logged — 3 are electrical (Pinnacle).', createdAt: '2026-04-14T08:30:00Z' }),
  msg({ id: 'm-010', threadId: 't-004', projectId: 'p-cedar-point', senderId: 'u-005', body: 'We can knock those out Thursday. Sending crew of 2.', createdAt: '2026-04-14T10:00:00Z' }),

  // Thread 5: Cedar Point schedule
  msg({ id: 'm-011', threadId: 't-005', projectId: 'p-cedar-point', senderId: 'u-002', body: 'Cabinet install pushed to next Monday — supplier delay. Countertops can still template this week.', createdAt: '2026-04-16T13:00:00Z' }),

  // Thread 6: Lakewood change order
  msg({ id: 'm-012', threadId: 't-006', projectId: 'p-lakewood', senderId: 'u-001', body: 'CO-007 approved by client for the upgraded HVAC package. $18,200 added to contract.', createdAt: '2026-04-17T08:00:00Z' }),

  // Thread 7: Maple Ridge safety
  msg({ id: 'm-013', threadId: 't-007', projectId: 'p-maple-ridge', senderId: 'u-003', body: 'Toolbox talk done. Reminded crew about fall protection on the second-floor framing.', createdAt: '2026-04-17T07:00:00Z' }),
  msg({ id: 'm-014', threadId: 't-007', projectId: 'p-maple-ridge', senderId: 'u-001', body: 'Thanks Maria. Log it in daily logs too.', createdAt: '2026-04-17T07:15:00Z' }),
]

/* ── Seed threads ──────────────────────────────────────────── */

function thread(
  partial: {
    id: string
    projectId: string
    projectName: string
    title: string
    threadType: BuildChatThreadType
    status: BuildChatThreadStatus
    participantIds: string[]
    unreadCount: number
    pinnedAt?: string | null
    linkedRecordId?: string | null
    linkedRecordType?: string | null
  },
): BuildChatThreadRecord {
  const threadMessages = SEED_MESSAGES.filter((m) => m.threadId === partial.id)
  const lastMsg = threadMessages.length
    ? threadMessages[threadMessages.length - 1]
    : null

  return {
    id: partial.id,
    projectId: partial.projectId,
    projectName: partial.projectName,
    title: partial.title,
    threadType: partial.threadType,
    status: partial.status,
    participants: partial.participantIds.map(participant),
    lastMessage: lastMsg,
    unreadCount: partial.unreadCount,
    pinnedAt: partial.pinnedAt ?? null,
    linkedRecordId: partial.linkedRecordId ?? null,
    linkedRecordType: partial.linkedRecordType ?? null,
    createdAt: threadMessages[0]?.createdAt ?? '2026-04-14T08:00:00Z',
    updatedAt: lastMsg?.createdAt ?? '2026-04-14T08:00:00Z',
  }
}

const SEED_THREADS: BuildChatThreadRecord[] = [
  thread({ id: 't-001', projectId: 'p-maple-ridge', projectName: 'Maple Ridge Custom Home', title: 'Foundation & Site Work', threadType: 'general', status: 'open', participantIds: ['u-001', 'u-002', 'u-003'], unreadCount: 1, pinnedAt: '2026-04-17T10:05:00Z' }),
  thread({ id: 't-002', projectId: 'p-maple-ridge', projectName: 'Maple Ridge Custom Home', title: 'RFI-023: PVC Substitution', threadType: 'rfi', status: 'open', participantIds: ['u-001', 'u-003'], unreadCount: 0, linkedRecordId: 'rfi-023', linkedRecordType: 'rfi' }),
  thread({ id: 't-003', projectId: 'p-lakewood', projectName: 'Lakewood Kitchen Remodel', title: 'Draw 4 Billing Review', threadType: 'billing', status: 'open', participantIds: ['u-001', 'u-004', 'u-006'], unreadCount: 2 }),
  thread({ id: 't-004', projectId: 'p-cedar-point', projectName: 'Cedar Point Renovation', title: 'Punch Walk Items', threadType: 'punch', status: 'open', participantIds: ['u-003', 'u-005'], unreadCount: 0 }),
  thread({ id: 't-005', projectId: 'p-cedar-point', projectName: 'Cedar Point Renovation', title: 'Cabinet Schedule Delay', threadType: 'schedule', status: 'open', participantIds: ['u-002'], unreadCount: 1 }),
  thread({ id: 't-006', projectId: 'p-lakewood', projectName: 'Lakewood Kitchen Remodel', title: 'CO-007 HVAC Upgrade', threadType: 'change-order', status: 'resolved', participantIds: ['u-001', 'u-006'], unreadCount: 0, linkedRecordId: 'co-007', linkedRecordType: 'change-order' }),
  thread({ id: 't-007', projectId: 'p-maple-ridge', projectName: 'Maple Ridge Custom Home', title: 'Safety — Fall Protection', threadType: 'safety', status: 'open', participantIds: ['u-001', 'u-003'], unreadCount: 0 }),
]

/* ── Workspace builder ─────────────────────────────────────── */

function buildThreadSummary(t: BuildChatThreadRecord): ChatThreadSummaryView {
  return {
    thread: t,
    lastMessagePreview: t.lastMessage?.body.slice(0, 80) ?? '',
    lastSenderName: t.lastMessage?.sender.displayName ?? '',
    lastActivityDate: t.lastMessage?.createdAt ?? t.updatedAt,
    participantCount: t.participants.length,
    unreadCount: t.unreadCount,
  }
}

const FOCUS_LANE_DEFS: Array<{ id: BuildChatFocus; label: string; detail: string }> = [
  { id: 'all', label: 'All Threads', detail: 'Every conversation across projects' },
  { id: 'unread', label: 'Unread', detail: 'Threads with new messages' },
  { id: 'mentions', label: 'Mentions', detail: 'Threads where you are mentioned' },
  { id: 'pinned', label: 'Pinned', detail: 'Bookmarked threads' },
  { id: 'resolved', label: 'Resolved', detail: 'Closed conversations' },
  { id: 'archived', label: 'Archived', detail: 'Archived threads' },
]

const THREAD_TYPE_LABELS: Record<BuildChatThreadType, string> = {
  general: 'General',
  rfi: 'RFI',
  'change-order': 'Change Order',
  schedule: 'Schedule',
  billing: 'Billing',
  punch: 'Punch',
  closeout: 'Closeout',
  safety: 'Safety',
}

function matchesFocus(thread: BuildChatThreadRecord, focus: BuildChatFocus): boolean {
  if (focus === 'all') return true
  if (focus === 'unread') return thread.unreadCount > 0
  if (focus === 'mentions') return thread.unreadCount > 0 // simplified — real impl would check mention targeting
  if (focus === 'pinned') return thread.pinnedAt !== null
  if (focus === 'resolved') return thread.status === 'resolved'
  if (focus === 'archived') return thread.status === 'archived'
  return true
}

function buildChatWorkspace(query?: BuildChatQuery): ChatWorkspaceView {
  let threads = [...SEED_THREADS]

  // Apply project filter
  if (query?.projectId) {
    threads = threads.filter((t) => t.projectId === query.projectId)
  }

  // Apply focus filter
  const focus = query?.focus ?? 'all'
  const focusedThreads = threads.filter((t) => matchesFocus(t, focus))

  // Apply thread type filter
  const threadType = query?.threadType ?? 'all'
  const typedThreads =
    threadType === 'all'
      ? focusedThreads
      : focusedThreads.filter((t) => t.threadType === threadType)

  // Apply status filter
  const threadStatus = query?.threadStatus ?? 'all'
  const statusThreads =
    threadStatus === 'all'
      ? typedThreads
      : typedThreads.filter((t) => t.status === threadStatus)

  // Apply search
  const searchTerm = query?.search?.toLowerCase().trim()
  const filteredThreads = searchTerm
    ? statusThreads.filter(
        (t) =>
          t.title.toLowerCase().includes(searchTerm) ||
          t.projectName.toLowerCase().includes(searchTerm) ||
          t.participants.some((p) => p.displayName.toLowerCase().includes(searchTerm)),
      )
    : statusThreads

  // Sort by last activity
  const sorted = filteredThreads.sort((a, b) => {
    // Pinned first
    if (a.pinnedAt && !b.pinnedAt) return -1
    if (!a.pinnedAt && b.pinnedAt) return 1
    // Then by last activity
    return b.updatedAt.localeCompare(a.updatedAt)
  })

  const summaries = sorted.map(buildThreadSummary)
  const activeThreadId = sorted.length ? sorted[0].id : null

  // Messages for active thread
  const activeMessages = activeThreadId
    ? SEED_MESSAGES.filter((m) => m.threadId === activeThreadId)
    : []

  // Summary stats (across ALL threads, not just filtered)
  const allThreads = SEED_THREADS
  const totalMentions = SEED_MESSAGES.filter((m) => m.mentions.length > 0).length

  // Focus lanes
  const focusLanes = FOCUS_LANE_DEFS.map((def) => ({
    ...def,
    count: allThreads.filter((t) => matchesFocus(t, def.id)).length,
  }))

  // Thread type lanes
  const allTypes: Array<BuildChatThreadType | 'all'> = ['all', ...Object.keys(THREAD_TYPE_LABELS) as BuildChatThreadType[]]
  const threadTypeLanes = allTypes.map((typeKey) => ({
    id: typeKey,
    label: typeKey === 'all' ? 'All Types' : THREAD_TYPE_LABELS[typeKey as BuildChatThreadType],
    count: typeKey === 'all' ? allThreads.length : allThreads.filter((t) => t.threadType === typeKey).length,
  }))

  // Project coverage
  const projectMap = new Map<string, { projectName: string; threadCount: number; unreadCount: number }>()
  for (const t of allThreads) {
    const existing = projectMap.get(t.projectId)
    if (existing) {
      existing.threadCount++
      existing.unreadCount += t.unreadCount
    } else {
      projectMap.set(t.projectId, { projectName: t.projectName, threadCount: 1, unreadCount: t.unreadCount })
    }
  }
  const projectCoverage = Array.from(projectMap.entries()).map(([projectId, data]) => ({
    projectId,
    ...data,
  }))

  return {
    threads: summaries,
    messages: activeMessages,
    activeThreadId,
    summary: {
      totalThreads: allThreads.length,
      openThreads: allThreads.filter((t) => t.status === 'open').length,
      unreadThreads: allThreads.filter((t) => t.unreadCount > 0).length,
      mentionCount: totalMentions,
      pinnedCount: allThreads.filter((t) => t.pinnedAt !== null).length,
      resolvedCount: allThreads.filter((t) => t.status === 'resolved').length,
      archivedCount: allThreads.filter((t) => t.status === 'archived').length,
    },
    focusLanes,
    threadTypeLanes,
    projectCoverage,
  }
}

function getThreadMessages(threadId: string): BuildChatMessageRecord[] {
  return SEED_MESSAGES.filter((m) => m.threadId === threadId).sort((a, b) =>
    a.createdAt.localeCompare(b.createdAt),
  )
}

/* ── Exported service factory ──────────────────────────────── */

export function createChatService(): ChatService {
  return {
    async getChatWorkspace(query?: BuildChatQuery) {
      return buildChatWorkspace(query)
    },
    async getThreadMessages(threadId: string) {
      return getThreadMessages(threadId)
    },
  }
}
