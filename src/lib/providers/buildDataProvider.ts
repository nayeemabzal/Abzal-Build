import type { BuildProviderMode } from '../data/backendTypes'
import type { BuildRepositories } from '../repositories/contracts'
import type { BuildServices } from '../services/contracts'

export interface BuildDataProvider {
  mode: BuildProviderMode
  description: string
  supportsWrites: boolean
  requiresAuthorizedBackend: boolean
  repositories: BuildRepositories
  services: BuildServices
}
