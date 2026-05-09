import type { CompanyWorkspaceView, PresetCoverageLaneView } from '../lib/services/contracts'

export function getFilteredPresetWatchRows(
  matchValues: Array<string | null | undefined>,
  companyWorkspace: CompanyWorkspaceView,
  limit = 3,
): PresetCoverageLaneView[] {
  const matchTerms = matchValues
    .filter(Boolean)
    .map((value) => String(value).toLowerCase())

  return companyWorkspace.presetLanes
    .filter((lane) => {
      if (lane.status === 'ready' && lane.metricValue === 0 && lane.previewItems.length === 0) {
        return false
      }

      return lane.previewItems.some((item) =>
        matchTerms.some((term) => item.toLowerCase().includes(term)),
      )
    })
    .slice(0, limit)
}
