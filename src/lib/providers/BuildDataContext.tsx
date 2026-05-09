import React from 'react'
import type { BuildProviderMode } from '../data/backendTypes'
import type { BuildDataProvider } from './buildDataProvider'

const BuildDataContext = React.createContext<BuildDataProvider | null>(null)

function readConfiguredProviderMode(): BuildProviderMode {
  const configuredMode = import.meta.env.VITE_BUILD_DATA_PROVIDER

  return configuredMode === 'supabase-draft' ? 'supabase-draft' : 'mock'
}

function getProviderLoadErrorMessage(error: unknown) {
  if (error instanceof Error) {
    return error.message
  }

  return 'The backend-ready provider could not be prepared.'
}

export function BuildDataRuntimeProvider({
  children,
}: {
  children: React.ReactNode
}) {
  const [provider, setProvider] = React.useState<BuildDataProvider | null>(null)
  const [error, setError] = React.useState<string | null>(null)

  React.useEffect(() => {
    let cancelled = false
    const mode = readConfiguredProviderMode()

    async function loadProvider() {
      setError(null)

      try {
        const { createBuildDataProvider } = await import('./createBuildDataProvider')
        const nextProvider = await createBuildDataProvider(mode)

        if (cancelled) {
          return
        }

        setProvider(nextProvider)
      } catch (loadError) {
        if (cancelled) {
          return
        }

        setError(getProviderLoadErrorMessage(loadError))
      }
    }

    void loadProvider()

    return () => {
      cancelled = true
    }
  }, [])

  if (error) {
    return (
      <div className="route-loading-state">
        <span className="route-loading-state-label">Provider Error</span>
        <strong>Build data runtime could not start</strong>
        <p>{error}</p>
      </div>
    )
  }

  if (!provider) {
    return (
      <div className="route-loading-state">
        <span className="route-loading-state-label">Loading Provider</span>
        <strong>Preparing the backend-ready runtime</strong>
        <p>
          The provider now loads asynchronously so the shell can keep heavy data-runtime code out
          of the main startup bundle until it is actually needed.
        </p>
      </div>
    )
  }

  return <BuildDataContext.Provider value={provider}>{children}</BuildDataContext.Provider>
}

export function useBuildDataProvider() {
  const provider = React.useContext(BuildDataContext)

  if (!provider) {
    throw new Error(
      'BuildDataRuntimeProvider is missing. Wrap the app before using the backend-ready data layer.',
    )
  }

  return provider
}
