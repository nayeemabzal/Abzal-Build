export type BuildUploadModuleKey = 'documents' | 'field-capture' | 'finance'

export type BuildUploadStatus =
  | 'preparing'
  | 'uploading'
  | 'retrying'
  | 'waiting'
  | 'finalizing'
  | 'interrupted'
  | 'completed'

export type BuildUploadFileKind = 'photo' | 'pdf' | 'document' | 'receipt'

export interface BuildUploadQueueItem {
  id: string
  moduleKey: BuildUploadModuleKey
  projectId?: string
  projectName?: string
  fileName: string
  fileType: string
  fileKind: BuildUploadFileKind
  originalBytes: number
  preparedBytes: number
  optimized: boolean
  status: BuildUploadStatus
  attempts: number
  createdAt: string
  updatedAt: string
  note: string
}

export interface BuildUploadRecoveryNote {
  recordedAt: string
  title: string
  detail: string
}

const QUEUE_STORAGE_KEY = 'abzal-build-upload-draft-queue'
const RECOVERY_NOTE_STORAGE_KEY = 'abzal-build-upload-recovery-note'

export function classifyUploadFile(fileName: string, fileType: string): BuildUploadFileKind {
  const lowerName = fileName.toLowerCase()

  if (fileType.startsWith('image/')) {
    return lowerName.includes('receipt') ? 'receipt' : 'photo'
  }

  if (fileType === 'application/pdf' || lowerName.endsWith('.pdf')) {
    return lowerName.includes('receipt') ? 'receipt' : 'pdf'
  }

  if (lowerName.includes('receipt')) {
    return 'receipt'
  }

  return 'document'
}

export function readUploadDraftQueue() {
  if (typeof window === 'undefined') {
    return [] as BuildUploadQueueItem[]
  }

  try {
    const rawValue = window.localStorage.getItem(QUEUE_STORAGE_KEY)

    if (!rawValue) {
      return []
    }

    const parsed = JSON.parse(rawValue)

    return Array.isArray(parsed) ? (parsed as BuildUploadQueueItem[]) : []
  } catch {
    return []
  }
}

export function writeUploadDraftQueue(items: BuildUploadQueueItem[]) {
  if (typeof window === 'undefined') {
    return
  }

  window.localStorage.setItem(QUEUE_STORAGE_KEY, JSON.stringify(items))
}

export function readUploadRecoveryNote() {
  if (typeof window === 'undefined') {
    return null as BuildUploadRecoveryNote | null
  }

  try {
    const rawValue = window.localStorage.getItem(RECOVERY_NOTE_STORAGE_KEY)
    return rawValue ? (JSON.parse(rawValue) as BuildUploadRecoveryNote) : null
  } catch {
    return null
  }
}

export function writeUploadRecoveryNote(note: BuildUploadRecoveryNote | null) {
  if (typeof window === 'undefined') {
    return
  }

  if (!note) {
    window.localStorage.removeItem(RECOVERY_NOTE_STORAGE_KEY)
    return
  }

  window.localStorage.setItem(RECOVERY_NOTE_STORAGE_KEY, JSON.stringify(note))
}

export function buildInterruptedUploadSummary(items: BuildUploadQueueItem[]) {
  return items.reduce<Record<BuildUploadFileKind, number>>(
    (accumulator, item) => {
      accumulator[item.fileKind] += 1
      return accumulator
    },
    {
      photo: 0,
      pdf: 0,
      document: 0,
      receipt: 0,
    },
  )
}

export function getUploadStatusCount(
  items: BuildUploadQueueItem[],
  statuses: BuildUploadStatus[],
) {
  return items.filter((item) => statuses.includes(item.status)).length
}
