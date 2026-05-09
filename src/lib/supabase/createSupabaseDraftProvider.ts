import type { BuildDataProvider } from '../providers/buildDataProvider'
import { createLazyBuildServices } from '../providers/createLazyBuildServices'
import type { BuildRepositories } from '../repositories/contracts'
import { createBuildSupabaseDraftConfig } from './config'
import { createSupabaseDraftProjectRepository } from './projectDraftRepository'
import { createSupabaseDraftWorkspaceRepository } from './workspaceDraftRepository'
import { createSupabaseDraftClientsRepository } from './clientsDraftRepository'

export async function createSupabaseDraftProvider(): Promise<BuildDataProvider> {
  // Pass Vite's env so the config can read VITE_BUILD_SUPABASE_URL, etc.
  const config = createBuildSupabaseDraftConfig(import.meta.env)
  const { createMockBuildRepositories } = await import(
    '../providers/mock/createMockBuildRepositories'
  )
  const mockRepositories = createMockBuildRepositories()

  // Three Supabase-backed read repositories are wired in. All three
  // map against the actual applied schema — flipping the provider flag
  // no longer has a known-broken path. Aggregate fields (notes,
  // projectIds, etc.) default to empty until enrichment queries land.
  //   - workspace: `useFeatureGate` + workspace shell hit live DB
  //   - clients: client directory + comms workspace use live records
  //              (identity only; aggregate fields are empty defaults)
  //   - projects: Projects queue + detail use live records with real
  //              finance snapshots + phases; other aggregates default
  const repositories: BuildRepositories = {
    ...mockRepositories,
    workspace: createSupabaseDraftWorkspaceRepository(config),
    clients: createSupabaseDraftClientsRepository(config),
    projects: createSupabaseDraftProjectRepository(config),
  }

  return {
    mode: 'supabase-draft',
    description: config.validation.isConfigured
      ? 'Hybrid draft runtime: Workspace shell (identity, feature flags, route access) + Projects reads hit the live Build Supabase project. Other modules remain mock-backed until their Supabase repos land.'
      : 'Supabase draft runtime is configured but env placeholders are still incomplete so live reads remain blocked.',
    supportsWrites: false,
    requiresAuthorizedBackend: false,
    repositories,
    services: createLazyBuildServices(repositories),
  }
}
