import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import ShellIcon from './shell/ShellIcon'
import { useBuildView } from '../lib/hooks/useBuildView'
import type {
  BuildActivityEventRecord,
  BuildModuleKey,
} from '../lib/data/backendTypes'

/* ------------------------------------------------------------------ */
/*  Mapping helpers                                                    */
/* ------------------------------------------------------------------ */

const TYPE_ICONS: Record<BuildActivityEventRecord['category'], string> = {
  workspace: '\u{2699}',
  access: '\u{1f510}',
  activity: '\u{1f4cb}',
  finance: '\u{1f4b0}',
  documents: '\u{1f4c4}',
  projects: '\u{1f3d7}',
}

const TYPE_LABELS: Record<BuildActivityEventRecord['category'], string> = {
  workspace: 'Workspace',
  access: 'Access',
  activity: 'Activity',
  finance: 'Finance',
  documents: 'Documents',
  projects: 'Projects',
}

const MODULE_ROUTES: Partial<Record<BuildModuleKey, string>> = {
  dashboard: '/',
  projects: '/projects',
  estimates: '/estimates',
  labor: '/crew-time',
  'field-capture': '/field-capture',
  'rfis-submittals': '/rfi-submittals',
  schedule: '/schedule',
  documents: '/documents',
  finance: '/finance',
  'project-outcomes': '/project-outcomes',
  communications: '/communications',
  chat: '/chat',
  clients: '/clients',
  vendors: '/vendors',
  tasks: '/tasks',
  'daily-logs': '/logs',
  permits: '/permits',
  'change-orders': '/change-orders',
  punch: '/punch-list',
  closeout: '/closeout',
  workspace: '/company-workspace',
  team: '/team',
  settings: '/settings',
  activity: '/activity',
  admin: '/admin',
}

const READ_STORAGE_KEY = 'abzal-build-read-notifications'
const RECENT_LIMIT = 12

function loadReadIds(): Set<string> {
  if (typeof window === 'undefined') return new Set()
  try {
    const raw = window.localStorage.getItem(READ_STORAGE_KEY)
    if (!raw) return new Set()
    const parsed = JSON.parse(raw) as unknown
    if (Array.isArray(parsed)) {
      return new Set(parsed.filter((entry): entry is string => typeof entry === 'string'))
    }
  } catch {
    // Storage corrupt — start fresh.
  }
  return new Set()
}

function persistReadIds(ids: Set<string>) {
  if (typeof window === 'undefined') return
  try {
    window.localStorage.setItem(READ_STORAGE_KEY, JSON.stringify(Array.from(ids)))
  } catch {
    // Quota or sandboxed — best-effort only.
  }
}

function getRouteForEvent(event: BuildActivityEventRecord): string {
  return MODULE_ROUTES[event.moduleKey] ?? '/activity'
}

function getRelativeTime(isoString: string, now: number): string {
  const then = new Date(isoString).getTime()
  if (Number.isNaN(then)) return ''
  const diffMs = now - then
  const diffMin = Math.floor(diffMs / 60000)

  if (diffMs < 0) return 'Soon'
  if (diffMin < 1) return 'Just now'
  if (diffMin < 60) return `${diffMin}m ago`
  const diffHours = Math.floor(diffMin / 60)
  if (diffHours < 24) return `${diffHours}h ago`
  const diffDays = Math.floor(diffHours / 24)
  if (diffDays === 1) return 'Yesterday'
  if (diffDays < 7) return `${diffDays}d ago`
  return new Date(isoString).toLocaleDateString()
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function NotificationCenter() {
  const [open, setOpen] = useState(false)
  const [readIds, setReadIds] = useState<Set<string>>(() => loadReadIds())
  const panelRef = useRef<HTMLDivElement>(null)

  const { value: activityView } = useBuildView(
    (provider) => provider.services.workspace.getActivityWorkspaceView(),
    [],
  )

  const events = useMemo(() => {
    const all = activityView?.events ?? []
    // Most-recent first; cap to a reasonable panel size.
    return [...all]
      .sort((left, right) => right.eventDate.localeCompare(left.eventDate))
      .slice(0, RECENT_LIMIT)
  }, [activityView])

  const now = useMemo(() => Date.now(), [open])

  const unreadCount = useMemo(
    () => events.filter((event) => !readIds.has(event.id)).length,
    [events, readIds],
  )

  const markRead = useCallback((id: string) => {
    setReadIds((prev) => {
      if (prev.has(id)) return prev
      const next = new Set(prev)
      next.add(id)
      persistReadIds(next)
      return next
    })
  }, [])

  const markAllRead = useCallback(() => {
    setReadIds((prev) => {
      const next = new Set(prev)
      events.forEach((event) => next.add(event.id))
      persistReadIds(next)
      return next
    })
  }, [events])

  // Close on outside click
  useEffect(() => {
    if (!open) return

    function handleClickOutside(event: MouseEvent) {
      if (panelRef.current && !panelRef.current.contains(event.target as Node)) {
        setOpen(false)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [open])

  // Close on Escape
  useEffect(() => {
    if (!open) return

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false)
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [open])

  return (
    <div className="notification-center" ref={panelRef}>
      <button
        type="button"
        className="notification-trigger"
        onClick={() => setOpen((prev) => !prev)}
        aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
        aria-expanded={open}
      >
        <ShellIcon icon="bell" className="notification-trigger-icon" />
        {unreadCount > 0 && (
          <span className="notification-badge">{unreadCount > 9 ? '9+' : unreadCount}</span>
        )}
      </button>

      {open && (
        <div className="notification-panel" role="dialog" aria-label="Notifications">
          <div className="notification-panel-header">
            <strong>Notifications</strong>
            {unreadCount > 0 && (
              <button
                type="button"
                className="notification-mark-all"
                onClick={markAllRead}
              >
                Mark all read
              </button>
            )}
          </div>

          <div className="notification-panel-list">
            {events.length > 0 ? (
              events.map((event) => {
                const isRead = readIds.has(event.id)
                const route = getRouteForEvent(event)
                return (
                  <Link
                    key={event.id}
                    className={
                      isRead
                        ? 'notification-item notification-item-read'
                        : 'notification-item'
                    }
                    to={route}
                    onClick={() => {
                      markRead(event.id)
                      setOpen(false)
                    }}
                  >
                    <span className="notification-item-icon">
                      {TYPE_ICONS[event.category] ?? '\u{1f4cb}'}
                    </span>
                    <div className="notification-item-copy">
                      <div className="notification-item-title-row">
                        <strong>{event.summary}</strong>
                        <span className="notification-item-time">
                          {getRelativeTime(event.eventDate, now)}
                        </span>
                      </div>
                      <span className="notification-item-detail">
                        {event.detail || event.targetLabel}
                      </span>
                      <span className="notification-item-type">
                        {TYPE_LABELS[event.category] ?? 'Activity'}
                      </span>
                    </div>
                    {!isRead && <span className="notification-unread-dot" />}
                  </Link>
                )
              })
            ) : (
              <div className="notification-empty">No recent activity</div>
            )}
          </div>

          <div className="notification-panel-footer">
            <Link
              className="notification-footer-link"
              to="/activity"
              onClick={() => setOpen(false)}
            >
              View all activity
            </Link>
          </div>
        </div>
      )}
    </div>
  )
}
