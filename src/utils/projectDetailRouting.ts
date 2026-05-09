export const projectDetailTabs = [
  'Overview',
  'Phases',
  'Tasks',
  'Budget',
  'Estimating',
  'Schedule',
  'Docs',
  'Permits',
  'Change Orders',
  'Punch List',
  'Logs',
  'Chat',
  'Team / Vendors',
  'Selections',
  'Closeout',
] as const

export type ProjectDetailTabKey = (typeof projectDetailTabs)[number]

export interface ProjectWorkbenchContext {
  from?: 'projects'
  queueView?: string
  queueFilter?: string
  queueSort?: string
  queueMoneyMode?: string
  queuePhase?: string
  queueQuery?: string
  queueProject?: string
  queueDrawer?: string
  intent?: string
}

export function isProjectDetailTabKey(
  value: string | null | undefined,
): value is ProjectDetailTabKey {
  return projectDetailTabs.includes(value as ProjectDetailTabKey)
}

/**
 * Canonical URL-hash anchors that ProjectDetail knows how to resolve
 * to a specific module via `getModuleFromHash()` in ProjectDetail.tsx.
 *
 * Callers prefer these over ad-hoc strings so refactors catch typos
 * at compile time. Ported alongside Volt's 2026-04-23 deep-link
 * routing pattern — external links that target a specific sub-section
 * (an inspection, a permit, a correction, a cost watch) now open the
 * correct module directly instead of always landing on Overview.
 */
export const projectDetailAnchors = [
  // overview
  '#control-center',
  '#field-activity',
  '#financial-handoff',
  // financials
  '#financial-summary',
  '#cost-watch',
  // estimator
  '#estimate-baseline',
  // inspections
  '#inspection-timeline',
  '#permit-watch',
  '#correction-items',
  // documents
  '#project-records',
  '#packet-visibility',
  '#output-links',
  // progress
  '#phase-workspace',
  '#execution-watch',
  '#closeout-watch',
] as const

export type ProjectDetailAnchor = (typeof projectDetailAnchors)[number]

export function isProjectDetailAnchor(
  value: string | null | undefined,
): value is ProjectDetailAnchor {
  return projectDetailAnchors.includes(value as ProjectDetailAnchor)
}

export function getProjectDetailPath(
  projectId: string,
  tab: ProjectDetailTabKey = 'Overview',
  workbenchContext?: ProjectWorkbenchContext,
  /**
   * Optional URL hash to append. When the hash matches one of
   * `projectDetailAnchors`, ProjectDetail's `getModuleFromHash()`
   * resolver will switch to the owning module on load — useful for
   * links that target a specific sub-section (e.g. the inspections
   * list on the Inspections module) without needing both `?tab=Permits`
   * and a hash. Leading `#` is optional.
   */
  hash?: string,
) {
  const searchParams = new URLSearchParams()

  if (tab !== 'Overview') {
    searchParams.set('tab', tab)
  }

  if (workbenchContext?.from) {
    searchParams.set('from', workbenchContext.from)
  }

  if (workbenchContext?.queueView) {
    searchParams.set('queueView', workbenchContext.queueView)
  }

  if (workbenchContext?.queueFilter) {
    searchParams.set('queueFilter', workbenchContext.queueFilter)
  }

  if (workbenchContext?.queueSort) {
    searchParams.set('queueSort', workbenchContext.queueSort)
  }

  if (workbenchContext?.queueMoneyMode) {
    searchParams.set('queueMoneyMode', workbenchContext.queueMoneyMode)
  }

  if (workbenchContext?.queuePhase) {
    searchParams.set('queuePhase', workbenchContext.queuePhase)
  }

  if (workbenchContext?.queueQuery) {
    searchParams.set('queueQuery', workbenchContext.queueQuery)
  }

  if (workbenchContext?.queueProject) {
    searchParams.set('queueProject', workbenchContext.queueProject)
  }

  if (workbenchContext?.queueDrawer) {
    searchParams.set('queueDrawer', workbenchContext.queueDrawer)
  }

  if (workbenchContext?.intent) {
    searchParams.set('intent', workbenchContext.intent)
  }

  const normalizedHash = hash
    ? hash.startsWith('#')
      ? hash
      : `#${hash}`
    : ''

  if (!searchParams.toString()) {
    return `/projects/${projectId}${normalizedHash}`
  }

  return `/projects/${projectId}?${searchParams.toString()}${normalizedHash}`
}

export function getProjectScopedModulePath(path: string, projectId?: string) {
  if (!projectId) {
    return path
  }

  const [pathname, existingSearch = ''] = path.split('?')
  const searchParams = new URLSearchParams(existingSearch)
  searchParams.set('project', projectId)

  return `${pathname}?${searchParams.toString()}`
}

export function getEstimateWorkspacePath(options?: {
  projectId?: string
  clientId?: string
  preconstructionId?: string
}) {
  const searchParams = new URLSearchParams()

  if (options?.projectId) {
    searchParams.set('project', options.projectId)
  }

  if (options?.clientId) {
    searchParams.set('client', options.clientId)
  }

  if (options?.preconstructionId) {
    searchParams.set('preconstruction', options.preconstructionId)
  }

  return searchParams.toString() ? `/estimates?${searchParams.toString()}` : '/estimates'
}

export function getEstimateDetailPath(
  estimateId: string,
  options?: {
    projectId?: string
    clientId?: string
    preconstructionId?: string
  },
) {
  const searchParams = new URLSearchParams()

  if (options?.projectId) {
    searchParams.set('project', options.projectId)
  }

  if (options?.clientId) {
    searchParams.set('client', options.clientId)
  }

  if (options?.preconstructionId) {
    searchParams.set('preconstruction', options.preconstructionId)
  }

  return searchParams.toString()
    ? `/estimates/${estimateId}?${searchParams.toString()}`
    : `/estimates/${estimateId}`
}

export function getVendorDetailPath(vendorId: string, projectId?: string) {
  return getProjectScopedModulePath(`/vendors/${vendorId}`, projectId)
}

export function getTeamMemberDetailPath(employeeId: string, projectId?: string) {
  return getProjectScopedModulePath(`/team/${employeeId}`, projectId)
}

export function getPreconstructionDetailPath(recordId: string, clientId?: string) {
  const searchParams = new URLSearchParams()

  if (clientId) {
    searchParams.set('client', clientId)
  }

  return searchParams.toString()
    ? `/preconstruction/${recordId}?${searchParams.toString()}`
    : `/preconstruction/${recordId}`
}

export function getProjectScheduleDeliveryPath(projectId?: string) {
  const searchParams = new URLSearchParams()
  searchParams.set('focus', 'deliveries')

  return getProjectScopedModulePath(`/schedule?${searchParams.toString()}`, projectId)
}

export function getProjectDeliveryWatchPath(projectId?: string) {
  const searchParams = new URLSearchParams()
  searchParams.set('focus', 'delivery-watch')
  searchParams.set('view', 'Delivery Watch')

  return getProjectScopedModulePath(`/purchase-orders?${searchParams.toString()}`, projectId)
}

export function getProjectWorkbenchContext(searchParams: URLSearchParams): ProjectWorkbenchContext | null {
  const from = searchParams.get('from')

  if (from !== 'projects') {
    return null
  }

  return {
    from,
    queueView: searchParams.get('queueView') ?? undefined,
    queueFilter: searchParams.get('queueFilter') ?? undefined,
    queueSort: searchParams.get('queueSort') ?? undefined,
    queueMoneyMode: searchParams.get('queueMoneyMode') ?? undefined,
    queuePhase: searchParams.get('queuePhase') ?? undefined,
    queueQuery: searchParams.get('queueQuery') ?? undefined,
    queueProject: searchParams.get('queueProject') ?? undefined,
    queueDrawer: searchParams.get('queueDrawer') ?? undefined,
    intent: searchParams.get('intent') ?? undefined,
  }
}

export function getProjectsWorkbenchPath(context?: ProjectWorkbenchContext | null) {
  const searchParams = new URLSearchParams()

  if (context?.queueView && context.queueView !== 'Queue') {
    searchParams.set('view', context.queueView)
  }

  if (context?.queueFilter && context.queueFilter !== 'Active') {
    searchParams.set('filter', context.queueFilter)
  }

  if (context?.queueSort && context.queueSort !== 'Attention') {
    searchParams.set('sort', context.queueSort)
  }

  if (context?.queueMoneyMode && context.queueMoneyMode !== 'All Money Modes') {
    searchParams.set('moneyMode', context.queueMoneyMode)
  }

  if (context?.queuePhase && context.queuePhase !== 'All Phases') {
    searchParams.set('phase', context.queuePhase)
  }

  if (context?.queueQuery) {
    searchParams.set('query', context.queueQuery)
  }

  if (context?.queueProject) {
    searchParams.set('project', context.queueProject)
  }

  if (context?.queueDrawer) {
    searchParams.set('drawer', context.queueDrawer)
  }

  return searchParams.toString() ? `/projects?${searchParams.toString()}` : '/projects'
}

export function getProjectsWorkbenchLabel(context?: ProjectWorkbenchContext | null) {
  if (context?.queueQuery) {
    return 'Project Search Results'
  }

  if (!context?.queueFilter || context.queueFilter === 'Active') {
    return 'Active Projects'
  }

  if (context.queueFilter === 'Closeout') {
    return 'Closeout Queue'
  }

  if (context.queueFilter === 'Inspection Pressure') {
    return 'Inspection Watch'
  }

  if (context.queueFilter === 'At Risk') {
    return 'At-Risk Projects'
  }

  if (context.queueFilter === 'Planning') {
    return 'Planning Queue'
  }

  return 'Project Queue'
}

export function getProjectWorkbenchIntentLabel(intent?: string) {
  if (intent === 'queue-row') {
    return 'Queue row drill-through'
  }

  if (intent === 'spotlight') {
    return 'Queue spotlight'
  }

  if (intent === 'next-action') {
    return 'Next-action handoff'
  }

  if (intent === 'archive-readiness') {
    return 'Archive readiness review'
  }

  if (intent === 'operations-lane') {
    return 'Operations handoff'
  }

  if (intent === 'financials-lane') {
    return 'Financial handoff'
  }

  if (intent === 'documents-lane') {
    return 'Document handoff'
  }

  if (intent === 'people-lane') {
    return 'People handoff'
  }

  if (intent === 'workspace-lane') {
    return 'Workspace handoff'
  }

  if (intent === 'board-card') {
    return 'Board view drill-through'
  }

  if (intent === 'timeline-row') {
    return 'Timeline drill-through'
  }

  return 'Projects workbench'
}
