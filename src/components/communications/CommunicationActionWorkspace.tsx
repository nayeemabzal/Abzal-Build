import React, { useEffect, useMemo, useState } from 'react'
import Card from '../Card'
import { PageActionBar, PageInlineState, PageTag } from '../page/PageKit'
import type {
  CommunicationTemplateView,
  CommunicationWorkflowView,
} from '../../lib/services/contracts'

type CommunicationActionId =
  | 'new-template'
  | 'stage-owner-update'
  | 'request-approval'
  | 'billing-follow-up'
  | 'schedule-notice'

interface ActionField {
  key: string
  label: string
  multiline?: boolean
}

function getActionCopy(action: CommunicationActionId) {
  switch (action) {
    case 'new-template':
      return {
        eyebrow: 'Templates',
        title: 'Create communication template',
        detail:
          'Stage a reusable message body, placeholder set, audience, and module linkage without sending anything live.',
        fields: [
          { key: 'templateTitle', label: 'Template title' },
          { key: 'audience', label: 'Audience' },
          { key: 'category', label: 'Category' },
          { key: 'channel', label: 'Delivery channel' },
          { key: 'placeholders', label: 'Placeholders', multiline: true },
          { key: 'bodySummary', label: 'Body summary', multiline: true },
        ] satisfies ActionField[],
      }
    case 'stage-owner-update':
      return {
        eyebrow: 'Owner Update',
        title: 'Stage owner update',
        detail:
          "Prepare this week's update with phase, photos, milestones, and decisions.",
        fields: [
          { key: 'project', label: 'Project' },
          { key: 'audience', label: 'Owner audience' },
          { key: 'progressSummary', label: 'Progress summary', multiline: true },
          { key: 'nextMilestone', label: 'Next milestone' },
          { key: 'packet', label: 'Photo / doc packet' },
          { key: 'sendWindow', label: 'Send window' },
        ] satisfies ActionField[],
      }
    case 'request-approval':
      return {
        eyebrow: 'Approvals',
        title: 'Request approval',
        detail:
          'Stage a packet-backed approval request for scope, selections, allowances, or turnover decisions.',
        fields: [
          { key: 'linkedRecord', label: 'Linked record' },
          { key: 'decisionOwner', label: 'Decision owner' },
          { key: 'impact', label: 'Cost / time impact' },
          { key: 'packet', label: 'Packet completeness' },
          { key: 'dueDate', label: 'Decision due date' },
          { key: 'reminderNote', label: 'Reminder note', multiline: true },
        ] satisfies ActionField[],
      }
    case 'billing-follow-up':
      return {
        eyebrow: 'Billing',
        title: 'Stage billing follow-up',
        detail:
          'Prepare a collections or billing reminder with invoice context, packet readiness, and who owns the next follow-up.',
        fields: [
          { key: 'invoice', label: 'Invoice / balance' },
          { key: 'recipient', label: 'Recipient' },
          { key: 'followUpOwner', label: 'Follow-up owner' },
          { key: 'packet', label: 'Supporting packet' },
          { key: 'escalationTiming', label: 'Escalation timing' },
          { key: 'collectionsNote', label: 'Collections note', multiline: true },
        ] satisfies ActionField[],
      }
    default:
      return {
        eyebrow: 'Schedule Notice',
        title: 'Stage schedule notice',
        detail:
          'Prepare an inspection, delivery, or field timing notice with responsible trade, time window, and access instructions.',
        fields: [
          { key: 'event', label: 'Event / inspection' },
          { key: 'audience', label: 'Audience' },
          { key: 'window', label: 'Window' },
          { key: 'accessNote', label: 'Access note', multiline: true },
          { key: 'linkedDocs', label: 'Linked docs' },
          { key: 'reminderTiming', label: 'Reminder timing' },
        ] satisfies ActionField[],
      }
  }
}

function buildInitialDraft(
  action: CommunicationActionId,
  fields: ActionField[],
  selectedTemplate: CommunicationTemplateView | null,
  selectedWorkflow: CommunicationWorkflowView | null,
) {
  const draft = Object.fromEntries(fields.map((field) => [field.key, ''])) as Record<string, string>

  const workflow = selectedWorkflow?.workflow
  const template = selectedTemplate?.template

  if (action === 'new-template') {
    draft.templateTitle = template?.title ?? 'New local template draft'
    draft.audience = template?.audience ?? 'homeowner'
    draft.category = template?.category ?? 'owner-update'
    draft.channel = template?.channel ?? 'email'
    draft.placeholders = template?.placeholderKeys.join('\n') ?? 'client_name\nproject_name\nnext_step'
    draft.bodySummary =
      template?.bodyPreview ??
      'Local-only draft summary for a reusable message body, next steps, and linked packet posture.'
  }

  if (action === 'stage-owner-update') {
    draft.project = workflow?.projectName ?? 'Select active project'
    draft.audience = workflow?.ownerName ?? template?.audience ?? 'Homeowner / investor'
    draft.progressSummary =
      workflow?.note ??
      'Progress this week, next field move, open owner decisions, and packet-backed highlights.'
    draft.nextMilestone = workflow?.linkedRecordLabel ?? 'Next milestone needs confirmation'
    draft.packet = workflow?.packetReady ? 'Packet ready locally' : 'Packet still needs linked docs'
    draft.sendWindow = workflow?.dueDate ?? workflow?.scheduledFor ?? 'Set local send window'
  }

  if (action === 'request-approval') {
    draft.linkedRecord = workflow?.linkedRecordLabel ?? 'Selection or change-order packet'
    draft.decisionOwner = workflow?.ownerName ?? 'Decision owner'
    draft.impact = workflow?.note ?? 'Capture cost and/or schedule impact here'
    draft.packet = workflow?.packetReady ? 'Packet ready locally' : 'Packet still missing support'
    draft.dueDate = workflow?.dueDate ?? 'Set decision due date'
    draft.reminderNote =
      workflow?.note ??
      'Reminder note for local-only approval posture and packet follow-through.'
  }

  if (action === 'billing-follow-up') {
    draft.invoice = workflow?.linkedRecordLabel ?? 'Invoice / draw packet'
    draft.recipient = workflow?.clientName ?? workflow?.ownerName ?? 'Billing contact'
    draft.followUpOwner = workflow?.responsibleUserName ?? 'Collections owner'
    draft.packet = workflow?.packetReady ? 'Backup packet ready' : 'Backup still needs receipts'
    draft.escalationTiming = workflow?.dueDate ?? 'Set follow-up date'
    draft.collectionsNote =
      workflow?.note ??
      'Local-only collections note, escalation posture, and promised follow-up timing.'
  }

  if (action === 'schedule-notice') {
    draft.event = workflow?.linkedRecordLabel ?? 'Inspection or site window'
    draft.audience = workflow?.ownerName ?? 'Owner / site contact'
    draft.window = workflow?.scheduledFor ?? workflow?.dueDate ?? 'Set timing window'
    draft.accessNote =
      workflow?.note ??
      'Entry, responsible lead, inspection prep, and access instructions for the local draft notice.'
    draft.linkedDocs =
      workflow?.linkedDocumentCount ? `${workflow.linkedDocumentCount} linked docs` : 'Add permit or access docs'
    draft.reminderTiming = workflow?.scheduledFor ?? 'Set reminder timing'
  }

  return draft
}

export function CommunicationActionWorkspace({
  action,
  selectedTemplate,
  selectedWorkflow,
}: {
  action: CommunicationActionId
  selectedTemplate: CommunicationTemplateView | null
  selectedWorkflow: CommunicationWorkflowView | null
}) {
  const copy = getActionCopy(action)
  const [draftValues, setDraftValues] = useState<Record<string, string>>({})
  const [stageNote, setStageNote] = useState(
    'No local draft has been staged yet. This workspace is for structure and workflow prep only.',
  )

  const initialDraft = useMemo(
    () => buildInitialDraft(action, copy.fields, selectedTemplate, selectedWorkflow),
    [action, copy.fields, selectedTemplate, selectedWorkflow],
  )

  useEffect(() => {
    setDraftValues(initialDraft)
  }, [initialDraft])

  function updateField(key: string, value: string) {
    setDraftValues((current) => ({
      ...current,
      [key]: value,
    }))
  }

  function resetDraft() {
    setDraftValues(initialDraft)
    setStageNote(`${copy.title} was reset to the current local context baseline.`)
  }

  function stageDraft() {
    setStageNote(
      `${copy.title} was staged locally. No live email, SMS, packet delivery, or backend write was executed.`,
    )
  }

  return (
    <div className="communications-action-layout">
      <Card title={copy.title} subtitle={copy.eyebrow}>
        <div className="stack">
          <p className="helper-text">{copy.detail}</p>

          <div className="communications-form-grid">
            {copy.fields.map((field) => (
              <label className="communications-field" key={field.key}>
                <span>{field.label}</span>
                {field.multiline ? (
                  <textarea
                    className="communications-textarea"
                    onChange={(event) => updateField(field.key, event.target.value)}
                    value={draftValues[field.key] ?? ''}
                  />
                ) : (
                  <input
                    className="search-input"
                    onChange={(event) => updateField(field.key, event.target.value)}
                    value={draftValues[field.key] ?? ''}
                  />
                )}
              </label>
            ))}
          </div>

          <PageActionBar compact>
            <button className="button" onClick={stageDraft} type="button">
              Stage Local Draft
            </button>
            <button className="button button-secondary" onClick={resetDraft} type="button">
              Reset Draft
            </button>
          </PageActionBar>
        </div>
      </Card>

      <div className="communications-action-side">
        <Card title="Selected Context" subtitle="Draft staging.">
          <div className="stack">
            {selectedWorkflow ? (
              <>
                <p className="helper-text">
                  <strong>{selectedWorkflow.workflow.title}</strong>
                </p>
                <p className="helper-text">
                  {selectedWorkflow.workflow.projectName ?? 'No project linked'} ·{' '}
                  {selectedWorkflow.workflow.clientName ?? 'No client linked'}
                </p>
                <p className="helper-text">Next action: {selectedWorkflow.nextActionLabel}</p>
                <PageTag tone={selectedWorkflow.attentionTone}>
                  {selectedWorkflow.workflow.status}
                </PageTag>
              </>
            ) : selectedTemplate ? (
              <>
                <p className="helper-text">
                  <strong>{selectedTemplate.template.title}</strong>
                </p>
                <p className="helper-text">
                  {selectedTemplate.template.category} · {selectedTemplate.template.channel}
                </p>
                <p className="helper-text">Usage: {selectedTemplate.usageCount} workflows</p>
                <PageTag
                  tone={
                    selectedTemplate.template.status === 'ready'
                      ? 'success'
                      : selectedTemplate.template.status === 'watch'
                        ? 'warning'
                        : 'danger'
                  }
                >
                  {selectedTemplate.template.status}
                </PageTag>
              </>
            ) : (
              <p className="helper-text">
                Select a workflow or template to stage the action against current local context.
              </p>
            )}
          </div>
        </Card>

        <Card title="Draft Status" subtitle="Blocked pending backend.">
          <PageInlineState
            tone="warning"
            title="Metadata-first staging only"
            detail={stageNote}
          />
        </Card>

        <Card title="Execution Note" subtitle="Backend pending.">
          <p className="helper-text">
            This surface prepares templates, packet posture, and outbound workflow structure only.
            It does not send real email, SMS, or owner-share packets, and it does not connect to
            Supabase or any remote delivery service.
          </p>
        </Card>
      </div>
    </div>
  )
}
