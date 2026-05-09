import type {
  CommunicationTemplateSetView,
  CommunicationTemplateView,
  CommunicationWorkflowView,
  CommunicationWorkspaceView,
  InvestigationItemView,
  PresetCoverageLaneView,
} from './contracts'
import type {
  BuildActivityEventRecord,
  BuildClientAggregate,
  BuildCommunicationCategory,
  BuildCommunicationFocus,
  BuildCommunicationQuery,
  BuildCommunicationTemplateDraft,
  BuildCommunicationWorkflowDraft,
  BuildProjectAggregate,
  BuildWorkspaceRecord,
  WorkspaceDefaultsRecord,
} from '../data/backendTypes'

const TODAY = '2026-03-22'
const WEEK_START = '2026-03-16'

function isSentRecently(lastSentAt?: string) {
  return Boolean(lastSentAt && lastSentAt >= WEEK_START)
}

function matchesCommunicationSearch(values: Array<string | undefined>, search?: string) {
  if (!search) {
    return true
  }

  const term = search.trim().toLowerCase()

  if (!term) {
    return true
  }

  return values.join(' ').toLowerCase().includes(term)
}

function matchesCategoryFocus(category: BuildCommunicationCategory, focus: BuildCommunicationFocus) {
  if (focus === 'all') return true
  if (focus === 'owner-updates') return category === 'owner-update'
  if (focus === 'approvals') return category === 'approval-request'
  if (focus === 'billing') return category === 'billing-follow-up'
  if (focus === 'schedule') return category === 'schedule-notice'
  if (focus === 'closeout') return category === 'closeout-packet'
  if (focus === 'internal') return category === 'internal-handoff'
  return false
}

function getRouteForModule(moduleKey: InvestigationItemView['moduleKey']) {
  if (moduleKey === 'communications') return '/communications'
  if (moduleKey === 'settings') return '/settings'
  if (moduleKey === 'activity') return '/activity'
  if (moduleKey === 'admin') return '/admin'
  if (moduleKey === 'documents') return '/documents'
  if (moduleKey === 'finance') return '/finance'
  if (moduleKey === 'project-outcomes') return '/project-outcomes'
  if (moduleKey === 'labor') return '/crew-time'
  if (moduleKey === 'field-capture') return '/field-capture'
  if (moduleKey === 'rfis-submittals') return '/rfi-submittals'
  if (moduleKey === 'schedule') return '/schedule'
  if (moduleKey === 'projects') return '/projects'
  if (moduleKey === 'clients') return '/clients'
  if (moduleKey === 'closeout') return '/closeout'
  return undefined
}

function getInvestigationStatus(
  severity: InvestigationItemView['severity'],
): InvestigationItemView['status'] {
  if (severity === 'danger') return 'blocked'
  if (severity === 'warning') return 'watch'
  return 'ready'
}

function getTemplateView(
  template: BuildCommunicationTemplateDraft,
  workflows: BuildCommunicationWorkflowDraft[],
): CommunicationTemplateView {
  const linkedWorkflows = workflows.filter((entry) => entry.templateId === template.id)

  return {
    template,
    usageCount: linkedWorkflows.length,
    pendingWorkflowCount: linkedWorkflows.filter(
      (entry) => entry.status === 'pending-approval' || entry.status === 'scheduled',
    ).length,
    linkedProjectCount: new Set(
      linkedWorkflows.map((entry) => entry.projectId).filter(Boolean),
    ).size,
    watchCount: linkedWorkflows.filter(
      (entry) =>
        entry.status === 'watch' ||
        entry.status === 'locked' ||
        (entry.dueDate && entry.dueDate < TODAY && entry.status !== 'sent'),
    ).length,
  }
}

function getWorkflowView(
  workflow: BuildCommunicationWorkflowDraft,
  projectLookup: Map<string, BuildProjectAggregate>,
  clientLookup: Map<string, BuildClientAggregate>,
): CommunicationWorkflowView {
  const overdue = Boolean(
    workflow.dueDate && workflow.dueDate < TODAY && workflow.status !== 'sent' && workflow.status !== 'locked',
  )
  const dueToday = Boolean(
    workflow.dueDate && workflow.dueDate === TODAY && workflow.status !== 'sent',
  )
  const pendingApproval =
    workflow.status === 'pending-approval' || workflow.pendingApprovalCount > 0
  const sentRecently = isSentRecently(workflow.lastSentAt)
  const watchState =
    workflow.status === 'watch' ||
    workflow.status === 'locked' ||
    overdue ||
    pendingApproval ||
    !workflow.packetReady

  const linkedProject = workflow.projectId ? projectLookup.get(workflow.projectId) : null
  const linkedClient = workflow.clientId ? clientLookup.get(workflow.clientId) : null

  let nextActionLabel = 'Review workflow'
  let attentionTone: CommunicationWorkflowView['attentionTone'] = 'neutral'

  if (workflow.status === 'locked') {
    nextActionLabel = 'Hold until delivery is enabled'
    attentionTone = 'danger'
  } else if (pendingApproval) {
    nextActionLabel = 'Chase approval'
    attentionTone = workflow.packetReady ? 'warning' : 'danger'
  } else if (overdue) {
    nextActionLabel = workflow.packetReady ? 'Send follow-up' : 'Attach packet docs'
    attentionTone = 'danger'
  } else if (workflow.status === 'scheduled') {
    nextActionLabel = 'Confirm send window'
    attentionTone = 'info'
  } else if (workflow.status === 'watch' || !workflow.packetReady) {
    nextActionLabel = 'Finish packet'
    attentionTone = 'warning'
  } else if (sentRecently) {
    nextActionLabel = 'Monitor replies'
    attentionTone = 'success'
  } else if (workflow.status === 'ready') {
    nextActionLabel = 'Send when ready'
    attentionTone = 'info'
  }

  return {
    workflow,
    overdue,
    dueToday,
    pendingApproval,
    sentRecently,
    watchState,
    linkedProjectStatus: linkedProject?.status,
    linkedClientType: linkedClient?.type,
    nextActionLabel,
    attentionTone,
  }
}

function matchesTemplateFocus(templateView: CommunicationTemplateView, focus?: BuildCommunicationFocus) {
  if (!focus || focus === 'all') return true
  if (focus === 'watch') {
    return templateView.template.status !== 'ready' || templateView.watchCount > 0
  }

  return matchesCategoryFocus(templateView.template.category, focus)
}

function matchesWorkflowFocus(workflowView: CommunicationWorkflowView, focus?: BuildCommunicationFocus) {
  if (!focus || focus === 'all') return true
  if (focus === 'watch') return workflowView.watchState
  return matchesCategoryFocus(workflowView.workflow.category, focus)
}

function buildFocusLanes(workflowViews: CommunicationWorkflowView[]) {
  const definitions: Array<{
    id: BuildCommunicationFocus
    label: string
    detail: string
  }> = [
    { id: 'all', label: 'All', detail: 'Every staged owner and internal communication workflow.' },
    { id: 'owner-updates', label: 'Owner Updates', detail: 'Weekly updates and progress digests.' },
    { id: 'approvals', label: 'Approvals', detail: 'Decision packets and signoff requests.' },
    { id: 'billing', label: 'Billing', detail: 'Invoice reminders and collections follow-up.' },
    { id: 'schedule', label: 'Schedule Notices', detail: 'Inspection and field-timing notices.' },
    { id: 'closeout', label: 'Closeout', detail: 'Turnover and warranty communication posture.' },
    { id: 'internal', label: 'Internal', detail: 'Office and field handoff workflows.' },
    { id: 'watch', label: 'Watch', detail: 'Overdue, locked, or packet-incomplete items.' },
  ]

  return definitions.map((entry) => ({
    ...entry,
    count:
      entry.id === 'all'
        ? workflowViews.length
        : workflowViews.filter((workflow) => matchesWorkflowFocus(workflow, entry.id)).length,
  }))
}

function buildProjectCoverage(workflowViews: CommunicationWorkflowView[]) {
  const coverageMap = new Map<string, CommunicationWorkspaceView['projectCoverage'][number]>()

  workflowViews
    .filter((entry) => entry.workflow.projectId && entry.workflow.projectName && entry.workflow.clientName)
    .forEach((entry) => {
      const { workflow } = entry
      const existing = coverageMap.get(workflow.projectId!)

      if (!existing) {
        coverageMap.set(workflow.projectId!, {
          projectId: workflow.projectId!,
          projectName: workflow.projectName!,
          clientName: workflow.clientName!,
          pendingItems: entry.pendingApproval ? 1 : 0,
          scheduledItems: workflow.status === 'scheduled' ? 1 : 0,
          sentThisWeek: entry.sentRecently ? 1 : 0,
          watchItems: entry.watchState ? 1 : 0,
          primaryCategory: workflow.category,
          nextTouchDate: workflow.dueDate ?? workflow.scheduledFor,
          lastDeliveryDate: workflow.lastSentAt,
        })
        return
      }

      existing.pendingItems += entry.pendingApproval ? 1 : 0
      existing.scheduledItems += workflow.status === 'scheduled' ? 1 : 0
      existing.sentThisWeek += entry.sentRecently ? 1 : 0
      existing.watchItems += entry.watchState ? 1 : 0

      if (
        workflow.dueDate &&
        (!existing.nextTouchDate || workflow.dueDate < existing.nextTouchDate)
      ) {
        existing.nextTouchDate = workflow.dueDate
      }

      if (
        workflow.lastSentAt &&
        (!existing.lastDeliveryDate || workflow.lastSentAt > existing.lastDeliveryDate)
      ) {
        existing.lastDeliveryDate = workflow.lastSentAt
      }
    })

  return [...coverageMap.values()].sort((left, right) => {
    if ((right.watchItems ?? 0) !== (left.watchItems ?? 0)) {
      return right.watchItems - left.watchItems
    }

    return left.projectName.localeCompare(right.projectName)
  })
}

function buildTemplateSets(
  templateViews: CommunicationTemplateView[],
): CommunicationTemplateSetView[] {
  const templateDefinitions: Record<
    BuildCommunicationCategory,
    { label: string; detail: string }
  > = {
    'owner-update': {
      label: 'Owner Updates',
      detail: 'Weekly project progress, next steps, and field-photo digest presets.',
    },
    'approval-request': {
      label: 'Approval Packets',
      detail: 'Selection, allowance, and scope decision presets with packet-ready posture.',
    },
    'billing-follow-up': {
      label: 'Billing Follow-Up',
      detail: 'Collections, invoice reminders, and draw packet follow-up presets.',
    },
    'schedule-notice': {
      label: 'Schedule Notices',
      detail: 'Inspection windows, access notices, and field-timing communication presets.',
    },
    'closeout-packet': {
      label: 'Closeout And Warranty',
      detail: 'Turnover packet, signoff, and warranty follow-through presets.',
    },
    'internal-handoff': {
      label: 'Internal Handoffs',
      detail: 'Office, field, and finance handoff presets for internal alignment.',
    },
  }

  return (Object.keys(templateDefinitions) as BuildCommunicationCategory[])
    .map((category) => {
      const related = templateViews.filter((entry) => entry.template.category === category)

      return {
        id: category,
        label: templateDefinitions[category].label,
        detail: templateDefinitions[category].detail,
        templateCount: related.length,
        readyCount: related.filter((entry) => entry.template.status === 'ready').length,
        watchCount: related.filter((entry) => entry.template.status === 'watch').length,
        lockedCount: related.filter((entry) => entry.template.status === 'locked').length,
        pendingWorkflowCount: related.reduce(
          (total, entry) => total + entry.pendingWorkflowCount,
          0,
        ),
        channels: [...new Set(related.map((entry) => entry.template.channel))],
        audiences: [...new Set(related.map((entry) => entry.template.audience))],
      }
    })
    .filter((entry) => entry.templateCount > 0)
    .sort((left, right) => {
      if (right.pendingWorkflowCount !== left.pendingWorkflowCount) {
        return right.pendingWorkflowCount - left.pendingWorkflowCount
      }

      return right.templateCount - left.templateCount
    })
}

function getCommunicationPresetEditor(key: string) {
  if (key === 'owner-update') return 'owner-update'
  if (key === 'approval-request') return 'approval-request'
  if (key === 'billing-follow-up') return 'billing-follow-up'
  if (key === 'closeout-packet') return 'closeout-packet'
  return 'owner-update'
}

function getCommunicationPresetLabel(key: string) {
  if (key === 'owner-update') return 'Owner update preset'
  if (key === 'approval-request') return 'Approval request preset'
  if (key === 'billing-follow-up') return 'Billing follow-up preset'
  if (key === 'closeout-packet') return 'Closeout packet preset'
  return key
}

function buildPresetPreviewItems(values: Array<string | null | undefined>, limit = 3) {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).slice(0, limit)
}

function buildCommunicationPresetLanes(
  defaults: WorkspaceDefaultsRecord,
  templateViews: CommunicationTemplateView[],
  workflowViews: CommunicationWorkflowView[],
): PresetCoverageLaneView[] {
  return defaults.communicationPresetKeys.map((key) => {
    const relatedTemplates = templateViews.filter((entry) => entry.template.category === key)
    const relatedWorkflows = workflowViews.filter((entry) => entry.workflow.category === key)
    const readyTemplates = relatedTemplates.filter((entry) => entry.template.status === 'ready')
    const blockedTemplates = relatedTemplates.filter((entry) => entry.template.status === 'locked')
    const watchWorkflows = relatedWorkflows.filter((entry) => entry.watchState)
    const previewItems = buildPresetPreviewItems([
      ...watchWorkflows.map(
        (entry) =>
          `${entry.workflow.projectName ?? entry.workflow.clientName ?? 'Workflow'} · ${entry.workflow.title}`,
      ),
      ...relatedTemplates.map((entry) => entry.template.title),
    ])

    const status: PresetCoverageLaneView['status'] =
      relatedTemplates.length === 0
        ? 'blocked'
        : blockedTemplates.length > 0
          ? 'blocked'
          : watchWorkflows.length > 0 || readyTemplates.length !== relatedTemplates.length
            ? 'watch'
            : 'ready'

    return {
      id: `communication-preset-${key}`,
      title: getCommunicationPresetLabel(key),
      detail:
        relatedTemplates.length === 0
          ? 'No local template rows are staged for this preset key yet.'
          : `${readyTemplates.length} ready template${readyTemplates.length === 1 ? '' : 's'}, ${watchWorkflows.length} workflow item${watchWorkflows.length === 1 ? '' : 's'} currently in watch posture.`,
      metricLabel: 'Linked workflows',
      metricValue: relatedWorkflows.length,
      previewItems,
      status,
      route: `/settings?editor=${getCommunicationPresetEditor(key)}`,
    }
  })
}

function matchesAuditFocus(
  event: BuildActivityEventRecord,
  focus?: BuildCommunicationFocus,
) {
  if (!focus || focus === 'all') {
    return true
  }

  const haystack = `${event.summary} ${event.detail} ${event.targetLabel}`.toLowerCase()

  if (focus === 'watch') {
    return event.severity === 'warning' || event.severity === 'danger'
  }
  if (focus === 'owner-updates') {
    return haystack.includes('owner update') || haystack.includes('weekly')
  }
  if (focus === 'approvals') {
    return haystack.includes('approval')
  }
  if (focus === 'billing') {
    return (
      event.moduleKey === 'finance' ||
      haystack.includes('invoice') ||
      haystack.includes('billing') ||
      haystack.includes('collections')
    )
  }
  if (focus === 'schedule') {
    return haystack.includes('inspection') || haystack.includes('schedule')
  }
  if (focus === 'closeout') {
    return (
      haystack.includes('closeout') ||
      haystack.includes('turnover') ||
      haystack.includes('warranty')
    )
  }
  if (focus === 'internal') {
    return haystack.includes('internal') || haystack.includes('handoff')
  }

  return true
}

function buildCommunicationAuditTrail(
  events: BuildActivityEventRecord[],
  query?: BuildCommunicationQuery,
): InvestigationItemView[] {
  return events
    .filter((event) => {
      const haystack = `${event.summary} ${event.detail} ${event.targetLabel}`.toLowerCase()

      const relevant =
        event.moduleKey === 'communications' ||
        event.moduleKey === 'settings' ||
        (event.moduleKey === 'documents' &&
          (haystack.includes('packet') || haystack.includes('owner-share'))) ||
        (event.moduleKey === 'finance' &&
          (haystack.includes('invoice') ||
            haystack.includes('billing') ||
            haystack.includes('collections')))

      if (!relevant) {
        return false
      }

      if (!matchesAuditFocus(event, query?.focus)) {
        return false
      }

      return matchesCommunicationSearch(
        [
          event.summary,
          event.detail,
          event.targetLabel,
          event.moduleKey,
          event.actorName,
          event.actorRole,
        ],
        query?.search,
      )
    })
    .map((event) => ({
      id: `comm-audit-${event.id}`,
      date: event.eventDate,
      title: event.summary,
      detail: event.detail,
      sourceLabel:
        event.moduleKey === 'communications'
          ? 'Communication activity'
          : event.moduleKey === 'settings'
            ? 'Settings default'
            : event.moduleKey === 'documents'
              ? 'Document packet watch'
              : 'Finance follow-up',
      ownerLabel: event.actorName,
      severity: event.severity,
      status: getInvestigationStatus(event.severity),
      moduleKey: event.moduleKey,
      targetLabel: event.targetLabel,
      relatedRoute: getRouteForModule(event.moduleKey),
    }))
    .sort((left, right) => {
      const statusWeight = { blocked: 3, watch: 2, ready: 1 }

      if (statusWeight[right.status] !== statusWeight[left.status]) {
        return statusWeight[right.status] - statusWeight[left.status]
      }

      return right.date.localeCompare(left.date)
    })
    .slice(0, 8)
}

export function createCommunicationWorkspace({
  workspace,
  defaults,
  templates,
  workflows,
  activityEvents,
  clients,
  projects,
  query,
}: {
  workspace: BuildWorkspaceRecord
  defaults: WorkspaceDefaultsRecord
  templates: BuildCommunicationTemplateDraft[]
  workflows: BuildCommunicationWorkflowDraft[]
  activityEvents: BuildActivityEventRecord[]
  clients: BuildClientAggregate[]
  projects: BuildProjectAggregate[]
  query?: BuildCommunicationQuery
}): CommunicationWorkspaceView {
  const projectLookup = new Map(projects.map((project) => [project.id, project]))
  const clientLookup = new Map(clients.map((client) => [client.id, client]))

  const allTemplateViews = templates.map((template) => getTemplateView(template, workflows))
  const allWorkflowViews = workflows.map((workflow) =>
    getWorkflowView(workflow, projectLookup, clientLookup),
  )

  const filteredTemplates = allTemplateViews.filter((entry) => {
    if (!matchesTemplateFocus(entry, query?.focus)) {
      return false
    }

    return matchesCommunicationSearch(
      [
        entry.template.title,
        entry.template.key,
        entry.template.note,
        entry.template.audience,
        entry.template.category,
        entry.template.channel,
        ...entry.template.placeholderKeys,
      ],
      query?.search,
    )
  })

  const filteredWorkflows = allWorkflowViews
    .filter((entry) => matchesWorkflowFocus(entry, query?.focus))
    .filter((entry) =>
      matchesCommunicationSearch(
        [
          entry.workflow.title,
          entry.workflow.projectName,
          entry.workflow.clientName,
          entry.workflow.ownerName,
          entry.workflow.responsibleUserName,
          entry.workflow.linkedRecordLabel,
          entry.workflow.note,
          entry.workflow.category,
          entry.workflow.status,
          entry.nextActionLabel,
        ],
        query?.search,
      ),
    )
    .sort((left, right) => {
      const leftDate =
        left.workflow.dueDate ??
        left.workflow.scheduledFor ??
        left.workflow.lastSentAt ??
        left.workflow.updatedAt
      const rightDate =
        right.workflow.dueDate ??
        right.workflow.scheduledFor ??
        right.workflow.lastSentAt ??
        right.workflow.updatedAt

      return rightDate.localeCompare(leftDate)
    })

  return {
    workspace,
    defaults,
    summary: {
      templates: templates.length,
      readyTemplates: templates.filter((template) => template.status === 'ready').length,
      lockedTemplates: templates.filter((template) => template.status === 'locked').length,
      pendingApprovals: allWorkflowViews.filter((entry) => entry.pendingApproval).length,
      scheduledSends: allWorkflowViews.filter((entry) => entry.workflow.status === 'scheduled').length,
      dueToday: allWorkflowViews.filter((entry) => entry.dueToday).length,
      sentThisWeek: allWorkflowViews.filter((entry) => entry.sentRecently).length,
      watchItems: allWorkflowViews.filter((entry) => entry.watchState).length,
      blockedWorkflows: allWorkflowViews.filter(
        (entry) => entry.workflow.status === 'locked' || entry.attentionTone === 'danger',
      ).length,
    },
    presetLanes: buildCommunicationPresetLanes(defaults, allTemplateViews, allWorkflowViews),
    focusLanes: buildFocusLanes(allWorkflowViews),
    templates: filteredTemplates,
    templateSets: buildTemplateSets(allTemplateViews),
    workflows: filteredWorkflows,
    recentDeliveries: allWorkflowViews
      .filter((entry) => Boolean(entry.workflow.lastSentAt))
      .sort((left, right) =>
        (right.workflow.lastSentAt ?? '').localeCompare(left.workflow.lastSentAt ?? ''),
      )
      .slice(0, 4),
    auditTrail: buildCommunicationAuditTrail(activityEvents, query),
    projectCoverage: buildProjectCoverage(filteredWorkflows),
  }
}
