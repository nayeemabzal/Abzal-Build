import { TODAY, getDaysUntil } from './serviceConstants'
import type {
  PermitInspectionWorkspaceItem,
  PermitWorkspaceItem,
  PermitWorkspaceView,
} from './contracts'
import type {
  BuildDocumentAggregate,
  BuildPermitAggregate,
  BuildProjectAggregate,
  BuildPermitQuery,
} from '../data/backendTypes'

export function isPermitExpiringSoon(expirationDate: string) {
  const daysUntil = getDaysUntil(expirationDate)
  return daysUntil >= 0 && daysUntil <= 45
}

export function isInspectionScheduled(result: string, scheduledDate: string) {
  return result.toLowerCase().includes('scheduled') || scheduledDate >= TODAY
}

export function isInspectionPassed(result: string) {
  const normalized = result.toLowerCase()
  return normalized.includes('passed') || normalized === 'approved'
}

export function isInspectionCorrectionResult(result: string, correctionCount: number) {
  const normalized = result.toLowerCase()
  return (
    correctionCount > 0 ||
    normalized.includes('correction') ||
    normalized.includes('failed')
  )
}

export function isFinalInspectionType(inspectionType: string) {
  const normalized = inspectionType.toLowerCase()
  return (
    normalized.includes('final') ||
    normalized.includes('closeout') ||
    normalized.includes('certificate')
  )
}

export function matchesPermitDocument(
  document: BuildDocumentAggregate,
  permit: BuildPermitAggregate,
  project: BuildProjectAggregate,
  inspectionType?: string,
) {
  if (document.projectId !== permit.projectId || !document.isPermitDocument) {
    return false
  }

  const documentText = `${document.name} ${document.category} ${document.sourceLabel}`.toLowerCase()
  const permitType = permit.permitType.toLowerCase()
  const permitNumber = permit.permitNumber.toLowerCase()

  if (inspectionType) {
    const inspectionLabel = inspectionType.toLowerCase()
    return (
      documentText.includes(inspectionLabel) ||
      document.linkedRecords.some((record) =>
        `${record.label} ${record.note}`.toLowerCase().includes(inspectionLabel),
      )
    )
  }

  if (documentText.includes(permitType) || documentText.includes(permitNumber)) {
    return true
  }

  if (project.permits.length === 1) {
    return true
  }

  return permit.inspections.some((inspection) =>
    documentText.includes(inspection.inspectionType.toLowerCase()),
  )
}

export function buildPermitInspectionItems(
  permit: BuildPermitAggregate,
  project: BuildProjectAggregate,
  documents: BuildDocumentAggregate[],
): PermitInspectionWorkspaceItem[] {
  const closeoutLinked =
    project.status === 'Closeout' ||
    project.currentPhase.toLowerCase().includes('closeout') ||
    project.percentComplete >= 85

  return permit.inspections
    .map((inspection) => {
      const correctionCount = inspection.corrections.length
      const linkedDocuments = documents.filter((document) =>
        matchesPermitDocument(document, permit, project, inspection.inspectionType),
      )

      const attentionTone =
        isInspectionCorrectionResult(inspection.result, correctionCount)
          ? ('danger' as const)
          : isInspectionScheduled(inspection.result, inspection.scheduledDate)
            ? ('warning' as const)
            : isInspectionPassed(inspection.result)
              ? ('success' as const)
              : closeoutLinked && isFinalInspectionType(inspection.inspectionType)
                ? ('info' as const)
                : ('neutral' as const)

      return {
        id: inspection.id,
        permitId: permit.id,
        projectId: permit.projectId,
        projectName: permit.projectName,
        clientName: project.clientName,
        permitType: permit.permitType,
        permitStatus: permit.status,
        inspectionType: inspection.inspectionType,
        requestedDate: inspection.requestedDate,
        scheduledDate: inspection.scheduledDate,
        result: inspection.result,
        inspectorNotes: inspection.inspectorNotes,
        correctionCount,
        reinspectionDate: inspection.reinspectionDate,
        linkedUploads: inspection.linkedUploads,
        documentCount: linkedDocuments.length,
        closeoutLinked,
        attentionTone,
      }
    })
    .sort((left, right) => {
      const leftScore =
        (left.correctionCount > 0 ? 300 : 0) +
        (isInspectionScheduled(left.result, left.scheduledDate) ? 180 : 0) +
        (left.closeoutLinked ? 30 : 0)
      const rightScore =
        (right.correctionCount > 0 ? 300 : 0) +
        (isInspectionScheduled(right.result, right.scheduledDate) ? 180 : 0) +
        (right.closeoutLinked ? 30 : 0)

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return right.scheduledDate.localeCompare(left.scheduledDate)
    })
}

export function buildPermitWorkspaceItems(
  permits: BuildPermitAggregate[],
  projects: BuildProjectAggregate[],
  documents: BuildDocumentAggregate[],
): PermitWorkspaceItem[] {
  const projectMap = new Map(projects.map((project) => [project.id, project]))

  return permits
    .map((permit) => {
      const project = projectMap.get(permit.projectId)

      if (!project) {
        return null
      }

      const linkedDocuments = documents
        .filter((document) => matchesPermitDocument(document, permit, project))
        .sort((left, right) => right.uploadedOn.localeCompare(left.uploadedOn))
      const inspections = buildPermitInspectionItems(permit, project, documents)
      const correctionCount = inspections.reduce(
        (total, inspection) => total + inspection.correctionCount,
        0,
      )
      const scheduledInspectionCount = inspections.filter((inspection) =>
        isInspectionScheduled(inspection.result, inspection.scheduledDate),
      ).length
      const passedInspectionCount = inspections.filter((inspection) =>
        isInspectionPassed(inspection.result),
      ).length
      const expiringSoon = isPermitExpiringSoon(permit.expirationDate)
      const closeoutLinked =
        project.status === 'Closeout' ||
        project.currentPhase.toLowerCase().includes('closeout') ||
        project.percentComplete >= 85
      const finalApprovalPending =
        permit.status !== 'Closed' &&
        inspections.some(
          (inspection) =>
            isFinalInspectionType(inspection.inspectionType) &&
            !isInspectionPassed(inspection.result),
        )
      const documentWatch =
        linkedDocuments.length === 0 ||
        inspections.some(
          (inspection) =>
            (inspection.linkedUploads.length > 0 || inspection.correctionCount > 0) &&
            inspection.documentCount === 0,
        )

      const attentionTone =
        correctionCount > 0
          ? ('danger' as const)
          : documentWatch || expiringSoon || finalApprovalPending || scheduledInspectionCount > 0
            ? ('warning' as const)
            : passedInspectionCount === permit.inspections.length
              ? ('success' as const)
              : ('info' as const)

      return {
        permit,
        clientName: project.clientName,
        currentPhase: project.currentPhase,
        linkedDocuments,
        inspections,
        scheduledInspectionCount,
        passedInspectionCount,
        correctionCount,
        expiringSoon,
        finalApprovalPending,
        documentWatch,
        closeoutLinked,
        attentionTone,
      }
    })
    .filter(Boolean)
    .sort((left, right) => {
      const leftItem = left as PermitWorkspaceItem
      const rightItem = right as PermitWorkspaceItem
      const leftScore =
        (leftItem.correctionCount > 0 ? 300 : 0) +
        (leftItem.documentWatch ? 180 : 0) +
        (leftItem.finalApprovalPending ? 150 : 0) +
        (leftItem.expiringSoon ? 120 : 0) +
        leftItem.scheduledInspectionCount * 30
      const rightScore =
        (rightItem.correctionCount > 0 ? 300 : 0) +
        (rightItem.documentWatch ? 180 : 0) +
        (rightItem.finalApprovalPending ? 150 : 0) +
        (rightItem.expiringSoon ? 120 : 0) +
        rightItem.scheduledInspectionCount * 30

      if (leftScore !== rightScore) {
        return rightScore - leftScore
      }

      return rightItem.permit.expirationDate.localeCompare(leftItem.permit.expirationDate)
    }) as PermitWorkspaceItem[]
}

export function matchesPermitFocus(item: PermitWorkspaceItem, focus: BuildPermitQuery['focus']) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'scheduled') {
    return item.scheduledInspectionCount > 0
  }

  if (focus === 'corrections') {
    return item.correctionCount > 0
  }

  if (focus === 'expiring') {
    return item.expiringSoon
  }

  if (focus === 'final-approval') {
    return item.finalApprovalPending
  }

  return item.documentWatch
}

export function matchesPermitSearch(item: PermitWorkspaceItem, search?: string) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return [
    item.permit.projectName,
    item.clientName,
    item.currentPhase,
    item.permit.permitType,
    item.permit.permitNumber,
    item.permit.issuedBy,
    item.permit.status,
    ...item.inspections.map(
      (inspection) =>
        `${inspection.inspectionType} ${inspection.result} ${inspection.inspectorNotes} ${inspection.linkedUploads.join(' ')}`,
    ),
    ...item.linkedDocuments.map(
      (document) =>
        `${document.name} ${document.category} ${document.sourceLabel} ${document.uploadedBy}`,
    ),
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function buildPermitProjectSnapshots(
  items: PermitWorkspaceItem[],
): PermitWorkspaceView['projectSnapshots'] {
  const projectMap = new Map<string, PermitWorkspaceView['projectSnapshots'][number]>()

  items.forEach((item) => {
    const current = projectMap.get(item.permit.projectId) ?? {
      projectId: item.permit.projectId,
      projectName: item.permit.projectName,
      clientName: item.clientName,
      currentPhase: item.currentPhase,
      openPermits: 0,
      scheduledInspections: 0,
      correctionItems: 0,
      expiringSoon: 0,
      finalApprovalPending: 0,
    }

    current.openPermits += item.permit.status !== 'Closed' ? 1 : 0
    current.scheduledInspections += item.scheduledInspectionCount
    current.correctionItems += item.correctionCount
    current.expiringSoon += item.expiringSoon ? 1 : 0
    current.finalApprovalPending += item.finalApprovalPending ? 1 : 0
    projectMap.set(item.permit.projectId, current)
  })

  return [...projectMap.values()].sort((left, right) => {
    const leftScore =
      left.correctionItems * 5 + left.scheduledInspections * 3 + left.finalApprovalPending * 2
    const rightScore =
      right.correctionItems * 5 + right.scheduledInspections * 3 + right.finalApprovalPending * 2

    if (leftScore !== rightScore) {
      return rightScore - leftScore
    }

    return right.projectName.localeCompare(left.projectName)
  })
}
