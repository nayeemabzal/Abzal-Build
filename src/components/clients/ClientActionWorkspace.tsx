import React, { useEffect, useMemo, useState } from 'react'
import Badge from '../Badge'
import Card from '../Card'
import { PageActionBar, PageInlineState, PageTag } from '../page/PageKit'
import type { ClientInsight } from '../../utils/clientInsights'
import {
  clientQuickActions,
  type ClientQuickActionId,
  getClientStatusTone,
  getClientTypeTone,
} from '../../utils/clientPresentation'
import { formatCurrency } from '../../utils/format'
import { useToast } from '../../lib/toast/ToastContext'

export type ClientActionDraftStatus = 'staged' | 'saved-for-later'

export interface ClientActionDraft {
  actionId: ClientQuickActionId
  targetClientId: string
  values: Record<string, string>
  status: ClientActionDraftStatus
  capturedAt: string
}

interface ClientActionWorkspaceProps {
  actionId: ClientQuickActionId
  selectedClient: ClientInsight
  insights: ClientInsight[]
  /**
   * Optional hook so callers can persist drafts to a service layer once a write
   * surface exists. Until then, the workspace keeps drafts in local component
   * state and surfaces them inline.
   */
  onCommitDraft?: (draft: ClientActionDraft) => void
}

const projectTypeOptions = [
  'Whole-home renovation',
  'Addition',
  'Kitchen remodel',
  'Bathroom remodel',
  'Flip refresh',
  'Commercial build-out',
] as const

const noteTypeOptions = [
  'Owner update',
  'Billing follow-up',
  'Approval recap',
  'Field note',
  'Closeout follow-up',
] as const

const documentCategoryOptions = [
  'Contract',
  'Approval package',
  'Invoice backup',
  'Warranty item',
  'Selections record',
  'Closeout file',
] as const

const approvalTypeOptions = [
  'Change order approval',
  'Selections approval',
  'Invoice signoff',
  'Closeout acknowledgment',
  'Budget change review',
] as const

const clientTypeOptions = [
  'Homeowner',
  'Investor / Flipper',
  'Owner-builder',
  'Repeat renovation client',
  'Commercial / Project owner',
] as const

const phaseTemplateOptions = [
  'Standard GC template',
  'Whole-home rehab template',
  'Flip template',
  'Closeout-heavy remodel template',
] as const

function buildInitialValues(
  actionId: ClientQuickActionId,
  client: ClientInsight,
  defaultProjectId: string,
): Record<string, string> {
  switch (actionId) {
    case 'add-client':
      return {
        clientName: '',
        clientType: clientTypeOptions[0],
        primaryJobsite: '',
        relationshipOwner: client.client.relationshipOwner ?? '',
      }
    case 'create-project':
      return {
        projectName: `${client.client.name} - New Renovation`,
        projectType: projectTypeOptions[0],
        jobsite: client.client.propertyList[0] ?? '',
        phaseTemplate: phaseTemplateOptions[0],
      }
    case 'add-note':
      return {
        noteType: noteTypeOptions[0],
        followUpDate: client.client.nextFollowUpDate ?? '',
        relationshipNote: `Recap the latest owner conversation for ${client.client.name} and capture the next move.`,
      }
    case 'upload-doc':
      return {
        documentCategory: documentCategoryOptions[0],
        linkedProjectId: defaultProjectId,
        documentName: '',
        uploadSource: 'Local draft only',
      }
    case 'request-approval':
      return {
        approvalType: approvalTypeOptions[0],
        linkedProjectId: defaultProjectId,
        dueDate: client.client.nextFollowUpDate ?? '',
        requestedBy: client.client.relationshipOwner ?? '',
        approvalSummary: `Summarize the scope, budget, timing, and owner decision needed for ${client.client.name}.`,
      }
    default:
      return {}
  }
}

function isFormReady(actionId: ClientQuickActionId, values: Record<string, string>) {
  switch (actionId) {
    case 'add-client':
      return Boolean(values.clientName?.trim())
    case 'create-project':
      return Boolean(values.projectName?.trim())
    case 'add-note':
      return Boolean(values.relationshipNote?.trim())
    case 'upload-doc':
      return Boolean(values.documentName?.trim())
    case 'request-approval':
      return Boolean(values.approvalSummary?.trim())
    default:
      return true
  }
}

function describeDraft(actionId: ClientQuickActionId, values: Record<string, string>): string {
  switch (actionId) {
    case 'add-client':
      return values.clientName ? `“${values.clientName}” captured locally.` : 'Client draft captured locally.'
    case 'create-project':
      return values.projectName ? `“${values.projectName}” captured locally.` : 'Project draft captured locally.'
    case 'add-note':
      return 'Relationship note captured locally.'
    case 'upload-doc':
      return values.documentName ? `“${values.documentName}” staged locally.` : 'Document draft staged locally.'
    case 'request-approval':
      return 'Approval request captured locally.'
    default:
      return 'Draft captured locally.'
  }
}

export default function ClientActionWorkspace({
  actionId,
  selectedClient,
  insights,
  onCommitDraft,
}: ClientActionWorkspaceProps) {
  const toast = useToast()
  const [targetClientId, setTargetClientId] = useState(selectedClient.client.id)

  useEffect(() => {
    setTargetClientId(selectedClient.client.id)
  }, [selectedClient.client.id])

  const action = clientQuickActions.find((entry) => entry.id === actionId) ?? clientQuickActions[0]
  const targetClient =
    insights.find((entry) => entry.client.id === targetClientId) ?? selectedClient
  const linkedProjects = useMemo(() => targetClient.linkedProjects, [targetClient])
  const defaultProjectId = linkedProjects[0]?.id ?? ''

  const [values, setValues] = useState<Record<string, string>>(() =>
    buildInitialValues(actionId, targetClient, defaultProjectId),
  )

  // Reset form values whenever the action or target client changes.
  useEffect(() => {
    setValues(buildInitialValues(actionId, targetClient, defaultProjectId))
  }, [actionId, targetClient, defaultProjectId])

  const updateValue = (key: string) => (
    event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>,
  ) => {
    setValues((current) => ({ ...current, [key]: event.target.value }))
  }

  const ready = isFormReady(actionId, values)

  const commit = (status: ClientActionDraftStatus) => {
    if (!ready) return
    const draft: ClientActionDraft = {
      actionId,
      targetClientId,
      values: { ...values },
      status,
      capturedAt: new Date().toISOString(),
    }
    onCommitDraft?.(draft)
    toast.success(describeDraft(actionId, values))
  }

  const headerAction = (
    <div className="client-action-header-meta">
      <Badge tone={getClientStatusTone(targetClient.client.status)}>{targetClient.client.status}</Badge>
      <PageTag tone={getClientTypeTone(targetClient.client.type)}>{targetClient.client.type}</PageTag>
    </div>
  )

  return (
    <Card
      className="client-action-workspace"
      title={action.title}
      subtitle={action.detail}
      action={headerAction}
    >
      <div className="client-action-layout">
        <div className="client-form-grid">
          <label className="client-field">
            <span>Target client</span>
            <select
              className="shell-select"
              value={targetClientId}
              onChange={(event) => setTargetClientId(event.target.value)}
            >
              {insights.map((entry) => (
                <option key={entry.client.id} value={entry.client.id}>
                  {entry.client.name}
                </option>
              ))}
            </select>
          </label>

          {actionId === 'add-client' ? (
            <>
              <label className="client-field">
                <span>Client name</span>
                <input
                  className="search-input search-input-strong"
                  value={values.clientName ?? ''}
                  onChange={updateValue('clientName')}
                  placeholder="Enter homeowner, investor, or project owner"
                />
              </label>
              <label className="client-field">
                <span>Client type</span>
                <select
                  className="shell-select"
                  value={values.clientType ?? clientTypeOptions[0]}
                  onChange={updateValue('clientType')}
                >
                  {clientTypeOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Primary jobsite</span>
                <input
                  className="search-input search-input-strong"
                  value={values.primaryJobsite ?? ''}
                  onChange={updateValue('primaryJobsite')}
                  placeholder="Street address tied to the active renovation or build"
                />
              </label>
              <label className="client-field">
                <span>Relationship owner</span>
                <input
                  className="search-input search-input-strong"
                  value={values.relationshipOwner ?? ''}
                  onChange={updateValue('relationshipOwner')}
                  placeholder="Who owns this relationship internally?"
                />
              </label>
            </>
          ) : null}

          {actionId === 'create-project' ? (
            <>
              <label className="client-field">
                <span>Project name</span>
                <input
                  className="search-input search-input-strong"
                  value={values.projectName ?? ''}
                  onChange={updateValue('projectName')}
                />
              </label>
              <label className="client-field">
                <span>Project type</span>
                <select
                  className="shell-select"
                  value={values.projectType ?? projectTypeOptions[0]}
                  onChange={updateValue('projectType')}
                >
                  {projectTypeOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Jobsite</span>
                <input
                  className="search-input search-input-strong"
                  value={values.jobsite ?? ''}
                  onChange={updateValue('jobsite')}
                />
              </label>
              <label className="client-field">
                <span>Phase template</span>
                <select
                  className="shell-select"
                  value={values.phaseTemplate ?? phaseTemplateOptions[0]}
                  onChange={updateValue('phaseTemplate')}
                >
                  {phaseTemplateOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
            </>
          ) : null}

          {actionId === 'add-note' ? (
            <>
              <label className="client-field">
                <span>Note type</span>
                <select
                  className="shell-select"
                  value={values.noteType ?? noteTypeOptions[0]}
                  onChange={updateValue('noteType')}
                >
                  {noteTypeOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Follow-up date</span>
                <input
                  className="search-input search-input-strong"
                  value={values.followUpDate ?? ''}
                  onChange={updateValue('followUpDate')}
                />
              </label>
              <label className="client-field client-field-span-two">
                <span>Relationship note</span>
                <textarea
                  className="client-textarea"
                  value={values.relationshipNote ?? ''}
                  onChange={updateValue('relationshipNote')}
                  rows={4}
                />
              </label>
            </>
          ) : null}

          {actionId === 'upload-doc' ? (
            <>
              <label className="client-field">
                <span>Document category</span>
                <select
                  className="shell-select"
                  value={values.documentCategory ?? documentCategoryOptions[0]}
                  onChange={updateValue('documentCategory')}
                >
                  {documentCategoryOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Linked project</span>
                <select
                  className="shell-select"
                  value={values.linkedProjectId ?? ''}
                  onChange={updateValue('linkedProjectId')}
                >
                  <option value="">Client-level only</option>
                  {linkedProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Document name</span>
                <input
                  className="search-input search-input-strong"
                  value={values.documentName ?? ''}
                  onChange={updateValue('documentName')}
                  placeholder="Example: signed allowance approval"
                />
              </label>
              <label className="client-field">
                <span>Upload source</span>
                <input
                  className="search-input search-input-strong"
                  value={values.uploadSource ?? ''}
                  onChange={updateValue('uploadSource')}
                  placeholder="No remote upload target is authorized yet"
                />
              </label>
            </>
          ) : null}

          {actionId === 'request-approval' ? (
            <>
              <label className="client-field">
                <span>Approval type</span>
                <select
                  className="shell-select"
                  value={values.approvalType ?? approvalTypeOptions[0]}
                  onChange={updateValue('approvalType')}
                >
                  {approvalTypeOptions.map((option) => (
                    <option key={option}>{option}</option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Linked project</span>
                <select
                  className="shell-select"
                  value={values.linkedProjectId ?? ''}
                  onChange={updateValue('linkedProjectId')}
                >
                  <option value="">
                    {linkedProjects.length ? 'Choose linked project' : 'No linked project yet'}
                  </option>
                  {linkedProjects.map((project) => (
                    <option key={project.id} value={project.id}>
                      {project.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="client-field">
                <span>Due date</span>
                <input
                  className="search-input search-input-strong"
                  value={values.dueDate ?? ''}
                  onChange={updateValue('dueDate')}
                />
              </label>
              <label className="client-field">
                <span>Requested by</span>
                <input
                  className="search-input search-input-strong"
                  value={values.requestedBy ?? ''}
                  onChange={updateValue('requestedBy')}
                />
              </label>
              <label className="client-field client-field-span-two">
                <span>Approval summary</span>
                <textarea
                  className="client-textarea"
                  value={values.approvalSummary ?? ''}
                  onChange={updateValue('approvalSummary')}
                  rows={4}
                />
              </label>
            </>
          ) : null}
        </div>

        <div className="client-action-side">
          <PageInlineState
            tone={action.tone}
            title="Local-only launch workspace"
            detail={action.context}
          />

          <div className="client-action-side-list">
            <div className="detail-item">
              <span>Relationship owner</span>
              <strong>{targetClient.client.relationshipOwner}</strong>
            </div>
            <div className="detail-item">
              <span>Linked jobs</span>
              <strong>{targetClient.linkedProjectCount}</strong>
            </div>
            <div className="detail-item">
              <span>Open balance</span>
              <strong>{formatCurrency(targetClient.outstandingBalance)}</strong>
            </div>
            <div className="detail-item">
              <span>Pending approvals</span>
              <strong>{targetClient.pendingApprovals}</strong>
            </div>
          </div>
        </div>
      </div>

      <PageActionBar>
        <button
          className="button"
          type="button"
          disabled={!ready}
          onClick={() => commit('staged')}
        >
          Stage Local Draft
        </button>
        <button
          className="button button-secondary"
          type="button"
          disabled={!ready}
          onClick={() => commit('saved-for-later')}
        >
          Save For Later
        </button>
      </PageActionBar>
    </Card>
  )
}
