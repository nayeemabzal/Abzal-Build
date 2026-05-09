import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import { useNavigate } from 'react-router-dom'

/* ------------------------------------------------------------------ */
/*  Search result types                                                */
/* ------------------------------------------------------------------ */

type ResultCategory = 'project' | 'client' | 'vendor' | 'document' | 'page' | 'recent'

interface SearchResult {
  id: string
  category: ResultCategory
  title: string
  detail: string
  route: string
  meta?: string
}

/* ------------------------------------------------------------------ */
/*  Searchable catalog — projects, clients, vendors, docs, pages       */
/* ------------------------------------------------------------------ */

const SEARCH_CATALOG: SearchResult[] = [
  // Projects
  { id: 'p-1', category: 'project', title: 'BLD-0001 Kitchen & Bath Remodel', detail: 'Rivera Family — Remodel — Active', route: '/projects/BLD-0001', meta: 'active remodel residential' },
  { id: 'p-2', category: 'project', title: 'BLD-0002 Office Tenant Buildout', detail: 'Capital Region Holdings — Commercial — Active', route: '/projects/BLD-0002', meta: 'active commercial office' },
  { id: 'p-3', category: 'project', title: 'BLD-0003 Historic Home Restoration', detail: 'Thompson & Daughters — Restoration — In Progress', route: '/projects/BLD-0003', meta: 'historic restoration residential' },
  { id: 'p-4', category: 'project', title: 'BLD-0004 Waterfront Spec Build', detail: 'Harborview Development — Spec Build — Planning', route: '/projects/BLD-0004', meta: 'spec build waterfront' },
  { id: 'p-5', category: 'project', title: 'BLD-0005 Multi-Unit Renovation', detail: 'Acme Builders LLC — Flip — Budget Only', route: '/projects/BLD-0005', meta: 'flip renovation multi-unit' },
  { id: 'p-6', category: 'project', title: 'BLD-0006 Retail Storefront', detail: 'Capital Region Holdings — Commercial — Active', route: '/projects/BLD-0006', meta: 'retail commercial storefront' },
  { id: 'p-7', category: 'project', title: 'BLD-0007 ADU Addition', detail: 'Rivera Family — Addition — Preconstruction', route: '/projects/BLD-0007', meta: 'adu addition residential' },
  { id: 'p-8', category: 'project', title: 'BLD-0008 Rental Turn Package', detail: 'Acme Builders LLC — Rental Turn — Complete', route: '/projects/BLD-0008', meta: 'rental turn package' },

  // Clients
  { id: 'c-1', category: 'client', title: 'Acme Builders LLC', detail: '3 projects — General contractor', route: '/clients/acme-builders', meta: 'contractor builder' },
  { id: 'c-2', category: 'client', title: 'Rivera Family', detail: '2 projects — Residential homeowner', route: '/clients/rivera-family', meta: 'homeowner residential' },
  { id: 'c-3', category: 'client', title: 'Capital Region Holdings', detail: '2 projects — Commercial developer', route: '/clients/capital-region', meta: 'commercial developer' },
  { id: 'c-4', category: 'client', title: 'Thompson & Daughters', detail: '1 project — Restoration specialist', route: '/clients/thompson-daughters', meta: 'restoration specialist' },
  { id: 'c-5', category: 'client', title: 'Harborview Development Group', detail: '1 project — Spec builder', route: '/clients/harborview', meta: 'spec builder waterfront' },

  // Vendors
  { id: 'v-1', category: 'vendor', title: 'Apex Electrical Services', detail: 'Electrical sub — COI current', route: '/vendors/apex-electrical', meta: 'electrical subcontractor' },
  { id: 'v-2', category: 'vendor', title: 'Summit Plumbing Co', detail: 'Plumbing sub — COI expiring', route: '/vendors/summit-plumbing', meta: 'plumbing subcontractor' },
  { id: 'v-3', category: 'vendor', title: 'Precision Framing LLC', detail: 'Framing sub — COI current', route: '/vendors/precision-framing', meta: 'framing carpentry subcontractor' },
  { id: 'v-4', category: 'vendor', title: 'Metro HVAC Solutions', detail: 'HVAC sub — COI current', route: '/vendors/metro-hvac', meta: 'hvac mechanical subcontractor' },
  { id: 'v-5', category: 'vendor', title: 'Granite State Masonry', detail: 'Masonry sub — COI expired', route: '/vendors/granite-masonry', meta: 'masonry stone subcontractor' },

  // Documents
  { id: 'd-1', category: 'document', title: 'BLD-0001 Contract.pdf', detail: 'Signed contract — Rivera Kitchen & Bath', route: '/documents', meta: 'contract signed pdf' },
  { id: 'd-2', category: 'document', title: 'BLD-0003 Historical Survey.pdf', detail: 'Survey report — Thompson Historic Home', route: '/documents', meta: 'survey historic report' },
  { id: 'd-3', category: 'document', title: 'COI — Apex Electrical 2026.pdf', detail: 'Certificate of insurance — current', route: '/documents', meta: 'insurance coi certificate' },
  { id: 'd-4', category: 'document', title: 'BLD-0004 Site Plan.dwg', detail: 'Site plan drawing — Waterfront Spec', route: '/documents', meta: 'drawing plan site' },

  // Pages / navigation
  { id: 'nav-1', category: 'page', title: 'Dashboard', detail: 'Daily ops and attention center', route: '/' },
  { id: 'nav-2', category: 'page', title: 'Projects', detail: 'Active project queue', route: '/projects' },
  { id: 'nav-3', category: 'page', title: 'Finance', detail: 'Billing, receivables, and cost control', route: '/finance' },
  { id: 'nav-4', category: 'page', title: 'Invoices', detail: 'Invoice center and collections', route: '/invoices' },
  { id: 'nav-5', category: 'page', title: 'Expenses', detail: 'Receipt capture and cost review', route: '/expenses' },
  { id: 'nav-6', category: 'page', title: 'Schedule', detail: 'Timeline and critical path', route: '/schedule' },
  { id: 'nav-7', category: 'page', title: 'Documents', detail: 'File room and governance', route: '/documents' },
  { id: 'nav-8', category: 'page', title: 'Daily Logs', detail: 'Site journal and crew records', route: '/logs' },
  { id: 'nav-9', category: 'page', title: 'Permits & Inspections', detail: 'Permit queue and AHJ tracking', route: '/permits' },
  { id: 'nav-10', category: 'page', title: 'Estimates', detail: 'Scope, pricing, and proposals', route: '/estimates' },
  { id: 'nav-11', category: 'page', title: 'Purchase Orders', detail: 'Buyout and committed costs', route: '/purchase-orders' },
  { id: 'nav-12', category: 'page', title: 'Change Orders', detail: 'Scope changes and contract mods', route: '/change-orders' },
  { id: 'nav-13', category: 'page', title: 'Punch List', detail: 'Final walkthrough items', route: '/punch-list' },
  { id: 'nav-14', category: 'page', title: 'Closeout', detail: 'Warranty, turnover, and finish', route: '/closeout' },
  { id: 'nav-15', category: 'page', title: 'Settings', detail: 'Workspace configuration', route: '/settings' },
  { id: 'nav-16', category: 'page', title: 'Team', detail: 'People, roles, and access', route: '/team' },
  { id: 'nav-17', category: 'page', title: 'Vendors', detail: 'Partner directory and compliance', route: '/vendors' },
  { id: 'nav-18', category: 'page', title: 'Clients', detail: 'Client relationships and contacts', route: '/clients' },
]

const CATEGORY_LABELS: Record<ResultCategory, string> = {
  recent: 'Recent',
  project: 'Projects',
  client: 'Clients',
  vendor: 'Vendors',
  document: 'Documents',
  page: 'Pages',
}

const CATEGORY_ICONS: Record<ResultCategory, string> = {
  recent: '\u{1f554}',
  project: '\u{1f3d7}',
  client: '\u{1f465}',
  vendor: '\u{1f527}',
  document: '\u{1f4c4}',
  page: '\u{2192}',
}

const QUICK_FILTERS: { id: ResultCategory | 'all'; label: string }[] = [
  { id: 'all', label: 'All' },
  { id: 'project', label: 'Projects' },
  { id: 'client', label: 'Clients' },
  { id: 'vendor', label: 'Vendors' },
  { id: 'document', label: 'Documents' },
  { id: 'page', label: 'Pages' },
]

/* ------------------------------------------------------------------ */
/*  Recent items (in-memory for session)                               */
/* ------------------------------------------------------------------ */

const MAX_RECENT = 5
let recentItems: SearchResult[] = []

function addToRecent(result: SearchResult) {
  recentItems = [
    { ...result, category: 'recent' as ResultCategory },
    ...recentItems.filter((item) => item.route !== result.route),
  ].slice(0, MAX_RECENT)
}

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

interface GlobalSearchProps {
  open: boolean
  onClose: () => void
}

export default function GlobalSearch({ open, onClose }: GlobalSearchProps) {
  const navigate = useNavigate()
  const inputRef = useRef<HTMLInputElement>(null)
  const [query, setQuery] = useState('')
  const [activeIndex, setActiveIndex] = useState(0)
  const [categoryFilter, setCategoryFilter] = useState<ResultCategory | 'all'>('all')

  useEffect(() => {
    if (open) {
      setQuery('')
      setActiveIndex(0)
      setCategoryFilter('all')
      setTimeout(() => inputRef.current?.focus(), 50)
    }
  }, [open])

  const results = useMemo(() => {
    const term = query.trim().toLowerCase()

    // Show recent items when no query
    if (!term) {
      if (categoryFilter !== 'all') {
        return SEARCH_CATALOG.filter((item) => item.category === categoryFilter).slice(0, 12)
      }
      return recentItems.length > 0 ? recentItems : []
    }

    const scored = SEARCH_CATALOG.filter((item) => {
      if (categoryFilter !== 'all' && item.category !== categoryFilter) {
        return false
      }
      const haystack = `${item.title} ${item.detail} ${item.meta ?? ''}`.toLowerCase()
      return haystack.includes(term)
    })

    // Sort: title match first, then detail match
    scored.sort((a, b) => {
      const aTitle = a.title.toLowerCase().includes(term) ? 1 : 0
      const bTitle = b.title.toLowerCase().includes(term) ? 1 : 0
      return bTitle - aTitle
    })

    return scored.slice(0, 15)
  }, [query, categoryFilter])

  // Group results by category for display
  const groupedResults = useMemo(() => {
    const groups: { category: ResultCategory; label: string; items: SearchResult[] }[] = []
    const categoryOrder: ResultCategory[] = ['recent', 'project', 'client', 'vendor', 'document', 'page']

    for (const cat of categoryOrder) {
      const items = results.filter((r) => r.category === cat)
      if (items.length > 0) {
        groups.push({ category: cat, label: CATEGORY_LABELS[cat], items })
      }
    }

    return groups
  }, [results])

  const flatResults = useMemo(
    () => groupedResults.flatMap((g) => g.items),
    [groupedResults],
  )

  const selectResult = useCallback(
    (result: SearchResult) => {
      addToRecent(result)
      navigate(result.route)
      onClose()
    },
    [navigate, onClose],
  )

  const handleKeyDown = useCallback(
    (event: React.KeyboardEvent) => {
      if (event.key === 'ArrowDown') {
        event.preventDefault()
        setActiveIndex((prev) => Math.min(prev + 1, flatResults.length - 1))
      } else if (event.key === 'ArrowUp') {
        event.preventDefault()
        setActiveIndex((prev) => Math.max(prev - 1, 0))
      } else if (event.key === 'Enter' && flatResults[activeIndex]) {
        event.preventDefault()
        selectResult(flatResults[activeIndex])
      } else if (event.key === 'Escape') {
        event.preventDefault()
        onClose()
      }
    },
    [activeIndex, flatResults, onClose, selectResult],
  )

  // Reset active index when results change
  useEffect(() => {
    setActiveIndex(0)
  }, [query, categoryFilter])

  if (!open) {
    return null
  }

  let flatIndex = -1

  return createPortal(
    <div className="global-search-backdrop" onClick={onClose} role="presentation">
      <div
        className="global-search"
        onClick={(event) => event.stopPropagation()}
        role="dialog"
        aria-label="Search"
      >
        <div className="global-search-header">
          <div className="global-search-input-row">
            <span className="global-search-icon" aria-hidden="true">&#x1F50D;</span>
            <input
              ref={inputRef}
              className="global-search-input"
              type="text"
              placeholder="Search projects, clients, vendors, documents..."
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              onKeyDown={handleKeyDown}
              autoComplete="off"
              spellCheck={false}
            />
            <button
              type="button"
              className="global-search-close"
              onClick={onClose}
              aria-label="Close search"
            >
              Esc
            </button>
          </div>

          <div className="global-search-filters">
            {QUICK_FILTERS.map((filter) => (
              <button
                key={filter.id}
                type="button"
                className={
                  categoryFilter === filter.id
                    ? 'chip chip-active'
                    : 'chip'
                }
                onClick={() => setCategoryFilter(filter.id)}
              >
                {filter.label}
              </button>
            ))}
          </div>
        </div>

        <div className="global-search-results">
          {groupedResults.length > 0 ? (
            groupedResults.map((group) => (
              <div key={group.category} className="global-search-group">
                <p className="global-search-group-label">
                  <span>{CATEGORY_ICONS[group.category]}</span>
                  {group.label}
                  <span className="global-search-group-count">{group.items.length}</span>
                </p>
                {group.items.map((result) => {
                  flatIndex++
                  const currentIndex = flatIndex
                  return (
                    <button
                      key={result.id}
                      type="button"
                      className={
                        currentIndex === activeIndex
                          ? 'global-search-item global-search-item-active'
                          : 'global-search-item'
                      }
                      onClick={() => selectResult(result)}
                      onMouseEnter={() => setActiveIndex(currentIndex)}
                    >
                      <div className="global-search-item-copy">
                        <strong>{result.title}</strong>
                        <span>{result.detail}</span>
                      </div>
                      <span className="global-search-item-arrow">&#8594;</span>
                    </button>
                  )
                })}
              </div>
            ))
          ) : (
            <div className="global-search-empty">
              {query.trim()
                ? 'No results found. Try a different search term.'
                : 'Start typing to search, or use the filters above.'}
            </div>
          )}
        </div>

        <div className="global-search-footer">
          <span><kbd>&#8593;</kbd><kbd>&#8595;</kbd> Navigate</span>
          <span><kbd>Enter</kbd> Open</span>
          <span><kbd>Esc</kbd> Close</span>
          <span><kbd>Ctrl</kbd>+<kbd>K</kbd> Command palette</span>
        </div>
      </div>
    </div>,
    document.body,
  )
}
