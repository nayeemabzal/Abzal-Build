/**
 * Shared constants and tiny utilities used across all domain service helpers.
 */

export const TODAY = '2026-03-22'
export const WEEK_START = '2026-03-16'
export const WEEK_END = '2026-03-29'
export const SETTINGS_TEMPLATE_GROUP_COUNT = 8

export function isWithinCurrentWindow(date: string) {
  return date >= WEEK_START && date <= WEEK_END
}

export function getDaysUntil(date: string) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24
  const targetTime = new Date(date).getTime()
  const todayTime = new Date(TODAY).getTime()

  return Math.round((targetTime - todayTime) / millisecondsPerDay)
}

export function getElapsedDaysFrom(referenceDate: string) {
  return Math.max(0, -getDaysUntil(referenceDate))
}

export function getDateDistanceInDays(left: string, right: string) {
  const millisecondsPerDay = 1000 * 60 * 60 * 24
  const leftTime = new Date(left).getTime()
  const rightTime = new Date(right).getTime()

  return Math.abs(Math.round((leftTime - rightTime) / millisecondsPerDay))
}

export function buildPresetCoverageStatus(
  keys: string[],
  key: string,
  metricValue: number,
): 'blocked' | 'watch' | 'ready' {
  if (!keys.includes(key)) {
    return 'blocked'
  }

  return metricValue > 0 ? 'watch' : 'ready'
}

export function buildPresetPreviewItems(
  values: Array<string | null | undefined>,
  limit = 3,
) {
  return Array.from(
    new Set(
      values
        .map((value) => value?.trim())
        .filter((value): value is string => Boolean(value)),
    ),
  ).slice(0, limit)
}
