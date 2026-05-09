import React from 'react'
import Card from '../Card'
import { useBuildUploadRuntime } from '../../lib/uploads/BuildUploadRuntimeContext'
import type { BuildUploadModuleKey } from '../../lib/uploads/uploadDraftQueue'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'

function formatBytes(value: number) {
  if (value >= 1_000_000) {
    return `${(value / 1_000_000).toFixed(1)} MB`
  }

  if (value >= 1_000) {
    return `${(value / 1_000).toFixed(0)} KB`
  }

  return `${value} B`
}

function getStatusTone(status: string) {
  if (status === 'interrupted') return 'danger' as const
  if (status === 'waiting' || status === 'retrying') return 'warning' as const
  if (status === 'completed') return 'success' as const
  if (status === 'uploading' || status === 'finalizing') return 'info' as const
  return 'neutral' as const
}

export default function BuildUploadQueueCard({
  moduleKey,
  projectId,
  projectName,
  title,
  subtitle,
  accept = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.csv',
}: {
  moduleKey: BuildUploadModuleKey
  projectId?: string
  projectName?: string
  title: string
  subtitle: string
  accept?: string
}) {
  const inputRef = React.useRef<HTMLInputElement | null>(null)
  const {
    items,
    lastRecoveryNote,
    stageFiles,
    retryItem,
    retryInterrupted,
    clearInterrupted,
    pendingCount,
    interruptedSummary,
  } = useBuildUploadRuntime()

  const visibleItems = items.filter(
    (item) => item.moduleKey === moduleKey && (!projectId || item.projectId === projectId),
  )
  const interruptedItems = visibleItems.filter(
    (item) => item.status === 'interrupted' || item.status === 'waiting',
  )

  return (
    <Card title={title} subtitle={subtitle}>
      <div className="stack">
        <PageInlineState
          tone={interruptedItems.length ? 'warning' : pendingCount ? 'info' : 'success'}
          title={
            pendingCount
              ? `${pendingCount} staged upload${pendingCount === 1 ? '' : 's'} still moving`
              : interruptedItems.length
                ? `${interruptedItems.length} upload${interruptedItems.length === 1 ? '' : 's'} need recovery`
                : 'Upload queue is clear'
          }
          detail={
            projectName
              ? `${projectName} is scoped here, so staged uploads stay tied to one project packet.`
              : 'The upload queue stays local-only but now preserves recovery posture across reloads.'
          }
        />

        <div className="page-pill-row">
          <span className="chip chip-static">{`${interruptedSummary.photo} photos`}</span>
          <span className="chip chip-static">{`${interruptedSummary.pdf} PDFs`}</span>
          <span className="chip chip-static">{`${interruptedSummary.document} docs`}</span>
          <span className="chip chip-static">{`${interruptedSummary.receipt} receipts`}</span>
        </div>

        {lastRecoveryNote ? (
          <div className="page-inline-state page-tone-neutral">
            <strong>{lastRecoveryNote.title}</strong>
            <p>{lastRecoveryNote.detail}</p>
          </div>
        ) : null}

        <PageActionBar compact>
          <button className="button" type="button" onClick={() => inputRef.current?.click()}>
            Add Files
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => retryInterrupted({ moduleKey, projectId })}
          >
            Retry Interrupted
          </button>
          <button
            className="button button-secondary"
            type="button"
            onClick={() => clearInterrupted({ moduleKey, projectId })}
          >
            Clear Interrupted
          </button>
        </PageActionBar>

        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept={accept}
          multiple
          onChange={(event) => {
            const files = Array.from(event.target.files ?? [])

            if (!files.length) {
              return
            }

            void stageFiles(files, { moduleKey, projectId, projectName })
            event.currentTarget.value = ''
          }}
        />

        {visibleItems.length ? (
          <div className="workspace-card-list">
            {visibleItems.slice(0, 6).map((item) => (
              <PageDataRow
                key={item.id}
                eyebrow={item.projectName ?? moduleKey}
                title={
                  <div className="row-title">
                    <strong>{item.fileName}</strong>
                    <PageTag tone={getStatusTone(item.status)}>{item.status}</PageTag>
                    <PageTag tone="neutral">{item.fileKind}</PageTag>
                  </div>
                }
                detail={item.note}
                meta={
                  <>
                    <span>{formatBytes(item.preparedBytes)}</span>
                    <span>{item.optimized ? 'optimized' : 'original kept'}</span>
                    <span>{item.attempts ? `${item.attempts} retries` : 'first attempt'}</span>
                  </>
                }
                actions={
                  item.status === 'interrupted' || item.status === 'waiting' ? (
                    <PageActionBar compact>
                      <button
                        className="button button-secondary"
                        type="button"
                        onClick={() => retryItem(item.id)}
                      >
                        Retry
                      </button>
                    </PageActionBar>
                  ) : undefined
                }
              />
            ))}
          </div>
        ) : (
          <PageInlineState
            tone="neutral"
            title="No staged uploads yet"
            detail="Add files here to exercise the compact upload queue, recovery stack, and mobile-safe preparation flow without enabling live remote storage."
          />
        )}
      </div>
    </Card>
  )
}
