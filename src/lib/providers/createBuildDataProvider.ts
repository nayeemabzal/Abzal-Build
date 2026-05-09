import type { BuildProviderMode } from '../data/backendTypes'
import type { BuildDataProvider } from './buildDataProvider'

export async function createBuildDataProvider(
  mode: BuildProviderMode = 'mock',
): Promise<BuildDataProvider> {
  if (mode === 'supabase-draft') {
    const { createSupabaseDraftProvider } = await import(
      '../supabase/createSupabaseDraftProvider'
    )
    return createSupabaseDraftProvider()
  }

  const { createMockBuildDataProvider } = await import('./mock/mockBuildDataProvider')
  return createMockBuildDataProvider()
}
