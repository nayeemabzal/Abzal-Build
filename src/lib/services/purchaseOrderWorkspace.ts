import type {
  BuildDocumentAggregate,
  BuildFinanceAggregate,
  BuildProjectAggregate,
  BuildPurchaseOrderFocus,
  BuildPurchaseOrderRecord,
  BuildVendorAggregate,
  BuildVendorAssignmentDraft,
  BuildVendorDocumentDraft,
} from '../data/backendTypes'
import type {
  PurchaseOrderLineView,
  PurchaseOrderPacketItemView,
  PurchaseOrderWorkspaceItem,
  PurchaseOrderWorkspaceView,
  PurchaseOrderWorkflowPathItem,
} from './contracts'
import { formatCurrency, formatPercent } from '../../utils/format'
import {
  getProjectDeliveryWatchPath,
  getProjectDetailPath,
} from '../../utils/projectDetailRouting'

function normalize(value: string) {
  return value.trim().toLowerCase()
}

export function matchesPurchaseOrderFocus(
  record: BuildPurchaseOrderRecord,
  focus?: BuildPurchaseOrderFocus,
) {
  if (!focus || focus === 'all') return true
  if (focus === 'draft') return record.status === 'draft'
  if (focus === 'approval-watch') return record.status === 'approval-watch'
  if (focus === 'ready-to-issue') return record.status === 'ready-to-issue'
  if (focus === 'delivery-watch') {
    return (
      record.deliveryStatus === 'scheduled' ||
      record.deliveryStatus === 'in-transit' ||
      record.deliveryStatus === 'partial' ||
      record.deliveryStatus === 'delayed'
    )
  }
  if (focus === 'invoice-watch') {
    return (
      (record.status === 'issued' ||
        record.status === 'partially-received' ||
        record.status === 'received') &&
      record.invoiceStatus !== 'posted'
    )
  }
  if (focus === 'materials') return record.costType === 'materials'
  if (focus === 'subcontractors') return record.vendorKind === 'subcontractor'
  if (focus === 'received') {
    return record.status === 'received' || record.status === 'closed'
  }
  return true
}

export function matchesPurchaseOrderSearch(
  record: BuildPurchaseOrderRecord,
  search?: string,
) {
  if (!search) return true
  const term = normalize(search)

  if (!term) return true

  return [
    record.projectName,
    record.clientName,
    record.vendorName,
    record.poNumber,
    record.title,
    record.phase,
    record.budgetCategory,
    record.status,
    record.nextAction,
    record.source,
    record.deliveryStatus,
    record.invoiceStatus,
    record.packetStatus,
    record.lienWaiverStatus,
    record.linkedChangeOrderTitle ?? '',
    ...record.linkedDocumentLabels,
    ...record.riskNotes,
    ...record.lineItems.map((line) => `${line.label} ${line.note} ${line.budgetCategory}`),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

function getAttentionTone(
  record: BuildPurchaseOrderRecord,
): PurchaseOrderWorkspaceItem['attentionTone'] {
  if (record.packetStatus === 'missing-docs' || record.deliveryStatus === 'delayed') {
    return 'danger'
  }

  if (
    record.status === 'approval-watch' ||
    record.invoiceStatus === 'waiting-vendor' ||
    record.lienWaiverStatus === 'needed'
  ) {
    return 'warning'
  }

  if (record.status === 'received' || record.status === 'closed') {
    return 'success'
  }

  if (record.status === 'ready-to-issue') {
    return 'info'
  }

  return 'neutral'
}

function buildAttentionNote(record: BuildPurchaseOrderRecord) {
  if (record.deliveryStatus === 'delayed') {
    return 'Delivery timing is slipping and the project schedule should treat this PO as a live constraint.'
  }

  if (record.packetStatus === 'missing-docs') {
    return 'Packet coverage is still incomplete, so this commitment should not issue as if it were ready.'
  }

  if (record.status === 'approval-watch') {
    return 'Approval posture is still the blocker between buyout intent and a committed project cost.'
  }

  if (
    (record.status === 'issued' ||
      record.status === 'partially-received' ||
      record.status === 'received') &&
    record.invoiceStatus !== 'posted'
  ) {
    return 'This PO is already shaping committed cost, but the vendor invoice still has to catch up to preserve cost clarity.'
  }

  if (record.status === 'ready-to-issue') {
    return 'The packet is close enough that the next move is to release the PO into the live buyout lane.'
  }

  if (record.status === 'draft') {
    return 'This commitment is still draft-only and should stay compact until the team explicitly opens it for release.'
  }

  return 'This committed-cost record is already flowing cleanly through project, vendor, and finance posture.'
}

function buildLineRollup(record: BuildPurchaseOrderRecord): PurchaseOrderLineView[] {
  return record.lineItems.map((line) => ({
    id: line.id,
    label: line.label,
    budgetCategory: line.budgetCategory,
    costType: line.costType,
    amount: line.amount,
    quantityLabel: `${line.quantity} ${line.unit}`,
    status:
      line.amount <= 0
        ? 'blocked'
        : record.status === 'draft' || record.status === 'approval-watch'
          ? 'watch'
          : 'ready',
    detail: `${line.quantity} ${line.unit} · ${formatCurrency(line.amount)} · ${line.note}`,
  }))
}

function buildPacketChecklist(
  record: BuildPurchaseOrderRecord,
  linkedVendorDocuments: BuildVendorDocumentDraft[],
  linkedProjectDocuments: BuildDocumentAggregate[],
): PurchaseOrderPacketItemView[] {
  const vendorComplianceReady = linkedVendorDocuments.some(
    (document) => document.status === 'current' || document.status === 'ready',
  )
  const backupReady =
    record.linkedDocumentLabels.length >= 2 ||
    linkedProjectDocuments.length > 0 ||
    linkedVendorDocuments.length > 0

  return [
    {
      id: `${record.id}-packet`,
      label: 'PO packet',
      detail: backupReady
        ? `${record.linkedDocumentLabels.length} linked packet labels and ${linkedProjectDocuments.length + linkedVendorDocuments.length} supporting records are available.`
        : 'The PO packet still needs backup before it should behave like a real commitment.',
      status: backupReady ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-approval`,
      label: 'Release posture',
      detail:
        record.status === 'draft'
          ? 'The PO is still a draft and should stay in compact prep mode.'
          : record.status === 'approval-watch'
            ? 'Approval still has to clear before the PO should issue.'
            : 'Release posture is clear enough for an issued or receiving record.',
      status:
        record.status === 'draft'
          ? 'blocked'
          : record.status === 'approval-watch'
            ? 'watch'
            : 'ready',
    },
    {
      id: `${record.id}-vendor`,
      label: 'Vendor packet',
      detail: vendorComplianceReady
        ? 'Current vendor compliance or agreement records are already visible.'
        : 'Vendor packet readiness is still too thin for a clean downstream finance trail.',
      status: vendorComplianceReady ? 'ready' : 'watch',
    },
    {
      id: `${record.id}-waiver`,
      label: 'Waiver posture',
      detail:
        record.lienWaiverStatus === 'received'
          ? 'Waiver posture is already closed.'
          : record.lienWaiverStatus === 'not-required'
            ? 'No waiver is required for this PO.'
            : 'A waiver should still be collected before this commitment is treated as fully clean.',
      status:
        record.lienWaiverStatus === 'needed'
          ? 'watch'
          : 'ready',
    },
    {
      id: `${record.id}-invoice`,
      label: 'Invoice carryover',
      detail:
        record.invoiceStatus === 'posted'
          ? `${formatCurrency(record.billedValue)} is already posted against this PO.`
          : record.invoiceStatus === 'ready'
            ? 'Invoice backup is ready to move into Finance.'
            : record.invoiceStatus === 'waiting-vendor'
              ? 'Vendor invoice is still lagging behind the commitment or receipt.'
              : 'Invoice posture has not started yet.',
      status:
        record.invoiceStatus === 'posted'
          ? 'ready'
          : record.invoiceStatus === 'ready' || record.invoiceStatus === 'waiting-vendor'
            ? 'watch'
            : 'blocked',
    },
  ]
}

function buildWorkflowPaths(record: BuildPurchaseOrderRecord): PurchaseOrderWorkflowPathItem[] {
  const base: PurchaseOrderWorkflowPathItem[] = [
    {
      id: `${record.id}-budget`,
      label: 'Project budget lane',
      detail: 'Keep the PO tied to the committed-cost picture inside Project Detail.',
      route: getProjectDetailPath(record.projectId, 'Budget'),
      status: 'ready',
    },
    {
      id: `${record.id}-team`,
      label: 'Project team / vendors',
      detail: 'Use the project lane for trade ownership, packet posture, and outside partner coordination.',
      route: getProjectDetailPath(record.projectId, 'Team / Vendors'),
      status: 'ready',
    },
    {
      id: `${record.id}-schedule`,
      label: 'Delivery board',
      detail: 'Delivery and arrival pressure should hand back into the scoped schedule lane, not drift away from the project.',
      route: getProjectDeliveryWatchPath(record.projectId),
      status:
        record.deliveryStatus === 'delayed' || record.deliveryStatus === 'partial'
          ? 'watch'
          : 'ready',
    },
    {
      id: `${record.id}-docs`,
      label: 'Project records',
      detail: 'Keep quotes, PO packets, waivers, and delivery backup visible in project docs.',
      route: getProjectDetailPath(record.projectId, 'Docs'),
      status: record.packetStatus === 'missing-docs' ? 'watch' : 'ready',
    },
    {
      id: `${record.id}-finance`,
      label: 'Finance overview',
      detail: 'Committed-cost control should stay lined up with job-cost, invoice, and reporting posture.',
      route: '/finance',
      status: record.invoiceStatus === 'posted' ? 'ready' : 'watch',
    },
  ]

  if (record.linkedChangeOrderTitle) {
    base.push({
      id: `${record.id}-change-order`,
      label: 'Linked change order',
      detail: `${record.linkedChangeOrderTitle} is part of the scope context for this PO.`,
      route: getProjectDetailPath(record.projectId, 'Change Orders'),
      status: 'watch',
    })
  }

  return base
}

export function buildPurchaseOrderWorkspaceItems(
  records: BuildPurchaseOrderRecord[],
  projects: BuildProjectAggregate[],
  vendors: BuildVendorAggregate[],
  financeRows: BuildFinanceAggregate[],
  vendorAssignments: BuildVendorAssignmentDraft[],
  vendorDocuments: BuildVendorDocumentDraft[],
  documents: BuildDocumentAggregate[],
): PurchaseOrderWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))
  const vendorMap = new Map(vendors.map((vendor) => [vendor.id, vendor]))
  const financeMap = new Map(financeRows.map((row) => [row.projectId, row]))

  return records
    .map((purchaseOrder) => {
      const linkedProject = projectMap.get(purchaseOrder.projectId) ?? null
      const linkedVendor = vendorMap.get(purchaseOrder.vendorId) ?? null
      const linkedFinance = financeMap.get(purchaseOrder.projectId) ?? null
      const linkedAssignments = vendorAssignments.filter(
        (assignment) =>
          assignment.vendorId === purchaseOrder.vendorId &&
          assignment.projectId === purchaseOrder.projectId,
      )
      const linkedVendorDocuments = vendorDocuments.filter(
        (document) =>
          document.vendorId === purchaseOrder.vendorId &&
          (!document.linkedProjectId || document.linkedProjectId === purchaseOrder.projectId),
      )
      const linkedProjectDocuments = documents.filter(
        (document) =>
          document.projectId === purchaseOrder.projectId &&
          (document.name.toLowerCase().includes('permit') ||
            document.name.toLowerCase().includes('fixture') ||
            document.name.toLowerCase().includes('cabinet') ||
            document.name.toLowerCase().includes('beam') ||
            document.category.toLowerCase().includes('finance')),
      )
      const packetChecklist = buildPacketChecklist(
        purchaseOrder,
        linkedVendorDocuments,
        linkedProjectDocuments,
      )
      const remainingValue = Math.max(purchaseOrder.amount - purchaseOrder.receivedValue, 0)

      return {
        purchaseOrder,
        linkedProject,
        linkedVendor,
        linkedFinance,
        linkedProjectDocuments,
        linkedVendorDocuments,
        linkedAssignments,
        approvalsWaiting: purchaseOrder.status === 'approval-watch',
        readyToIssue: purchaseOrder.status === 'ready-to-issue',
        deliveryWatch:
          purchaseOrder.deliveryStatus === 'scheduled' ||
          purchaseOrder.deliveryStatus === 'in-transit' ||
          purchaseOrder.deliveryStatus === 'partial' ||
          purchaseOrder.deliveryStatus === 'delayed',
        invoiceWatch:
          (purchaseOrder.status === 'issued' ||
            purchaseOrder.status === 'partially-received' ||
            purchaseOrder.status === 'received') &&
          purchaseOrder.invoiceStatus !== 'posted',
        waiverWatch: purchaseOrder.lienWaiverStatus === 'needed',
        packetReady: purchaseOrder.packetStatus === 'ready',
        receivedPercent:
          purchaseOrder.amount > 0 ? purchaseOrder.receivedValue / purchaseOrder.amount : 0,
        remainingValue,
        attentionTone: getAttentionTone(purchaseOrder),
        attentionNote: buildAttentionNote(purchaseOrder),
        lineRollup: buildLineRollup(purchaseOrder),
        packetChecklist,
        workflowPaths: buildWorkflowPaths(purchaseOrder),
      }
    })
    .sort((left, right) => left.purchaseOrder.nextActionDate.localeCompare(right.purchaseOrder.nextActionDate))
}

export function buildPurchaseOrderFocusSummary(
  items: PurchaseOrderWorkspaceItem[],
): PurchaseOrderWorkspaceView['focusSummary'] {
  const definitions: Array<{
    id: BuildPurchaseOrderFocus
    label: string
    detail: string
  }> = [
    { id: 'all', label: 'All', detail: 'Every visible PO and committed-cost record.' },
    {
      id: 'approval-watch',
      label: 'Approval Watch',
      detail: 'POs still waiting on release before they become real commitments.',
    },
    {
      id: 'ready-to-issue',
      label: 'Ready To Issue',
      detail: 'POs whose packet and scope posture are clean enough to release next.',
    },
    {
      id: 'delivery-watch',
      label: 'Delivery Watch',
      detail: 'Committed cost that is already affecting project timing or field readiness.',
    },
    {
      id: 'invoice-watch',
      label: 'Invoice Watch',
      detail: 'Issued or received commitments whose invoice trail still needs to catch up.',
    },
    {
      id: 'subcontractors',
      label: 'Subs',
      detail: 'Subcontractor commitments that need project and vendor visibility.',
    },
    {
      id: 'materials',
      label: 'Materials',
      detail: 'Material buyout and supplier commitments tied to schedule and packet readiness.',
    },
    {
      id: 'received',
      label: 'Received',
      detail: 'Delivered or closed commitments already shaping the live job-cost picture.',
    },
  ]

  return definitions.map((definition) => ({
    ...definition,
    count: items.filter((item) => matchesPurchaseOrderFocus(item.purchaseOrder, definition.id)).length,
  }))
}

export function buildPurchaseOrderProjectCoverage(
  items: PurchaseOrderWorkspaceItem[],
): PurchaseOrderWorkspaceView['projectCoverage'] {
  const projectMap = new Map<string, PurchaseOrderWorkspaceView['projectCoverage'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.purchaseOrder.projectId) ?? {
      projectId: item.purchaseOrder.projectId,
      projectName: item.purchaseOrder.projectName,
      clientName: item.purchaseOrder.clientName,
      currentPhase: item.linkedProject?.currentPhase ?? item.purchaseOrder.phase,
      totalOrders: 0,
      committedValue: 0,
      deliveryWatchCount: 0,
      invoiceWatchCount: 0,
      approvalWatchCount: 0,
    }

    current.totalOrders += 1
    current.committedValue += item.purchaseOrder.amount
    current.deliveryWatchCount += item.deliveryWatch ? 1 : 0
    current.invoiceWatchCount += item.invoiceWatch ? 1 : 0
    current.approvalWatchCount += item.approvalsWaiting ? 1 : 0
    projectMap.set(item.purchaseOrder.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => right.committedValue - left.committedValue)
}

export function buildPurchaseOrderVendorCoverage(
  items: PurchaseOrderWorkspaceItem[],
): PurchaseOrderWorkspaceView['vendorCoverage'] {
  const vendorMap = new Map<string, PurchaseOrderWorkspaceView['vendorCoverage'][number]>()

  items.forEach((item) => {
    const current = vendorMap.get(item.purchaseOrder.vendorId) ?? {
      vendorId: item.purchaseOrder.vendorId,
      vendorName: item.purchaseOrder.vendorName,
      vendorKind: item.purchaseOrder.vendorKind,
      paymentWatchStatus: item.linkedVendor?.paymentWatchStatus ?? 'watch',
      totalOrders: 0,
      committedValue: 0,
      deliveryWatchCount: 0,
      invoiceWatchCount: 0,
      packetReady: item.packetReady,
    }

    current.totalOrders += 1
    current.committedValue += item.purchaseOrder.amount
    current.deliveryWatchCount += item.deliveryWatch ? 1 : 0
    current.invoiceWatchCount += item.invoiceWatch ? 1 : 0
    current.packetReady = current.packetReady && item.packetReady
    vendorMap.set(item.purchaseOrder.vendorId, current)
  })

  return [...vendorMap.values()].sort((left, right) => right.committedValue - left.committedValue)
}

export function getPurchaseOrderProgressLabel(item: PurchaseOrderWorkspaceItem) {
  return `${formatPercent(item.receivedPercent)} received · ${formatCurrency(item.purchaseOrder.billedValue)} billed`
}
