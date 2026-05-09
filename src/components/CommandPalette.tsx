import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'

/* ------------------------------------------------------------------ */
/*  Command catalog                                                    */
/* ------------------------------------------------------------------ */

interface CommandItem {
  id: string
  label: string
  detail: string
  route: string
  section: 'navigate' | 'create' | 'tools'
  keywords: string[]
}

const COMMANDS: CommandItem[] = [
  // Navigation
  { id: 'dashboard', label: 'Dashboard', detail: 'Workspace command center', route: '/', section: 'navigate', keywords: ['home', 'overview', 'main'] },
  { id: 'projects', label: 'Projects', detail: 'Project queue and workbench', route: '/projects', section: 'navigate', keywords: ['jobs', 'queue', 'workbench'] },
  { id: 'project-archive', label: 'Project Archive', detail: 'Completed and archived projects', route: '/projects/archive', section: 'navigate', keywords: ['completed', 'closed', 'old'] },
  { id: 'preconstruction', label: 'Preconstruction', detail: 'Pipeline and opportunity queue', route: '/preconstruction', section: 'navigate', keywords: ['pipeline', 'leads', 'opportunities'] },
  { id: 'estimates', label: 'Estimates', detail: 'Grouped scope builder and proposals', route: '/estimates', section: 'navigate', keywords: ['pricing', 'proposals', 'bids', 'quotes', 'estimator'] },
  { id: 'tasks', label: 'Tasks', detail: 'Task workspace and execution tracking', route: '/tasks', section: 'navigate', keywords: ['todo', 'execution', 'work items'] },
  { id: 'schedule', label: 'Schedule', detail: 'Milestones, dependencies, and critical path', route: '/schedule', section: 'navigate', keywords: ['timeline', 'calendar', 'milestones', 'gantt'] },
  { id: 'logs', label: 'Daily Logs', detail: 'Field activity logs and daily reports', route: '/logs', section: 'navigate', keywords: ['daily', 'field', 'reports', 'diary'] },
  { id: 'permits', label: 'Permits & Inspections', detail: 'Permit status and inspection tracking', route: '/permits', section: 'navigate', keywords: ['inspections', 'compliance', 'building department'] },
  { id: 'documents', label: 'Documents', detail: 'Project records and file management', route: '/documents', section: 'navigate', keywords: ['files', 'records', 'uploads', 'packets'] },
  { id: 'finance', label: 'Finance', detail: 'Budget, billing, and cost workspace', route: '/finance', section: 'navigate', keywords: ['money', 'budget', 'billing', 'costs', 'accounting'] },
  { id: 'invoices', label: 'Invoices', detail: 'Invoice creation and payment tracking', route: '/invoices', section: 'navigate', keywords: ['billing', 'payments', 'receivables'] },
  { id: 'expenses', label: 'Expenses', detail: 'Receipt capture and approval workflow', route: '/expenses', section: 'navigate', keywords: ['receipts', 'costs', 'reimbursement'] },
  { id: 'purchase-orders', label: 'Purchase Orders', detail: 'PO management and vendor commitments', route: '/purchase-orders', section: 'navigate', keywords: ['po', 'orders', 'procurement'] },
  { id: 'change-orders', label: 'Change Orders', detail: 'Scope changes and contract modifications', route: '/change-orders', section: 'navigate', keywords: ['co', 'changes', 'modifications'] },
  { id: 'punch-list', label: 'Punch List', detail: 'Deficiency items and resolution tracking', route: '/punch-list', section: 'navigate', keywords: ['deficiency', 'snag', 'fixes'] },
  { id: 'closeout', label: 'Closeout', detail: 'Warranty, turnover, and project completion', route: '/closeout', section: 'navigate', keywords: ['warranty', 'turnover', 'completion', 'final'] },
  { id: 'crew-time', label: 'Crew Time', detail: 'Time tracking for field crews', route: '/crew-time', section: 'navigate', keywords: ['time', 'hours', 'labor', 'timesheets'] },
  { id: 'field-capture', label: 'Field Capture', detail: 'Photos, markups, and site documentation', route: '/field-capture', section: 'navigate', keywords: ['photos', 'camera', 'site', 'markups'] },
  { id: 'rfi-submittals', label: 'RFI & Submittals', detail: 'Requests for information and submittal tracking', route: '/rfi-submittals', section: 'navigate', keywords: ['rfi', 'submittals', 'requests'] },
  { id: 'clients', label: 'Clients', detail: 'Client and owner relationship management', route: '/clients', section: 'navigate', keywords: ['owners', 'customers', 'contacts'] },
  { id: 'team', label: 'Team', detail: 'Team members and role management', route: '/team', section: 'navigate', keywords: ['members', 'users', 'crew', 'employees'] },
  { id: 'vendors', label: 'Vendors & Subs', detail: 'Subcontractor and supplier management', route: '/vendors', section: 'navigate', keywords: ['subcontractors', 'suppliers', 'subs'] },
  { id: 'chat', label: 'Chat', detail: 'Project-linked conversations', route: '/chat', section: 'navigate', keywords: ['messages', 'conversations'] },
  { id: 'inbox', label: 'Inbox', detail: 'Cross-project message triage', route: '/inbox', section: 'navigate', keywords: ['messages', 'unread', 'notifications'] },
  { id: 'communications', label: 'Communications', detail: 'Owner updates and workflow tracking', route: '/communications', section: 'navigate', keywords: ['owner', 'updates', 'outreach'] },
  { id: 'project-outcomes', label: 'Project Outcomes', detail: 'Investment analysis and flip tracking', route: '/project-outcomes', section: 'navigate', keywords: ['investment', 'flip', 'profit', 'roi'] },
  { id: 'company-workspace', label: 'Company Workspace', detail: 'Company settings and defaults', route: '/company-workspace', section: 'navigate', keywords: ['company', 'settings', 'defaults'] },
  { id: 'activity', label: 'Activity Log', detail: 'Audit trail and workspace events', route: '/activity', section: 'navigate', keywords: ['audit', 'events', 'history', 'log'] },
  { id: 'settings', label: 'Settings', detail: 'Workspace and account settings', route: '/settings', section: 'navigate', keywords: ['preferences', 'config', 'account'] },
  { id: 'admin', label: 'Platform Admin', detail: 'Feature flags and access policies', route: '/admin', section: 'navigate', keywords: ['admin', 'features', 'flags'] },
  { id: 'learning-center', label: 'Learning Center', detail: 'Guides and education', route: '/learning-center', section: 'navigate', keywords: ['help', 'guides', 'docs', 'learn'] },
  { id: 'pricing', label: 'Plans & Pricing', detail: 'Plan comparison and billing', route: '/pricing', section: 'navigate', keywords: ['plans', 'billing', 'subscription'] },
  { id: 'get-started', label: 'Get Started', detail: 'Onboarding guide', route: '/get-started', section: 'navigate', keywords: ['onboarding', 'setup', 'tutorial'] },
  { id: 'demo', label: 'Demo Flow', detail: 'End-to-end project lifecycle walkthrough', route: '/demo', section: 'navigate', keywords: ['demo', 'walkthrough', 'tour'] },

  // Quick actions
  { id: 'new-project', label: 'New Project', detail: 'Open the project creation wizard', route: '/projects?action=new', section: 'create', keywords: ['create', 'add', 'start'] },
  { id: 'new-estimate', label: 'New Estimate', detail: 'Start a new estimate', route: '/estimates?action=new', section: 'create', keywords: ['create', 'bid', 'price'] },
  { id: 'sign-out', label: 'Sign Out', detail: 'Leave the current session', route: '/login', section: 'tools', keywords: ['logout', 'exit'] },
]

const SECTION_LABELS: Record<CommandItem['section'], string> = {
  navigate: 'Go to',
  create: 'Create',
  tools: 'Tools',
}

/* ------------------------------------------------------------------ */
/*  Fuzzy match                                                        */
/* ------------------------------------------------------------------ */

function matchScore(item: CommandItem, term: string): number {
  const lower = term.toLowerCase()
  const labelLower = item.label.toLowerCase()
  const detailLower = item.detail.toLowerCase()

  if (labelLower === lower) return 100
  if (labelLower.startsWith(lower)) return 90
  if (labelLower.includes(lower)) return 70
  if (detailLower.includes(lower)) return 50
  if (item.keywords.some((kw) => kw.includes(lower))) return 40
  return 0
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function CommandPalette({
  open,
  onClose,
}: {
  open: boolean
  onClose: () => void
}) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)

  const results = useMemo(() => {
    const term = query.trim()
    if (!term) return COMMANDS.slice(0, 12)

    return COMMANDS
      .map((item) => ({ item, score: matchScore(item, term) }))
      .filter((entry) => entry.score > 0)
      .sort((a, b) => b.score - a.score)
      .slice(0, 12)
      .map((entry) => entry.item)
  }, [query])

  // Group results by section
  const grouped = useMemo(() => {
    const map = new Map<CommandItem['section'], CommandItem[]>()
    for (const item of results) {
      const list = map.get(item.section) ?? []
      list.push(item)
      map.set(item.section, list)
    }
    return map
  }, [results])

  const flatResults = results

  const select = useCallback(
    (item: CommandItem) => {
      onClose()
      setQuery('')
      setActiveIndex(0)
      navigate(item.route)
    },
    [navigate, onClose],
  )

  // Focus input when opened
  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      requestAnimationFrame(() => inputRef.current?.focus())
    }
  }, [open])

  // Keyboard navigation
  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((prev) => Math.min(prev + 1, flatResults.length - 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((prev) => Math.max(prev - 1, 0))
      } else if (event.key === 'Enter') {
        event.preventDefault()
        const selected = flatResults[activeIndex]
        if (selected) select(selected)
      } else if (event.key === 'Escape') {
        onClose()
      }
    },
    [flatResults, activeIndex, select, onClose],
  )

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0)
  }, [query])

  if (!open) return null

  let flatIndex = -1

  return createPortal(
    <div className="command-palette-backdrop" onClick={onClose}>
      <div
        className="command-palette"
        onClick={(event) => event.stopPropagation()}
        onKeyDown={handleKeyDown}
      >
        <div className="command-palette-input-wrap">
          <span className="command-palette-search-icon">⌘K</span>
          <input
            ref={inputRef}
            className="command-palette-input"
            type="text"
            placeholder="Search pages, modules, and actions..."
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            autoComplete="off"
            spellCheck={false}
          />
          <button
            className="command-palette-close"
            type="button"
            onClick={onClose}
            aria-label="Close"
          >
            Esc
          </button>
        </div>

        <div className="command-palette-results">
          {flatResults.length === 0 ? (
            <div className="command-palette-empty">
              No results for &ldquo;{query}&rdquo;
            </div>
          ) : (
            Array.from(grouped.entries()).map(([section, items]) => (
              <div key={section} className="command-palette-section">
                <span className="command-palette-section-label">
                  {SECTION_LABELS[section]}
                </span>
                {items.map((item) => {
                  flatIndex++
                  const idx = flatIndex
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`command-palette-item${idx === activeIndex ? ' active' : ''}`}
                      onClick={() => select(item)}
                      onMouseEnter={() => setActiveIndex(idx)}
                    >
                      <div className="command-palette-item-text">
                        <strong>{item.label}</strong>
                        <span>{item.detail}</span>
                      </div>
                      <span className="command-palette-item-hint">
                        {item.section === 'navigate' ? '↵' : item.section === 'create' ? '+' : '→'}
                      </span>
                    </button>
                  )
                })}
              </div>
            ))
          )}
        </div>

        <div className="command-palette-footer">
          <span><kbd>↑↓</kbd> navigate</span>
          <span><kbd>↵</kbd> open</span>
          <span><kbd>esc</kbd> close</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
