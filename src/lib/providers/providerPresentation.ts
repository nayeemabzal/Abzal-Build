import type { BuildDataProvider } from './buildDataProvider'

export function getBuildProviderLabel(provider: BuildDataProvider) {
  return provider.mode === 'mock' ? 'Mock Provider' : 'Supabase Draft'
}

export function getBuildProviderDetail(provider: BuildDataProvider) {
  if (provider.mode === 'mock') {
    return 'Local-only draft runtime'
  }

  return provider.description
}

export function getBuildProviderWriteLabel(provider: BuildDataProvider) {
  return provider.supportsWrites ? 'Writes Enabled' : 'Writes Blocked'
}
