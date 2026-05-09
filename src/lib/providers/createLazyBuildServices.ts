import type { BuildRepositories } from '../repositories/contracts'
import type { BuildServices } from '../services/contracts'

export function createLazyBuildServices(repositories: BuildRepositories): BuildServices {
  let loadedServices: BuildServices | null = null
  let servicesPromise: Promise<BuildServices> | null = null
  let workspaceShellService: Pick<BuildServices['workspace'], 'getWorkspaceShellView'> | null = null
  let workspaceShellPromise:
    | Promise<Pick<BuildServices['workspace'], 'getWorkspaceShellView'>>
    | null = null
  const serviceCache = new Map<string, object>()

  async function loadServices() {
    if (loadedServices) {
      return loadedServices
    }

    if (!servicesPromise) {
      servicesPromise = import('../services/localBuildServices').then(
        ({ createBuildServices }) => {
          loadedServices = createBuildServices(repositories)
          return loadedServices
        },
      )
    }

    return servicesPromise
  }

  async function loadWorkspaceShellService() {
    if (loadedServices) {
      return loadedServices.workspace
    }

    if (workspaceShellService) {
      return workspaceShellService
    }

    if (!workspaceShellPromise) {
      workspaceShellPromise = import('../services/localWorkspaceShellService').then(
        ({ createWorkspaceShellService }) => {
          workspaceShellService = createWorkspaceShellService()
          return workspaceShellService
        },
      )
    }

    return workspaceShellPromise
  }

  return new Proxy({} as BuildServices, {
    get(_target, serviceKey) {
      if (typeof serviceKey !== 'string') {
        return undefined
      }

      const cachedService = serviceCache.get(serviceKey)

      if (cachedService) {
        return cachedService
      }

      const lazyService = new Proxy(
        {},
        {
          get(_serviceTarget, methodKey) {
            if (typeof methodKey !== 'string') {
              return undefined
            }

            return async (...args: unknown[]) => {
              if (serviceKey === 'workspace' && methodKey === 'getWorkspaceShellView') {
                const workspaceService = await loadWorkspaceShellService()
                return workspaceService.getWorkspaceShellView()
              }

              const services = await loadServices()
              const concreteService = (services as unknown as Record<
                string,
                Record<string, (...serviceArgs: unknown[]) => unknown>
              >)[serviceKey]
              const concreteMethod = concreteService?.[methodKey]

              if (typeof concreteMethod !== 'function') {
                throw new Error(
                  `Mock service "${serviceKey}.${methodKey}" is not available in the current provider runtime.`,
                )
              }

              return concreteMethod(...args)
            }
          },
        },
      )

      serviceCache.set(serviceKey, lazyService)
      return lazyService
    },
  })
}
