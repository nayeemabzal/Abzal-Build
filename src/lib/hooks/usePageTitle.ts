import { useEffect } from 'react'
import { useLocation } from 'react-router-dom'

/**
 * Route-path → human-readable page title map.
 * Dynamic segments (e.g. /projects/:id) fall through to their parent label.
 */
const ROUTE_TITLES: Record<string, string> = {
  '/': 'Dashboard',
  '/projects': 'Projects',
  '/projects/archive': 'Project Archive',
  '/preconstruction': 'Preconstruction',
  '/estimates': 'Estimates',
  '/tasks': 'Tasks',
  '/crew-time': 'Crew Time',
  '/field-capture': 'Field Capture',
  '/rfi-submittals': 'RFI & Submittals',
  '/logs': 'Daily Logs',
  '/permits': 'Permits',
  '/change-orders': 'Change Orders',
  '/punch-list': 'Punch List',
  '/closeout': 'Closeout',
  '/schedule': 'Schedule',
  '/documents': 'Documents',
  '/finance': 'Finance',
  '/invoices': 'Invoices',
  '/expenses': 'Expenses',
  '/purchase-orders': 'Purchase Orders',
  '/project-outcomes': 'Project Outcomes',
  '/communications': 'Communications',
  '/clients': 'Clients',
  '/company-workspace': 'Company Workspace',
  '/team': 'Team',
  '/activity': 'Activity',
  '/audit': 'Audit Log',
  '/learning-center': 'Learning Center',
  '/admin': 'Admin',
  '/vendors': 'Vendors',
  '/settings': 'Settings',
  '/pricing': 'Pricing',
  '/get-started': 'Get Started',
}

function resolveTitle(pathname: string): string {
  // Exact match first
  if (ROUTE_TITLES[pathname]) return ROUTE_TITLES[pathname]

  // Dynamic segments — walk up until a match is found
  // e.g. /projects/abc-123 → /projects → "Projects"
  // e.g. /team/member-1 → /team → "Team"
  const segments = pathname.split('/')
  while (segments.length > 1) {
    segments.pop()
    const parent = segments.join('/') || '/'
    if (ROUTE_TITLES[parent]) return ROUTE_TITLES[parent]
  }

  return 'Abzal Build'
}

/**
 * Sets `document.title` on every route change so screen readers
 * announce page transitions and the browser tab stays descriptive.
 */
export function usePageTitle() {
  const { pathname } = useLocation()

  useEffect(() => {
    const title = resolveTitle(pathname)
    document.title = title === 'Dashboard'
      ? 'Abzal Build'
      : `${title} — Abzal Build`
  }, [pathname])
}
