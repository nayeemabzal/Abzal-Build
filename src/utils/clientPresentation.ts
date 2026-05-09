import type { Tone } from '../data/types'
import type { ClientInsight } from './clientInsights'

export const clientFilters = [
  'All',
  'Active',
  'Repeat Clients',
  'Unpaid Balance',
  'Pending Approvals',
  'Investors / Flippers',
  'Owner-builders',
  'Inactive',
] as const

export const clientViews = ['Directory', 'Cards'] as const
export const clientSorts = ['Recent Touch', 'Projects', 'Balance', 'Name'] as const

export const clientQuickActions = [
  {
    id: 'add-client',
    eyebrow: 'Capture',
    title: 'Add Client',
    detail: 'Stage a new homeowner, investor, or project-owner record in the workspace.',
    context: 'Use a local-only intake draft until live lifecycle wiring is authorized.',
    tone: 'info' as Tone,
  },
  {
    id: 'create-project',
    eyebrow: 'Operations',
    title: 'Create Project',
    detail: 'Launch a new renovation, addition, flip, or commercial build workspace.',
    context: 'Carry the selected owner and jobsite context straight into the project queue.',
    tone: 'success' as Tone,
  },
  {
    id: 'add-note',
    eyebrow: 'Coordination',
    title: 'Add Note',
    detail: 'Capture owner follow-up, billing context, or field communication in one place.',
    context: 'Keep relationship history visible before audit tooling and activity pages arrive.',
    tone: 'neutral' as Tone,
  },
  {
    id: 'upload-doc',
    eyebrow: 'Records',
    title: 'Upload Doc',
    detail: 'Stage a contract, approval package, warranty item, or owner-facing attachment.',
    context: 'Document handling stays local-only until Build receives its own backend target.',
    tone: 'warning' as Tone,
  },
  {
    id: 'request-approval',
    eyebrow: 'Approvals',
    title: 'Request Approval',
    detail: 'Prepare the next owner decision package tied to scope, money, or closeout.',
    context: 'This keeps approval pressure attached to the correct relationship and project.',
    tone: 'danger' as Tone,
  },
] as const

export type ClientDirectoryFilter = (typeof clientFilters)[number]
export type ClientDirectoryView = (typeof clientViews)[number]
export type ClientSortMode = (typeof clientSorts)[number]
export type ClientQuickActionId = (typeof clientQuickActions)[number]['id']

export function getClientStatusTone(status: ClientInsight['client']['status']): Tone {
  if (status === 'Watch') return 'warning'
  if (status === 'Inactive') return 'neutral'
  return 'success'
}

export function getClientTypeTone(type: string): Tone {
  if (type.includes('Investor') || type.includes('Flipper')) return 'warning'
  if (type.includes('Owner-builder')) return 'info'
  if (type.includes('Commercial')) return 'neutral'
  return 'success'
}

export function matchesClientFilter(
  filter: ClientDirectoryFilter,
  insight: ClientInsight,
) {
  if (filter === 'All') return true
  if (filter === 'Active') return insight.client.status === 'Active'
  if (filter === 'Repeat Clients') return insight.repeatClient
  if (filter === 'Unpaid Balance') return insight.outstandingBalance > 0
  if (filter === 'Pending Approvals') return insight.pendingApprovals > 0
  if (filter === 'Investors / Flippers') {
    return (
      insight.client.type.includes('Investor') ||
      insight.client.type.includes('Flipper')
    )
  }
  if (filter === 'Owner-builders') {
    return insight.client.type.includes('Owner-builder')
  }
  if (filter === 'Inactive') return insight.client.status === 'Inactive'
  return true
}

export function compareClientInsights(
  sortMode: ClientSortMode,
  left: ClientInsight,
  right: ClientInsight,
) {
  if (sortMode === 'Projects') {
    return right.linkedProjectCount - left.linkedProjectCount
  }

  if (sortMode === 'Balance') {
    return right.outstandingBalance - left.outstandingBalance
  }

  if (sortMode === 'Name') {
    return left.client.name.localeCompare(right.client.name)
  }

  return right.client.lastTouchDate.localeCompare(left.client.lastTouchDate)
}

export function buildClientSummaryStats(insights: ClientInsight[]) {
  return {
    totalClients: insights.length,
    activeClients: insights.filter((entry) => entry.client.status === 'Active').length,
    pendingApprovals: insights.reduce((total, entry) => total + entry.pendingApprovals, 0),
    outstandingBalances: insights.reduce(
      (total, entry) => total + entry.outstandingBalance,
      0,
    ),
    repeatClients: insights.filter((entry) => entry.repeatClient).length,
    atRiskAccounts: insights.filter((entry) => entry.atRiskAccount).length,
  }
}
