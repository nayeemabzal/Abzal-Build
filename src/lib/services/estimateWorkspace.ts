import type {
  BuildClientAggregate,
  BuildEstimateFocus,
  BuildEstimateGroupingMode,
  BuildEstimateLineItemRecord,
  BuildEstimateRecord,
  BuildEstimateScopeGroupRecord,
  BuildEstimateTemplateRecord,
  BuildEstimateVersionRecord,
  BuildMarkupProfileRecord,
  BuildProjectAggregate,
  BuildVendorQuoteRecord,
} from '../data/backendTypes'
import type {
  EstimateGroupRollupView,
  EstimateVersionSummaryView,
  EstimateWorkflowPathItem,
  EstimateWorkspaceItem,
  EstimateWorkspaceView,
} from './contracts'
import {
  getEstimateDetailPath,
  getEstimateWorkspacePath,
  getProjectDetailPath,
  getProjectScopedModulePath,
  getPreconstructionDetailPath,
} from '../../utils/projectDetailRouting'

function normalize(value: string) {
  return value.trim().toLowerCase()
}

function sumLineItemCost(lines: BuildEstimateLineItemRecord[], key: keyof Pick<
  BuildEstimateLineItemRecord,
  'laborCost' | 'materialCost' | 'equipmentCost' | 'subcontractCost' | 'otherCost' | 'internalTotal' | 'sellValue'
>) {
  return lines.reduce((total, line) => total + Number(line[key] ?? 0), 0)
}

function getVersionLines(version: BuildEstimateVersionRecord) {
  return version.scopeGroups.flatMap((group) => group.lineItems)
}

function buildVersionSummary(
  version: BuildEstimateVersionRecord,
): EstimateVersionSummaryView {
  return {
    id: version.id,
    label: `V${version.versionNumber} · ${version.name}`,
    status: version.status,
    pricingDate: version.pricingDate,
    sellTotal: version.totalsSnapshot.sellTotal,
    internalCostTotal: version.totalsSnapshot.internalCostTotal,
    grossMargin: version.totalsSnapshot.grossMargin,
    isActive: version.isActiveVersion,
  }
}

function buildGroupRollup(
  group: BuildEstimateScopeGroupRecord,
  vendorQuotes: BuildVendorQuoteRecord[],
): EstimateGroupRollupView {
  const vendorQuoteRefs = Array.from(
    new Set(
      group.lineItems
        .map((line) =>
          vendorQuotes.find((quote) => quote.id === line.vendorQuoteId)?.quoteNumber,
        )
        .filter((value): value is string => Boolean(value)),
    ),
  )

  return {
    groupId: group.id,
    name: group.name,
    category: group.category,
    groupingMode: group.groupingMode,
    rollupBehavior: group.rollupBehavior,
    customerVisible: group.customerVisible,
    lineCount: group.lineItems.length,
    optionalLineCount: group.lineItems.filter((line) => line.optionalFlag).length,
    alternateLineCount: group.lineItems.filter((line) => line.alternateFlag).length,
    internalCostTotal: sumLineItemCost(group.lineItems, 'internalTotal'),
    sellTotal: sumLineItemCost(group.lineItems, 'sellValue'),
    grossProfit:
      sumLineItemCost(group.lineItems, 'sellValue') -
      sumLineItemCost(group.lineItems, 'internalTotal'),
    vendorQuoteRefs,
  }
}

function buildWorkflowPaths(
  estimate: BuildEstimateRecord,
  linkedProject: BuildProjectAggregate | null,
  linkedClient: BuildClientAggregate | null,
): EstimateWorkflowPathItem[] {
  const paths: EstimateWorkflowPathItem[] = [
    {
      id: `${estimate.id}-workspace`,
      label: 'Estimator queue',
      detail: 'Return to the shared estimate queue without losing the broader project-family context.',
      route: getEstimateWorkspacePath({
        projectId: estimate.projectId ?? undefined,
        clientId: estimate.clientId ?? undefined,
        preconstructionId: estimate.linkedPreconstructionId ?? undefined,
      }),
      status: 'ready',
    },
  ]

  if (linkedProject) {
    paths.push(
      {
        id: `${estimate.id}-project`,
        label: 'Project workspace',
        detail: 'Keep the approved estimate tied back to project context, budget watch, and later actual-vs-estimate comparison.',
        route: getProjectDetailPath(linkedProject.id, 'Estimating'),
        status: 'ready',
      },
      {
        id: `${estimate.id}-budget`,
        label: 'Project budget lane',
        detail: 'Carry sell totals, internal cost, and approved budget posture into the project-side money lane.',
        route: getProjectDetailPath(linkedProject.id, 'Budget'),
        status: 'ready',
      },
      {
        id: `${estimate.id}-documents`,
        label: 'Project records',
        detail: 'Keep quote packets, proposal PDFs, and internal estimate exports visible beside the project hub.',
        route: getProjectScopedModulePath('/documents', linkedProject.id),
        status: 'ready',
      },
    )
  }

  if (estimate.linkedPreconstructionId) {
    paths.push({
      id: `${estimate.id}-preconstruction`,
      label: 'Preconstruction',
      detail: 'Keep estimate and proposal shaping tied back to the project-start workspace.',
      route: getPreconstructionDetailPath(
        estimate.linkedPreconstructionId,
        estimate.clientId ?? undefined,
      ),
      status: estimate.status === 'approved' ? 'watch' : 'ready',
    })
  }

  if (!linkedProject && linkedClient) {
    paths.push({
      id: `${estimate.id}-client`,
      label: 'Client context',
      detail: 'Return to the owner/investor relationship view when scope, budget, or proposal follow-through stays client-led.',
      route: `/clients/${linkedClient.id}`,
      status: 'ready',
    })
  }

  return paths
}

export function matchesEstimateFocus(
  record: BuildEstimateRecord,
  focus?: BuildEstimateFocus,
) {
  if (!focus || focus === 'all') return true
  if (focus === 'quick') return record.estimateMode === 'quick'
  if (focus === 'detailed') return record.estimateMode === 'detailed'
  if (focus === 'phase') return record.groupingMode === 'phase'
  if (focus === 'division') return record.groupingMode === 'division'
  if (focus === 'area') return record.groupingMode === 'area'
  if (focus === 'budget-bucket') return record.groupingMode === 'budget-bucket'
  if (focus === 'proposal-ready') {
    return (
      record.proposalOutputMode === 'customer-proposal' &&
      (record.status === 'sent' || record.status === 'approved')
    )
  }
  if (focus === 'internal-budget') {
    return record.proposalOutputMode === 'internal-budget'
  }
  if (focus === 'approved') return record.status === 'approved'
  if (focus === 'quote-linked') return record.vendorQuoteIds.length > 0
  return true
}

export function matchesEstimateSearch(
  record: BuildEstimateRecord,
  search?: string,
) {
  if (!search) return true
  const term = normalize(search)

  if (!term) return true

  return [
    record.title,
    record.estimateNumber,
    record.projectName ?? '',
    record.clientName ?? '',
    record.projectType,
    record.financialMode,
    record.estimateMode,
    record.groupingMode,
    record.estimateStage,
    record.estimator,
    ...record.versions.map(
      (version) =>
        `${version.name} ${version.notes} ${version.customerNotes} ${version.internalOnlyNotes} ${version.scopeGroups
          .map((group) => `${group.name} ${group.category} ${group.lineItems.map((line) => `${line.name} ${line.description} ${line.notes}`).join(' ')}`)
          .join(' ')}`,
    ),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function getEstimateAttentionTone(
  record: BuildEstimateRecord,
): EstimateWorkspaceItem['focusTone'] {
  if (record.status === 'superseded') return 'neutral'
  if (record.status === 'sent') return 'warning'
  if (record.proposalOutputMode === 'internal-budget') return 'info'
  if (record.status === 'approved') return 'success'
  if (record.estimateMode === 'quick') return 'warning'
  return 'info'
}

export function getEstimateAttentionNote(record: BuildEstimateRecord) {
  if (record.proposalOutputMode === 'internal-budget') {
    return 'This estimate is staged as an internal budget baseline, so customer proposal output stays optional while scope, rehab cost, and ROI posture remain visible.'
  }

  if (record.status === 'sent') {
    return 'The proposal is already out for review, so the next move is usually owner response, revision comparison, or project-budget handoff.'
  }

  if (record.status === 'approved') {
    return 'This estimate is approved, so the main follow-through is budget baseline, committed-cost alignment, and later actual-vs-estimate comparison.'
  }

  if (record.estimateMode === 'quick') {
    return 'This estimate is still in a lighter quick-estimate posture and can be promoted into a detailed grouped workspace when the scope needs more control.'
  }

  return 'This estimate is still in detailed shaping, with grouped scope, vendor quote references, and markup posture kept inside the Build project workflow.'
}

export function buildEstimateWorkspaceItems(
  estimates: BuildEstimateRecord[],
  projects: BuildProjectAggregate[],
  clients: BuildClientAggregate[],
  vendorQuotes: BuildVendorQuoteRecord[],
  markupProfiles: BuildMarkupProfileRecord[],
  templates: BuildEstimateTemplateRecord[],
): EstimateWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const clientMap = new Map(clients.map((client) => [client.id, client]))

  return estimates
    .map((estimate) => {
      const activeVersion =
        estimate.versions.find((version) => version.id === estimate.selectedVersionId) ??
        estimate.versions.find((version) => version.isActiveVersion) ??
        estimate.versions[0]
      const linkedProject =
        (estimate.projectId ? projectMap.get(estimate.projectId) : null) ?? null
      const linkedClient =
        (estimate.clientId ? clientMap.get(estimate.clientId) : null) ?? null
      const linkedVendorQuotes = vendorQuotes.filter((quote) =>
        estimate.vendorQuoteIds.includes(quote.id),
      )
      const linkedMarkupProfile =
        markupProfiles.find((profile) =>
          activeVersion.scopeGroups.some((group) =>
            group.lineItems.some((line) => line.markupProfileId === profile.id),
          ),
        ) ?? null
      const linkedTemplates = templates.filter((template) =>
        estimate.templateIds.includes(template.id),
      )
      const versionLines = getVersionLines(activeVersion)

      return {
        estimate,
        linkedProject,
        linkedClient,
        activeVersion,
        linkedVendorQuotes,
        markupProfile: linkedMarkupProfile,
        templates: linkedTemplates,
        internalCostTotal: activeVersion.totalsSnapshot.internalCostTotal,
        sellTotal: activeVersion.totalsSnapshot.sellTotal,
        grossProfit: activeVersion.totalsSnapshot.grossProfit,
        grossMargin: activeVersion.totalsSnapshot.grossMargin,
        laborTotal: activeVersion.totalsSnapshot.laborTotal,
        materialTotal: activeVersion.totalsSnapshot.materialTotal,
        subcontractTotal: activeVersion.totalsSnapshot.subcontractTotal,
        equipmentTotal: activeVersion.totalsSnapshot.equipmentTotal,
        otherTotal: activeVersion.totalsSnapshot.otherTotal,
        allowanceTotal: activeVersion.totalsSnapshot.allowanceTotal,
        alternateTotal: activeVersion.totalsSnapshot.alternateTotal,
        totalLineItems: versionLines.length,
        proposalReady:
          estimate.proposalOutputMode === 'customer-proposal' &&
          (estimate.status === 'sent' || estimate.status === 'approved'),
        budgetReady:
          estimate.status === 'approved' || estimate.estimateStage === 'budget_baseline',
        quickEstimate: estimate.estimateMode === 'quick',
        internalBudgetMode: estimate.proposalOutputMode === 'internal-budget',
        focusTone: getEstimateAttentionTone(estimate),
        attentionNote: getEstimateAttentionNote(estimate),
        versionSummaries: estimate.versions
          .map(buildVersionSummary)
          .sort((left, right) => right.label.localeCompare(left.label)),
        groupRollups: activeVersion.scopeGroups.map((group) =>
          buildGroupRollup(group, linkedVendorQuotes),
        ),
        workflowPaths: buildWorkflowPaths(estimate, linkedProject, linkedClient),
        outputSummary: {
          customerOutputMode: estimate.proposalOutputMode,
          hidesInternalCosts: true,
          vendorQuoteCount: linkedVendorQuotes.length,
          assumptionCount: activeVersion.assumptions.length,
          exclusionCount: activeVersion.exclusions.length,
        },
      }
    })
    .sort((left, right) => {
      const leftScore =
        (left.estimate.status === 'approved' ? 0 : 80) +
        (left.proposalReady ? 20 : 0) +
        (left.internalBudgetMode ? 10 : 0)
      const rightScore =
        (right.estimate.status === 'approved' ? 0 : 80) +
        (right.proposalReady ? 20 : 0) +
        (right.internalBudgetMode ? 10 : 0)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return right.estimate.updatedAt.localeCompare(left.estimate.updatedAt)
    })
}

export function buildEstimateFocusSummary(
  items: EstimateWorkspaceItem[],
): EstimateWorkspaceView['focusSummary'] {
  const definitions: Array<{
    id: BuildEstimateFocus
    label: string
    detail: string
  }> = [
    { id: 'all', label: 'All', detail: 'Every visible estimate and proposal workspace row.' },
    { id: 'quick', label: 'Quick', detail: 'Faster estimate rows with lighter scope structure.' },
    { id: 'detailed', label: 'Detailed', detail: 'Grouped estimates with deeper cost and scope control.' },
    { id: 'phase', label: 'Phase', detail: 'Phase-based estimates for remodel and construction sequencing.' },
    { id: 'division', label: 'Division', detail: 'Trade/division grouping for GC-style bid structure.' },
    { id: 'area', label: 'Area', detail: 'Room or area-based estimates for remodel and turn work.' },
    { id: 'budget-bucket', label: 'Budget Buckets', detail: 'Labor/material/subcontract budget-mode estimates.' },
    { id: 'proposal-ready', label: 'Proposal Ready', detail: 'Customer-facing proposals ready for send or approval follow-through.' },
    { id: 'internal-budget', label: 'Internal Budget', detail: 'Owner/flipper/internal budget outputs without customer proposal dependency.' },
    { id: 'approved', label: 'Approved', detail: 'Approved versions already ready for budget baseline carryover.' },
    { id: 'quote-linked', label: 'Quote Linked', detail: 'Estimate rows already carrying vendor quote support.' },
  ]

  return definitions.map((definition) => ({
    ...definition,
    count: items.filter((item) => matchesEstimateFocus(item.estimate, definition.id)).length,
  }))
}

export function buildEstimateProjectCoverage(
  items: EstimateWorkspaceItem[],
): EstimateWorkspaceView['projectCoverage'] {
  const map = new Map<string, EstimateWorkspaceView['projectCoverage'][number]>()

  items.forEach((item) => {
    if (!item.linkedProject) {
      return
    }

    const current = map.get(item.linkedProject.id) ?? {
      projectId: item.linkedProject.id,
      projectName: item.linkedProject.name,
      clientName: item.linkedProject.clientName,
      estimateCount: 0,
      sellTotal: 0,
      internalCostTotal: 0,
      approvedCount: 0,
      internalBudgetMode: false,
    }

    current.estimateCount += 1
    current.sellTotal += item.sellTotal
    current.internalCostTotal += item.internalCostTotal
    current.approvedCount += item.estimate.status === 'approved' ? 1 : 0
    current.internalBudgetMode = current.internalBudgetMode || item.internalBudgetMode
    map.set(item.linkedProject.id, current)
  })

  return [...map.values()].sort((left, right) => right.sellTotal - left.sellTotal)
}

