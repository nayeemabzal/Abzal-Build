import React from 'react'
import type { BuildDataProvider } from '../providers/buildDataProvider'
import { useBuildDataProvider } from '../providers/BuildDataContext'

function toErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  return 'The local backend-ready view could not be prepared.'
}

export function useBuildView<T>(
  load: (provider: BuildDataProvider) => Promise<T>,
  dependencies: React.DependencyList,
) {
  const provider = useBuildDataProvider()
  const [value, setValue] = React.useState<T | null>(null)
  const [loading, setLoading] = React.useState(true)
  const [error, setError] = React.useState<string | null>(null)
  const [refreshCount, setRefreshCount] = React.useState(0)

  React.useEffect(() => {
    let cancelled = false

    setLoading(true)
    setError(null)

    load(provider)
      .then((nextValue) => {
        if (cancelled) {
          return
        }

        setValue(nextValue)
        setLoading(false)
      })
      .catch((loadError) => {
        if (cancelled) {
          return
        }

        setError(toErrorMessage(loadError))
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [provider, refreshCount, ...dependencies])

  return {
    value,
    loading,
    error,
    provider,
    refresh: () => setRefreshCount((count) => count + 1),
  }
}
