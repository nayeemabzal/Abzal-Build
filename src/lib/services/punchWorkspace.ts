import type {
  BuildCloseoutAggregate,
  BuildDocumentAggregate,
  BuildProjectAggregate,
  BuildPunchAggregate,
  BuildPunchFocus,
  BuildTaskAggregate,
  BuildDailyLogAggregate,
} from '../data/backendTypes'
import type { PunchWorkspaceItem, PunchWorkspaceView } from './contracts'

const TODAY = '2026-03-22'

function getDaysUntil(date: string) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24
  const targetTime = new Date(date).getTime()
  const todayTime = new Date(TODAY).getTime()

  return Math.round((targetTime - todayTime) / millisecondsPerDay)
}

function normalize(value: string) {
  return value.toLowerCase()
}

function getPunchKeywordTerms(punch: BuildPunchAggregate) {
  return Array.from(
    new Set(
      `${punch.title} ${punch.area} ${punch.responsibleTrade}`
        .toLowerCase()
        .split(/[^a-z0-9]+/)
        .filter((value) => value.length >= 4),
    ),
  )
}

export function isPunchClosed(status: string) {
  return normalize(status).includes('closed')
}

export function isPunchScheduled(status: string) {
  return normalize(status).includes('scheduled')
}

export function isPunchNeedsReview(status: string) {
  return normalize(status).includes('needs review')
}

export function isPunchWaitingOnMaterials(status: string) {
  return normalize(status).includes('waiting')
}

export function isPunchOpen(status: string) {
  return !isPunchClosed(status)
}

function isCloseoutProject(project: BuildProjectAggregate, closeoutPackage?: BuildCloseoutAggregate | null) {
  return (
    normalize(project.status).includes('closeout') ||
    normalize(project.currentPhase).includes('closeout') ||
    normalize(project.currentPhase).includes('punch') ||
    project.percentComplete >= 85 ||
    Boolean(
      closeoutPackage &&
        normalize(closeoutPackage.snapshot.punchListComplete).includes('open'),
    ) ||
    Boolean(
      closeoutPackage &&
        normalize(closeoutPackage.snapshot.punchListComplete).includes('review'),
    )
  )
}

function matchesPunchDocument(
  document: BuildDocumentAggregate,
  punch: BuildPunchAggregate,
  project: BuildProjectAggregate,
) {
  if (document.projectId !== punch.projectId) {
    return false
  }

  const documentText = [
    document.name,
    document.category,
    document.sourceLabel,
    ...document.linkedRecords.map((record) => `${record.label} ${record.note}`),
  ]
    .join(' ')
    .toLowerCase()
  const terms = getPunchKeywordTerms(punch)

  return (
    document.sourceType === 'Punch Item' ||
    document.sourceLabel.toLowerCase() === punch.title.toLowerCase() ||
    documentText.includes(punch.title.toLowerCase()) ||
    documentText.includes(punch.area.toLowerCase()) ||
    documentText.includes(punch.responsibleTrade.toLowerCase()) ||
    (document.isPhoto &&
      (documentText.includes('punch') ||
        documentText.includes('walkthrough') ||
        isCloseoutProject(project, null))) ||
    terms.some((term) => documentText.includes(term))
  )
}

function matchesPunchTask(task: BuildTaskAggregate, punch: BuildPunchAggregate) {
  if (task.projectId !== punch.projectId) {
    return false
  }

  const taskText = `${task.title} ${task.phase} ${task.assignee} ${task.dependency ?? ''}`.toLowerCase()
  const terms = getPunchKeywordTerms(punch)

  return (
    task.phase.toLowerCase().includes('punch') ||
    task.phase.toLowerCase().includes('closeout') ||
    taskText.includes('walkthrough') ||
    taskText.includes('touch up') ||
    taskText.includes('touch-up') ||
    terms.some((term) => taskText.includes(term))
  )
}

function matchesPunchLog(log: BuildDailyLogAggregate, punch: BuildPunchAggregate) {
  if (log.projectId !== punch.projectId) {
    return false
  }

  const logText = [
    log.workCompleted,
    log.blockers,
    log.deliveries,
    log.clientConversations,
    log.linkedPhase,
    log.linkedTask,
  ]
    .join(' ')
    .toLowerCase()
  const terms = getPunchKeywordTerms(punch)

  return (
    log.linkedPhase.toLowerCase().includes('punch') ||
    log.linkedPhase.toLowerCase().includes('closeout') ||
    logText.includes('walkthrough') ||
    logText.includes('touch up') ||
    logText.includes('touch-up') ||
    terms.some((term) => logText.includes(term))
  )
}

export function buildPunchWorkspaceItems(
  punchItems: BuildPunchAggregate[],
  projects: BuildProjectAggregate[],
  documents: BuildDocumentAggregate[],
  tasks: BuildTaskAggregate[],
  logs: BuildDailyLogAggregate[],
  closeoutReadiness: BuildCloseoutAggregate[],
): PunchWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const closeoutMap = new Map(
    closeoutReadiness.map((entry) => [entry.projectId, entry]),
  )

  return punchItems
    .map((punch) => {
      const project = projectMap.get(punch.projectId)

      if (!project) {
        return null
      }

      const closeoutPackage = closeoutMap.get(punch.projectId) ?? null
      const linkedDocuments = documents
        .filter((document) => matchesPunchDocument(document, punch, project))
        .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
        .slice(0, 6)
      const linkedTasks = tasks
        .filter((task) => matchesPunchTask(task, punch))
        .sort((left, right) => left.dueDate.localeCompare(right.dueDate))
        .slice(0, 5)
      const linkedLogs = logs
        .filter((log) => matchesPunchLog(log, punch))
        .sort((left, right) => right.date.localeCompare(left.date))
        .slice(0, 4)

      const dueInDays = getDaysUntil(punch.dueDate)
      const overdue = dueInDays < 0 && !isPunchClosed(punch.status)
      const scheduled = isPunchScheduled(punch.status)
      const needsReview = isPunchNeedsReview(punch.status)
      const waitingOnMaterials = isPunchWaitingOnMaterials(punch.status)
      const photoReady =
        Boolean(punch.photo) || linkedDocuments.some((document) => document.isPhoto)
      const verificationReady =
        needsReview ||
        linkedDocuments.length > 0 ||
        linkedLogs.some((log) => log.date >= '2026-03-14')
      const closeoutReady = isCloseoutProject(project, closeoutPackage)

      const attentionTone =
        overdue
          ? ('danger' as const)
          : needsReview
            ? ('warning' as const)
            : waitingOnMaterials
              ? ('warning' as const)
              : scheduled
                ? ('info' as const)
                : closeoutReady
                  ? ('success' as const)
                  : ('neutral' as const)

      return {
        punch,
        clientName: project.clientName,
        currentPhase: project.currentPhase,
        linkedDocuments,
        linkedTasks,
        linkedLogs,
        closeoutPackage,
        dueInDays,
        overdue,
        scheduled,
        needsReview,
        waitingOnMaterials,
        photoReady,
        verificationReady,
        closeoutReady,
        attentionTone,
      }
    })
    .filter(Boolean)
    .sort((left, right) => {
      const leftItem = left as PunchWorkspaceItem
      const rightItem = right as PunchWorkspaceItem
      const leftScore =
        (leftItem.overdue ? 320 : 0) +
        (leftItem.needsReview ? 180 : 0) +
        (leftItem.waitingOnMaterials ? 140 : 0) +
        (leftItem.scheduled ? 120 : 0) +
        (!leftItem.photoReady ? 80 : 0) +
        (leftItem.closeoutReady ? 60 : 0) +
        Math.max(0, 21 - Math.max(leftItem.dueInDays, 0))
      const rightScore =
        (rightItem.overdue ? 320 : 0) +
        (rightItem.needsReview ? 180 : 0) +
        (rightItem.waitingOnMaterials ? 140 : 0) +
        (rightItem.scheduled ? 120 : 0) +
        (!rightItem.photoReady ? 80 : 0) +
        (rightItem.closeoutReady ? 60 : 0) +
        Math.max(0, 21 - Math.max(rightItem.dueInDays, 0))

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return leftItem.punch.dueDate.localeCompare(rightItem.punch.dueDate)
    }) as PunchWorkspaceItem[]
}

export function matchesPunchFocus(item: PunchWorkspaceItem, focus: BuildPunchFocus | undefined) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'open') {
    return isPunchOpen(item.punch.status)
  }

  if (focus === 'scheduled') {
    return item.scheduled
  }

  if (focus === 'needs-review') {
    return item.needsReview
  }

  if (focus === 'overdue') {
    return item.overdue
  }

  if (focus === 'photo-watch') {
    return !item.photoReady
  }

  return item.closeoutReady
}

export function matchesPunchSearch(item: PunchWorkspaceItem, search?: string) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return [
    item.punch.projectName,
    item.clientName,
    item.currentPhase,
    item.punch.title,
    item.punch.area,
    item.punch.responsibleTrade,
    item.punch.status,
    item.punch.priority,
    item.punch.notes,
    item.punch.photo,
    ...item.linkedTasks.map((task) => `${task.title} ${task.phase} ${task.assignee}`),
    ...item.linkedLogs.map((log) => `${log.workCompleted} ${log.linkedPhase}`),
    ...item.linkedDocuments.map((document) => `${document.name} ${document.category}`),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function buildPunchProjectSnapshots(
  items: PunchWorkspaceItem[],
): PunchWorkspaceView['projectSnapshots'] {
  const projectMap = new Map<string, PunchWorkspaceView['projectSnapshots'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.punch.projectId) ?? {
      projectId: item.punch.projectId,
      projectName: item.punch.projectName,
      clientName: item.clientName,
      currentPhase: item.currentPhase,
      openItems: 0,
      overdueItems: 0,
      needsReviewItems: 0,
      photoWatchItems: 0,
    }

    current.openItems += isPunchOpen(item.punch.status) ? 1 : 0
    current.overdueItems += item.overdue ? 1 : 0
    current.needsReviewItems += item.needsReview ? 1 : 0
    current.photoWatchItems += item.photoReady ? 0 : 1
    projectMap.set(item.punch.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore =
      left.overdueItems * 6 + left.needsReviewItems * 4 + left.openItems * 2 + left.photoWatchItems
    const rightScore =
      right.overdueItems * 6 +
      right.needsReviewItems * 4 +
      right.openItems * 2 +
      right.photoWatchItems

    if (leftScore !== rightScore) {
      return rightScore - leftScore
    }

    return left.projectName.localeCompare(right.projectName)
  })
}
