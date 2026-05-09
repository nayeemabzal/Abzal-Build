import type {
  BuildRfiSubmittalFocus,
  BuildRfiSubmittalRecord,
} from '../data/backendTypes'
import type {
  RfiSubmittalWorkspaceItem,
  RfiSubmittalWorkspaceView,
} from './contracts'

const TODAY = '2026-03-22'

export function matchesRfiSubmittalSearch(
  record: BuildRfiSubmittalRecord,
  search?: string,
) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return [
    record.projectName,
    record.clientName,
    record.kind,
    record.itemNumber,
    record.title,
    record.phase,
    record.specSection,
    record.status,
    record.requestedBy,
    record.responsibleOwner,
    record.vendorName,
    record.questionSummary,
    record.responseSummary,
    record.nextAction,
    record.note,
    ...record.linkedDocumentLabels,
  ]
    .filter(Boolean)
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function matchesRfiSubmittalFocus(
  record: BuildRfiSubmittalRecord,
  focus?: BuildRfiSubmittalFocus,
) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'rfis') {
    return record.kind === 'rfi'
  }

  if (focus === 'submittals') {
    return record.kind === 'submittal'
  }

  if (focus === 'awaiting-response') {
    return record.status === 'awaiting-response' || record.status === 'submitted'
  }

  if (focus === 'returned') {
    return record.status === 'returned-with-comments'
  }

  if (focus === 'approval-watch') {
    return (
      record.kind === 'submittal' &&
      (record.status === 'submitted' ||
        record.status === 'awaiting-response' ||
        record.status === 'returned-with-comments')
    )
  }

  if (focus === 'cost-impact') {
    return record.costImpact !== 'none' || record.scheduleImpact !== 'none'
  }

  return record.status === 'approved' || record.status === 'closed'
}

export function getRfiSubmittalAttentionTone(
  record: BuildRfiSubmittalRecord,
): RfiSubmittalWorkspaceItem['attentionTone'] {
  const overdue =
    Boolean(record.targetResponseDate) &&
    record.targetResponseDate! < TODAY &&
    record.status !== 'approved' &&
    record.status !== 'closed'

  if (overdue || record.packetStatus === 'missing-docs') {
    return 'danger'
  }

  if (
    record.status === 'returned-with-comments' ||
    record.costImpact === 'watch' ||
    record.scheduleImpact === 'watch'
  ) {
    return 'warning'
  }

  if (record.status === 'approved' || record.status === 'closed') {
    return 'success'
  }

  return record.kind === 'submittal' ? 'info' : 'neutral'
}

export function getRfiSubmittalAttentionNote(record: BuildRfiSubmittalRecord) {
  const overdue =
    Boolean(record.targetResponseDate) &&
    record.targetResponseDate! < TODAY &&
    record.status !== 'approved' &&
    record.status !== 'closed'

  if (record.packetStatus === 'missing-docs') {
    return 'The supporting packet is still incomplete, so this clarification should not leave the local review lane yet.'
  }

  if (overdue) {
    return 'The response window is overdue, so the next move should stay visible in project, document, and communication follow-through.'
  }

  if (record.status === 'returned-with-comments') {
    return 'Review comments are back and need a coordinated follow-through before this item is treated as resolved.'
  }

  if (record.costImpact === 'watch' || record.scheduleImpact === 'watch') {
    return 'This item is starting to affect project cost or timing and should stay tied to the job control story.'
  }

  if (record.status === 'approved') {
    return 'Approval is in place and the record can now support field execution, procurement, or closeout follow-through.'
  }

  if (record.kind === 'submittal') {
    return 'Submittal review is active and should stay packet-backed instead of living in disconnected email threads.'
  }

  return 'Clarification is active and should stay tied to the job rather than drifting into generic message history.'
}

export function buildRfiSubmittalFocusSummary(
  items: RfiSubmittalWorkspaceItem[],
): RfiSubmittalWorkspaceView['focusSummary'] {
  const definitions: Array<{
    id: BuildRfiSubmittalFocus
    label: string
    detail: string
    matches: (item: RfiSubmittalWorkspaceItem) => boolean
  }> = [
    {
      id: 'all',
      label: 'All Items',
      detail: 'Every visible clarification and submittal record in the current scope.',
      matches: () => true,
    },
    {
      id: 'rfis',
      label: 'RFIs',
      detail: 'Clarifications, field questions, and decision requests.',
      matches: (item) => item.record.kind === 'rfi',
    },
    {
      id: 'submittals',
      label: 'Submittals',
      detail: 'Spec, finish, and packet-backed review items headed through approval.',
      matches: (item) => item.record.kind === 'submittal',
    },
    {
      id: 'awaiting-response',
      label: 'Awaiting Response',
      detail: 'Items still waiting on the next answer, review, or release.',
      matches: (item) => item.awaitingResponse,
    },
    {
      id: 'returned',
      label: 'Returned',
      detail: 'Items that came back with comments and still need a follow-through loop.',
      matches: (item) => item.returnedWithComments,
    },
    {
      id: 'approval-watch',
      label: 'Approval Watch',
      detail: 'Submittal-driven review items still in the release or approval lane.',
      matches: (item) => item.approvalWatch,
    },
    {
      id: 'cost-impact',
      label: 'Cost / Schedule Watch',
      detail: 'Items now pushing budget, procurement, or schedule decisions.',
      matches: (item) => item.costImpactWatch || item.scheduleImpactWatch,
    },
    {
      id: 'closed',
      label: 'Approved / Closed',
      detail: 'Items already resolved and ready to support downstream work.',
      matches: (item) =>
        item.record.status === 'approved' || item.record.status === 'closed',
    },
  ]

  return definitions.map((definition) => ({
    id: definition.id,
    label: definition.label,
    count: items.filter(definition.matches).length,
    detail: definition.detail,
  }))
}

export function buildRfiSubmittalProjectCoverage(
  items: RfiSubmittalWorkspaceItem[],
): RfiSubmittalWorkspaceView['projectCoverage'] {
  const projectMap = new Map<string, RfiSubmittalWorkspaceView['projectCoverage'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.record.projectId) ?? {
      projectId: item.record.projectId,
      projectName: item.record.projectName,
      clientName: item.record.clientName,
      currentPhase: item.linkedProject?.currentPhase ?? item.record.phase,
      openItems: 0,
      awaitingResponseCount: 0,
      approvalWatchCount: 0,
      costImpactWatchCount: 0,
      overdueCount: 0,
      packetWatchCount: 0,
    }

    if (item.record.status !== 'approved' && item.record.status !== 'closed') {
      current.openItems += 1
    }

    current.awaitingResponseCount += item.awaitingResponse ? 1 : 0
    current.approvalWatchCount += item.approvalWatch ? 1 : 0
    current.costImpactWatchCount +=
      item.costImpactWatch || item.scheduleImpactWatch ? 1 : 0
    current.overdueCount += item.overdueResponse ? 1 : 0
    current.packetWatchCount += item.packetReady ? 0 : 1

    projectMap.set(item.record.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore =
      left.awaitingResponseCount * 5 +
      left.overdueCount * 5 +
      left.costImpactWatchCount * 4 +
      left.packetWatchCount * 3 +
      left.openItems
    const rightScore =
      right.awaitingResponseCount * 5 +
      right.overdueCount * 5 +
      right.costImpactWatchCount * 4 +
      right.packetWatchCount * 3 +
      right.openItems

    return rightScore - leftScore
  })
}
