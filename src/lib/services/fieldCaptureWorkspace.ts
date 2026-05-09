import type {
  BuildFieldCaptureFocus,
  BuildFieldCaptureRecord,
} from '../data/backendTypes'
import type {
  FieldCaptureWorkspaceItem,
  FieldCaptureWorkspaceView,
} from './contracts'

export function matchesFieldCaptureSearch(
  capture: BuildFieldCaptureRecord,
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
    capture.projectName,
    capture.clientName,
    capture.captureType,
    capture.phase,
    capture.title,
    capture.status,
    capture.markupStatus,
    capture.deviceLabel,
    capture.capturedBy,
    capture.nextAction,
    capture.note,
  ]
    .join(' ')
    .toLowerCase()
    .includes(term)
}

export function matchesFieldCaptureFocus(
  capture: BuildFieldCaptureRecord,
  focus: BuildFieldCaptureFocus | undefined,
) {
  if (!focus || focus === 'all') {
    return true
  }

  if (focus === 'ready-offline') {
    return capture.offlineReady
  }

  if (focus === 'markup-watch') {
    return capture.markupStatus === 'in-progress' || capture.markupStatus === 'needs-review'
  }

  if (focus === 'sync-watch') {
    return capture.status === 'sync-watch' || capture.syncBlocked
  }

  if (focus === 'inspection-proof') {
    return capture.captureType === 'inspection-proof'
  }

  if (focus === 'delivery-proof') {
    return capture.captureType === 'delivery-proof'
  }

  if (focus === 'punch-proof') {
    return capture.captureType === 'punch-proof'
  }

  return capture.captureType === 'walkthrough'
}

export function getFieldCaptureAttentionTone(
  capture: BuildFieldCaptureRecord,
): FieldCaptureWorkspaceItem['attentionTone'] {
  if (capture.status === 'sync-watch' || capture.syncBlocked) {
    return 'danger'
  }

  if (capture.status === 'markup-watch' || capture.markupStatus === 'needs-review') {
    return 'warning'
  }

  if (capture.captureType === 'inspection-proof' || capture.captureType === 'punch-proof') {
    return 'info'
  }

  return 'success'
}

export function getFieldCaptureAttentionNote(capture: BuildFieldCaptureRecord) {
  if (capture.status === 'sync-watch' || capture.syncBlocked) {
    return 'Offline capture is staged, but sync or packet linkage still needs review before the proof can be treated as fully settled.'
  }

  if (capture.status === 'markup-watch' || capture.markupStatus === 'needs-review') {
    return 'Photo markup, annotations, or review notes still need cleanup before the field packet is ready.'
  }

  if (capture.captureType === 'inspection-proof') {
    return 'Inspection proof is staged so permit and closeout follow-through can keep the visual record connected.'
  }

  if (capture.captureType === 'punch-proof') {
    return 'Punch proof is carrying return-visit and verification context that should stay tied to the open issue.'
  }

  return 'Field capture posture is steady and linked back to the project record set.'
}

export function buildFieldCaptureFocusSummary(
  items: FieldCaptureWorkspaceItem[],
): FieldCaptureWorkspaceView['focusSummary'] {
  const definitions: Array<{
    id: BuildFieldCaptureFocus
    label: string
    detail: string
    matches: (item: FieldCaptureWorkspaceItem) => boolean
  }> = [
    {
      id: 'all',
      label: 'All Captures',
      detail: 'Every visible offline field-capture row in the current scope.',
      matches: () => true,
    },
    {
      id: 'ready-offline',
      label: 'Ready Offline',
      detail: 'Capture kits ready to go into the field even before a later sync happens.',
      matches: (item) => item.readyOffline,
    },
    {
      id: 'markup-watch',
      label: 'Markup Watch',
      detail: 'Photo sets still needing annotation cleanup or review.',
      matches: (item) => item.markupWatch,
    },
    {
      id: 'sync-watch',
      label: 'Sync Watch',
      detail: 'Rows where local capture exists, but proof still needs safer sync or linkage follow-through.',
      matches: (item) => item.syncWatch,
    },
    {
      id: 'inspection-proof',
      label: 'Inspection Proof',
      detail: 'Capture rows supporting permit and inspection evidence.',
      matches: (item) => item.inspectionProof,
    },
    {
      id: 'delivery-proof',
      label: 'Delivery Proof',
      detail: 'Capture rows covering receiving, staging, and delivery condition evidence.',
      matches: (item) => item.deliveryProof,
    },
    {
      id: 'punch-proof',
      label: 'Punch Proof',
      detail: 'Capture rows covering return-visit and verification proof.',
      matches: (item) => item.punchProof,
    },
    {
      id: 'walkthrough',
      label: 'Walkthrough',
      detail: 'General walkthrough or progress-photo capture rows.',
      matches: (item) => item.capture.captureType === 'walkthrough',
    },
  ]

  return definitions.map((definition) => ({
    id: definition.id,
    label: definition.label,
    count: items.filter(definition.matches).length,
    detail: definition.detail,
  }))
}

