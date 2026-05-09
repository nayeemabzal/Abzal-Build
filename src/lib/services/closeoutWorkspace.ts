import type {
  BuildCloseoutAggregate,
  BuildCloseoutFocus,
  BuildDocumentAggregate,
  BuildInvoiceRecord,
  BuildPermitAggregate,
  BuildProjectAggregate,
  BuildPunchAggregate,
} from '../data/backendTypes'
import type {
  CloseoutChecklistEntry,
  CloseoutWorkspaceView,
  CloseoutWarrantyIssueView,
  CloseoutWorkspaceItem,
} from './contracts'

const TODAY = '2026-03-22'

function normalize(value: string | undefined) {
  return (value ?? '').trim().toLowerCase()
}

function daysUntil(date?: string) {
  if (!date) {
    return 999
  }

  const start = new Date(`${TODAY}T00:00:00Z`).getTime()
  const end = new Date(`${date}T00:00:00Z`).getTime()
  return Math.round((end - start) / 86_400_000)
}

function hasReadyLanguage(value: string) {
  const text = normalize(value)
  return (
    text.includes('ready') ||
    text.includes('uploaded') ||
    text.includes('collected') ||
    text.includes('registered') ||
    text.includes('signed') ||
    text.includes('complete')
  )
}

function hasWatchLanguage(value: string) {
  const text = normalize(value)
  return (
    text.includes('draft') ||
    text.includes('scheduled') ||
    text.includes('booked') ||
    text.includes('review') ||
    text.includes('prepared') ||
    text.includes('will')
  )
}

function hasBlockedLanguage(value: string) {
  const text = normalize(value)
  return (
    text.includes('pending') ||
    text.includes('awaiting') ||
    text.includes('open') ||
    text.includes('remain') ||
    text.includes('needs')
  )
}

function getChecklistStatus(value: string): CloseoutChecklistEntry['status'] {
  if (hasBlockedLanguage(value)) {
    return 'blocked'
  }

  if (hasWatchLanguage(value)) {
    return 'watch'
  }

  if (hasReadyLanguage(value)) {
    return 'ready'
  }

  return 'watch'
}

function isOpenPunch(item: BuildPunchAggregate) {
  return normalize(item.status) !== 'closed'
}

function isOpenWarrantyIssue(issue: BuildCloseoutAggregate['warrantyIssues'][number]) {
  return issue.status !== 'resolved'
}

function isFinalInspectionPermit(permit: BuildPermitAggregate) {
  return (
    normalize(permit.permitType).includes('final') ||
    normalize(permit.status).includes('final') ||
    permit.inspections.some(
      (inspection) => normalize(inspection.inspectionType).includes('final'),
    )
  )
}

function buildChecklist(args: {
  closeout: BuildCloseoutAggregate
  linkedInvoices: BuildInvoiceRecord[]
  linkedPermits: BuildPermitAggregate[]
  linkedPunchItems: BuildPunchAggregate[]
  linkedDocuments: BuildDocumentAggregate[]
}): CloseoutChecklistEntry[] {
  const { closeout, linkedInvoices, linkedPermits, linkedPunchItems, linkedDocuments } = args
  const closeoutDocs = linkedDocuments.filter(
    (document) =>
      document.bucketKey === 'closeout-files' ||
      normalize(document.category).includes('warranty') ||
      normalize(document.category).includes('closeout'),
  )
  const finalInvoiceReady =
    linkedInvoices.some((invoice) => invoice.status !== 'draft') ||
    getChecklistStatus(closeout.snapshot.finalInvoice) === 'ready'
  const finalPermitPending = linkedPermits.some((permit) => {
    if (!isFinalInspectionPermit(permit)) {
      return false
    }

    return permit.inspections.some((inspection) => {
      const result = normalize(inspection.result)
      return result.includes('scheduled') || result.includes('failed') || inspection.corrections.length > 0
    })
  })
  const openPunchCount = linkedPunchItems.filter(isOpenPunch).length

  return [
    {
      id: 'final-invoice',
      label: 'Final invoice',
      detail: closeout.snapshot.finalInvoice,
      status: finalInvoiceReady ? 'ready' : getChecklistStatus(closeout.snapshot.finalInvoice),
    },
    {
      id: 'final-photos',
      label: 'Final photos',
      detail: closeout.snapshot.finalPhotos,
      status: getChecklistStatus(closeout.snapshot.finalPhotos),
    },
    {
      id: 'signed-completion',
      label: 'Signed completion',
      detail: closeout.snapshot.signedCompletion,
      status: getChecklistStatus(closeout.snapshot.signedCompletion),
    },
    {
      id: 'warranty-docs',
      label: 'Warranty docs and manuals',
      detail: `${closeout.snapshot.warrantyDocs} · ${closeout.snapshot.manuals}`,
      status:
        closeoutDocs.length > 0
          ? getChecklistStatus(`${closeout.snapshot.warrantyDocs} ${closeout.snapshot.manuals}`)
          : 'watch',
    },
    {
      id: 'inspection-approvals',
      label: 'Inspection approvals',
      detail: closeout.snapshot.inspectionApprovals,
      status: finalPermitPending ? 'blocked' : getChecklistStatus(closeout.snapshot.inspectionApprovals),
    },
    {
      id: 'lien-waivers',
      label: 'Lien waivers',
      detail: closeout.snapshot.lienWaivers,
      status: getChecklistStatus(closeout.snapshot.lienWaivers),
    },
    {
      id: 'punch-complete',
      label: 'Punch completion',
      detail:
        openPunchCount > 0
          ? `${openPunchCount} open punch item${openPunchCount === 1 ? '' : 's'} still visible`
          : closeout.snapshot.punchListComplete,
      status:
        openPunchCount > 0
          ? 'blocked'
          : getChecklistStatus(closeout.snapshot.punchListComplete),
    },
  ]
}

function buildWarrantyIssueViews(
  closeout: BuildCloseoutAggregate,
  linkedDocuments: BuildDocumentAggregate[],
): CloseoutWarrantyIssueView[] {
  return closeout.warrantyIssues
    .map((issue) => {
      const issueDocuments = linkedDocuments.filter(
        (document) =>
          document.id === issue.linkedDocumentId ||
          normalize(document.name).includes(normalize(issue.itemCovered)) ||
          normalize(document.category).includes('warranty') ||
          document.bucketKey === 'closeout-files',
      )
      const dueInDays = daysUntil(issue.targetResolutionDate)
      const overdue = issue.status !== 'resolved' && dueInDays < 0

      return {
        issue,
        linkedDocuments: issueDocuments,
        dueInDays,
        overdue,
        attentionTone:
          issue.status === 'resolved'
            ? ('success' as const)
            : issue.severity === 'high' || overdue
              ? ('danger' as const)
              : issue.status === 'scheduled' || issue.status === 'monitoring'
                ? ('warning' as const)
                : ('info' as const),
      }
    })
    .sort((left, right) => {
      const leftScore =
        (left.overdue ? 200 : 0) +
        (left.issue.severity === 'high' ? 120 : left.issue.severity === 'medium' ? 60 : 0)
      const rightScore =
        (right.overdue ? 200 : 0) +
        (right.issue.severity === 'high' ? 120 : right.issue.severity === 'medium' ? 60 : 0)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return right.issue.reportedDate.localeCompare(left.issue.reportedDate)
    })
}

export function buildCloseoutWorkspaceItems(
  closeoutItems: BuildCloseoutAggregate[],
  projects: BuildProjectAggregate[],
  documents: BuildDocumentAggregate[],
  invoices: BuildInvoiceRecord[],
  permits: BuildPermitAggregate[],
  punchItems: BuildPunchAggregate[],
): CloseoutWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))

  return closeoutItems
    .map((closeout) => {
      const project = projectMap.get(closeout.projectId)

      if (!project) {
        return null
      }

      const linkedDocuments = documents.filter(
        (document) =>
          document.projectId === closeout.projectId &&
          (document.bucketKey === 'closeout-files' ||
            document.sourceType === 'Closeout' ||
            normalize(document.category).includes('warranty') ||
            normalize(document.category).includes('closeout')),
      )
      const linkedInvoices = invoices.filter(
        (invoice) =>
          invoice.projectId === closeout.projectId &&
          (invoice.source === 'closeout' || normalize(invoice.title).includes('final')),
      )
      const linkedPermits = permits.filter((permit) => permit.projectId === closeout.projectId)
      const linkedPunchItems = punchItems.filter((item) => item.projectId === closeout.projectId)
      const checklist = buildChecklist({
        closeout,
        linkedInvoices,
        linkedPermits,
        linkedPunchItems,
        linkedDocuments,
      })
      const warrantyIssueViews = buildWarrantyIssueViews(closeout, linkedDocuments)
      const signoffPending = checklist.some(
        (entry) => entry.id === 'signed-completion' && entry.status !== 'ready',
      )
      const finalInvoiceReady = checklist.some(
        (entry) => entry.id === 'final-invoice' && entry.status === 'ready',
      )
      const inspectionPending = checklist.some(
        (entry) => entry.id === 'inspection-approvals' && entry.status !== 'ready',
      )
      const punchOpen = linkedPunchItems.some(isOpenPunch)
      const packetReady = checklist.every((entry) => entry.status !== 'blocked')
      const ownerShareReady =
        packetReady &&
        !signoffPending &&
        linkedDocuments.some((document) => document.bucketKey === 'closeout-files')
      const openWarrantyIssues = warrantyIssueViews.filter((entry) => isOpenWarrantyIssue(entry.issue)).length
      const activeWarrantyItems = closeout.snapshot.warrantyItems.length

      return {
        closeout,
        currentPhase: project.currentPhase,
        projectStatus: project.status,
        percentComplete: project.percentComplete,
        ownerType: project.ownerType,
        linkedDocuments,
        linkedInvoices,
        linkedPermits,
        linkedPunchItems,
        checklist,
        warrantyIssueViews,
        finalInvoiceReady,
        signoffPending,
        inspectionPending,
        punchOpen,
        packetReady,
        ownerShareReady,
        activeWarrantyItems,
        openWarrantyIssues,
        attentionTone:
          signoffPending || inspectionPending
            ? 'danger'
            : punchOpen || openWarrantyIssues > 0 || !packetReady
              ? 'warning'
              : ownerShareReady
                ? 'success'
                : 'info',
      }
    })
    .filter((item): item is CloseoutWorkspaceItem => Boolean(item))
    .sort((left, right) => {
      const leftScore =
        (left.signoffPending ? 220 : 0) +
        (left.inspectionPending ? 180 : 0) +
        (left.punchOpen ? 120 : 0) +
        left.openWarrantyIssues * 60 +
        (left.packetReady ? 0 : 40)
      const rightScore =
        (right.signoffPending ? 220 : 0) +
        (right.inspectionPending ? 180 : 0) +
        (right.punchOpen ? 120 : 0) +
        right.openWarrantyIssues * 60 +
        (right.packetReady ? 0 : 40)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return right.percentComplete - left.percentComplete
    })
}

export function matchesCloseoutFocus(
  item: CloseoutWorkspaceItem,
  focus: BuildCloseoutFocus | undefined,
) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'turnover-ready') {
    return item.packetReady && !item.signoffPending && !item.inspectionPending && !item.punchOpen
  }

  if (focus === 'signoff-pending') {
    return item.signoffPending
  }

  if (focus === 'invoice-watch') {
    return !item.finalInvoiceReady
  }

  if (focus === 'inspection-watch') {
    return item.inspectionPending
  }

  if (focus === 'punch-watch') {
    return item.punchOpen
  }

  if (focus === 'warranty-watch') {
    return item.activeWarrantyItems > 0 || item.openWarrantyIssues > 0
  }

  return item.ownerShareReady
}

export function matchesCloseoutSearch(item: CloseoutWorkspaceItem, search: string | undefined) {
  const term = normalize(search)

  if (!term) {
    return true
  }

  return normalize(
    [
      item.closeout.projectName,
      item.closeout.clientName,
      item.currentPhase,
      item.projectStatus,
      item.closeout.snapshot.finalInvoice,
      item.closeout.snapshot.finalPhotos,
      item.closeout.snapshot.signedCompletion,
      item.closeout.snapshot.warrantyDocs,
      item.closeout.snapshot.manuals,
      item.closeout.snapshot.productRegistrations,
      item.closeout.snapshot.inspectionApprovals,
      item.closeout.snapshot.lienWaivers,
      item.closeout.snapshot.punchListComplete,
      ...item.closeout.snapshot.warrantyItems.map(
        (entry) => `${entry.itemCovered} ${entry.vendor} ${entry.notes}`,
      ),
      ...item.warrantyIssueViews.map(
        (entry) => `${entry.issue.itemCovered} ${entry.issue.note} ${entry.issue.owner} ${entry.issue.source}`,
      ),
      ...item.linkedDocuments.map((document) => `${document.name} ${document.category} ${document.sourceLabel}`),
      ...item.linkedInvoices.map((invoice) => `${invoice.invoiceNumber} ${invoice.title} ${invoice.note}`),
      ...item.linkedPermits.map((permit) => `${permit.permitType} ${permit.status} ${permit.issuedBy}`),
      ...item.linkedPunchItems.map((punch) => `${punch.title} ${punch.area} ${punch.notes}`),
      ...item.checklist.map((entry) => `${entry.label} ${entry.detail} ${entry.status}`),
    ].join(' '),
  ).includes(term)
}

export function buildCloseoutProjectSnapshots(
  items: CloseoutWorkspaceItem[],
): CloseoutWorkspaceView['projectSnapshots'] {
  return items.map((item) => ({
    projectId: item.closeout.projectId,
    projectName: item.closeout.projectName,
    clientName: item.closeout.clientName,
    currentPhase: item.currentPhase,
    packetReady: item.packetReady,
    ownerShareReady: item.ownerShareReady,
    openPunchItems: item.linkedPunchItems.filter(isOpenPunch).length,
    openWarrantyIssues: item.openWarrantyIssues,
    signoffPending: item.signoffPending,
  }))
}

export function buildCloseoutFocusSummary(
  items: CloseoutWorkspaceItem[],
): CloseoutWorkspaceView['focusSummary'] {
  const focusDefinitions: Array<{
    id: BuildCloseoutFocus
    label: string
    detail: string
  }> = [
    {
      id: 'all',
      label: 'All closeout',
      detail: 'Every visible turnover and warranty record in the current result set.',
    },
    {
      id: 'turnover-ready',
      label: 'Turnover ready',
      detail: 'Packets ready for signoff, photo handoff, and owner-share planning.',
    },
    {
      id: 'signoff-pending',
      label: 'Signoff pending',
      detail: 'Jobs still waiting on signed completion or explicit owner handoff posture.',
    },
    {
      id: 'invoice-watch',
      label: 'Invoice watch',
      detail: 'Jobs where final billing posture still needs clearer closeout execution.',
    },
    {
      id: 'inspection-watch',
      label: 'Inspection watch',
      detail: 'Jobs still waiting on final approvals or lingering correction pressure.',
    },
    {
      id: 'punch-watch',
      label: 'Punch watch',
      detail: 'Turnover work still tied to visible punch pressure or incomplete touch-up work.',
    },
    {
      id: 'warranty-watch',
      label: 'Warranty watch',
      detail: 'Coverage and issue-tracking posture that still matters after turnover.',
    },
    {
      id: 'owner-share',
      label: 'Owner-share ready',
      detail: 'Packets that are structurally ready for controlled owner delivery later.',
    },
  ]

  return focusDefinitions.map((focus) => ({
    ...focus,
    count: items.filter((item) => matchesCloseoutFocus(item, focus.id)).length,
  }))
}
