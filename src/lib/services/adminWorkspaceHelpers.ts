import type {
  ActivityWorkspaceView,
  AdminWorkspaceView,
  InvestigationItemView,
} from './contracts'
import type {
  BuildActivityEventRecord,
  BuildCommunicationTemplateDraft,
  BuildCommunicationWorkflowDraft,
  BuildFeatureOverrideDraft,
  BuildRouteAccessDraft,
} from '../data/backendTypes'

export function buildAdminInvestigationQueue(
  featureOverrides: BuildFeatureOverrideDraft[],
  routeAccess: BuildRouteAccessDraft[],
  activityEvents: BuildActivityEventRecord[],
  templates: BuildCommunicationTemplateDraft[],
  workflows: BuildCommunicationWorkflowDraft[],
): InvestigationItemView[] {
  const activityItems: InvestigationItemView[] = activityEvents
    .filter((event) => event.visibility === 'admin')
    .map((event) => ({
      id: `investigation-event-${event.id}`,
      date: event.eventDate,
      title: event.summary,
      detail: event.detail,
      sourceLabel: 'Admin-visible event',
      ownerLabel: event.actorName,
      severity: event.severity,
      status: getInvestigationStatusFromSeverity(event.severity),
      moduleKey: event.moduleKey,
      targetLabel: event.targetLabel,
      relatedRoute: getInvestigationRoute(event.moduleKey),
    }))

  const featureItems: InvestigationItemView[] = featureOverrides
    .filter((entry) => entry.state !== 'workspace-default')
    .map((entry) => ({
      id: `investigation-feature-${entry.id}`,
      date: entry.updatedAt,
      title: entry.label,
      detail: entry.note,
      sourceLabel: 'Feature control',
      ownerLabel: `${entry.audience} scope`,
      severity: entry.state === 'locked' ? 'danger' : 'warning',
      status: entry.state === 'locked' ? 'blocked' : 'watch',
      moduleKey: entry.moduleKey,
      targetLabel: entry.previewWindow ?? entry.moduleKey,
      relatedRoute: getInvestigationRoute(entry.moduleKey),
    }))

  const routeItems: InvestigationItemView[] = routeAccess
    .filter((entry) => entry.state !== 'visible')
    .map((entry) => ({
      id: `investigation-route-${entry.id}`,
      date: entry.updatedAt,
      title: `${entry.label} route posture`,
      detail: entry.note,
      sourceLabel: 'Route access',
      ownerLabel: entry.minimumRole,
      severity: entry.state === 'locked' ? 'danger' : 'warning',
      status: entry.state === 'locked' ? 'blocked' : 'watch',
      moduleKey: entry.moduleKey,
      targetLabel: entry.route,
      relatedRoute: entry.route,
    }))

  const templateItems: InvestigationItemView[] = templates
    .filter((entry) => entry.status !== 'ready')
    .map((entry) => ({
      id: `investigation-template-${entry.id}`,
      date: entry.updatedAt,
      title: entry.title,
      detail: entry.lockedReason ?? entry.note,
      sourceLabel: 'Template governance',
      ownerLabel: entry.audience,
      severity: entry.status === 'locked' ? 'danger' : 'warning',
      status: entry.status === 'locked' ? 'blocked' : 'watch',
      moduleKey: 'communications',
      targetLabel: entry.category,
      relatedRoute: '/communications',
    }))

  const workflowItems: InvestigationItemView[] = workflows
    .filter(
      (entry) =>
        entry.status === 'locked' ||
        entry.status === 'watch' ||
        entry.status === 'pending-approval' ||
        !entry.packetReady,
    )
    .map((entry) => ({
      id: `investigation-workflow-${entry.id}`,
      date: entry.dueDate ?? entry.updatedAt,
      title: entry.title,
      detail: entry.note,
      sourceLabel: 'Outbound workflow',
      ownerLabel: entry.responsibleUserName,
      severity:
        entry.status === 'locked' || (!entry.packetReady && entry.pendingApprovalCount > 0)
          ? 'danger'
          : 'warning',
      status:
        entry.status === 'locked' || (!entry.packetReady && entry.pendingApprovalCount > 0)
          ? 'blocked'
          : 'watch',
      moduleKey: 'communications',
      targetLabel: entry.linkedRecordLabel,
      relatedRoute: '/communications',
    }))

  const statusWeight = { blocked: 3, watch: 2, ready: 1 }

  return [...activityItems, ...featureItems, ...routeItems, ...templateItems, ...workflowItems]
    .sort((left, right) => {
      if (statusWeight[right.status] !== statusWeight[left.status]) {
        return statusWeight[right.status] - statusWeight[left.status]
      }

      return right.date.localeCompare(left.date)
    })
    .slice(0, 12)
}

export function buildActivityWatchQueue(
  events: BuildActivityEventRecord[],
): InvestigationItemView[] {
  const statusWeight = { blocked: 3, watch: 2, ready: 1 }

  return events
    .filter((event) => event.severity === 'warning' || event.severity === 'danger' || event.visibility === 'admin')
    .map((event) => ({
      id: `activity-watch-${event.id}`,
      date: event.eventDate,
      title: event.summary,
      detail: event.detail,
      sourceLabel:
        event.visibility === 'admin' ? 'Admin-visible event' : `${event.moduleKey} signal`,
      ownerLabel: event.actorName,
      severity: event.severity,
      status: getInvestigationStatusFromSeverity(event.severity),
      moduleKey: event.moduleKey,
      targetLabel: event.targetLabel,
      relatedRoute: getInvestigationRoute(event.moduleKey),
    }))
    .sort((left, right) => {
      if (statusWeight[right.status] !== statusWeight[left.status]) {
        return statusWeight[right.status] - statusWeight[left.status]
      }

      return right.date.localeCompare(left.date)
    })
    .slice(0, 8)
}

export function buildAdminControlLanes(
  featureOverrides: BuildFeatureOverrideDraft[],
  routeAccess: BuildRouteAccessDraft[],
): AdminWorkspaceView['controlLanes'] {
  return [
    {
      id: 'feature-overrides',
      title: 'Feature override readiness',
      detail: `${featureOverrides.filter((entry) => entry.state === 'override-ready').length} feature-control previews are ready for owner/admin review.`,
      status:
        featureOverrides.some((entry) => entry.state === 'override-ready')
          ? ('ready' as const)
          : ('watch' as const),
    },
    {
      id: 'route-guards',
      title: 'Route-gating posture',
      detail: `${routeAccess.filter((entry) => entry.state === 'guard-ready').length} routes are structured for future role-based gating.`,
      status:
        routeAccess.some((entry) => entry.state === 'guard-ready')
          ? ('watch' as const)
          : ('locked' as const),
    },
    {
      id: 'owner-only-controls',
      title: 'Owner-only controls',
      detail: `${routeAccess.filter((entry) => entry.minimumRole === 'owner').length} routes or control surfaces are marked owner-only in the draft model.`,
      status: 'watch',
    },
    {
      id: 'live-execution',
      title: 'Live execution posture',
      detail: 'Admin structure now exists locally, but live invite, override, billing, and audit execution remain intentionally blocked.',
      status: 'locked',
    },
  ]
}

export function buildActivityLanes(
  events: BuildActivityEventRecord[],
): ActivityWorkspaceView['lanes'] {
  const laneDefinitions: Array<{
    id: ActivityWorkspaceView['lanes'][number]['id']
    label: string
    detail: string
    matches: (event: BuildActivityEventRecord) => boolean
  }> = [
    {
      id: 'all',
      label: 'All activity',
      detail: 'Everything visible in the local company activity feed.',
      matches: () => true,
    },
    {
      id: 'workspace',
      label: 'Workspace',
      detail: 'Workspace defaults, setup, and company-wide posture changes.',
      matches: (event) => event.category === 'workspace' || event.category === 'projects',
    },
    {
      id: 'access',
      label: 'Access',
      detail: 'Role, invite, and route-access readiness signals.',
      matches: (event) => event.category === 'access',
    },
    {
      id: 'finance',
      label: 'Finance',
      detail: 'Receivable watch and billing-side operating movement.',
      matches: (event) => event.category === 'finance',
    },
    {
      id: 'documents',
      label: 'Documents',
      detail: 'Document hub, permit packet, and record-visibility movement.',
      matches: (event) => event.category === 'documents',
    },
    {
      id: 'admin',
      label: 'Admin readiness',
      detail: 'Feature-control, preview, and admin-side local readiness.',
      matches: (event) => event.moduleKey === 'admin' || event.visibility === 'admin',
    },
  ]

  return laneDefinitions.map((lane) => ({
    id: lane.id,
    label: lane.label,
    detail: lane.detail,
    count: lane.id === 'all' ? events.length : events.filter(lane.matches).length,
  }))
}

export function getInvestigationStatusFromSeverity(
  severity: InvestigationItemView['severity'],
): InvestigationItemView['status'] {
  if (severity === 'danger') return 'blocked'
  if (severity === 'warning') return 'watch'
  return 'ready'
}

export function getInvestigationRoute(moduleKey: InvestigationItemView['moduleKey']) {
  if (moduleKey === 'admin') return '/admin'
  if (moduleKey === 'activity') return '/activity'
  if (moduleKey === 'communications') return '/communications'
  if (moduleKey === 'settings') return '/settings'
  if (moduleKey === 'documents') return '/documents'
  if (moduleKey === 'finance') return '/finance'
  if (moduleKey === 'project-outcomes') return '/project-outcomes'
  if (moduleKey === 'labor') return '/crew-time'
  if (moduleKey === 'field-capture') return '/field-capture'
  if (moduleKey === 'rfis-submittals') return '/rfi-submittals'
  if (moduleKey === 'team') return '/team'
  return '/company-workspace'
}
