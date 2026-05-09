import React from 'react'
import { Link } from 'react-router-dom'
import {
  PageActionBar,
  PageDataRow,
  PageInlineState,
  PageTag,
} from '../page/PageKit'
import type {
  CommunicationTemplateView,
  CommunicationWorkflowView,
} from '../../lib/services/contracts'
import { formatCompactDate } from '../../utils/format'
import { getProjectDetailPath } from '../../utils/projectDetailRouting'

function getStatusTone(status: string) {
  if (status === 'ready' || status === 'sent') return 'success' as const
  if (status === 'scheduled') return 'info' as const
  if (status === 'watch' || status === 'pending-approval') return 'warning' as const
  if (status === 'locked') return 'danger' as const
  return 'neutral' as const
}

function getCategoryLabel(category: string) {
  if (category === 'owner-update') return 'Owner Update'
  if (category === 'approval-request') return 'Approval Request'
  if (category === 'billing-follow-up') return 'Billing Follow-Up'
  if (category === 'schedule-notice') return 'Schedule Notice'
  if (category === 'closeout-packet') return 'Closeout Packet'
  return 'Internal Handoff'
}

export function CommunicationDetailPanel({
  selectedTemplate,
  selectedWorkflow,
}: {
  selectedTemplate: CommunicationTemplateView | null
  selectedWorkflow: CommunicationWorkflowView | null
}) {
  if (!selectedTemplate && !selectedWorkflow) {
    return (
      <div className="communication-detail-panel">
        <PageInlineState
          tone="neutral"
          title="No communication selected"
          detail="Pick workflow for details."
        />
      </div>
    )
  }

  if (selectedWorkflow) {
    const { workflow } = selectedWorkflow

    return (
      <div className="communication-detail-panel">
        <div className="communication-detail-header">
          <div className="stack">
            <p className="page-section-eyebrow">Workflow Detail</p>
            <h3>{workflow.title}</h3>
            <p className="helper-text">{workflow.note}</p>
          </div>

          <div className="page-pill-row">
            <PageTag tone={getStatusTone(workflow.status)}>{workflow.status}</PageTag>
            <PageTag tone="neutral">{getCategoryLabel(workflow.category)}</PageTag>
            <PageTag tone="neutral">{workflow.channel}</PageTag>
          </div>
        </div>

        <div className="detail-grid">
          <div className="detail-item">
            <span>Owner</span>
            <strong>{workflow.ownerName}</strong>
          </div>
          <div className="detail-item">
            <span>Responsible</span>
            <strong>{workflow.responsibleUserName}</strong>
          </div>
          <div className="detail-item">
            <span>Recipients</span>
            <strong>{workflow.recipientCount}</strong>
          </div>
          <div className="detail-item">
            <span>Linked docs</span>
            <strong>{workflow.linkedDocumentCount}</strong>
          </div>
        </div>

        <div className="workspace-card-list">
          <PageDataRow
            title={<strong>Linked record</strong>}
            detail={`${workflow.linkedRecordType} · ${workflow.linkedRecordLabel}`}
            side={<PageTag tone="info">{selectedWorkflow.nextActionLabel}</PageTag>}
          />
          <PageDataRow
            title={<strong>Packet posture</strong>}
            detail={
              workflow.packetReady
                ? 'Packet context is ready in local metadata.'
                : 'This workflow still needs linked packet or proof records before it is send-ready.'
            }
            side={
              <PageTag tone={workflow.packetReady ? 'success' : 'warning'}>
                {workflow.packetReady ? 'packet ready' : 'packet watch'}
              </PageTag>
            }
          />
          <PageDataRow
            title={<strong>Due / sent timing</strong>}
            detail={[
              workflow.dueDate ? `Due ${formatCompactDate(workflow.dueDate)}` : null,
              workflow.scheduledFor ? `Scheduled ${formatCompactDate(workflow.scheduledFor)}` : null,
              workflow.lastSentAt ? `Sent ${formatCompactDate(workflow.lastSentAt)}` : null,
            ]
              .filter(Boolean)
              .join(' · ') || 'No timing recorded yet.'}
            side={
              workflow.pendingApprovalCount > 0 ? (
                <PageTag tone="warning">{workflow.pendingApprovalCount} pending approval</PageTag>
              ) : null
            }
          />
        </div>

        <PageActionBar compact>
          {workflow.projectId ? (
            <Link
              className="button button-secondary"
              to={getProjectDetailPath(workflow.projectId)}
            >
              Open Project
            </Link>
          ) : null}
          {workflow.clientId ? (
            <Link className="button button-secondary" to={`/clients/${workflow.clientId}`}>
              Open Client
            </Link>
          ) : null}
          <Link className="button button-secondary" to="/documents">
            Review Docs
          </Link>
          <Link className="button button-secondary" to="/finance">
            Review Finance
          </Link>
        </PageActionBar>
      </div>
    )
  }

  const { template } = selectedTemplate!

  return (
    <div className="communication-detail-panel">
      <div className="communication-detail-header">
        <div className="stack">
          <p className="page-section-eyebrow">Template Detail</p>
          <h3>{template.title}</h3>
          <p className="helper-text">{template.note}</p>
        </div>

        <div className="page-pill-row">
          <PageTag tone={getStatusTone(template.status)}>{template.status}</PageTag>
          <PageTag tone="neutral">{getCategoryLabel(template.category)}</PageTag>
          <PageTag tone="neutral">{template.channel}</PageTag>
        </div>
      </div>

      <div className="detail-grid">
        <div className="detail-item">
          <span>Cadence</span>
          <strong>{template.cadenceLabel}</strong>
        </div>
        <div className="detail-item">
          <span>Usage</span>
          <strong>{selectedTemplate?.usageCount}</strong>
        </div>
        <div className="detail-item">
          <span>Pending</span>
          <strong>{selectedTemplate?.pendingWorkflowCount}</strong>
        </div>
        <div className="detail-item">
          <span>Last used</span>
          <strong>{template.lastUsedAt ? formatCompactDate(template.lastUsedAt) : 'Not used yet'}</strong>
        </div>
      </div>

      <PageDataRow
        title={<strong>Body preview</strong>}
        detail={template.bodyPreview}
        side={<PageTag tone="info">{template.audience}</PageTag>}
      />
      <PageDataRow
        title={<strong>Placeholders</strong>}
        detail={template.placeholderKeys.join(', ')}
        side={<PageTag tone="neutral">{selectedTemplate?.linkedProjectCount} linked projects</PageTag>}
      />
      <PageDataRow
        title={<strong>Linked modules</strong>}
        detail={template.linkedModules.join(', ')}
        side={
          template.lockedReason ? (
            <PageTag tone="danger">delivery blocked</PageTag>
          ) : null
        }
      />

      {template.lockedReason ? (
        <PageInlineState
          tone="danger"
          title="This template is intentionally blocked"
          detail={template.lockedReason}
        />
      ) : null}
    </div>
  )
}
