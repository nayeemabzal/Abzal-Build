import type {
  BuildDailyLogAggregate,
  BuildPermitAggregate,
  BuildProjectAggregate,
  BuildScheduleEventDraft,
  BuildScheduleFocus,
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
} from '../data/backendTypes'
import type {
  ScheduleWorkspaceItem,
  ScheduleWorkspaceView,
} from './contracts'

const TODAY = '2026-03-22'

function normalize(value: string | undefined) {
  return (value ?? '').trim().toLowerCase()
}

function isMeaningfulBlocker(value: string) {
  const text = normalize(value)
  if (!text) {
    return false
  }

  return !text.includes('none') && !text.includes('no blocker')
}

function buildProjectScheduleEvents(projects: BuildProjectAggregate[]): BuildScheduleEventDraft[] {
  return projects.flatMap((project) =>
    project.schedule.map((item) => ({
      id: `schedule-${project.id}-${item.id}`,
      workspaceId: project.workspaceId,
      projectId: project.id,
      projectName: project.name,
      clientId: project.clientId,
      clientName: project.clientName,
      title: item.title,
      eventType: item.type,
      eventDate: item.date,
      window: item.window,
      status: item.status,
      responsible: item.responsible,
      source: 'project-schedule' as const,
      linkedRecordType: 'schedule-item' as const,
      linkedRecordId: item.id,
      linkedRecordLabel: item.title,
      note: item.notes,
      createdAt: item.date,
      updatedAt: item.date,
    })),
  )
}

function buildInspectionEvents(permits: BuildPermitAggregate[]): BuildScheduleEventDraft[] {
  return permits.flatMap((permit) =>
    permit.inspections
      .filter((inspection) => inspection.scheduledDate)
      .map((inspection) => ({
        id: `inspection-${permit.projectId}-${permit.id}-${inspection.id}`,
        workspaceId: permit.workspaceId,
        projectId: permit.projectId,
        projectName: permit.projectName,
        clientId: '',
        clientName: '',
        title: inspection.inspectionType,
        eventType: 'Inspection' as const,
        eventDate: inspection.scheduledDate,
        window: inspection.scheduledDate === inspection.requestedDate ? 'Requested window' : 'Inspection window',
        status: inspection.result,
        responsible: permit.issuedBy,
        source: 'inspection' as const,
        linkedRecordType: 'inspection' as const,
        linkedRecordId: inspection.id,
        linkedRecordLabel: `${permit.permitType} / ${inspection.inspectionType}`,
        note: `${inspection.inspectorNotes} ${inspection.corrections.join(' ')}`.trim(),
        createdAt: inspection.requestedDate,
        updatedAt: inspection.scheduledDate,
      })),
  )
}

function inferAssignmentEventType(assignment: BuildVendorAssignmentDraft) {
  if (assignment.linkedRecordType === 'delivery') {
    return 'Delivery' as const
  }

  return 'Sub Visit' as const
}

function buildVendorScheduleEvents(
  assignments: BuildVendorAssignmentDraft[],
  vendors: BuildVendorAggregate[],
  projects: BuildProjectAggregate[],
): BuildScheduleEventDraft[] {
  const vendorMap = new Map(vendors.map((vendor) => [vendor.id, vendor]))
  const projectMap = new Map(projects.map((project) => [project.id, project]))

  return assignments.map((assignment) => {
    const project = projectMap.get(assignment.projectId)
    const vendor = vendorMap.get(assignment.vendorId)

    return {
      id: `vendor-assignment-${assignment.id}`,
      workspaceId: assignment.workspaceId,
      projectId: assignment.projectId,
      projectName: assignment.projectName,
      clientId: project?.clientId ?? '',
      clientName: project?.clientName ?? '',
      title: assignment.vendorName,
      eventType: inferAssignmentEventType(assignment),
      eventDate: assignment.scheduledDate,
      window: assignment.window,
      status: assignment.status,
      responsible: assignment.coordinationOwner,
      source: 'vendor-assignment' as const,
      linkedRecordType: 'vendor-assignment' as const,
      linkedRecordId: assignment.id,
      linkedRecordLabel: `${assignment.vendorName} / ${assignment.linkedRecordLabel}`,
      note: `${assignment.nextAction}. ${assignment.note}${vendor ? ` ${vendor.lastActivityDetail}` : ''}`.trim(),
      createdAt: assignment.createdAt,
      updatedAt: assignment.updatedAt,
    }
  })
}

function dedupeEvents(events: BuildScheduleEventDraft[]) {
  const seen = new Map<string, BuildScheduleEventDraft>()

  events.forEach((event) => {
    const key = [
      event.projectId,
      event.eventType,
      event.eventDate,
      normalize(event.title),
      normalize(event.responsible),
    ].join('|')

    const existing = seen.get(key)

    if (!existing) {
      seen.set(key, event)
      return
    }

    const rank = (source: BuildScheduleEventDraft['source']) =>
      source === 'inspection' ? 3 : source === 'vendor-assignment' ? 2 : 1

    if (rank(event.source) >= rank(existing.source)) {
      seen.set(key, event)
    }
  })

  return Array.from(seen.values())
}

function isResolvedStatus(status: string) {
  const value = normalize(status)
  return (
    value.includes('complete') ||
    value.includes('confirmed') ||
    value.includes('cleared') ||
    value.includes('passed') ||
    value.includes('approved')
  )
}

function buildScheduleWorkspaceItems(
  events: BuildScheduleEventDraft[],
  projects: BuildProjectAggregate[],
  permits: BuildPermitAggregate[],
  assignments: BuildVendorAssignmentDraft[],
  vendors: BuildVendorAggregate[],
  dailyLogs: BuildDailyLogAggregate[],
): ScheduleWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const permitMap = new Map(
    permits.flatMap((permit) =>
      [permit, ...permit.inspections.map((inspection) => ({ ...permit, inspectionId: inspection.id }))].map((entry) => [
        'inspectionId' in entry ? entry.inspectionId : entry.id,
        permit,
      ]),
    ),
  )
  const assignmentMap = new Map(assignments.map((assignment) => [assignment.id, assignment]))
  const vendorMap = new Map(vendors.map((vendor) => [vendor.id, vendor]))
  const sameDayCount = new Map<string, number>()

  events.forEach((event) => {
    const key = `${event.projectId}|${event.eventDate}`
    sameDayCount.set(key, (sameDayCount.get(key) ?? 0) + 1)
  })

  return events
    .map((event) => {
      const project = projectMap.get(event.projectId)

      if (!project) {
        return null
      }

      const linkedPermits =
        event.source === 'inspection'
          ? [permitMap.get(event.linkedRecordId)].filter(Boolean) as BuildPermitAggregate[]
          : permits.filter((permit) => permit.projectId === event.projectId)
      const linkedAssignments =
        event.source === 'vendor-assignment'
          ? [assignmentMap.get(event.linkedRecordId)].filter(Boolean) as BuildVendorAssignmentDraft[]
          : assignments.filter(
              (assignment) =>
                assignment.projectId === event.projectId &&
                assignment.scheduledDate === event.eventDate,
            )
      const linkedVendors = linkedAssignments
        .map((assignment) => vendorMap.get(assignment.vendorId))
        .filter((vendor): vendor is BuildVendorAggregate => Boolean(vendor))
      const blockerNotes = dailyLogs
        .filter(
          (log) =>
            log.projectId === event.projectId &&
            log.date <= event.eventDate &&
            log.date >= '2026-03-15' &&
            isMeaningfulBlocker(log.blockers),
        )
        .map((log) => `${log.date} · ${log.blockers}`)

      const overdue = event.eventDate < TODAY && !isResolvedStatus(event.status)
      const delayed =
        normalize(event.status).includes('delayed') ||
        normalize(event.status).includes('hold')
      const needsConfirmation =
        normalize(event.status).includes('requested') ||
        normalize(event.status).includes('planned') ||
        normalize(event.status).includes('needs-confirmation')
      const inspectionWatch =
        event.eventType === 'Inspection' &&
        (needsConfirmation ||
          linkedPermits.some((permit) =>
            permit.inspections.some(
              (inspection) =>
                inspection.id === event.linkedRecordId &&
                inspection.corrections.length > 0,
            ),
          ))
      const deliveryWatch =
        event.eventType === 'Delivery' &&
        (delayed ||
          needsConfirmation ||
          linkedVendors.some(
            (vendor) =>
              vendor.paymentWatchStatus !== 'clear' || vendor.complianceStatus !== 'current',
          ))
      const overloadedSameDayEvents = sameDayCount.get(`${event.projectId}|${event.eventDate}`) ?? 1
      const conflictWatch =
        overdue ||
        delayed ||
        needsConfirmation ||
        inspectionWatch ||
        deliveryWatch ||
        blockerNotes.length > 0 ||
        overloadedSameDayEvents > 2

      return {
        event: {
          ...event,
          clientId: event.clientId || project.clientId,
          clientName: event.clientName || project.clientName,
        },
        currentPhase: project.currentPhase,
        projectStatus: project.status,
        linkedPermits,
        linkedAssignments,
        linkedVendors,
        blockerNotes,
        overloadedSameDayEvents,
        overdue,
        delayed,
        needsConfirmation,
        inspectionWatch,
        deliveryWatch,
        conflictWatch,
        attentionTone:
          overdue || delayed
            ? 'danger'
            : conflictWatch || inspectionWatch || deliveryWatch
              ? 'warning'
              : event.eventType === 'Inspection'
                ? 'info'
                : 'neutral',
      }
    })
    .filter((item): item is ScheduleWorkspaceItem => Boolean(item))
    .sort((left, right) => {
      const leftScore =
        (left.overdue ? 300 : 0) +
        (left.delayed ? 220 : 0) +
        (left.conflictWatch ? 100 : 0) +
        (left.event.eventType === 'Inspection' ? 40 : 0)
      const rightScore =
        (right.overdue ? 300 : 0) +
        (right.delayed ? 220 : 0) +
        (right.conflictWatch ? 100 : 0) +
        (right.event.eventType === 'Inspection' ? 40 : 0)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return left.event.eventDate.localeCompare(right.event.eventDate)
    })
}

export function matchesScheduleFocus(
  item: ScheduleWorkspaceItem,
  focus: BuildScheduleFocus | undefined,
) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'inspections') return item.event.eventType === 'Inspection'
  if (focus === 'deliveries') return item.event.eventType === 'Delivery'
  if (focus === 'milestones') return item.event.eventType === 'Milestone'
  if (focus === 'subs') return item.event.eventType === 'Sub Visit'
  if (focus === 'deadlines') return item.event.eventType === 'Deadline'
  if (focus === 'conflicts') return item.conflictWatch
  return item.overdue
}

export function matchesScheduleSearch(
  item: ScheduleWorkspaceItem,
  search: string | undefined,
) {
  const term = normalize(search)

  if (!term) {
    return true
  }

  return normalize(
    [
      item.event.title,
      item.event.projectName,
      item.event.clientName,
      item.event.status,
      item.event.responsible,
      item.event.note,
      item.currentPhase,
      item.linkedPermits.map((permit) => `${permit.permitType} ${permit.status} ${permit.issuedBy}`).join(' '),
      item.linkedAssignments.map((assignment) => `${assignment.vendorName} ${assignment.linkedRecordLabel} ${assignment.nextAction}`).join(' '),
      item.linkedVendors.map((vendor) => `${vendor.company} ${vendor.trade} ${vendor.lastActivityDetail}`).join(' '),
      item.blockerNotes.join(' '),
    ].join(' '),
  ).includes(term)
}

export function createScheduleWorkspace(
  projects: BuildProjectAggregate[],
  permits: BuildPermitAggregate[],
  assignments: BuildVendorAssignmentDraft[],
  vendors: BuildVendorAggregate[],
  dailyLogs: BuildDailyLogAggregate[],
) {
  const events = dedupeEvents([
    ...buildProjectScheduleEvents(projects),
    ...buildInspectionEvents(permits),
    ...buildVendorScheduleEvents(assignments, vendors, projects),
  ])

  return buildScheduleWorkspaceItems(
    events,
    projects,
    permits,
    assignments,
    vendors,
    dailyLogs,
  )
}

export function buildScheduleFocusSummary(
  items: ScheduleWorkspaceItem[],
): ScheduleWorkspaceView['focusSummary'] {
  const definitions: Array<{
    id: BuildScheduleFocus
    label: string
    detail: string
  }> = [
    { id: 'all', label: 'All events', detail: 'Everything currently visible in the coordination board.' },
    { id: 'inspections', label: 'Inspections', detail: 'Permit and final approval windows that still drive field readiness.' },
    { id: 'deliveries', label: 'Deliveries', detail: 'Material and supplier timing that can move the build sequence.' },
    { id: 'milestones', label: 'Milestones', detail: 'Project checkpoints and major handoff moments.' },
    { id: 'subs', label: 'Sub visits', detail: 'Trade-partner and field crew visits that need coordination.' },
    { id: 'deadlines', label: 'Deadlines', detail: 'Owner decisions and internal timing holds that still matter operationally.' },
    { id: 'conflicts', label: 'Conflicts', detail: 'Rows currently carrying blocker, delay, inspection, or coordination pressure.' },
    { id: 'overdue', label: 'Overdue', detail: 'Events whose target date has already passed without clean resolution.' },
  ]

  return definitions.map((definition) => ({
    ...definition,
    count: items.filter((item) => matchesScheduleFocus(item, definition.id)).length,
  }))
}

export function buildScheduleProjectSnapshots(
  items: ScheduleWorkspaceItem[],
): ScheduleWorkspaceView['projectSnapshots'] {
  const projectMap = new Map<
    string,
    {
      projectId: string
      projectName: string
      clientName: string
      currentPhase: string
      nextEventDate: string
      nextEventLabel: string
      conflictEvents: number
      overdueEvents: number
    }
  >()

  items.forEach((item) => {
    const existing = projectMap.get(item.event.projectId)

    if (!existing) {
      projectMap.set(item.event.projectId, {
        projectId: item.event.projectId,
        projectName: item.event.projectName,
        clientName: item.event.clientName,
        currentPhase: item.currentPhase,
        nextEventDate: item.event.eventDate,
        nextEventLabel: item.event.title,
        conflictEvents: item.conflictWatch ? 1 : 0,
        overdueEvents: item.overdue ? 1 : 0,
      })
      return
    }

    if (item.event.eventDate < existing.nextEventDate) {
      existing.nextEventDate = item.event.eventDate
      existing.nextEventLabel = item.event.title
    }

    existing.conflictEvents += item.conflictWatch ? 1 : 0
    existing.overdueEvents += item.overdue ? 1 : 0
  })

  return Array.from(projectMap.values()).sort((left, right) => {
    if (left.conflictEvents !== right.conflictEvents) {
      return right.conflictEvents - left.conflictEvents
    }

    return left.nextEventDate.localeCompare(right.nextEventDate)
  })
}
