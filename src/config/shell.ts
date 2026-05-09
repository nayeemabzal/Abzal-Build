export type ShellRailKey =
  | 'dashboard'
  | 'projects'
  | 'operations'
  | 'financials'
  | 'documents'
  | 'people'
  | 'workspace'
  | 'learning-center'
  | 'settings'
  | 'platform-admin'
  | 'sign-out'

export type ShellRailGroupKey = 'work' | 'operations' | 'support'

export type ShellIconName =
  | 'dashboard'
  | 'projects'
  | 'operations'
  | 'financials'
  | 'people'
  | 'workspace'
  | 'clients'
  | 'finance'
  | 'documents'
  | 'team'
  | 'company'
  | 'audit'
  | 'learning'
  | 'settings'
  | 'admin'
  | 'signout'

export interface ShellSecondaryNavItem {
  to: string
  label: string
  detail: string
  exact?: boolean
}

export interface ShellPageMeta {
  eyebrow: string
  label: string
  detail: string
  group: string
}

interface ShellRailItem {
  key: ShellRailKey
  label: string
  detail: string
  icon: ShellIconName
  group: ShellRailGroupKey
  kind: 'route' | 'action'
  to?: string
}

export interface ShellResolvedRailItem extends ShellRailItem {
  active: boolean
}

interface ShellUtilityItem {
  key: Extract<ShellRailKey, 'learning-center' | 'sign-out'>
  label: string
  detail: string
  icon: ShellIconName
  kind: 'route' | 'action'
  to?: string
}

export interface ShellResolvedUtilityItem extends ShellUtilityItem {
  active: boolean
}

export interface ShellRailGroup {
  key: ShellRailGroupKey
  label: string
  items: ShellResolvedRailItem[]
}

interface ShellContextArea {
  key: ShellRailKey
  label: string
  detail: string
  items: ShellSecondaryNavItem[]
}

const shellRailItems: ShellRailItem[] = [
  {
    key: 'dashboard',
    label: 'Dashboard',
    detail: 'Daily operating view and first-stop summary.',
    icon: 'dashboard',
    group: 'work',
    kind: 'route',
    to: '/',
  },
  {
    key: 'projects',
    label: 'Projects',
    detail: 'Main workbench for queue, health, and project drill-through.',
    icon: 'projects',
    group: 'work',
    kind: 'route',
    to: '/projects',
  },
  {
    key: 'operations',
    label: 'Operations',
    detail: 'Project-linked tasks, logs, schedule, compliance, and closeout lanes.',
    icon: 'operations',
    group: 'operations',
    kind: 'route',
    to: '/tasks',
  },
  {
    key: 'financials',
    label: 'Financials',
    detail: 'Project-linked billing, budgets, costs, purchase orders, and reporting watch.',
    icon: 'financials',
    group: 'operations',
    kind: 'route',
    to: '/finance',
  },
  {
    key: 'documents',
    label: 'Documents',
    detail: 'Project packets, records, and source-document context.',
    icon: 'documents',
    group: 'operations',
    kind: 'route',
    to: '/documents',
  },
  {
    key: 'people',
    label: 'People',
    detail: 'Clients, team, and vendors tied back to project work.',
    icon: 'people',
    group: 'operations',
    kind: 'route',
    to: '/clients',
  },
  {
    key: 'workspace',
    label: 'Workspace',
    detail: 'Company defaults, communications, activity, and rollout posture.',
    icon: 'workspace',
    group: 'operations',
    kind: 'route',
    to: '/company-workspace',
  },
]

const shellUtilityItems: ShellUtilityItem[] = [
  {
    key: 'learning-center',
    label: 'Learning Center',
    detail: 'Guides, rollout help, and workspace education.',
    icon: 'learning',
    kind: 'route',
    to: '/learning-center',
  },
  {
    key: 'sign-out',
    label: 'Sign Out',
    detail: 'Leave the current local preview session.',
    icon: 'signout',
    kind: 'route',
    to: '/login',
  },
]

const shellGroupLabels: Record<ShellRailGroupKey, string> = {
  work: 'Work',
  operations: 'Operations',
  support: 'Support',
}

const shellContextAreas: Record<
  Exclude<ShellRailKey, 'sign-out'>,
  ShellContextArea
> = {
  dashboard: {
    key: 'dashboard',
    label: 'Dashboard',
    detail: 'Daily ops and first-stop summary.',
    items: [
      {
        to: '/',
        label: 'Dashboard Overview',
        detail: 'Live project pressure, inspections, billing watch, and setup signals.',
        exact: true,
      },
    ],
  },
  projects: {
    key: 'projects',
    label: 'Projects',
    detail: 'Queue, live jobs, and project handoff.',
    items: [
      {
        to: '/projects',
        label: 'Project Queue',
        detail: 'Active workbench for health, phase, and next actions.',
        exact: true,
      },
      {
        to: '/projects?filter=Active',
        label: 'Active Projects',
        detail: 'Open the main live-work queue with active project focus already applied.',
        exact: true,
      },
      {
        to: '/projects/archive',
        label: 'Completed / Archive',
        detail: 'Completed and closeout-ready jobs that still need archive follow-through inside Projects.',
      },
      {
        to: '/preconstruction',
        label: 'Preconstruction',
        detail: 'Inquiry, estimate, proposal, and project-conversion workbench.',
      },
      {
        to: '/estimates',
        label: 'Estimator',
        detail: 'Embedded Build estimator for grouped pricing, proposal output, and budget baseline carryover.',
      },
    ],
  },
  operations: {
    key: 'operations',
    label: 'Operations',
    detail: 'Project-linked execution lanes for field work, compliance, and turnover.',
    items: [
      {
        to: '/tasks',
        label: 'Tasks',
        detail: 'Project-linked blockers, assignees, and follow-through.',
        exact: true,
      },
      {
        to: '/crew-time',
        label: 'Crew Time',
        detail: 'Project-linked hours, overtime watch, and labor-cost carryover.',
      },
      {
        to: '/field-capture',
        label: 'Field Capture',
        detail: 'Project-linked offline proof, markup watch, and field-photo packet posture.',
      },
      {
        to: '/rfi-submittals',
        label: 'RFI / Submittals',
        detail: 'Project-linked clarifications, approval packets, and response follow-through.',
      },
      {
        to: '/logs',
        label: 'Daily Logs',
        detail: 'Field memory, site conditions, deliveries, and blockers.',
      },
      {
        to: '/schedule',
        label: 'Schedule',
        detail: 'Milestones, inspections, trades, and date pressure.',
      },
      {
        to: '/permits',
        label: 'Permits',
        detail: 'Compliance, inspections, and corrections by project.',
      },
      {
        to: '/change-orders',
        label: 'Change Orders',
        detail: 'Scope, approvals, and billing shifts by project.',
      },
      {
        to: '/punch-list',
        label: 'Punch List',
        detail: 'Quality issues, return visits, and closeout readiness.',
      },
      {
        to: '/closeout',
        label: 'Closeout',
        detail: 'Turnover packets, signoff, and warranty posture.',
      },
    ],
  },
  financials: {
    key: 'financials',
    label: 'Financials',
    detail: 'Billing, cost watch, and reporting.',
    items: [
      {
        to: '/finance',
        label: 'Finance Overview',
        detail: 'Receivables, costs, invoice flow, and report readiness.',
        exact: true,
      },
      {
        to: '/invoices',
        label: 'Invoice Center',
        detail: 'Invoice-first queue for draft billing, payment follow-through, and collections context.',
      },
      {
        to: '/expenses',
        label: 'Expense Review',
        detail: 'Expense-first queue for receipts, job cost review, and project-linked cost follow-through.',
      },
      {
        to: '/purchase-orders',
        label: 'Purchase Orders',
        detail: 'Committed-cost control, buyout watch, deliveries, and vendor invoice carryover.',
      },
      {
        to: '/project-outcomes',
        label: 'Project Outcomes',
        detail: 'Budget-only and hybrid exit posture, carry watch, and final outcome review.',
      },
    ],
  },
  documents: {
    key: 'documents',
    label: 'Documents',
    detail: 'Project packets, previews, and governance visibility.',
    items: [
      {
        to: '/documents',
        label: 'Document Hub',
        detail: 'Finder, share posture, and project-linked records.',
        exact: true,
      },
    ],
  },
  people: {
    key: 'people',
    label: 'People',
    detail: 'Owners, internal coverage, and outside partners anchored to project work.',
    items: [
      {
        to: '/clients',
        label: 'Clients',
        detail: 'Owners, investors, and linked-project relationship records.',
        exact: true,
      },
      {
        to: '/team',
        label: 'Team',
        detail: 'Internal coverage, access posture, and workload watch.',
      },
      {
        to: '/vendors',
        label: 'Vendors / Subs',
        detail: 'Trades, supplier packets, quotes, and assignment watch.',
      },
    ],
  },
  workspace: {
    key: 'workspace',
    label: 'Workspace',
    detail: 'Company defaults, rollout, and oversight.',
    items: [
      {
        to: '/company-workspace',
        label: 'Company Workspace',
        detail: 'Company posture, defaults, setup progress, and shared-core coverage.',
        exact: true,
      },
      {
        to: '/inbox',
        label: 'Inbox',
        detail: 'Cross-project unread threads, mentions, and pinned conversations.',
      },
      {
        to: '/chat',
        label: 'Chat',
        detail: 'Project-threaded messaging, RFI discussions, billing reviews, and field coordination.',
      },
      {
        to: '/communications',
        label: 'Communications',
        detail: 'Owner updates, approval packets, and billing follow-up workflows.',
      },
      {
        to: '/audit',
        label: 'Audit',
        detail: 'Cross-module movement, warnings, and company watch queues.',
      },
      {
        to: '/activity',
        label: 'Activity',
        detail: 'Company movement, activity lanes, and operational history.',
      },
      {
        to: '/settings',
        label: 'Settings',
        detail: 'Templates, defaults, and company-wide workspace controls.',
      },
      {
        to: '/admin',
        label: 'Platform Admin',
        detail: 'Owner/admin-only route posture and feature readiness.',
      },
    ],
  },
  'learning-center': {
    key: 'learning-center',
    label: 'Learning Center',
    detail: 'Guides, rollout help, and feature-adoption support.',
    items: [
      {
        to: '/learning-center',
        label: 'Learning Center',
        detail: 'Setup playbooks, release notes, and contractor workflow guidance.',
        exact: true,
      },
    ],
  },
  settings: {
    key: 'settings',
    label: 'Settings',
    detail: 'Templates, defaults, and company-wide local controls.',
    items: [
      {
        to: '/settings',
        label: 'Settings',
        detail: 'Template defaults, presets, and workspace control surfaces.',
        exact: true,
      },
    ],
  },
  'platform-admin': {
    key: 'platform-admin',
    label: 'Platform Admin',
    detail: 'Owner/admin-only control posture and route oversight.',
    items: [
      {
        to: '/admin',
        label: 'Platform Admin',
        detail: 'Feature posture, route controls, and owner/admin review.',
        exact: true,
      },
    ],
  },
}

export function getShellActiveRailKey(pathname: string): Exclude<ShellRailKey, 'sign-out'> {
  if (pathname === '/') {
    return 'dashboard'
  }

  if (
    pathname === '/projects' ||
    pathname === '/preconstruction' ||
    pathname.startsWith('/preconstruction/') ||
    pathname === '/estimates' ||
    pathname.startsWith('/estimates/') ||
    pathname.startsWith('/projects/')
  ) {
    return 'projects'
  }

  if (
    pathname === '/tasks' ||
    pathname === '/crew-time' ||
    pathname === '/field-capture' ||
    pathname === '/rfi-submittals' ||
    pathname === '/logs' ||
    pathname === '/schedule' ||
    pathname === '/permits' ||
    pathname === '/change-orders' ||
    pathname === '/punch-list' ||
    pathname === '/closeout'
  ) {
    return 'operations'
  }

  if (
    pathname === '/finance' ||
    pathname === '/invoices' ||
    pathname === '/expenses' ||
    pathname === '/purchase-orders' ||
    pathname === '/project-outcomes'
  ) {
    return 'financials'
  }

  if (pathname === '/documents') {
    return 'documents'
  }

  if (
    pathname === '/clients' ||
    pathname.startsWith('/clients/') ||
    pathname === '/team' ||
    pathname.startsWith('/team/') ||
    pathname === '/vendors' ||
    pathname.startsWith('/vendors/')
  ) {
    return 'people'
  }

  if (
    pathname === '/company-workspace' ||
    pathname === '/inbox' ||
    pathname === '/chat' ||
    pathname === '/communications' ||
    pathname === '/activity' ||
    pathname === '/audit' ||
    pathname === '/pricing' ||
    pathname === '/get-started' ||
    pathname === '/demo' ||
    pathname === '/settings' ||
    pathname === '/admin'
  ) {
    return 'workspace'
  }

  if (pathname === '/learning-center') {
    return 'learning-center'
  }

  if (pathname === '/settings') {
    return 'settings'
  }

  return 'platform-admin'
}

export function getShellRailGroups(
  pathname: string,
  options?: { includePlatformAdmin?: boolean; fieldModeActive?: boolean },
): ShellRailGroup[] {
  const activeKey = getShellActiveRailKey(pathname)
  const fieldModeActive = options?.fieldModeActive ?? false
  const items = fieldModeActive
    ? shellRailItems.filter(
        (item) => item.key !== 'financials' && item.key !== 'workspace',
      )
    : shellRailItems

  return (['work', 'operations', 'support'] as const)
    .map((groupKey) => ({
      key: groupKey,
      label: shellGroupLabels[groupKey],
      items: items
        .filter((item) => item.group === groupKey)
        .map((item) => ({
          ...item,
          active:
            item.kind === 'route'
              ? item.key === activeKey ||
                (item.key === 'platform-admin' && pathname === '/admin')
              : false,
        })),
    }))
    .filter((group) => group.items.length > 0)
}

export function getShellUtilityItems(pathname: string): ShellResolvedUtilityItem[] {
  return shellUtilityItems.map((item) => ({
    ...item,
    active: item.kind === 'route' ? pathname === item.to : false,
  }))
}

export function getShellSecondaryNavigation(
  pathname: string,
  options?: { includePlatformAdmin?: boolean; fieldModeActive?: boolean },
) {
  const activeKey = getShellActiveRailKey(pathname)
  const area = shellContextAreas[activeKey]
  const includePlatformAdmin = options?.includePlatformAdmin ?? true
  const fieldModeActive = options?.fieldModeActive ?? false
  const items = area.items.filter((item) => {
    if (!includePlatformAdmin && item.to === '/admin') {
      return false
    }

    if (!fieldModeActive) {
      return true
    }

    if (activeKey === 'projects' && item.to === '/preconstruction') {
      return false
    }

    if (
      activeKey === 'workspace' &&
      (item.to === '/settings' || item.to === '/admin' || item.to === '/activity' || item.to === '/audit')
    ) {
      return false
    }

    return true
  })

  if (activeKey === 'projects' && pathname.startsWith('/projects/')) {
    if (pathname === '/projects/archive') {
      return {
        area,
        items,
      }
    }

    items.push({
      to: pathname,
      label: 'Current Project',
      detail: 'Return to the active project workspace and keep the current lane in view.',
      exact: true,
    })
  }

  if (activeKey === 'projects' && pathname.startsWith('/preconstruction/')) {
    items.push({
      to: pathname,
      label: 'Current Opportunity',
      detail: 'Return to the active estimate / proposal workspace and linked project-start context.',
      exact: true,
    })
  }

  if (activeKey === 'projects' && pathname.startsWith('/estimates/')) {
    items.push({
      to: pathname,
      label: 'Current Estimate',
      detail: 'Return to the active estimator workspace and versioned pricing context.',
      exact: true,
    })
  }

  if (activeKey === 'people' && pathname.startsWith('/clients/')) {
    items.push({
      to: pathname,
      label: 'Current Client',
      detail: 'Return to the active client workspace and linked project context.',
      exact: true,
    })
  }

  if (activeKey === 'people' && pathname.startsWith('/team/')) {
    items.push({
      to: pathname,
      label: 'Current Team Member',
      detail: 'Return to the active team-member workspace and linked project context.',
      exact: true,
    })
  }

  if (activeKey === 'people' && pathname.startsWith('/vendors/')) {
    items.push({
      to: pathname,
      label: 'Current Vendor',
      detail: 'Return to the active vendor workspace and linked project context.',
      exact: true,
    })
  }

  return {
    area,
    items,
  }
}

export function isShellSecondaryNavItemActive(
  pathname: string,
  search: string,
  item: ShellSecondaryNavItem,
) {
  if (item.to.includes('?')) {
    const [itemPath, itemQuery = ''] = item.to.split('?')

    if (pathname !== itemPath) {
      return false
    }

    const currentParams = new URLSearchParams(search)
    const itemParams = new URLSearchParams(itemQuery)

    return Array.from(itemParams.entries()).every(
      ([key, value]) => currentParams.get(key) === value,
    )
  }

  if (item.to === '/') {
    return pathname === '/'
  }

  if (item.to === '/projects' && pathname === '/projects') {
    const currentParams = new URLSearchParams(search)

    if (currentParams.has('filter')) {
      return false
    }
  }

  if (item.exact) {
    return pathname === item.to
  }

  if (item.to === '/clients') {
    return pathname === '/clients' || pathname.startsWith('/clients/')
  }

  if (item.to === '/team') {
    return pathname === '/team' || pathname.startsWith('/team/')
  }

  if (item.to === '/vendors') {
    return pathname === '/vendors' || pathname.startsWith('/vendors/')
  }

  if (item.to === '/audit') {
    return pathname === '/audit' || pathname === '/activity'
  }

  if (item.to === '/projects') {
    return pathname === '/projects' || pathname.startsWith('/projects/')
  }

  return pathname.startsWith(item.to)
}

export function getShellPageMeta(pathname: string): ShellPageMeta {
  if (pathname === '/pricing') {
    return {
      eyebrow: 'Workspace',
      label: 'Pricing',
      detail: 'Centralized Build plan definitions, self-serve plan changes, and managed custom rollout posture.',
      group: 'Billing',
    }
  }

  if (pathname === '/get-started') {
    return {
      eyebrow: 'Workspace',
      label: 'Get Started',
      detail: 'Self-serve setup path for Starter, Pro, and Enterprise, with managed custom rollout kept separate.',
      group: 'Billing',
    }
  }

  if (pathname === '/demo') {
    return {
      eyebrow: 'Product Demo',
      label: 'Demo Flow',
      detail: 'Interactive guided walkthrough of the full Build project lifecycle — from lead capture to closeout.',
      group: 'Demo',
    }
  }

  if (pathname === '/') {
    return {
      eyebrow: 'Dashboard',
      label: 'Dashboard',
      detail: 'Daily ops, inspections, and next moves.',
      group: 'Overview',
    }
  }

  if (pathname === '/projects') {
    return {
      eyebrow: 'Projects',
      label: 'Projects',
      detail: 'Live queue, project health, and workspace handoff.',
      group: 'Workbench',
    }
  }

  if (pathname === '/projects/archive') {
    return {
      eyebrow: 'Projects',
      label: 'Completed / Archive',
      detail: 'Closeout-ready and completed jobs, final records, and archive posture kept inside the Projects workbench.',
      group: 'Workbench',
    }
  }

  if (pathname === '/preconstruction') {
    return {
      eyebrow: 'Projects',
      label: 'Preconstruction',
      detail: 'Project-start workbench for inquiry, estimating, proposal packets, and estimate-to-project handoff.',
      group: 'Pipeline',
    }
  }

  if (pathname.startsWith('/preconstruction/')) {
    return {
      eyebrow: 'Projects',
      label: 'Estimate / Proposal Workspace',
      detail: 'Opportunity-level workspace for scope, packet readiness, owner approval posture, and project conversion follow-through.',
      group: 'Pipeline',
    }
  }

  if (pathname === '/estimates') {
    return {
      eyebrow: 'Projects',
      label: 'Estimator',
      detail: 'Embedded Build estimator for grouped scope, markup posture, proposal output, and project budget carryover.',
      group: 'Pipeline',
    }
  }

  if (pathname.startsWith('/estimates/')) {
    return {
      eyebrow: 'Projects',
      label: 'Estimate Workspace',
      detail: 'Versioned estimate workspace for grouped scope, internal cost protection, proposal output, and budget baseline follow-through.',
      group: 'Pipeline',
    }
  }

  if (pathname.startsWith('/projects/')) {
    return {
      eyebrow: 'Projects',
      label: 'Project Workspace',
      detail: 'Project snapshot, next move, and lane handoff.',
      group: 'Project',
    }
  }

  if (pathname === '/tasks') {
    return {
      eyebrow: 'Operations',
      label: 'Tasks',
      detail: 'Project-linked task execution for blockers, grouped work, and assignee follow-through.',
      group: 'Execution',
    }
  }

  if (pathname === '/crew-time') {
    return {
      eyebrow: 'Operations',
      label: 'Crew Time',
      detail: 'Project-linked labor hours, overtime watch, and job-cost carryover across active work.',
      group: 'Execution',
    }
  }

  if (pathname === '/field-capture') {
    return {
      eyebrow: 'Operations',
      label: 'Field Capture',
      detail: 'Project-linked offline proof, markup watch, sync posture, and record-routing for field photos and packets.',
      group: 'Field',
    }
  }

  if (pathname === '/rfi-submittals') {
    return {
      eyebrow: 'Operations',
      label: 'RFI / Submittals',
      detail: 'Project-linked clarifications, packet-backed approvals, and response watch across active jobs.',
      group: 'Execution',
    }
  }

  if (pathname === '/logs') {
    return {
      eyebrow: 'Operations',
      label: 'Daily Logs',
      detail: 'Project-linked site journal for weather, crew, blockers, deliveries, and field memory.',
      group: 'Field',
    }
  }

  if (pathname === '/schedule') {
    return {
      eyebrow: 'Operations',
      label: 'Schedule',
      detail: 'Project timing board for milestones, inspections, deliveries, and coordination conflicts.',
      group: 'Coordination',
    }
  }

  if (pathname === '/permits') {
    return {
      eyebrow: 'Operations',
      label: 'Permits & Inspections',
      detail: 'Project-linked compliance queue for permits, inspection windows, corrections, and final approvals.',
      group: 'Compliance',
    }
  }

  if (pathname === '/change-orders') {
    return {
      eyebrow: 'Operations',
      label: 'Change Orders',
      detail: 'Project-linked scope-control queue for approvals, price shifts, and billing follow-through.',
      group: 'Scope',
    }
  }

  if (pathname === '/punch-list') {
    return {
      eyebrow: 'Operations',
      label: 'Punch List',
      detail: 'Project-linked quality queue for walkthrough issues, trade return work, and turnover readiness.',
      group: 'Closeout',
    }
  }

  if (pathname === '/closeout') {
    return {
      eyebrow: 'Operations',
      label: 'Closeout / Warranty',
      detail: 'Project-linked turnover center for packets, signoff, and warranty posture.',
      group: 'Closeout',
    }
  }

  if (pathname === '/clients') {
    return {
      eyebrow: 'People',
      label: 'Clients',
      detail: 'Project-linked owners, investors, and relationship records anchored to active work.',
      group: 'Relationships',
    }
  }

  if (pathname.startsWith('/clients/')) {
    return {
      eyebrow: 'People',
      label: 'Client Workspace',
      detail: 'Relationship control surface with linked projects, approvals, finance, and document context.',
      group: 'Relationships',
    }
  }

  if (pathname === '/finance') {
    return {
      eyebrow: 'Financials',
      label: 'Finance',
      detail: 'Collections, cost watch, and reporting.',
      group: 'Business',
    }
  }

  if (pathname === '/invoices') {
    return {
      eyebrow: 'Financials',
      label: 'Invoice Center',
      detail: 'Invoice-first billing queue for draft release, payment follow-through, collections posture, and project-linked billing context.',
      group: 'Billing',
    }
  }

  if (pathname === '/expenses') {
    return {
      eyebrow: 'Financials',
      label: 'Expense Review',
      detail: 'Expense-first cost queue for receipts, job-cost review, and project-linked cost follow-through.',
      group: 'Job Cost',
    }
  }

  if (pathname === '/purchase-orders') {
    return {
      eyebrow: 'Financials',
      label: 'Committed Cost Control',
      detail: 'Project-linked buyout, purchase-order issue posture, deliveries, vendor invoice carryover, and budget watch.',
      group: 'Procurement',
    }
  }

  if (pathname === '/project-outcomes') {
    return {
      eyebrow: 'Financials',
      label: 'Project Outcomes',
      detail: 'Project-linked exit posture, carry watch, sale readiness, and final outcome review for budget-only and hybrid jobs.',
      group: 'Outcome',
    }
  }

  if (pathname === '/documents') {
    return {
      eyebrow: 'Documents',
      label: 'Documents',
      detail: 'Project records and packets.',
      group: 'Records',
    }
  }

  if (pathname === '/team') {
    return {
      eyebrow: 'People',
      label: 'Team',
      detail: 'Internal crew and office coverage, route readiness, workload watch, and access follow-through.',
      group: 'Coverage',
    }
  }

  if (pathname.startsWith('/team/')) {
    return {
      eyebrow: 'People',
      label: 'Team Member Workspace',
      detail: 'Member-level access posture, workload continuity, activity watch, and linked project coverage.',
      group: 'Coverage',
    }
  }

  if (pathname === '/vendors') {
    return {
      eyebrow: 'People',
      label: 'Vendors / Subs',
      detail: 'Trade partners, supplier records, compliance packets, and project assignment watch.',
      group: 'Partners',
    }
  }

  if (pathname.startsWith('/vendors/')) {
    return {
      eyebrow: 'People',
      label: 'Vendor Workspace',
      detail: 'Partner control surface for assignments, compliance packets, payment watch, and project continuity.',
      group: 'Partners',
    }
  }

  if (pathname === '/company-workspace') {
    return {
      eyebrow: 'Workspace',
      label: 'Company Workspace',
      detail: 'Company posture, defaults, and rollout readiness.',
      group: 'Company',
    }
  }

  if (pathname === '/inbox') {
    return {
      eyebrow: 'Workspace',
      label: 'Inbox',
      detail: 'Cross-project unread threads, mentions, and pinned conversations.',
      group: 'Messaging',
    }
  }

  if (pathname === '/chat') {
    return {
      eyebrow: 'Workspace',
      label: 'Chat',
      detail: 'Project-threaded messaging, RFI discussions, billing reviews, and field coordination.',
      group: 'Messaging',
    }
  }

  if (pathname === '/communications') {
    return {
      eyebrow: 'Workspace',
      label: 'Communications',
      detail: 'Owner updates, approval requests, billing follow-up, and packet-backed workflow watch.',
      group: 'Outbound',
    }
  }

  if (pathname === '/activity' || pathname === '/audit') {
    return {
      eyebrow: 'Workspace',
      label: 'Audit',
      detail: 'Cross-module watch queues, activity posture, and company-wide operational movement.',
      group: 'Oversight',
    }
  }

  if (pathname === '/learning-center') {
    return {
      eyebrow: 'Support',
      label: 'Learning Center',
      detail: 'Setup guides, workflow playbooks, release notes, and rollout support for the contractor workspace.',
      group: 'Help',
    }
  }

  if (pathname === '/settings') {
    return {
      eyebrow: 'Workspace',
      label: 'Settings',
      detail: 'Templates, defaults, and editable controls for the shared contractor workspace.',
      group: 'Controls',
    }
  }

  if (pathname === '/admin') {
    return {
      eyebrow: 'Workspace',
      label: 'Platform Admin',
      detail: 'Feature posture, route controls, and owner/admin readiness inside the local preview.',
      group: 'Admin',
    }
  }

  return {
    eyebrow: 'Workspace',
    label: 'Abzal Build',
    detail: 'Shared-core Build surface.',
    group: 'Workspace',
  }
}

export function getShellContextAction(pathname: string) {
  if (pathname === '/pricing' || pathname === '/get-started' || pathname === '/demo') {
    return { to: '/company-workspace', label: 'Workspace' }
  }

  if (pathname === '/') {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname === '/projects') {
    return { to: '/', label: 'Dashboard' }
  }

  if (pathname === '/preconstruction') {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname.startsWith('/preconstruction/')) {
    return { to: '/preconstruction', label: 'Preconstruction' }
  }

  if (pathname === '/estimates') {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname.startsWith('/estimates/')) {
    return { to: '/estimates', label: 'Estimator' }
  }

  if (pathname === '/purchase-orders') {
    return { to: '/finance', label: 'Finance' }
  }

  if (pathname === '/invoices') {
    return { to: '/finance', label: 'Finance' }
  }

  if (pathname === '/expenses') {
    return { to: '/finance', label: 'Finance' }
  }

  if (pathname === '/project-outcomes') {
    return { to: '/finance', label: 'Finance' }
  }

  if (pathname.startsWith('/projects/')) {
    return { to: '/projects', label: 'Project Queue' }
  }

  if (
    pathname === '/tasks' ||
    pathname === '/crew-time' ||
    pathname === '/field-capture' ||
    pathname === '/rfi-submittals' ||
    pathname === '/logs' ||
    pathname === '/schedule' ||
    pathname === '/permits' ||
    pathname === '/change-orders' ||
    pathname === '/punch-list' ||
    pathname === '/closeout' ||
    pathname === '/finance' ||
    pathname === '/invoices' ||
    pathname === '/expenses' ||
    pathname === '/purchase-orders' ||
    pathname === '/project-outcomes' ||
    pathname === '/documents' ||
    pathname === '/clients' ||
    pathname === '/team' ||
    pathname === '/vendors'
  ) {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname.startsWith('/clients/')) {
    return { to: '/clients', label: 'Clients' }
  }

  if (pathname.startsWith('/team/')) {
    return { to: '/team', label: 'Team' }
  }

  if (pathname.startsWith('/vendors/')) {
    return { to: '/vendors', label: 'Vendors' }
  }

  if (pathname === '/company-workspace' || pathname === '/inbox' || pathname === '/chat' || pathname === '/communications') {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname === '/activity' || pathname === '/audit') {
    return { to: '/company-workspace', label: 'Workspace' }
  }

  if (pathname === '/learning-center') {
    return { to: '/projects', label: 'Projects' }
  }

  if (
    pathname === '/company-workspace' ||
    pathname === '/inbox' ||
    pathname === '/chat' ||
    pathname === '/communications' ||
    pathname === '/activity' ||
    pathname === '/audit' ||
    pathname === '/settings' ||
    pathname === '/admin'
  ) {
    return { to: '/projects', label: 'Projects' }
  }

  return { to: '/projects', label: 'Projects' }
}

export function getShellUtilityAction(pathname: string) {
  if (pathname === '/pricing' || pathname === '/get-started' || pathname === '/demo') {
    return { to: '/company-workspace', label: 'Workspace' }
  }

  if (pathname === '/projects' || pathname.startsWith('/projects/')) {
    return { to: '/preconstruction', label: 'Project Start' }
  }

  if (pathname === '/preconstruction') {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname.startsWith('/preconstruction/')) {
    return { to: '/projects', label: 'Projects' }
  }

  if (pathname === '/estimates' || pathname.startsWith('/estimates/')) {
    return { to: '/preconstruction', label: 'Project Start' }
  }

  if (
    pathname === '/tasks' ||
    pathname === '/crew-time' ||
    pathname === '/field-capture' ||
    pathname === '/rfi-submittals' ||
    pathname === '/logs' ||
    pathname === '/schedule' ||
    pathname === '/permits' ||
    pathname === '/change-orders' ||
    pathname === '/punch-list' ||
    pathname === '/closeout' ||
    pathname === '/finance' ||
    pathname === '/invoices' ||
    pathname === '/expenses' ||
    pathname === '/purchase-orders' ||
    pathname === '/project-outcomes' ||
    pathname === '/documents' ||
    pathname === '/clients' ||
    pathname.startsWith('/clients/') ||
    pathname === '/team' ||
    pathname.startsWith('/team/') ||
    pathname === '/vendors' ||
    pathname.startsWith('/vendors/')
  ) {
    return { to: '/preconstruction', label: 'Project Start' }
  }

  if (pathname === '/settings') {
    return { to: '/company-workspace', label: 'Workspace' }
  }

  if (pathname === '/admin') {
    return { to: '/company-workspace', label: 'Workspace' }
  }

  if (
    pathname === '/company-workspace' ||
    pathname === '/inbox' ||
    pathname === '/chat' ||
    pathname === '/communications' ||
    pathname === '/activity' ||
    pathname === '/audit' ||
    pathname === '/learning-center'
  ) {
    return { to: '/company-workspace', label: 'Workspace' }
  }

  return { to: '/settings', label: 'Settings' }
}
