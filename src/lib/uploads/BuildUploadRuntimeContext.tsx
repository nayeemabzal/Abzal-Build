import React from 'react'
import { optimizeImageUpload } from './optimizeImageUpload'
import {
  buildInterruptedUploadSummary,
  classifyUploadFile,
  getUploadStatusCount,
  readUploadDraftQueue,
  readUploadRecoveryNote,
  type BuildUploadModuleKey,
  type BuildUploadQueueItem,
  type BuildUploadRecoveryNote,
  writeUploadDraftQueue,
  writeUploadRecoveryNote,
} from './uploadDraftQueue'

interface StageUploadOptions {
  moduleKey: BuildUploadModuleKey
  projectId?: string
  projectName?: string
}

interface BuildUploadRuntimeValue {
  items: BuildUploadQueueItem[]
  lastRecoveryNote: BuildUploadRecoveryNote | null
  stageFiles: (files: File[], options: StageUploadOptions) => Promise<void>
  retryItem: (itemId: string) => void
  retryInterrupted: (options?: Partial<StageUploadOptions>) => void
  clearInterrupted: (options?: Partial<StageUploadOptions>) => void
  pendingCount: number
  interruptedSummary: Record<'photo' | 'pdf' | 'document' | 'receipt', number>
}

const BuildUploadRuntimeContext = React.createContext<BuildUploadRuntimeValue | null>(null)

const activeStatuses = ['preparing', 'uploading', 'retrying', 'finalizing'] as const

function wait(milliseconds: number) {
  return new Promise((resolve) => {
    window.setTimeout(resolve, milliseconds)
  })
}

function createUploadId() {
  return `upload-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`
}

function matchesQueueScope(
  item: BuildUploadQueueItem,
  options?: Partial<StageUploadOptions>,
) {
  if (!options) {
    return true
  }

  if (options.moduleKey && item.moduleKey !== options.moduleKey) {
    return false
  }

  if (options.projectId && item.projectId !== options.projectId) {
    return false
  }

  return true
}

export function BuildUploadRuntimeProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [items, setItems] = React.useState<BuildUploadQueueItem[]>(() => readUploadDraftQueue())
  const [lastRecoveryNote, setLastRecoveryNote] =
    React.useState<BuildUploadRecoveryNote | null>(() => readUploadRecoveryNote())
  const itemsRef = React.useRef(items)

  const persistItems = React.useCallback((nextItems: BuildUploadQueueItem[]) => {
    itemsRef.current = nextItems
    setItems(nextItems)
    writeUploadDraftQueue(nextItems)
  }, [])

  const updateQueueItem = React.useCallback(
    (itemId: string, updater: (item: BuildUploadQueueItem) => BuildUploadQueueItem) => {
      const nextItems = itemsRef.current.map((item) =>
        item.id === itemId ? updater(item) : item,
      )
      persistItems(nextItems)
    },
    [persistItems],
  )

  const runUploadFlow = React.useCallback(
    async (itemId: string, statusLabel: 'uploading' | 'retrying') => {
      if (!window.navigator.onLine) {
        updateQueueItem(itemId, (item) => ({
          ...item,
          status: 'waiting',
          updatedAt: new Date().toISOString(),
          note: 'Waiting for connectivity before upload can continue.',
        }))
        return
      }

      updateQueueItem(itemId, (item) => ({
        ...item,
        status: statusLabel,
        attempts: statusLabel === 'retrying' ? item.attempts + 1 : item.attempts,
        updatedAt: new Date().toISOString(),
        note:
          statusLabel === 'retrying'
            ? 'Retrying the staged upload after interruption.'
            : 'Uploading staged file metadata.',
      }))
      await wait(220)

      updateQueueItem(itemId, (item) => ({
        ...item,
        status: 'finalizing',
        updatedAt: new Date().toISOString(),
        note: 'Finalizing the staged upload packet locally.',
      }))
      await wait(180)

      updateQueueItem(itemId, (item) => ({
        ...item,
        status: 'completed',
        updatedAt: new Date().toISOString(),
        note:
          'Upload draft staged successfully. Remote storage remains blocked until the Build backend is enabled.',
      }))
    },
    [updateQueueItem],
  )

  React.useEffect(() => {
    itemsRef.current = items
  }, [items])

  React.useEffect(() => {
    const recoverableItems = readUploadDraftQueue().filter((item) =>
      activeStatuses.includes(item.status as (typeof activeStatuses)[number]),
    )

    if (!recoverableItems.length) {
      return
    }

    const recoveredItems = readUploadDraftQueue().map((item) =>
      activeStatuses.includes(item.status as (typeof activeStatuses)[number])
        ? {
            ...item,
            status: 'interrupted' as const,
            updatedAt: new Date().toISOString(),
            note: 'This staged upload was interrupted before completion and can be retried.',
          }
        : item,
    )

    const summary = buildInterruptedUploadSummary(
      recoveredItems.filter((item) => item.status === 'interrupted'),
    )
    const note = {
      recordedAt: new Date().toISOString(),
      title: 'Recovered interrupted uploads',
      detail: `${summary.photo} photo, ${summary.pdf} PDF, ${summary.document} document, and ${summary.receipt} receipt upload${recoverableItems.length === 1 ? ' was' : 's were'} restored after reload.`,
    }

    persistItems(recoveredItems)
    setLastRecoveryNote(note)
    writeUploadRecoveryNote(note)
  }, [persistItems])

  React.useEffect(() => {
    const handleBeforeUnload = (event: BeforeUnloadEvent) => {
      const hasPendingUploads = itemsRef.current.some((item) =>
        [...activeStatuses, 'waiting'].includes(
          item.status as (typeof activeStatuses)[number] | 'waiting',
        ),
      )

      if (!hasPendingUploads) {
        return
      }

      event.preventDefault()
      event.returnValue = ''
    }

    const handleOffline = () => {
      const nextItems = itemsRef.current.map((item) =>
        activeStatuses.includes(item.status as (typeof activeStatuses)[number])
          ? {
              ...item,
              status: 'waiting' as const,
              updatedAt: new Date().toISOString(),
              note: 'Waiting for connectivity before upload can continue.',
            }
          : item,
      )

      persistItems(nextItems)
    }

    window.addEventListener('beforeunload', handleBeforeUnload)
    window.addEventListener('offline', handleOffline)

    return () => {
      window.removeEventListener('beforeunload', handleBeforeUnload)
      window.removeEventListener('offline', handleOffline)
    }
  }, [persistItems])

  const stageFiles = React.useCallback(
    async (files: File[], options: StageUploadOptions) => {
      const createdAt = new Date().toISOString()
      const draftItems: BuildUploadQueueItem[] = files.map((file) => ({
        id: createUploadId(),
        moduleKey: options.moduleKey,
        projectId: options.projectId,
        projectName: options.projectName,
        fileName: file.name,
        fileType: file.type || 'application/octet-stream',
        fileKind: classifyUploadFile(file.name, file.type || 'application/octet-stream'),
        originalBytes: file.size,
        preparedBytes: file.size,
        optimized: false,
        status: 'preparing',
        attempts: 0,
        createdAt,
        updatedAt: createdAt,
        note: 'Preparing the file for a mobile-safe upload attempt.',
      }))

      persistItems([...draftItems, ...itemsRef.current])

      await Promise.all(
        draftItems.map(async (draftItem, index) => {
          const file = files[index]
          const prepared = await optimizeImageUpload(file)

          updateQueueItem(draftItem.id, (item) => ({
            ...item,
            preparedBytes: prepared.preparedBytes,
            optimized: prepared.optimized,
            updatedAt: new Date().toISOString(),
            note: prepared.note,
          }))

          await runUploadFlow(draftItem.id, 'uploading')
        }),
      )
    },
    [persistItems, runUploadFlow, updateQueueItem],
  )

  const retryItem = React.useCallback(
    (itemId: string) => {
      void runUploadFlow(itemId, 'retrying')
    },
    [runUploadFlow],
  )

  const retryInterrupted = React.useCallback(
    (options?: Partial<StageUploadOptions>) => {
      itemsRef.current
        .filter(
          (item) =>
            matchesQueueScope(item, options) &&
            (item.status === 'interrupted' || item.status === 'waiting'),
        )
        .forEach((item) => {
          void runUploadFlow(item.id, 'retrying')
        })
    },
    [runUploadFlow],
  )

  const clearInterrupted = React.useCallback(
    (options?: Partial<StageUploadOptions>) => {
      const nextItems = itemsRef.current.filter(
        (item) =>
          !matchesQueueScope(item, options) ||
          (item.status !== 'interrupted' && item.status !== 'waiting'),
      )
      const nextNote = {
        recordedAt: new Date().toISOString(),
        title: 'Cleared interrupted uploads',
        detail: 'Interrupted upload drafts were cleared from the local recovery queue.',
      }

      persistItems(nextItems)
      setLastRecoveryNote(nextNote)
      writeUploadRecoveryNote(nextNote)
    },
    [persistItems],
  )

  const pendingCount = getUploadStatusCount(items, [
    'preparing',
    'uploading',
    'retrying',
    'waiting',
    'finalizing',
  ])
  const interruptedSummary = buildInterruptedUploadSummary(
    items.filter((item) => item.status === 'interrupted' || item.status === 'waiting'),
  )

  return (
    <BuildUploadRuntimeContext.Provider
      value={{
        items,
        lastRecoveryNote,
        stageFiles,
        retryItem,
        retryInterrupted,
        clearInterrupted,
        pendingCount,
        interruptedSummary,
      }}
    >
      {children}
    </BuildUploadRuntimeContext.Provider>
  )
}

export function useBuildUploadRuntime() {
  const value = React.useContext(BuildUploadRuntimeContext)

  if (!value) {
    throw new Error('BuildUploadRuntimeProvider is missing from the app tree.')
  }

  return value
}
