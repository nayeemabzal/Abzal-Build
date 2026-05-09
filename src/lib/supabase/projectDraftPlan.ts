export type BuildSupabaseDraftProjectOperation =
  | 'listProjects'
  | 'getProjectById'

export interface BuildSupabaseDraftProjectSelectPlan {
  scope: 'queue' | 'detail'
  routes: string[]
  primaryTable: 'projects'
  relatedTables: string[]
  select: string[]
  notes: string[]
}

export const BUILD_SUPABASE_DRAFT_PROJECT_BASE_COLUMNS = [
  'id',
  'workspace_id',
  'client_id',
  'project_number',
  'name',
  'address',
  'project_type',
  'project_type_detail',
  'financial_mode',
  'owner_type',
  'status',
  'current_phase',
  'percent_complete',
  'budget_used_percent',
  'next_milestone',
  'next_milestone_date',
  'next_inspection',
  'next_inspection_date',
  'permit_status',
  'health',
  'site_lead',
  'description',
  'property_summary',
  'start_date',
  'target_completion_date',
] as const

export const BUILD_SUPABASE_DRAFT_PROJECT_QUEUE_PLAN: BuildSupabaseDraftProjectSelectPlan =
  {
    scope: 'queue',
    routes: ['/projects'],
    primaryTable: 'projects',
    relatedTables: [
      'clients',
      'project_finance_snapshots',
      'budget_line_items',
      'project_phases',
      'project_team_assignments',
    ],
    select: [
      ...BUILD_SUPABASE_DRAFT_PROJECT_BASE_COLUMNS,
      'clients(id,name)',
      'project_finance_snapshots(*)',
      'budget_line_items(*)',
      'project_phases(*)',
      'project_team_assignments(*)',
    ],
    notes: [
      'Queue swap should preserve project type, financial mode, phase, and next-action posture.',
      'Budget-only and hybrid projects must not be flattened back into revenue-only labels.',
      'Mapper scaffold is prepared separately in src/lib/supabase/projectDraftMapping.ts.',
    ],
  }

export const BUILD_SUPABASE_DRAFT_PROJECT_DETAIL_PLAN: BuildSupabaseDraftProjectSelectPlan =
  {
    scope: 'detail',
    routes: ['/projects/:id'],
    primaryTable: 'projects',
    relatedTables: [
      ...BUILD_SUPABASE_DRAFT_PROJECT_QUEUE_PLAN.relatedTables,
      'tasks',
      'schedule_events',
      'documents',
      'permits',
      'inspections',
      'inspection_corrections',
      'change_orders',
      'punch_items',
      'daily_logs',
      'closeout_packages',
    ],
    select: [
      ...BUILD_SUPABASE_DRAFT_PROJECT_QUEUE_PLAN.select,
      'tasks(*)',
      'schedule_events(*)',
      'documents(*)',
      'permits(*, inspections(*, inspection_corrections(*)))',
      'change_orders(*)',
      'punch_items(*)',
      'daily_logs(*)',
      'closeout_packages(*)',
    ],
    notes: [
      'Detail swap should follow queue context instead of dropping users into a disconnected project page.',
      'Project shell sections stay shared; only the data source changes later.',
      'Additional selection or owner-approval tables can layer in after the first safe project read swap.',
    ],
  }

export const BUILD_SUPABASE_DRAFT_PROJECT_READINESS = {
  summary:
    'Projects queue and Project Detail now have a dedicated Supabase draft read scaffold prepared for the first live-swap pass.',
  routes: [
    ...BUILD_SUPABASE_DRAFT_PROJECT_QUEUE_PLAN.routes,
    ...BUILD_SUPABASE_DRAFT_PROJECT_DETAIL_PLAN.routes,
  ],
  repositoryMethods: ['projects.listProjects', 'projects.getProjectById'],
  plans: {
    queue: BUILD_SUPABASE_DRAFT_PROJECT_QUEUE_PLAN,
    detail: BUILD_SUPABASE_DRAFT_PROJECT_DETAIL_PLAN,
  },
} as const

export function buildSupabaseDraftProjectUnavailableMessage({
  configured,
  missingKeys,
  operation,
  projectId,
}: {
  configured: boolean
  missingKeys: string[]
  operation: BuildSupabaseDraftProjectOperation
  projectId?: string
}) {
  const plan =
    operation === 'listProjects'
      ? BUILD_SUPABASE_DRAFT_PROJECT_QUEUE_PLAN
      : BUILD_SUPABASE_DRAFT_PROJECT_DETAIL_PLAN
  const targetLabel =
    operation === 'listProjects'
      ? 'projects.listProjects'
      : `projects.getProjectById(${projectId ?? 'projectId'})`

  return [
    'Supabase draft project reads are limited to read-only validation in this provider mode.',
    `Requested ${targetLabel}.`,
    `Prepared routes: ${plan.routes.join(', ')}.`,
    `Prepared tables: ${[plan.primaryTable, ...plan.relatedTables].join(', ')}.`,
    configured
      ? 'Env placeholders are present, and live project validation can run without enabling writes.'
      : `Draft config is still incomplete: ${missingKeys.join(', ')}.`,
    ...plan.notes,
  ].join(' ')
}
