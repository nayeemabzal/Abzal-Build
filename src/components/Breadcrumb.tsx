import { useMemo } from 'react'
import { Link, useLocation } from 'react-router-dom'

/* ------------------------------------------------------------------ */
/*  Route hierarchy for breadcrumb generation                          */
/* ------------------------------------------------------------------ */

interface BreadcrumbSegment {
  label: string
  to: string
}

/**
 * Maps route paths to their breadcrumb chains.
 * Dynamic segments use `:param` placeholders.
 * The last item in the chain is the current page (shown but not linked).
 */
const ROUTE_MAP: Record<string, BreadcrumbSegment[]> = {
  '/': [{ label: 'Dashboard', to: '/' }],
  '/projects': [{ label: 'Projects', to: '/projects' }],
  '/projects/archive': [
    { label: 'Projects', to: '/projects' },
    { label: 'Archive', to: '/projects/archive' },
  ],
  '/preconstruction': [
    { label: 'Projects', to: '/projects' },
    { label: 'Preconstruction', to: '/preconstruction' },
  ],
  '/estimates': [
    { label: 'Projects', to: '/projects' },
    { label: 'Estimates', to: '/estimates' },
  ],
  '/finance': [{ label: 'Finance', to: '/finance' }],
  '/invoices': [
    { label: 'Finance', to: '/finance' },
    { label: 'Invoices', to: '/invoices' },
  ],
  '/expenses': [
    { label: 'Finance', to: '/finance' },
    { label: 'Expenses', to: '/expenses' },
  ],
  '/purchase-orders': [
    { label: 'Finance', to: '/finance' },
    { label: 'Purchase Orders', to: '/purchase-orders' },
  ],
  '/documents': [{ label: 'Documents', to: '/documents' }],
  '/schedule': [
    { label: 'Operations', to: '/projects' },
    { label: 'Schedule', to: '/schedule' },
  ],
  '/logs': [
    { label: 'Operations', to: '/projects' },
    { label: 'Daily Logs', to: '/logs' },
  ],
  '/permits': [
    { label: 'Operations', to: '/projects' },
    { label: 'Permits', to: '/permits' },
  ],
  '/change-orders': [
    { label: 'Finance', to: '/finance' },
    { label: 'Change Orders', to: '/change-orders' },
  ],
  '/punch-list': [
    { label: 'Operations', to: '/projects' },
    { label: 'Punch List', to: '/punch-list' },
  ],
  '/closeout': [
    { label: 'Operations', to: '/projects' },
    { label: 'Closeout', to: '/closeout' },
  ],
  '/crew-time': [
    { label: 'Operations', to: '/projects' },
    { label: 'Crew Time', to: '/crew-time' },
  ],
  '/field-capture': [
    { label: 'Operations', to: '/projects' },
    { label: 'Field Capture', to: '/field-capture' },
  ],
  '/rfi-submittals': [
    { label: 'Operations', to: '/projects' },
    { label: 'RFI / Submittals', to: '/rfi-submittals' },
  ],
  '/project-outcomes': [
    { label: 'Finance', to: '/finance' },
    { label: 'Project Outcomes', to: '/project-outcomes' },
  ],
  '/clients': [{ label: 'Clients', to: '/clients' }],
  '/team': [{ label: 'Team', to: '/team' }],
  '/vendors': [{ label: 'Vendors', to: '/vendors' }],
  '/chat': [
    { label: 'Communications', to: '/inbox' },
    { label: 'Chat', to: '/chat' },
  ],
  '/inbox': [{ label: 'Inbox', to: '/inbox' }],
  '/tasks': [{ label: 'Tasks', to: '/tasks' }],
  '/company-workspace': [{ label: 'Company Workspace', to: '/company-workspace' }],
  '/settings': [
    { label: 'Company Workspace', to: '/company-workspace' },
    { label: 'Settings', to: '/settings' },
  ],
  '/communications': [
    { label: 'Company Workspace', to: '/company-workspace' },
    { label: 'Communications', to: '/communications' },
  ],
  '/activity': [
    { label: 'Company Workspace', to: '/company-workspace' },
    { label: 'Activity', to: '/activity' },
  ],
  '/admin': [
    { label: 'Company Workspace', to: '/company-workspace' },
    { label: 'Platform Admin', to: '/admin' },
  ],
  '/learning-center': [
    { label: 'Company Workspace', to: '/company-workspace' },
    { label: 'Learning Center', to: '/learning-center' },
  ],
  '/pricing': [{ label: 'Pricing', to: '/pricing' }],
  '/get-started': [{ label: 'Get Started', to: '/get-started' }],
  '/demo': [{ label: 'Demo', to: '/demo' }],
}

/**
 * Patterns for dynamic routes — matched when no static route is found.
 */
const DYNAMIC_PATTERNS: Array<{
  pattern: RegExp
  build: (match: RegExpMatchArray) => BreadcrumbSegment[]
}> = [
  {
    pattern: /^\/projects\/([^/]+)\/report$/,
    build: (match) => [
      { label: 'Projects', to: '/projects' },
      { label: 'Project Detail', to: `/projects/${match[1]}` },
      { label: 'Report', to: `/projects/${match[1]}/report` },
    ],
  },
  {
    pattern: /^\/projects\/([^/]+)$/,
    build: (match) => [
      { label: 'Projects', to: '/projects' },
      { label: 'Project Detail', to: `/projects/${match[1]}` },
    ],
  },
  {
    pattern: /^\/preconstruction\/([^/]+)$/,
    build: (match) => [
      { label: 'Projects', to: '/projects' },
      { label: 'Preconstruction', to: '/preconstruction' },
      { label: 'Preconstruction Detail', to: `/preconstruction/${match[1]}` },
    ],
  },
  {
    pattern: /^\/estimates\/([^/]+)$/,
    build: (match) => [
      { label: 'Projects', to: '/projects' },
      { label: 'Estimates', to: '/estimates' },
      { label: 'Estimate Detail', to: `/estimates/${match[1]}` },
    ],
  },
  {
    pattern: /^\/clients\/([^/]+)$/,
    build: (match) => [
      { label: 'Clients', to: '/clients' },
      { label: 'Client Detail', to: `/clients/${match[1]}` },
    ],
  },
  {
    pattern: /^\/team\/([^/]+)$/,
    build: (match) => [
      { label: 'Team', to: '/team' },
      { label: 'Member Detail', to: `/team/${match[1]}` },
    ],
  },
  {
    pattern: /^\/vendors\/([^/]+)$/,
    build: (match) => [
      { label: 'Vendors', to: '/vendors' },
      { label: 'Vendor Detail', to: `/vendors/${match[1]}` },
    ],
  },
]

/* ------------------------------------------------------------------ */
/*  Component                                                          */
/* ------------------------------------------------------------------ */

export default function Breadcrumb() {
  const location = useLocation()

  const segments = useMemo(() => {
    // Try static match first
    const staticMatch = ROUTE_MAP[location.pathname]
    if (staticMatch) {
      return staticMatch
    }

    // Try dynamic patterns
    for (const { pattern, build } of DYNAMIC_PATTERNS) {
      const match = location.pathname.match(pattern)
      if (match) {
        return build(match)
      }
    }

    return null
  }, [location.pathname])

  // Don't render on dashboard (it's the root) or if no match found
  if (!segments || segments.length <= 1) {
    return null
  }

  return (
    <nav className="breadcrumb" aria-label="Breadcrumb">
      <ol className="breadcrumb-list">
        {segments.map((segment, index) => {
          const isLast = index === segments.length - 1
          return (
            <li key={segment.to} className="breadcrumb-item">
              {!isLast ? (
                <>
                  <Link className="breadcrumb-link" to={segment.to}>
                    {segment.label}
                  </Link>
                  <span className="breadcrumb-separator" aria-hidden="true">/</span>
                </>
              ) : (
                <span className="breadcrumb-current" aria-current="page">
                  {segment.label}
                </span>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}
