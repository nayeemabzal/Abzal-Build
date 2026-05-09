// =====================================================
//  Inspection type reference — GC canonical list
//
//  Ported from Volt's 2026-04-23 `INSPECTION_CREATION_OPTIONS`
//  pattern (electrical trade list) and adapted to Build's general-
//  contractor audience. The Volt list (Rough-In, Final, Service,
//  Meter Reset, Site Visit) is electrical-specific; Build's list
//  covers the GC inspection lifecycle.
//
//  This is an additive utility. `PermitInspectionWorkspaceItem.
//  inspectionType` remains a free-text `string` in contracts.ts so
//  existing mock data and services keep working unchanged. UI that
//  wants to offer users a canonical pick list can import from here;
//  UI that already shows free-text values doesn't need to change.
//
//  See also `isFinalInspectionType(inspectionType)` in
//  permitServiceHelpers.ts — that helper already accepts free-text
//  strings and does case-insensitive matching, so any canonical
//  value from this list that contains "final" will be recognized.
// =====================================================

export type BuildInspectionTypeOption =
  | 'Footing'
  | 'Foundation'
  | 'Framing'
  | 'Rough-Electrical'
  | 'Rough-Plumbing'
  | 'Rough-Mechanical'
  | 'Insulation'
  | 'Drywall / Lath'
  | 'Final'
  | 'Certificate of Occupancy'
  | 'Re-inspection'

export interface BuildInspectionCreationOption {
  value: BuildInspectionTypeOption
  label: string
  /** One-line help text surfaced in the picker / form. */
  detail: string
}

/**
 * Canonical inspection types for Build's GC audience. Order is the
 * typical construction sequence (footing → foundation → framing →
 * roughs → insulation → drywall → final → CO), so rendering as a
 * `<select>` reads like the project timeline.
 *
 * Re-inspection is a special-case tail entry for follow-up visits on
 * a previously failed inspection — useful when correction items have
 * been addressed and the AHJ needs to re-verify.
 */
export const BUILD_INSPECTION_CREATION_OPTIONS: BuildInspectionCreationOption[] = [
  {
    value: 'Footing',
    label: 'Footing',
    detail: 'Use before pouring footings so reinforcement, depth, and frost clearance can be verified.',
  },
  {
    value: 'Foundation',
    label: 'Foundation',
    detail: 'Use before backfill so the wall thickness, dampproofing, and drain tile pass visual verification.',
  },
  {
    value: 'Framing',
    label: 'Framing',
    detail: 'Use before insulation so studs, headers, sheathing, straps, and connectors can be approved.',
  },
  {
    value: 'Rough-Electrical',
    label: 'Rough Electrical',
    detail: 'Use before drywall so wire runs, boxes, grounding, and panel rough-in can clear.',
  },
  {
    value: 'Rough-Plumbing',
    label: 'Rough Plumbing',
    detail: 'Use before drywall so supply, DWV, pressure test, and venting can pass.',
  },
  {
    value: 'Rough-Mechanical',
    label: 'Rough Mechanical',
    detail: 'Use before drywall so duct runs, gas piping, combustion air, and equipment locations clear.',
  },
  {
    value: 'Insulation',
    label: 'Insulation',
    detail: 'Use after roughs and before drywall so R-value, air sealing, and vapor retarder are verifiable.',
  },
  {
    value: 'Drywall / Lath',
    label: 'Drywall / Lath',
    detail: 'Use before finishes when fire-rated assemblies, fastener schedule, or lath are required to be verified.',
  },
  {
    value: 'Final',
    label: 'Final',
    detail: 'Use when all trades are complete and the project is ready for closeout approval.',
  },
  {
    value: 'Certificate of Occupancy',
    label: 'Certificate of Occupancy',
    detail: 'Use when you need the AHJ to issue the CO after all finals pass.',
  },
  {
    value: 'Re-inspection',
    label: 'Re-inspection',
    detail: 'Use for a follow-up visit on a previously failed inspection after correction items are resolved.',
  },
]

/**
 * Lookup a single option by its canonical value. Returns undefined
 * when the value is an unknown string (which is legal — the
 * underlying `inspectionType` is still a free-text field).
 */
export function getBuildInspectionOption(
  value: string,
): BuildInspectionCreationOption | undefined {
  return BUILD_INSPECTION_CREATION_OPTIONS.find((o) => o.value === value)
}

/**
 * Is a given inspectionType string one of the canonical values?
 * Useful for UI that wants to switch between a `<select>` and a
 * fallback text input when the stored value doesn't match any
 * canonical option (e.g. imported legacy data).
 */
export function isCanonicalBuildInspectionType(
  value: string,
): value is BuildInspectionTypeOption {
  return BUILD_INSPECTION_CREATION_OPTIONS.some((o) => o.value === value)
}
