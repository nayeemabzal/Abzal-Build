const currencyFormatter = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const compactDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
})

const longDateFormatter = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  year: 'numeric',
})

export function formatCurrency(value: number) {
  return currencyFormatter.format(value)
}

export function formatCompactDate(value: string) {
  return compactDateFormatter.format(new Date(`${value}T12:00:00`))
}

export function formatLongDate(value: string) {
  return longDateFormatter.format(new Date(`${value}T12:00:00`))
}

export function formatPercent(value: number) {
  return `${Math.round(value)}%`
}

export function sortByDateAsc<T>(items: T[], getDate: (item: T) => string) {
  return [...items].sort((left, right) => getDate(left).localeCompare(getDate(right)))
}

export function sortByDateDesc<T>(items: T[], getDate: (item: T) => string) {
  return [...items].sort((left, right) => getDate(right).localeCompare(getDate(left)))
}
