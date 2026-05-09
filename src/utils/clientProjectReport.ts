/**
 * Client Project Report — section/preset configuration.
 * Ported from Volt (2026-04-18) and adapted for Build's
 * construction-centered project model.
 *
 * Build adds Selections, Punch List, and Permits sections
 * that don't exist in Volt's electrical-focused report.
 */

export const CLIENT_PROJECT_REPORT_SECTIONS = [
  {
    key: 'overview',
    label: 'Project Summary',
    shortLabel: 'Summary',
    detail: 'Project summary, scope highlights, and current posture.',
  },
  {
    key: 'scope',
    label: 'Scope & Phases',
    shortLabel: 'Scope',
    detail: 'Phase breakdown, milestone status, and completion posture.',
  },
  {
    key: 'change_orders',
    label: 'Approved Change Orders',
    shortLabel: 'COs',
    detail: 'Approved client-facing change work only.',
  },
  {
    key: 'billing',
    label: 'Invoice History',
    shortLabel: 'Billing',
    detail: 'Invoice totals, balances, and billing posture.',
  },
  {
    key: 'payments',
    label: 'Payment History',
    shortLabel: 'Payments',
    detail: 'Client payment history recorded on the project.',
  },
  {
    key: 'selections',
    label: 'Selections & Allowances',
    shortLabel: 'Selections',
    detail: 'Material selections, allowance usage, and client-approved choices.',
  },
  {
    key: 'permits',
    label: 'Permits & Inspections',
    shortLabel: 'P&I',
    detail: 'Permit posture, inspection results, and next checkpoints.',
  },
  {
    key: 'punch',
    label: 'Punch List',
    shortLabel: 'Punch',
    detail: 'Outstanding and completed punch items visible to the client.',
  },
  {
    key: 'communications',
    label: 'Client Communications',
    shortLabel: 'Comms',
    detail: 'Client-safe communication timeline and touchpoints.',
  },
  {
    key: 'closeout',
    label: 'Closeout Progress',
    shortLabel: 'Closeout',
    detail: 'Closeout checklist progress and turnover posture.',
  },
] as const

export type ClientProjectReportSectionKey =
  (typeof CLIENT_PROJECT_REPORT_SECTIONS)[number]['key']

export const CLIENT_PROJECT_REPORT_PRESETS = [
  {
    key: 'full_history',
    label: 'Full Report',
    detail: 'Complete client-safe project history.',
    sections: [
      'overview',
      'scope',
      'change_orders',
      'billing',
      'payments',
      'selections',
      'permits',
      'punch',
      'communications',
      'closeout',
    ],
  },
  {
    key: 'progress_update',
    label: 'Progress Update',
    detail: 'Current project status, inspections, and communication.',
    sections: ['overview', 'scope', 'permits', 'punch', 'communications'],
  },
  {
    key: 'billing_summary',
    label: 'Billing Summary',
    detail: 'Approved changes, invoices, payments, and balance.',
    sections: ['overview', 'change_orders', 'billing', 'payments', 'selections'],
  },
  {
    key: 'closeout_report',
    label: 'Closeout Report',
    detail: 'Final posture, inspections, punch list, and turnover readiness.',
    sections: ['overview', 'billing', 'payments', 'permits', 'punch', 'closeout'],
  },
] as const satisfies ReadonlyArray<{
  key: string
  label: string
  detail: string
  sections: readonly ClientProjectReportSectionKey[]
}>

export type ClientProjectReportPresetKey =
  (typeof CLIENT_PROJECT_REPORT_PRESETS)[number]['key']

const CLIENT_PROJECT_REPORT_SECTION_KEY_SET = new Set<ClientProjectReportSectionKey>(
  CLIENT_PROJECT_REPORT_SECTIONS.map((section) => section.key),
)
const CLIENT_PROJECT_REPORT_PRESET_KEY_SET = new Set<ClientProjectReportPresetKey>(
  CLIENT_PROJECT_REPORT_PRESETS.map((preset) => preset.key),
)

export const DEFAULT_CLIENT_PROJECT_REPORT_SECTIONS: ClientProjectReportSectionKey[] =
  CLIENT_PROJECT_REPORT_SECTIONS.map((section) => section.key)

export function getClientProjectReportSectionLabel(key: ClientProjectReportSectionKey) {
  return (
    CLIENT_PROJECT_REPORT_SECTIONS.find((section) => section.key === key)?.label ?? key
  )
}

export function getClientProjectReportPreset(
  key: ClientProjectReportPresetKey | 'custom',
) {
  if (key === 'custom') return null
  return CLIENT_PROJECT_REPORT_PRESETS.find((preset) => preset.key === key) ?? null
}

export function parseClientProjectReportPreset(
  rawValue?: string | null,
): ClientProjectReportPresetKey | 'custom' {
  if (!rawValue?.trim()) return 'full_history'

  return CLIENT_PROJECT_REPORT_PRESET_KEY_SET.has(
    rawValue as ClientProjectReportPresetKey,
  )
    ? (rawValue as ClientProjectReportPresetKey)
    : 'custom'
}

export function getClientProjectReportPresetSections(
  preset: ClientProjectReportPresetKey | 'custom',
) {
  if (preset === 'custom') return [...DEFAULT_CLIENT_PROJECT_REPORT_SECTIONS]

  return normalizeClientProjectReportSections(
    getClientProjectReportPreset(preset)?.sections ?? DEFAULT_CLIENT_PROJECT_REPORT_SECTIONS,
  )
}

export function parseClientProjectReportSections(
  rawValue?: string | null,
): ClientProjectReportSectionKey[] {
  if (!rawValue?.trim()) return [...DEFAULT_CLIENT_PROJECT_REPORT_SECTIONS]

  const parsed = rawValue
    .split(',')
    .map((entry) => entry.trim())
    .filter(
      (entry): entry is ClientProjectReportSectionKey =>
        CLIENT_PROJECT_REPORT_SECTION_KEY_SET.has(entry as ClientProjectReportSectionKey),
    )

  return normalizeClientProjectReportSections(parsed)
}

export function normalizeClientProjectReportSections(
  input: readonly ClientProjectReportSectionKey[],
) {
  const deduped = Array.from(new Set(input)).filter((key) =>
    CLIENT_PROJECT_REPORT_SECTION_KEY_SET.has(key),
  )

  return deduped.length ? deduped : [...DEFAULT_CLIENT_PROJECT_REPORT_SECTIONS]
}

export function serializeClientProjectReportSections(
  input: readonly ClientProjectReportSectionKey[],
) {
  return normalizeClientProjectReportSections(input).join(',')
}

export function serializeClientProjectReportPreset(
  preset: ClientProjectReportPresetKey | 'custom',
) {
  return preset
}
