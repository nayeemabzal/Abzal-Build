import { TODAY, WEEK_START, WEEK_END, isWithinCurrentWindow, getDateDistanceInDays } from './serviceConstants'
import type { DailyLogLinkedRecordView, DailyLogWorkspaceItem, DailyLogWorkspaceView } from './contracts'
import type { BuildDailyLogAggregate, BuildProjectAggregate, BuildTaskAggregate, BuildPermitAggregate, BuildDocumentAggregate } from '../data/backendTypes'

export function isMeaningfulFieldNote(value: string) {
  const normalized = value.trim().toLowerCase()

  if (!normalized) {
    return false
  }

  return ![
    'none',
    'none.',
    'n/a',
    'no deliveries',
    'no deliveries.',
    'no delivery',
    'no delivery.',
    'no blockers',
    'no blockers.',
    'no incidents',
    'no incidents.',
  ].includes(normalized)
}

export function parseCrewCount(crewOnSite: string) {
  const matches = crewOnSite.match(/\d+/g)

  if (!matches?.length) {
    return 0
  }

  return matches.reduce((total, value) => total + Number(value), 0)
}

export function getDailyLogSourceLabel(logDate: string) {
  return `Daily log ${logDate.slice(5, 7)}/${logDate.slice(8, 10)}`
}

export function buildDailyLogLinkedRecords(
  log: BuildDailyLogAggregate,
  project: BuildProjectAggregate,
  tasks: BuildTaskAggregate[],
  permits: BuildPermitAggregate[],
  linkedDocuments: BuildDocumentAggregate[],
): DailyLogLinkedRecordView[] {
  const links: DailyLogLinkedRecordView[] = []

  if (log.linkedPhase) {
    links.push({
      id: `${log.id}-phase`,
      linkedRecordType: 'phase',
      label: log.linkedPhase,
      detail: `Phase context on ${project.name}`,
    })
  }

  const linkedTask = tasks.find((task) => {
    const taskText = `${task.title} ${task.phase}`.toLowerCase()
    const linkedText = `${log.linkedTask} ${log.linkedPhase}`.toLowerCase()

    return (
      task.title.toLowerCase() === log.linkedTask.toLowerCase() ||
      taskText.includes(linkedText) ||
      linkedText.includes(task.title.toLowerCase())
    )
  })

  if (linkedTask) {
    links.push({
      id: linkedTask.id,
      linkedRecordType: 'task',
      label: linkedTask.title,
      detail: `${linkedTask.status} · ${linkedTask.phase} · ${linkedTask.assignee}`,
    })
  }

  if (isMeaningfulFieldNote(log.inspectionActivity)) {
    const projectInspections = permits.flatMap((permit) =>
      permit.inspections.map((inspection) => ({
        permitType: permit.permitType,
        inspection,
      })),
    )

    const inspectionMatch =
      projectInspections.find(({ permitType, inspection }) => {
        const inspectionText =
          `${permitType} ${inspection.inspectionType} ${inspection.result}`.toLowerCase()
        const activityText = log.inspectionActivity.toLowerCase()

        return (
          activityText.includes(inspection.inspectionType.toLowerCase()) ||
          activityText.includes(permitType.toLowerCase()) ||
          getDateDistanceInDays(inspection.scheduledDate, log.date) <= 7
        )
      }) ?? projectInspections[0]

    if (inspectionMatch) {
      links.push({
        id: inspectionMatch.inspection.id,
        linkedRecordType: 'inspection',
        label: inspectionMatch.inspection.inspectionType,
        detail: `${inspectionMatch.permitType} · ${inspectionMatch.inspection.result}`,
      })
    }
  }

  if (linkedDocuments[0]) {
    links.push({
      id: linkedDocuments[0].id,
      linkedRecordType: 'document',
      label: linkedDocuments[0].name,
      detail: `${linkedDocuments[0].category} · ${linkedDocuments[0].sourceLabel}`,
    })
  }

  return links.slice(0, 4)
}

export function buildDailyLogWorkspaceItems(
  logs: BuildDailyLogAggregate[],
  projects: BuildProjectAggregate[],
  tasks: BuildTaskAggregate[],
  permits: BuildPermitAggregate[],
  documents: BuildDocumentAggregate[],
): DailyLogWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const items = logs
    .map((log) => {
      const project = projectMap.get(log.projectId)

      if (!project) {
        return null
      }

      const linkedDocuments = documents.filter(
        (document) =>
          document.projectId === log.projectId &&
          document.sourceType === 'Daily Log' &&
          (document.sourceLabel === getDailyLogSourceLabel(log.date) ||
            document.uploadedOn === log.date ||
            getDateDistanceInDays(document.uploadedOn, log.date) <= 2),
      )
      const projectTasks = tasks.filter((task) => task.projectId === log.projectId)
      const projectPermits = permits.filter((permit) => permit.projectId === log.projectId)
      const blockerActive = isMeaningfulFieldNote(log.blockers)
      const deliveryActive = isMeaningfulFieldNote(log.deliveries)
      const inspectionTouch = isMeaningfulFieldNote(log.inspectionActivity)
      const ownerFollowUp = isMeaningfulFieldNote(log.clientConversations)
      const safetyWatch =
        isMeaningfulFieldNote(log.safetyNote) &&
        !log.safetyNote.toLowerCase().includes('tailgate meeting')
      const photoReady = log.photos > 0 || linkedDocuments.some((document) => document.isPhoto)
      const attentionTone: DailyLogWorkspaceItem['attentionTone'] =
        blockerActive
          ? ('danger' as const)
          : inspectionTouch || ownerFollowUp
            ? ('warning' as const)
            : deliveryActive || photoReady
              ? ('info' as const)
              : ('success' as const)

      return {
        log,
        clientName: project.clientName,
        currentPhase: project.currentPhase,
        crewCount: parseCrewCount(log.crewOnSite),
        blockerActive,
        deliveryActive,
        inspectionTouch,
        ownerFollowUp,
        safetyWatch,
        photoReady,
        attentionTone,
        linkedRecords: buildDailyLogLinkedRecords(
          log,
          project,
          projectTasks,
          projectPermits,
          linkedDocuments,
        ),
        linkedDocuments,
      }
    })
    .filter(Boolean) as DailyLogWorkspaceItem[]

  return items.sort((left, right) => {
    const leftScore =
      (left.blockerActive ? 300 : 0) +
      (left.inspectionTouch ? 180 : 0) +
      (left.ownerFollowUp ? 120 : 0) +
      (left.deliveryActive ? 60 : 0) +
      left.log.photos * 4
    const rightScore =
      (right.blockerActive ? 300 : 0) +
      (right.inspectionTouch ? 180 : 0) +
      (right.ownerFollowUp ? 120 : 0) +
      (right.deliveryActive ? 60 : 0) +
      right.log.photos * 4

    if (leftScore !== rightScore) {
      return rightScore - leftScore
    }

    return right.log.date.localeCompare(left.log.date)
  })
}

export function buildDailyLogProjectSnapshots(
  items: DailyLogWorkspaceItem[],
): DailyLogWorkspaceView['projectSnapshots'] {
  const projectMap = new Map<string, DailyLogWorkspaceView['projectSnapshots'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.log.projectId) ?? {
      projectId: item.log.projectId,
      projectName: item.log.projectName,
      clientName: item.clientName,
      currentPhase: item.currentPhase,
      lastLogDate: item.log.date,
      logsThisWeek: 0,
      blockerDays: 0,
      deliveryDays: 0,
      inspectionDays: 0,
      photoReadyLogs: 0,
    }

    current.lastLogDate =
      item.log.date > current.lastLogDate ? item.log.date : current.lastLogDate
    current.logsThisWeek += isWithinCurrentWindow(item.log.date) ? 1 : 0
    current.blockerDays += item.blockerActive ? 1 : 0
    current.deliveryDays += item.deliveryActive ? 1 : 0
    current.inspectionDays += item.inspectionTouch ? 1 : 0
    current.photoReadyLogs += item.photoReady ? 1 : 0

    projectMap.set(item.log.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore =
      left.blockerDays * 3 + left.inspectionDays * 2 + left.deliveryDays + left.logsThisWeek
    const rightScore =
      right.blockerDays * 3 + right.inspectionDays * 2 + right.deliveryDays + right.logsThisWeek

    if (leftScore !== rightScore) {
      return rightScore - leftScore
    }

    return right.lastLogDate.localeCompare(left.lastLogDate)
  })
}
