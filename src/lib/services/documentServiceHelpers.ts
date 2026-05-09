import { buildPresetCoverageStatus, buildPresetPreviewItems } from './serviceConstants'
import type {
  BuildDocumentAggregate,
  BuildDocumentFocus,
  BuildProjectAggregate,
  BuildActivityEventRecord,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'
import type {
  DocumentHubView,
  DocumentPreviewDrilldownView,
} from './contracts'

export function matchesDocumentFocus(
  document: BuildDocumentAggregate,
  focus: BuildDocumentFocus,
) {
  if (focus === 'all') {
    return true
  }

  if (focus === 'critical') {
    return document.criticality === 'critical'
  }

  if (focus === 'permits') {
    return document.isPermitDocument
  }

  if (focus === 'cost-docs') {
    return document.isFinanceSensitive
  }

  if (focus === 'signed') {
    return document.isSigned
  }

  if (focus === 'photos') {
    return document.isPhoto
  }

  return document.readiness !== 'ready'
}

export function buildDocumentCategoryBreakdown(
  documents: BuildDocumentAggregate[],
): DocumentHubView['categoryBreakdown'] {
  const categoryMap = new Map<
    string,
    {
      category: string
      count: number
      criticalCount: number
      signedCount: number
      photoCount: number
    }
  >()

  documents.forEach((document) => {
    const existing = categoryMap.get(document.category)

    if (existing) {
      existing.count += 1
      existing.criticalCount += document.criticality === 'critical' ? 1 : 0
      existing.signedCount += document.isSigned ? 1 : 0
      existing.photoCount += document.isPhoto ? 1 : 0
      return
    }

    categoryMap.set(document.category, {
      category: document.category,
      count: 1,
      criticalCount: document.criticality === 'critical' ? 1 : 0,
      signedCount: document.isSigned ? 1 : 0,
      photoCount: document.isPhoto ? 1 : 0,
    })
  })

  return [...categoryMap.values()].sort((left, right) => right.count - left.count)
}

export function buildDocumentFocusSummary(
  documents: BuildDocumentAggregate[],
): DocumentHubView['focusSummary'] {
  const definitions: Array<{
    id: BuildDocumentFocus
    label: string
    detail: string
  }> = [
    {
      id: 'all',
      label: 'All Files',
      detail: 'Everything staged across project, client, field, and closeout contexts.',
    },
    {
      id: 'critical',
      label: 'Critical Docs',
      detail: 'Contracts, permits, billing backup, and closeout-critical records.',
    },
    {
      id: 'permits',
      label: 'Permits / Inspections',
      detail: 'Permit cards, inspection packets, and correction evidence.',
    },
    {
      id: 'cost-docs',
      label: 'Cost / Billing Docs',
      detail: 'Receipts, owner billing backup, contracts, and pricing support.',
    },
    {
      id: 'signed',
      label: 'Signed Docs',
      detail: 'Executed or signature-ready owner-facing records.',
    },
    {
      id: 'photos',
      label: 'Photos',
      detail: 'Field and progress imagery that still keeps source record context.',
    },
    {
      id: 'missing',
      label: 'Health Watch',
      detail: 'Records that still need signature, companion files, or follow-up.',
    },
  ]

  return definitions.map((definition) => ({
    ...definition,
    count: definition.id === 'all'
      ? documents.length
      : documents.filter((document) => matchesDocumentFocus(document, definition.id)).length,
  }))
}

export function buildDocumentGovernancePresetLanes(
  defaults: WorkspaceDefaultsRecord,
  summary: DocumentHubView['summary'],
  permissionSummary: DocumentHubView['permissionSummary'],
  governanceQueue: DocumentHubView['governanceQueue'],
  shareInvestigations: DocumentHubView['shareInvestigations'],
): DocumentHubView['governancePresetLanes'] {
  const criticalPreviewItems = buildPresetPreviewItems(
    governanceQueue
      .filter((entry) => entry.lane === 'critical-watch')
      .map(
        (entry) =>
          `${entry.title} · ${entry.projectName ?? entry.clientName ?? 'Document watch'}`,
      ),
  )
  const ownerSharePreviewItems = buildPresetPreviewItems(
    shareInvestigations
      .filter((entry) => entry.visibility === 'owner-share')
      .map((entry) => `${entry.title} · ${entry.ownerLabel}`),
  )
  const privateFinancePreviewItems = buildPresetPreviewItems(
    governanceQueue
      .filter((entry) => entry.lane === 'private-finance')
      .map(
        (entry) =>
          `${entry.title} · ${entry.projectName ?? entry.clientName ?? 'Private finance watch'}`,
      ),
  )

  return [
    {
      id: 'critical-doc-watch',
      title: 'Critical document watch preset',
      detail:
        'Keeps signature, companion-file, and high-risk construction document follow-through visible in the finder and project hubs.',
      metricLabel: 'Missing critical documents',
      metricValue: summary.missingCriticalDocuments,
      status: buildPresetCoverageStatus(
        defaults.documentGovernanceKeys,
        'critical-doc-watch',
        summary.missingCriticalDocuments,
      ),
      previewItems: criticalPreviewItems,
      route: '/settings?editor=document-governance',
    },
    {
      id: 'owner-share-review',
      title: 'Owner-share review preset',
      detail:
        'Stages owner packet review and sharing posture without allowing live share links, remote delivery, or public storage exposure.',
      metricLabel: 'Blocked owner-share items',
      metricValue: permissionSummary.blockedShareItems,
      status: buildPresetCoverageStatus(
        defaults.documentGovernanceKeys,
        'owner-share-review',
        permissionSummary.blockedShareItems,
      ),
      previewItems: ownerSharePreviewItems,
      route: '/settings?editor=document-governance',
    },
    {
      id: 'private-finance-docs',
      title: 'Private finance-doc preset',
      detail:
        'Keeps finance-sensitive receipts, billing backup, and cost records inside the stricter visibility lane while governance stays local-only.',
      metricLabel: 'Private finance documents',
      metricValue: permissionSummary.financeSensitivePrivate,
      status: buildPresetCoverageStatus(
        defaults.documentGovernanceKeys,
        'private-finance-docs',
        permissionSummary.financeSensitivePrivate,
      ),
      previewItems: privateFinancePreviewItems,
      route: '/settings?editor=document-governance',
    },
  ]
}

export function buildDocumentProjectHubs(
  projects: BuildProjectAggregate[],
  documents: BuildDocumentAggregate[],
): DocumentHubView['projectHubs'] {
  return projects
    .map((project) => {
      const projectDocuments = documents.filter((document) => document.projectId === project.id)
      const signedContractPresent = projectDocuments.some(
        (document) =>
          document.isSigned &&
          (document.category.includes('Contract') || document.name.toLowerCase().includes('contract')),
      )
      const permitPresent =
        project.permits.length === 0 ||
        projectDocuments.some((document) => document.isPermitDocument)
      const financeBackupPresent =
        project.finance.actualCost === 0 ||
        projectDocuments.some((document) => document.isFinanceSensitive)
      const closeoutPacketPresent =
        project.status !== 'Closeout' && project.percentComplete < 85
          ? true
          : projectDocuments.some(
              (document) =>
                document.sourceType === 'Closeout' || document.bucketKey === 'closeout-files',
            )

      const missingItems = [
        !signedContractPresent ? 'Signed owner contract or approval package' : null,
        !permitPresent ? 'Permit / inspection packet' : null,
        !financeBackupPresent ? 'Receipt or cost-backup record' : null,
        !closeoutPacketPresent ? 'Closeout packet or signed completion docs' : null,
      ].filter(Boolean) as string[]

      const latestUpload = [...projectDocuments]
        .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))[0]?.uploadedOn

      return {
        projectId: project.id,
        projectName: project.name,
        clientName: project.clientName,
        currentPhase: project.currentPhase,
        documentCount: projectDocuments.length,
        financeDocumentCount: projectDocuments.filter((document) => document.isFinanceSensitive)
          .length,
        permitDocumentCount: projectDocuments.filter((document) => document.isPermitDocument)
          .length,
        signedDocumentCount: projectDocuments.filter((document) => document.isSigned).length,
        photoDocumentCount: projectDocuments.filter((document) => document.isPhoto).length,
        latestUpload,
        missingItems,
        health:
          missingItems.length >= 2
            ? ('missing' as const)
            : missingItems.length === 1
              ? ('watch' as const)
              : ('healthy' as const),
      }
    })
    .sort((left, right) => {
      const rank = { missing: 0, watch: 1, healthy: 2 }
      const statusDelta = rank[left.health] - rank[right.health]

      if (statusDelta !== 0) {
        return statusDelta
      }

      return (right.latestUpload ?? '').localeCompare(left.latestUpload ?? '')
    })
}

export function buildDocumentHealthChecks(
  projectHubs: DocumentHubView['projectHubs'],
): DocumentHubView['healthChecks'] {
  const rows = projectHubs.map((project) => ({
    id: `doc-health-${project.projectId}`,
    projectId: project.projectId,
    title: project.projectName,
    detail:
      project.missingItems.length > 0
        ? project.missingItems.join(' · ')
        : 'Critical document coverage is currently in place for this project hub.',
    status: project.health,
  }))

  const attentionRows = rows.filter((row) => row.status !== 'healthy')
  return (attentionRows.length ? attentionRows : rows).slice(0, 6)
}

export function isDocumentAuditWatch(document: BuildDocumentAggregate) {
  return (
    (document.criticality === 'critical' && document.readiness !== 'ready') ||
    (document.isFinanceSensitive && document.visibilityDraft !== 'private') ||
    (document.visibilityDraft === 'owner-share' &&
      (!document.isSigned || document.readiness !== 'ready'))
  )
}

export function buildDocumentPermissionSummary(
  documents: BuildDocumentAggregate[],
): DocumentHubView['permissionSummary'] {
  return {
    privateDocuments: documents.filter((document) => document.visibilityDraft === 'private')
      .length,
    workspaceDocuments: documents.filter(
      (document) => document.visibilityDraft === 'workspace',
    ).length,
    ownerShareDocuments: documents.filter(
      (document) => document.visibilityDraft === 'owner-share',
    ).length,
    financeSensitivePrivate: documents.filter(
      (document) =>
        document.isFinanceSensitive && document.visibilityDraft === 'private',
    ).length,
    blockedShareItems: documents.filter(
      (document) =>
        document.visibilityDraft === 'owner-share' &&
        (!document.isSigned || document.readiness !== 'ready'),
    ).length,
    auditWatchItems: documents.filter(isDocumentAuditWatch).length,
  }
}

export function buildDocumentPermissionLanes(
  summary: DocumentHubView['permissionSummary'],
): DocumentHubView['permissionLanes'] {
  return [
    {
      id: 'private',
      label: 'Private files',
      count: summary.privateDocuments,
      detail: `${summary.financeSensitivePrivate} finance-sensitive or agreement records remain private-first in the current local model.`,
      status: summary.privateDocuments > 0 ? 'healthy' : 'watch',
    },
    {
      id: 'workspace',
      label: 'Workspace visible',
      count: summary.workspaceDocuments,
      detail:
        'Internal project and field records can roll into workspace hubs without bypassing source-record ownership.',
      status: summary.workspaceDocuments > 0 ? 'healthy' : 'watch',
    },
    {
      id: 'owner-share',
      label: 'Owner-share draft',
      count: summary.ownerShareDocuments,
      detail:
        summary.blockedShareItems > 0
          ? `${summary.blockedShareItems} owner-share packet item(s) still need signature or readiness coverage before controlled sharing can open later.`
          : 'Owner-share packet structure is staged locally and waiting on a future Build-only backend.',
      status:
        summary.ownerShareDocuments === 0
          ? 'missing'
          : summary.blockedShareItems > 0
            ? 'watch'
            : 'healthy',
    },
    {
      id: 'audit-watch',
      label: 'Audit watch',
      count: summary.auditWatchItems,
      detail:
        summary.auditWatchItems > 0
          ? 'Critical, owner-share, or visibility-sensitive records still need tighter readiness or admin review.'
          : 'No critical document governance issues are currently surfacing in the visible set.',
      status: summary.auditWatchItems > 0 ? 'watch' : 'healthy',
    },
  ]
}

export function getDocumentAuditStatusFromEvent(
  event: BuildActivityEventRecord,
): DocumentHubView['auditTrail'][number]['status'] {
  const normalized = `${event.summary} ${event.detail}`.toLowerCase()

  if (normalized.includes('blocked') || normalized.includes('locked')) {
    return 'blocked'
  }

  if (event.severity === 'warning' || event.severity === 'danger') {
    return 'watch'
  }

  return 'ready'
}

export function getDocumentMatchForEvent(
  event: BuildActivityEventRecord,
  documents: BuildDocumentAggregate[],
) {
  const normalizedTarget = event.targetLabel.toLowerCase()

  return documents.find((document) => {
    const candidates = [
      document.name,
      document.sourceLabel,
      document.projectName,
      document.clientName,
      document.category,
    ].filter(Boolean) as string[]

    return candidates.some((candidate) => {
      const normalizedCandidate = candidate.toLowerCase()

      return (
        normalizedTarget.includes(normalizedCandidate) ||
        normalizedCandidate.includes(normalizedTarget)
      )
    })
  })
}

export function buildDocumentAuditTrail(
  documents: BuildDocumentAggregate[],
  events: BuildActivityEventRecord[],
): DocumentHubView['auditTrail'] {
  const eventRows = events
    .filter((event) => event.category === 'documents' || event.moduleKey === 'documents')
    .map((event) => {
      const linkedDocument = getDocumentMatchForEvent(event, documents)

      return {
        id: event.id,
        date: event.eventDate,
        title: event.summary,
        detail: event.detail,
        actorName: event.actorName,
        visibility:
          event.visibility === 'admin'
            ? ('admin' as const)
            : (linkedDocument?.visibilityDraft ?? 'workspace'),
        status: getDocumentAuditStatusFromEvent(event),
        documentId: linkedDocument?.id,
        documentName: linkedDocument?.name,
        projectId: linkedDocument?.projectId,
      }
    })

  const uploadRows = [...documents]
    .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
    .slice(0, 5)
    .map((document) => ({
      id: `document-upload-${document.id}`,
      date: document.uploadedOn,
      title: `${document.name} staged`,
      detail: `${document.sourceLabel} · ${document.category} · ${document.projectLevelVisible ? 'project hub visible' : 'source record only'}`,
      actorName: document.uploadedBy,
      visibility: document.visibilityDraft,
      status:
        document.readiness === 'ready'
          ? ('ready' as const)
          : ('watch' as const),
      documentId: document.id,
      documentName: document.name,
      projectId: document.projectId,
    }))

  return [...eventRows, ...uploadRows]
    .sort((left, right) => right.date.localeCompare(left.date))
    .slice(0, 8)
}

export function getDocumentShareStatus(
  document: BuildDocumentAggregate,
): DocumentPreviewDrilldownView['shareStatus'] {
  if (
    document.visibilityDraft === 'owner-share' &&
    (!document.isSigned || document.readiness !== 'ready')
  ) {
    return 'blocked'
  }

  if (document.isFinanceSensitive && document.visibilityDraft !== 'private') {
    return 'blocked'
  }

  if (document.visibilityDraft === 'owner-share') {
    return 'watch'
  }

  return 'ready'
}

export function getDocumentGovernanceStatus(
  document: BuildDocumentAggregate,
): DocumentPreviewDrilldownView['governanceStatus'] {
  if (getDocumentShareStatus(document) === 'blocked') {
    return 'blocked'
  }

  if (document.criticality === 'critical' && document.readiness !== 'ready') {
    return 'watch'
  }

  if (document.readiness !== 'ready') {
    return 'watch'
  }

  return 'ready'
}

export function buildDocumentNextActions(
  document: BuildDocumentAggregate,
  projectHubHealth?: 'healthy' | 'watch' | 'missing',
): DocumentPreviewDrilldownView['nextActions'] {
  const actions: DocumentPreviewDrilldownView['nextActions'] = []

  if (document.readiness !== 'ready') {
    actions.push({
      id: `${document.id}-readiness`,
      title:
        document.readiness === 'missing-signature'
          ? 'Complete signature coverage'
          : document.readiness === 'missing-companion'
            ? 'Attach companion backup'
            : 'Resolve document readiness',
      detail:
        document.readiness === 'missing-signature'
          ? 'This document cannot move deeper into owner-share or packet posture until signatures are complete.'
          : document.readiness === 'missing-companion'
            ? 'The source record is present, but companion backup still needs to be staged.'
            : 'The current readiness state still needs local follow-through before governance posture is stable.',
      status:
        document.readiness === 'missing-signature' ||
        document.readiness === 'missing-companion'
          ? 'blocked'
          : 'watch',
    })
  }

  if (
    document.visibilityDraft === 'owner-share' &&
    (!document.isSigned || document.readiness !== 'ready')
  ) {
    actions.push({
      id: `${document.id}-share`,
      title: 'Hold owner-share release',
      detail:
        'Owner-share posture is staged locally, but this file still needs signed and ready coverage before a future controlled share path can open.',
      status: 'blocked',
    })
  }

  if (document.isFinanceSensitive && document.visibilityDraft !== 'private') {
    actions.push({
      id: `${document.id}-finance-private`,
      title: 'Move finance backup back to private-first posture',
      detail:
        'Finance-sensitive support should stay in the private lane until a future permission-backed sharing model exists.',
      status: 'blocked',
    })
  }

  if (document.projectLevelVisible && projectHubHealth && projectHubHealth !== 'healthy') {
    actions.push({
      id: `${document.id}-hub`,
      title: 'Review broader project-hub exposure',
      detail:
        'The file rolls into a project hub that still has missing or watch-level document health, so the broader hub context needs review.',
      status: 'watch',
    })
  }

  if (!actions.length) {
    actions.push({
      id: `${document.id}-stable`,
      title: 'Governance posture is stable',
      detail:
        'This file is currently aligned to source-record ownership, visibility posture, and local readiness expectations.',
      status: 'ready',
    })
  }

  return actions.slice(0, 4)
}

export function buildDocumentDrilldowns(
  documents: BuildDocumentAggregate[],
  projectHubs: DocumentHubView['projectHubs'],
  auditTrail: DocumentHubView['auditTrail'],
): DocumentHubView['documentDrilldowns'] {
  const projectHubMap = new Map(projectHubs.map((hub) => [hub.projectId, hub]))

  return documents.map((document) => {
    const linkedProjectHub = document.projectId
      ? projectHubMap.get(document.projectId)
      : undefined
    const linkedAuditEvents = auditTrail
      .filter(
        (entry) =>
          entry.documentId === document.id ||
          (document.projectId ? entry.projectId === document.projectId : false),
      )
      .slice(0, 4)
    const siblingDocuments = documents
      .filter((entry) => entry.id !== document.id)
      .filter((entry) => {
        if (entry.sourceRecordId === document.sourceRecordId) {
          return true
        }

        if (document.projectId && entry.projectId === document.projectId) {
          return true
        }

        if (document.clientId && entry.clientId === document.clientId) {
          return true
        }

        return false
      })
      .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
      .slice(0, 4)
      .map((entry) => ({
        id: entry.id,
        name: entry.name,
        category: entry.category,
        uploadedOn: entry.uploadedOn,
        readiness: entry.readiness,
        relationLabel:
          entry.sourceRecordId === document.sourceRecordId
            ? 'same source record'
            : entry.projectId === document.projectId
              ? 'same project hub'
              : 'same client context',
      }))

    return {
      documentId: document.id,
      governanceStatus: getDocumentGovernanceStatus(document),
      shareStatus: getDocumentShareStatus(document),
      sourceOwnershipLabel: `${document.sourceType} / ${document.sourceLabel}`,
      projectHubLabel: document.projectLevelVisible
        ? 'Source record stays authoritative while this file also rolls into the broader project hub.'
        : 'This file stays source-record first only and does not currently roll into the broader project hub.',
      projectHubHealth: linkedProjectHub?.health,
      linkedAuditEvents,
      siblingDocuments,
      nextActions: buildDocumentNextActions(document, linkedProjectHub?.health),
    }
  })
}

export function buildDocumentGovernanceQueue(
  documents: BuildDocumentAggregate[],
  auditTrail: DocumentHubView['auditTrail'],
  projectHubs: DocumentHubView['projectHubs'],
): DocumentHubView['governanceQueue'] {
  const projectHubMap = new Map(projectHubs.map((hub) => [hub.projectId, hub]))
  const items: DocumentHubView['governanceQueue'] = []

  documents.forEach((document) => {
    const projectHub = document.projectId ? projectHubMap.get(document.projectId) : undefined

    if (document.criticality === 'critical' && document.readiness !== 'ready') {
      items.push({
        id: `${document.id}-critical`,
        documentId: document.id,
        lane: 'critical-watch',
        title: document.name,
        detail:
          document.readiness === 'missing-signature'
            ? 'Critical file still needs signature coverage before it is governance-stable.'
            : 'Critical file still needs companion backup or readiness follow-through.',
        status:
          document.readiness === 'missing-signature' ||
          document.readiness === 'missing-companion'
            ? 'blocked'
            : 'watch',
        visibility: document.visibilityDraft,
        projectName: document.projectName,
        clientName: document.clientName,
        updatedAt: document.uploadedOn,
      })
    }

    if (
      document.visibilityDraft === 'owner-share' &&
      (!document.isSigned || document.readiness !== 'ready')
    ) {
      items.push({
        id: `${document.id}-owner-share`,
        documentId: document.id,
        lane: 'owner-share-review',
        title: document.name,
        detail:
          'Owner-share posture is staged, but this file still needs signed and ready coverage before controlled sharing can open later.',
        status: 'blocked',
        visibility: document.visibilityDraft,
        projectName: document.projectName,
        clientName: document.clientName,
        updatedAt: document.uploadedOn,
      })
    }

    if (document.isFinanceSensitive && document.visibilityDraft !== 'private') {
      items.push({
        id: `${document.id}-finance-private`,
        documentId: document.id,
        lane: 'private-finance',
        title: document.name,
        detail:
          'Finance-sensitive support is sitting outside the private lane and needs tighter governance posture.',
        status: 'blocked',
        visibility: document.visibilityDraft,
        projectName: document.projectName,
        clientName: document.clientName,
        updatedAt: document.uploadedOn,
      })
    }

    if (document.projectLevelVisible && projectHub && projectHub.health !== 'healthy') {
      items.push({
        id: `${document.id}-hub`,
        documentId: document.id,
        lane: 'hub-rollup',
        title: document.name,
        detail:
          projectHub.health === 'missing'
            ? `${projectHub.projectName} still has missing critical hub coverage while this file is visible in the broader rollup.`
            : `${projectHub.projectName} is still in watch posture, so this broader hub-visible file needs review in context.`,
        status: projectHub.health === 'missing' ? 'blocked' : 'watch',
        visibility: document.visibilityDraft,
        projectName: document.projectName,
        clientName: document.clientName,
        updatedAt: document.uploadedOn,
      })
    }
  })

  auditTrail
    .filter((entry) => entry.status !== 'ready')
    .forEach((entry) => {
      const linkedDocument = documents.find((document) => document.id === entry.documentId)

      if (!linkedDocument) {
        return
      }

      items.push({
        id: `audit-${entry.id}`,
        documentId: linkedDocument.id,
        lane: 'audit-watch',
        title: linkedDocument.name,
        detail: entry.detail,
        status: entry.status,
        visibility: linkedDocument.visibilityDraft,
        projectName: linkedDocument.projectName,
        clientName: linkedDocument.clientName,
        updatedAt: entry.date,
      })
    })

  return items
    .sort((left, right) => {
      const statusWeight = { blocked: 3, watch: 2, ready: 1 }

      if (statusWeight[left.status] !== statusWeight[right.status]) {
        return statusWeight[right.status] - statusWeight[left.status]
      }

      return right.updatedAt.localeCompare(left.updatedAt)
    })
    .slice(0, 12)
}

export function buildDocumentShareInvestigations(
  documents: BuildDocumentAggregate[],
  auditTrail: DocumentHubView['auditTrail'],
): DocumentHubView['shareInvestigations'] {
  const documentRows: DocumentHubView['shareInvestigations'] = documents
    .filter(
      (document) =>
        document.visibilityDraft === 'owner-share' ||
        (document.isFinanceSensitive && document.visibilityDraft !== 'private'),
    )
    .map((document) => ({
      id: `share-${document.id}`,
      documentId: document.id,
      title: document.name,
      detail:
        document.visibilityDraft === 'owner-share'
          ? !document.isSigned || document.readiness !== 'ready'
            ? 'Owner-share packet still needs signature or readiness backup before release can ever open.'
            : 'Owner-share packet is staged and waiting on future controlled delivery infrastructure.'
          : 'Finance-sensitive support still needs to be kept private-first until permission-backed sharing exists.',
      ownerLabel:
        document.visibilityDraft === 'owner-share'
          ? 'Owner packet review'
          : 'Finance governance',
      visibility: document.visibilityDraft,
      status:
        document.visibilityDraft === 'owner-share'
          ? !document.isSigned || document.readiness !== 'ready'
            ? 'blocked'
            : 'watch'
          : 'blocked',
      updatedAt: document.uploadedOn,
    }))

  const auditRows: DocumentHubView['shareInvestigations'] = auditTrail
    .filter(
      (entry) =>
        entry.visibility === 'owner-share' ||
        entry.visibility === 'admin' ||
        entry.status !== 'ready',
    )
    .map((entry) => ({
      id: `share-audit-${entry.id}`,
      documentId: entry.documentId,
      title: entry.title,
      detail: entry.detail,
      ownerLabel: entry.actorName,
      visibility: entry.visibility,
      status: entry.status,
      updatedAt: entry.date,
    }))

  return [...documentRows, ...auditRows]
    .sort((left, right) => {
      const statusWeight = { blocked: 3, watch: 2, ready: 1 }

      if (statusWeight[left.status] !== statusWeight[right.status]) {
        return statusWeight[right.status] - statusWeight[left.status]
      }

      return right.updatedAt.localeCompare(left.updatedAt)
    })
    .slice(0, 10)
}
