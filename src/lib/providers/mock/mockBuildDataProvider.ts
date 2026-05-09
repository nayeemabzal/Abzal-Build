import type { BuildDataProvider } from '../buildDataProvider'
import type { BuildRepositories } from '../../repositories/contracts'
import { createLazyBuildServices } from '../createLazyBuildServices'

function createLazyBuildRepositories(): BuildRepositories {
  let loadedRepositories: BuildRepositories | null = null
  let repositoriesPromise: Promise<BuildRepositories> | null = null
  const repositoryCache = new Map<string, object>()

  async function loadRepositories() {
    if (loadedRepositories) {
      return loadedRepositories
    }

    if (!repositoriesPromise) {
      repositoriesPromise = import('./createMockBuildRepositories').then(
        ({ createMockBuildRepositories }) => {
          loadedRepositories = createMockBuildRepositories()
          return loadedRepositories
        },
      )
    }

    return repositoriesPromise
  }

  return new Proxy({} as BuildRepositories, {
    get(_target, repositoryKey) {
      if (typeof repositoryKey !== 'string') {
        return undefined
      }

      const cachedRepository = repositoryCache.get(repositoryKey)

      if (cachedRepository) {
        return cachedRepository
      }

      const lazyRepository = new Proxy(
        {},
        {
          get(_repositoryTarget, methodKey) {
            if (typeof methodKey !== 'string') {
              return undefined
            }

            return async (...args: unknown[]) => {
              const repositories = await loadRepositories()
              const concreteRepository = (repositories as unknown as Record<
                string,
                Record<string, (...repositoryArgs: unknown[]) => unknown>
              >)[repositoryKey]
              const concreteMethod = concreteRepository?.[methodKey]

              if (typeof concreteMethod !== 'function') {
                throw new Error(
                  `Mock repository "${repositoryKey}.${methodKey}" is not available in the current provider runtime.`,
                )
              }

              return concreteMethod(...args)
            }
          },
        },
      )

      repositoryCache.set(repositoryKey, lazyRepository)
      return lazyRepository
    },
  })
}

export function createMockBuildDataProvider(): BuildDataProvider {
  const repositories = createLazyBuildRepositories()

  return {
    mode: 'mock',
    description:
      'Mock Build provider backed by current local TypeScript data and draft workspace records.',
    supportsWrites: false,
    requiresAuthorizedBackend: false,
    repositories,
    services: createLazyBuildServices(repositories),
  }
}
