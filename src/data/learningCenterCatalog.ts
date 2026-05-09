import type { BuildPlanId } from '../lib/data/backendTypes'

export interface LearningCenterArticle {
  id: string
  section: 'start' | 'field' | 'projects' | 'financials' | 'workspace'
  title: string
  summary: string
  route: string
  audience: 'all' | 'office' | 'field'
  planIds?: BuildPlanId[]
  bullets: string[]
  readTimeMinutes?: number
  difficulty?: 'beginner' | 'intermediate' | 'advanced'
}

export const learningCenterArticles: LearningCenterArticle[] = [
  {
    id: 'launch-first-project',
    section: 'start',
    title: 'Launch the first project',
    readTimeMinutes: 3,
    difficulty: 'beginner',
    summary:
      'Move from intake through estimate, project seed, and active queue without breaking the project-first workflow.',
    route: '/preconstruction',
    audience: 'office',
    bullets: [
      'Capture inquiry and scope with project type plus financial mode set up correctly.',
      'Convert cleanly into Projects so budget, documents, and schedule stay attached.',
      'Use the Project Queue as the operating center after conversion.',
    ],
  },
  {
    id: 'field-compact-mode',
    section: 'field',
    title: 'Run Build in field compact mode',
    readTimeMinutes: 2,
    difficulty: 'beginner',
    summary:
      'Keep field users inside execution-first surfaces with lighter shell weight and fewer admin distractions.',
    route: '/projects',
    audience: 'field',
    bullets: [
      'Use field mode from the profile menu to keep execution lanes front and center.',
      'Stay in Projects, Logs, Schedule, Field Capture, and Documents for jobsite work.',
      'Keep client phone and text follow-through visible without surfacing full office-heavy controls.',
    ],
  },
  {
    id: 'project-workbench',
    section: 'projects',
    title: 'Use Projects as the main workbench',
    summary:
      'Queue state, preview, expanded rows, and Project Detail now work as one continuous operating flow.',
    route: '/projects',
    audience: 'all',
    bullets: [
      'Start from Project Queue and carry intent into Project Detail.',
      'Keep operations, documents, money, and closeout tied back to the same job.',
      'Use Active Projects and archive-readiness inside the same workbench instead of opening peer destinations.',
    ],
  },
  {
    id: 'estimate-to-billing',
    section: 'financials',
    title: 'Move from estimate to billing without hunting',
    summary:
      'Preconstruction and project workspaces should surface the next billing move clearly once scope is real.',
    route: '/finance',
    audience: 'office',
    planIds: ['starter', 'pro', 'enterprise'],
    bullets: [
      'Use View Current Invoice when a draft or issued invoice already exists.',
      'Use Generate New Invoice when revenue work is ready to bill.',
      'Budget-only and hybrid jobs keep budget watch visible without forcing invoice-first language.',
    ],
  },
  {
    id: 'documents-and-uploads',
    section: 'field',
    title: 'Keep uploads recoverable on mobile',
    summary:
      'Stage photos, receipts, and documents through the local upload queue so recovery survives reloads and interruptions.',
    route: '/documents',
    audience: 'field',
    bullets: [
      'Phone photos are optimized before upload staging while PDFs stay untouched.',
      'Interrupted items can be retried or cleared manually later.',
      'The queue keeps a last-recovery note and interrupted summary by file type.',
    ],
  },
  {
    id: 'company-billing-trust',
    section: 'workspace',
    title: 'Keep plan and billing trust centralized',
    summary:
      'Starter, Pro, and Enterprise stay self-serve. Custom remains managed only. That logic should never drift across pages.',
    route: '/pricing',
    audience: 'office',
    bullets: [
      'Pricing, get-started flow, workspace billing, and plan-change cues now pull from one shared plan catalog.',
      'Enterprise no longer reads half self-serve and half sales-led.',
      'Custom stays tailored and support-led.',
    ],
  },
  {
    id: 'budget-only-projects',
    section: 'financials',
    title: 'Run budget-only and hybrid jobs correctly',
    summary:
      'Flip, investor, and internal renovation projects should emphasize budget, spend, carrying, and outcome instead of billing-first language.',
    route: '/project-outcomes',
    audience: 'all',
    bullets: [
      'Project type and financial mode stay separate by design.',
      'Budget-only projects prioritize budget target, actual spend, and remaining budget.',
      'Outcome review extends the same architecture into closeout and disposition posture.',
    ],
  },
  {
    id: 'workspace-rollout',
    section: 'workspace',
    title: 'Roll out the company layer without bloating the shell',
    summary:
      'Workspace, Settings, Team, Learning Center, and Communications should support operations, not dominate navigation.',
    route: '/company-workspace',
    audience: 'office',
    readTimeMinutes: 3,
    difficulty: 'intermediate',
    bullets: [
      'Keep the left rail focused on daily work and put low-frequency controls behind the profile entry.',
      'Use Learning Center as a premium support surface, not an afterthought.',
      'Keep company controls compact, routed, and tied back to rollout readiness.',
    ],
  },
  {
    id: 'new-project-wizard',
    section: 'start',
    title: 'Create a project with the wizard',
    summary:
      'Use the guided 3-step wizard to set up a new project with client info, scope, budget targets, and financial mode — all from wherever you are in Build.',
    route: '/projects',
    audience: 'all',
    readTimeMinutes: 2,
    difficulty: 'beginner',
    bullets: [
      'Open the wizard from Dashboard, Projects, Preconstruction, or Estimates — it is always one click away.',
      'Step 1 captures project basics: name, client, address, and type.',
      'Step 2 sets financial mode, budget targets, and scope notes.',
      'Step 3 reviews everything and creates the project in one click.',
    ],
  },
  {
    id: 'daily-logs-best-practice',
    section: 'field',
    title: 'Write effective daily logs',
    summary:
      'Daily logs are the legal and operational record of what happened on site. Learn the patterns that make logs useful months later.',
    route: '/logs',
    audience: 'field',
    readTimeMinutes: 4,
    difficulty: 'beginner',
    bullets: [
      'Log weather, crew count, and hours worked at the start of each entry.',
      'Note deliveries received, materials used, and any site visitors.',
      'Document delays, incidents, and scope clarifications — these become critical during disputes.',
      'Attach photos from Field Capture to make logs visual and harder to dispute.',
    ],
  },
  {
    id: 'schedule-critical-path',
    section: 'projects',
    title: 'Use the schedule and critical path',
    summary:
      'Milestones, dependencies, and the critical path view help you see which tasks actually control your completion date.',
    route: '/schedule',
    audience: 'office',
    readTimeMinutes: 5,
    difficulty: 'intermediate',
    bullets: [
      'Set milestone dependencies so Build can calculate the critical path automatically.',
      'Focus daily attention on critical-path tasks — delays here delay the whole project.',
      'Use the schedule strip on the dashboard to spot upcoming milestones without leaving your command center.',
      'Link inspections to milestones so permit timing stays visible in the schedule view.',
    ],
  },
  {
    id: 'change-order-workflow',
    section: 'financials',
    title: 'Handle change orders without losing money',
    summary:
      'Change orders modify the contract. Process them before doing the work so scope, cost, and approval stay aligned.',
    route: '/change-orders',
    audience: 'office',
    readTimeMinutes: 4,
    difficulty: 'intermediate',
    planIds: ['pro', 'enterprise'],
    bullets: [
      'Create the change order before starting the additional work.',
      'Include line items with cost and sell price for each scope change.',
      'Get client approval documented before crew mobilizes.',
      'Approved COs automatically adjust the revised contract value in Finance.',
    ],
  },
  {
    id: 'vendor-compliance',
    section: 'workspace',
    title: 'Track vendor insurance and compliance',
    summary:
      'Subcontractor insurance expirations and compliance docs should never surprise you. Build keeps them visible and alerts when things lapse.',
    route: '/vendors',
    audience: 'office',
    readTimeMinutes: 3,
    difficulty: 'intermediate',
    planIds: ['pro', 'enterprise'],
    bullets: [
      'Add insurance expiration dates when onboarding each vendor.',
      'The compliance matrix shows red/yellow/green status at a glance.',
      'Expiring insurance surfaces on the dashboard attention center before it lapses.',
      'Keep W-9s, COIs, and lien waivers attached to each vendor record.',
    ],
  },
  {
    id: 'punch-list-closeout',
    section: 'projects',
    title: 'Run punch list through closeout',
    summary:
      'A clean closeout requires punch items resolved, warranties documented, final inspections passed, and turnover packets assembled.',
    route: '/closeout',
    audience: 'all',
    readTimeMinutes: 4,
    difficulty: 'intermediate',
    bullets: [
      'Create punch items during the final walkthrough with photos and responsible party.',
      'Track resolution status — items move from Open to In Progress to Verified to Closed.',
      'Use the closeout readiness checklist to confirm nothing is missed before final payment.',
      'Assemble the turnover packet with warranties, manuals, and as-built documents.',
    ],
  },
  {
    id: 'keyboard-shortcuts',
    section: 'workspace',
    title: 'Navigate faster with keyboard shortcuts',
    summary:
      'Power users can navigate Build without touching the mouse. The command palette and keyboard shortcuts make everything faster.',
    route: '/',
    audience: 'all',
    readTimeMinutes: 2,
    difficulty: 'beginner',
    bullets: [
      'Press Cmd+K (or Ctrl+K on Windows) to open the command palette from anywhere.',
      'Type any page name, module, or action and press Enter to navigate instantly.',
      'Use arrow keys to move through results without a mouse.',
      'The palette searches across all 30+ modules, quick actions, and tools.',
    ],
  },
  {
    id: 'estimate-proposals',
    section: 'financials',
    title: 'Generate client proposals from estimates',
    summary:
      'Estimates become client-ready proposals with customer visibility controls, markup layers, and PDF export — all from the estimate detail page.',
    route: '/estimates',
    audience: 'office',
    readTimeMinutes: 5,
    difficulty: 'advanced',
    planIds: ['starter', 'pro', 'enterprise'],
    bullets: [
      'Use the Customer View toggle to see exactly what the client sees.',
      'Customer visibility controls let you hide internal costs and show only sell totals.',
      'Markup editor applies percentage or fixed markups across scope groups.',
      'Export as Customer Proposal PDF for client-ready documents or Internal PDF for your records.',
    ],
  },
  {
    id: 'team-roles-permissions',
    section: 'workspace',
    title: 'Set up team roles and permissions',
    summary:
      'Different team members need different views. Owners see everything, office staff see financials, and field crew see only execution.',
    route: '/team',
    audience: 'office',
    readTimeMinutes: 3,
    difficulty: 'intermediate',
    planIds: ['pro', 'enterprise'],
    bullets: [
      'Owner-Admin gets full access including billing, admin, and feature flags.',
      'Office-Admin sees financials, estimates, and project management but not billing.',
      'Field-Lead gets task assignment, logs, and inspection access without financial data.',
      'Field-Crew sees only their assigned tasks, daily logs, and field capture.',
    ],
  },
  {
    id: 'expense-receipts',
    section: 'field',
    title: 'Capture receipts and expenses on site',
    summary:
      'Stop losing receipts. Photograph them on site, tag them to a project, and let the office handle approval and categorization.',
    route: '/expenses',
    audience: 'field',
    readTimeMinutes: 2,
    difficulty: 'beginner',
    bullets: [
      'Snap a photo of the receipt right at the store or job site.',
      'Tag it to the correct project and add a brief description.',
      'The office reviews, categorizes, and approves from the Expenses workspace.',
      'Approved expenses flow into the project budget automatically.',
    ],
  },
]
