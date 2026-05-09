/**
 * Shared tone-mapping utilities for Badge / status display across Abzal Build.
 *
 * The canonical "tone" type is the union accepted by <Badge tone={...}>.
 * Each mapper converts a domain-specific status string into a display tone.
 *
 * Before adding a new function here, check whether an existing one already
 * covers the same (status → tone) mapping. Most fall into one of four shapes:
 *
 *  1. Tristate operational  — ready / watch / blocked  → success / warning / danger
 *  2. Tristate severity     — healthy / watch / over   → success / warning / danger
 *  3. Feature visibility    — visible / guard / hidden  → success / warning / danger
 *  4. Override / lock state — override-ready / locked / neutral → success / warning / neutral
 */

export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

// ── 1. Tristate operational (ready / watch / blocked) ─────────────────────
// Used by: Schedule presets, Project actions, PurchaseOrders watch, Punch,
//          Closeout, Admin investigations, Settings status, Dashboard checklist,
//          CompanyWorkspace checklist, Clients preset, PreconstructionDetail,
//          PurchaseOrderDetailPanel, and others.
export function getTristateTone(status: 'ready' | 'watch' | 'blocked'): Tone {
  if (status === 'blocked') return 'danger'
  if (status === 'watch') return 'warning'
  return 'success'
}

// ── 2. Tristate severity (healthy / watch / over|needs-billing) ───────────
export function getHealthTone(status: 'healthy' | 'watch' | 'over' | 'needs-billing'): Tone {
  if (status === 'over' || status === 'needs-billing') return 'danger'
  if (status === 'watch') return 'warning'
  return 'success'
}

// ── 3. Feature visibility / route state ───────────────────────────────────
// Used by: Admin, CompanyWorkspace, Settings
export function getRouteTone(state: string): Tone {
  if (state === 'visible') return 'success'
  if (state === 'guard-ready') return 'warning'
  return 'danger'
}

export function getOverrideTone(state: string): Tone {
  if (state === 'override-ready') return 'success'
  if (state === 'locked') return 'warning'
  return 'neutral'
}

export function getFeatureTone(enabled: boolean, locked: boolean): Tone {
  if (locked) return 'warning'
  if (enabled) return 'success'
  return 'neutral'
}

// ── 4. Follow-up / escalation state ──────────────────────────────────────
// Used by: Finance, FinanceActionWorkspace
export function getFollowUpTone(status: string): Tone {
  if (status === 'escalated') return 'danger'
  if (status === 'waiting-client') return 'warning'
  if (status === 'resolved') return 'success'
  return 'info'
}

// ── 5. Report state ──────────────────────────────────────────────────────
// Used by: Finance, FinanceActionWorkspace
export function getReportTone(status: 'ready' | 'draft' | 'locked'): Tone {
  if (status === 'ready') return 'success'
  if (status === 'draft') return 'warning'
  return 'danger'
}

// ── 6. Aging / time-based ────────────────────────────────────────────────
export function getAgingTone(kind: 'current' | 'due-soon' | 'overdue'): Tone {
  if (kind === 'overdue') return 'danger'
  if (kind === 'due-soon') return 'warning'
  return 'success'
}

// ── 7. Activity / severity pass-through ──────────────────────────────────
// Used by: CompanyWorkspace, Activity
export function getSeverityTone(severity: string): Tone {
  if (severity === 'danger') return 'danger'
  if (severity === 'warning') return 'warning'
  if (severity === 'success') return 'success'
  if (severity === 'info') return 'info'
  return 'neutral'
}

// ── 8. Billing status ────────────────────────────────────────────────────
export function getBillingStatusTone(status: string): Tone {
  if (status === 'past-due') return 'warning'
  if (status === 'trialing' || status === 'managed') return 'info'
  return 'success'
}

// ── 9. Usage ratio ───────────────────────────────────────────────────────
export function getUsageTone(used: number, allowance: number): Tone {
  if (!allowance) return 'neutral'
  const ratio = used / allowance
  if (ratio >= 0.9) return 'danger'
  if (ratio >= 0.75) return 'warning'
  return 'success'
}

// ── 10. Project health ───────────────────────────────────────────────────
export function getProjectHealthTone(health: string): Tone {
  if (health === 'At Risk') return 'danger'
  if (health === 'Watch') return 'warning'
  return 'success'
}

// ── 11. Compliance / document status ─────────────────────────────────────
// Used by: Vendors, VendorDetail, Documents
export function getComplianceTone(status: string): Tone {
  if (status === 'missing') return 'danger'
  if (status === 'expiring-soon') return 'warning'
  return 'success'
}

// ── 12. Payment hold status ──────────────────────────────────────────────
// Used by: Vendors, VendorDetail
export function getPaymentTone(status: string): Tone {
  if (status === 'hold') return 'danger'
  if (status === 'watch') return 'warning'
  return 'success'
}

// ── 13. Role / team status ───────────────────────────────────────────────
// Used by: Team, TeamMemberDetail
export function getRoleTone(role: string): Tone {
  if (role === 'owner' || role === 'admin') return 'warning'
  if (role === 'project-manager') return 'info'
  if (role === 'accounting') return 'success'
  return 'neutral'
}

// ── 14. Expense status ───────────────────────────────────────────────────
// Used by: Expenses
export function getExpenseStatusTone(status: string): Tone {
  if (status === 'draft') return 'warning'
  if (status === 'committed') return 'info'
  return 'success'
}

// ── 15. Visibility / privacy level ───────────────────────────────────────
// Used by: Documents
export function getVisibilityTone(visibility: 'private' | 'workspace' | 'owner-share' | 'admin'): Tone {
  if (visibility === 'admin') return 'danger'
  if (visibility === 'owner-share') return 'warning'
  if (visibility === 'workspace') return 'info'
  return 'neutral'
}

// ── 16. Lifecycle stage (Client) ─────────────────────────────────────────
// Used by: Clients, ClientDetail
export function getLifecycleTone(stage: string): Tone {
  if (stage === 'Investor Watch') return 'warning'
  if (stage === 'Repeat Client') return 'info'
  if (stage === 'Inactive') return 'neutral'
  return 'success'
}

// ── 17. Approval status ──────────────────────────────────────────────────
// Used by: ChangeOrders
export function getApprovalTone(status: string): Tone {
  if (status === 'Approved') return 'success'
  if (status === 'Sent') return 'warning'
  return 'neutral'
}

// ── 18. Invoice status ───────────────────────────────────────────────────
// Used by: Invoices
export function getInvoiceStatusTone(status: string): Tone {
  if (status === 'voided') return 'danger'
  if (status === 'overdue') return 'danger'
  if (status === 'draft' || status === 'partially-paid') return 'warning'
  if (status === 'paid') return 'success'
  return 'info'
}
