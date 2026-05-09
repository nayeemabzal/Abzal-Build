import type {
  BuildClientAggregate,
  BuildPreconstructionFocus,
  BuildPreconstructionRecord,
  BuildProjectAggregate,
} from '../data/backendTypes'
import type {
  PreconstructionConversionItemView,
  PreconstructionPacketItemView,
  PreconstructionScopeLineView,
  PreconstructionWorkspaceItem,
  PreconstructionWorkspaceView,
  PreconstructionWorkflowPathItem,
} from './contracts'
import { formatCurrency } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'
import {
  getPreconstructionFinancialModeNote,
  getPreconstructionPrimaryMetric,
  getPreconstructionSecondaryMetric,
  getProjectDisplayType,
} from '../../utils/projectFinancialMode'

function normalize(value: string) {
  return value.trim().toLowerCase()
}

function ownerTypeLabel(ownerType: BuildPreconstructionRecord['ownerType']) {
  if (ownerType === 'owner-builder') return 'Owner-builder'
  if (ownerType === 'commercial-owner') return 'Commercial owner'
  if (ownerType === 'investor') return 'Investor'
  return 'Homeowner'
}

export function matchesPreconstructionFocus(
  record: BuildPreconstructionRecord,
  focus?: BuildPreconstructionFocus,
) {
  if (!focus || focus === 'all') return true
  if (focus === 'inquiry') return record.stage === 'inquiry' || record.stage === 'site-visit'
  if (focus === 'estimating') return record.stage === 'estimating'
  if (focus === 'proposal') {
    return record.stage === 'proposal-sent' || record.proposalStatus === 'drafting'
  }
  if (focus === 'approval-watch') {
    return record.stage === 'approval-watch' || record.proposalStatus === 'sent'
  }
  if (focus === 'ready-to-convert') return record.stage === 'ready-to-convert'
  if (focus === 'converted') return record.stage === 'converted'
  if (focus === 'investor') return record.ownerType === 'investor'
  if (focus === 'owner-builder') return record.ownerType === 'owner-builder'
  return true
}

export function matchesPreconstructionSearch(
  record: BuildPreconstructionRecord,
  search?: string,
) {
  if (!search) return true

  const term = normalize(search)

  if (!term) return true

  return [
    record.clientName,
    record.title,
    record.jobAddress,
    record.projectType,
    record.projectTypeDetail,
    record.financialMode,
    record.stage,
    record.relationshipOwner,
    record.estimator,
    record.scopeSummary,
    record.nextAction,
    record.phaseTemplateSet,
    record.linkedProjectName ?? '',
    ...record.budgetCategorySet,
    ...record.linkedDocumentLabels,
    ...record.riskNotes,
    ...record.scopeLines.map((line) => `${line.label} ${line.note}`),
    ...record.milestoneSeeds.map((seed) => `${seed.label} ${seed.ownerLabel}`),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

function getFocusTone(record: BuildPreconstructionRecord): PreconstructionWorkspaceItem['focusTone'] {
  if (record.stage === 'ready-to-convert') return 'success'
  if (record.stage === 'approval-watch') return 'warning'
  if (record.stage === 'converted') return 'info'
  if (record.stage === 'proposal-sent') return 'info'
  if (record.stage === 'inquiry') return 'neutral'
  return 'warning'
}

function buildScopeRollup(
  record: BuildPreconstructionRecord,
): PreconstructionScopeLineView[] {
  return record.scopeLines.map((line) => ({
    id: line.id,
    label: line.label,
    costType: line.costType,
    estimated: line.estimated,
    allowanceValue: line.allowanceValue,
    status:
      line.estimated <= 0
        ? 'blocked'
        : line.allowanceValue && line.allowanceValue > 0
          ? 'watch'
          : 'ready',
    detail: line.allowanceValue
      ? `${formatCurrency(line.estimated)} estimated · ${formatCurrency(line.allowanceValue)} allowance posture`
      : `${formatCurrency(line.estimated)} estimated · ${line.note}`,
  }))
}

function buildPacketChecklist(
  record: BuildPreconstructionRecord,
): PreconstructionPacketItemView[] {
  const docsReady = record.linkedDocumentLabels.length >= 2
  const scopeReady = record.scopeLines.length >= 3
  const packetReady = record.packetStatus === 'ready' || record.packetStatus === 'signed'
  const depositReady =
    record.depositStatus === 'approved' ||
    (record.depositStatus === 'request-sent' && record.stage !== 'inquiry')

  return [
    {
      id: `${record.id}-site-visit`,
      label: 'Site walk',
      detail: record.siteVisitDate
        ? `Walk captured for ${record.siteVisitDate}`
        : 'Site walk still needs to be scheduled before estimate framing.',
      status: record.siteVisitDate ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-scope`,
      label: 'Scope lines',
      detail: scopeReady
        ? `${record.scopeLines.length} scoped cost lanes are staged for estimating and proposal packaging.`
        : 'Scope framing is still too light for a reliable proposal packet.',
      status: scopeReady ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-docs`,
      label: 'Packet docs',
      detail: docsReady
        ? `${record.linkedDocumentLabels.length} linked packet documents are already staged.`
        : 'Packet backup still needs proposal docs, notes, or scope visuals.',
      status: docsReady ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-proposal`,
      label: 'Proposal posture',
      detail:
        record.proposalStatus === 'approved'
          ? 'Proposal approval is already complete.'
          : record.proposalStatus === 'sent'
            ? 'Proposal is out and waiting on owner response.'
            : record.proposalStatus === 'drafting'
              ? 'Proposal packet is being shaped for send.'
              : 'Proposal packet has not been staged yet.',
      status:
        record.proposalStatus === 'approved'
          ? 'ready'
          : record.proposalStatus === 'sent'
            ? 'watch'
            : record.proposalStatus === 'not-started'
              ? 'blocked'
              : 'watch',
    },
    {
      id: `${record.id}-deposit`,
      label: 'Deposit posture',
      detail:
        record.depositStatus === 'approved'
          ? `${formatCurrency(record.depositTarget)} deposit is staged as approved.`
          : record.depositStatus === 'request-sent'
            ? `${formatCurrency(record.depositTarget)} deposit request is already out.`
            : `${formatCurrency(record.depositTarget)} deposit target still needs to be requested.`,
      status: depositReady ? 'ready' : 'watch',
    },
  ]
}

function buildConversionChecklist(
  record: BuildPreconstructionRecord,
  linkedClient?: BuildClientAggregate | null,
  linkedProject?: BuildProjectAggregate | null,
): PreconstructionConversionItemView[] {
  return [
    {
      id: `${record.id}-client`,
      label: 'Client record',
      detail: linkedClient
        ? `${linkedClient.name} is already available in Clients for project handoff continuity.`
        : 'This opportunity still needs a stable client record before conversion.',
      status: linkedClient ? 'ready' : 'watch',
      route: linkedClient ? `/clients/${linkedClient.id}` : '/clients',
    },
    {
      id: `${record.id}-phases`,
      label: 'Phase seed',
      detail: `${record.phaseTemplateSet} will seed kickoff structure once the live project shell opens.`,
      status: record.milestoneSeeds.length >= 2 ? 'ready' : 'watch',
      route: linkedProject ? getProjectDetailPath(linkedProject.id, 'Phases') : '/projects',
    },
    {
      id: `${record.id}-budget`,
      label: 'Budget carryover',
      detail: `${record.budgetCategorySet.length} budget lanes are staged for handoff into Finance and Project Detail.`,
      status: record.budgetCategorySet.length >= 3 ? 'ready' : 'watch',
      route: linkedProject ? getProjectDetailPath(linkedProject.id, 'Budget') : '/finance',
    },
    {
      id: `${record.id}-project-shell`,
      label: 'Project shell',
      detail: linkedProject
        ? `${linkedProject.name} is already live and now owns downstream execution.`
        : 'The live project shell is the next move once approval, packet, and deposit posture are clean enough.',
      status:
        linkedProject || record.stage === 'ready-to-convert'
          ? 'ready'
          : record.stage === 'approval-watch'
            ? 'watch'
            : 'blocked',
      route: linkedProject ? getProjectDetailPath(linkedProject.id) : '/projects',
    },
  ]
}

function buildWorkflowPaths(
  record: BuildPreconstructionRecord,
  linkedClient?: BuildClientAggregate | null,
  linkedProject?: BuildProjectAggregate | null,
): PreconstructionWorkflowPathItem[] {
  return [
    {
      id: `${record.id}-client-path`,
      label: 'Client context',
      detail: linkedClient
        ? 'Carry relationship notes, approvals, and owner preferences into the estimate and kickoff flow.'
        : 'Create or review the client record before project conversion.',
      route: linkedClient ? `/clients/${linkedClient.id}` : '/clients',
      status: linkedClient ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-finance-path`,
      label: 'Budget and financial watch',
      detail:
        record.financialMode === 'Budget-Only Project'
          ? 'Keep project budget, actual spend, and investment posture visible without forcing billing language.'
          : record.financialMode === 'Hybrid Project'
            ? 'Keep revenue, budget target, and reimbursement posture visible together without splitting the project into separate finance worlds.'
            : 'Keep revenue target, deposit posture, and category rollup visible in the contractor finance lane.',
      route: '/finance',
      status: 'ready',
    },
    {
      id: `${record.id}-documents-path`,
      label: 'Proposal packet docs',
      detail: 'Scope visuals, proposal backup, and signed packet files should stay anchored in Documents.',
      route: '/documents',
      status: record.linkedDocumentLabels.length ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-project-path`,
      label: linkedProject ? 'Open live project' : 'Project shell handoff',
      detail: linkedProject
        ? 'This opportunity has already been converted, so downstream work belongs in Project Detail.'
        : 'The next step is opening a live project shell seeded with client, scope, budget, and kickoff structure.',
      route: linkedProject ? getProjectDetailPath(linkedProject.id) : '/projects',
      status:
        linkedProject || record.stage === 'ready-to-convert'
          ? 'ready'
          : record.proposalStatus === 'sent'
            ? 'watch'
            : 'blocked',
    },
  ]
}

export function buildPreconstructionWorkspaceItems(
  records: BuildPreconstructionRecord[],
  clients: BuildClientAggregate[],
  projects: BuildProjectAggregate[],
): PreconstructionWorkspaceItem[] {
  return records
    .map((record) => {
      const linkedClient = record.clientId
        ? clients.find((client) => client.id === record.clientId) ?? null
        : null
      const linkedProject = record.linkedProjectId
        ? projects.find((project) => project.id === record.linkedProjectId) ?? null
        : null
      const scopeRollup = buildScopeRollup(record)
      const packetChecklist = buildPacketChecklist(record)
      const conversionChecklist = buildConversionChecklist(record, linkedClient, linkedProject)
      const workflowPaths = buildWorkflowPaths(record, linkedClient, linkedProject)
      const scopeValue = record.scopeLines.reduce((total, line) => total + line.estimated, 0)
      const allowanceValue = record.scopeLines.reduce(
        (total, line) => total + (line.allowanceValue ?? 0),
        0,
      )
      const packetCoverageCount = packetChecklist.filter((item) => item.status === 'ready').length
      const conversionReadyCount = conversionChecklist.filter(
        (item) => item.status === 'ready',
      ).length
      const approvalsWaiting =
        record.stage === 'approval-watch' || record.proposalStatus === 'sent'
      const readyToConvert = record.stage === 'ready-to-convert'
      const converted = record.stage === 'converted'
      const conversionBlocked =
        !converted &&
        !readyToConvert &&
        (record.proposalStatus === 'not-started' || record.depositStatus === 'not-requested')

      return {
        record,
        linkedClient,
        linkedProject,
        scopeValue,
        allowanceValue,
        packetCoverageCount,
        conversionReadyCount,
        approvalsWaiting,
        readyToConvert,
        converted,
        conversionBlocked,
        focusTone: getFocusTone(record),
        attentionNote:
          converted && linkedProject
            ? `${linkedProject.name} is already live, so the remaining follow-through belongs in the project workspace.`
            : readyToConvert
              ? `${getPreconstructionPrimaryMetric(record).label} ${formatCurrency(getPreconstructionPrimaryMetric(record).value)} is staged cleanly enough to seed a live job with ${record.phaseTemplateSet.toLowerCase()} kickoff structure.`
              : approvalsWaiting
                ? `${record.clientName} is the clearest approval watch with ${getPreconstructionSecondaryMetric(record).label.toLowerCase()} ${formatCurrency(getPreconstructionSecondaryMetric(record).value)} and ${record.linkedDocumentLabels.length} packet docs already staged.`
                : `${ownerTypeLabel(record.ownerType)} ${getProjectDisplayType(record)} still needs estimate and packet follow-through before it should become a live project in ${getPreconstructionFinancialModeNote(record).toLowerCase()}.`,
        scopeRollup,
        packetChecklist,
        conversionChecklist,
        workflowPaths,
      }
    })
    .sort((left, right) => {
      const stageRank = (item: PreconstructionWorkspaceItem) => {
        if (item.readyToConvert) return 0
        if (item.approvalsWaiting) return 1
        if (item.record.stage === 'estimating') return 2
        if (item.record.stage === 'proposal-sent') return 3
        if (item.record.stage === 'site-visit') return 4
        if (item.record.stage === 'inquiry') return 5
        if (item.converted) return 6
        return 7
      }

      const rankDelta = stageRank(left) - stageRank(right)

      if (rankDelta !== 0) return rankDelta

      return left.record.nextActionDate.localeCompare(right.record.nextActionDate)
    })
}

export function buildPreconstructionFocusSummary(
  items: PreconstructionWorkspaceItem[],
): PreconstructionWorkspaceView['focusSummary'] {
  const focusDefinitions: Array<{
    id: BuildPreconstructionFocus
    label: string
    detail: string
  }> = [
    {
      id: 'all',
      label: 'All',
      detail: 'Every intake, estimate, proposal, and converted handoff in one lane.',
    },
    {
      id: 'inquiry',
      label: 'Inquiry',
      detail: 'New homeowner, commercial, and repeat-client opportunities that still need discovery framing.',
    },
    {
      id: 'estimating',
      label: 'Estimating',
      detail: 'Scope and budget work that is still being priced before a proposal send.',
    },
    {
      id: 'proposal',
      label: 'Proposal',
      detail: 'Proposal packet shaping and sent-but-not-approved work.',
    },
    {
      id: 'approval-watch',
      label: 'Approval Watch',
      detail: 'Deposit, signature, or owner-response pressure before project kickoff.',
    },
    {
      id: 'ready-to-convert',
      label: 'Ready To Convert',
      detail: 'Approved opportunities that can seed a live project shell next.',
    },
    {
      id: 'converted',
      label: 'Converted',
      detail: 'Recent estimate-to-project handoffs that now belong in Project Detail.',
    },
    {
      id: 'investor',
      label: 'Investor',
      detail: 'Investor and flipper opportunities with resale or ROI framing.',
    },
    {
      id: 'owner-builder',
      label: 'Owner-Builder',
      detail: 'Owner-builder opportunities that need clearer responsibility and permit posture.',
    },
  ]

  return focusDefinitions.map((definition) => ({
    ...definition,
    count: items.filter((item) => matchesPreconstructionFocus(item.record, definition.id)).length,
  }))
}

export function buildPreconstructionProjectSeeds(
  items: PreconstructionWorkspaceItem[],
): PreconstructionWorkspaceView['projectSeeds'] {
  return items
    .filter((item) => item.readyToConvert || item.converted || item.approvalsWaiting)
    .slice(0, 6)
    .map((item) => ({
      id: `${item.record.id}-seed`,
      title: item.record.title,
      detail: item.converted
        ? 'This estimate already converted, so seed work has moved into the live project workspace.'
        : `${item.record.phaseTemplateSet} · ${item.record.financialMode} · ${item.record.budgetCategorySet.length} budget lanes · ${item.record.milestoneSeeds.length} kickoff seeds`,
      targetDate: item.record.targetStartDate,
      status: item.readyToConvert || item.converted ? 'ready' : 'watch',
      route: item.linkedProject
        ? getProjectDetailPath(item.linkedProject.id)
        : item.linkedClient
          ? `/clients/${item.linkedClient.id}`
          : '/projects',
    }))
}
