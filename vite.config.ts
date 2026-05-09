import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  root: '.',
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          const normalizedId = id.split('\\').join('/')

          if (normalizedId.includes('node_modules')) {
            if (normalizedId.includes('react-router')) {
              return 'router'
            }

            if (normalizedId.includes('react')) {
              return 'react-vendor'
            }
          }

          if (
            normalizedId.includes('/src/lib/data/mockWorkspaceDraft.ts') ||
            normalizedId.includes('/src/lib/data/mockWorkspaceAdminDraft.ts')
          ) {
            return 'workspace-drafts'
          }

          if (normalizedId.includes('/src/lib/data/mock')) {
            return 'mock-drafts'
          }

          if (
            normalizedId.includes('/src/data/index.ts') ||
            normalizedId.includes('/src/data/clients.ts') ||
            normalizedId.includes('/src/data/vendors.ts') ||
            normalizedId.includes('/src/data/projectMaple.ts') ||
            normalizedId.includes('/src/data/projectOak.ts') ||
            normalizedId.includes('/src/data/projectCedar.ts')
          ) {
            return 'project-seeds'
          }

          if (normalizedId.includes('/src/lib/services/localWorkspaceShellService.ts')) {
            return 'workspace-shell-runtime'
          }

          if (normalizedId.includes('/src/lib/services/localBuildServices.ts')) {
            return 'service-runtime'
          }

          if (
            normalizedId.includes('/src/lib/services/contracts.ts') ||
            normalizedId.includes('/src/lib/repositories/contracts.ts') ||
            normalizedId.includes('/src/lib/data/backendTypes.ts')
          ) {
            return 'domain-runtime'
          }

          if (normalizedId.includes('/src/lib/providers/mock/createMockBuildRepositories.ts')) {
            return 'mock-repository-runtime'
          }

          if (
            normalizedId.includes('/src/lib/providers/mock/') ||
            normalizedId.includes('/src/lib/providers/createLazyBuildServices.ts') ||
            normalizedId.includes('/src/lib/providers/createBuildDataProvider') ||
            normalizedId.includes('/src/lib/supabase/')
          ) {
            return 'provider-runtime'
          }

          // Service core helpers (team, admin, workspace setup, tasks, specialized)
          if (
            normalizedId.includes('/src/lib/services/teamWorkspaceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/specializedWorkspaceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/workspaceSetupHelpers.ts') ||
            normalizedId.includes('/src/lib/services/adminWorkspaceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/taskServiceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/serviceConstants.ts')
          ) {
            return 'service-core-helpers'
          }

          // Finance domain helpers (finance, POs, estimates, precon, COs, outcomes)
          if (
            normalizedId.includes('/src/lib/services/financeServiceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/purchaseOrderWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/estimateWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/preconstructionWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/changeOrderServiceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/projectOutcomeWorkspace.ts')
          ) {
            return 'service-finance-helpers'
          }

          // Operations domain helpers (site work, field, scheduling)
          if (
            normalizedId.includes('/src/lib/services/closeoutWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/punchWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/crewTimeWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/permitServiceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/dailyLogServiceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/fieldCaptureWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/scheduleWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/rfiSubmittalWorkspace.ts')
          ) {
            return 'service-operations-helpers'
          }

          // Records domain helpers (docs, comms, vendors)
          if (
            normalizedId.includes('/src/lib/services/documentServiceHelpers.ts') ||
            normalizedId.includes('/src/lib/services/communicationWorkspace.ts') ||
            normalizedId.includes('/src/lib/services/vendorServiceHelpers.ts')
          ) {
            return 'service-records-helpers'
          }

          // Catch-all for remaining service/data/repo files
          if (
            normalizedId.includes('/src/lib/services/') ||
            normalizedId.includes('/src/lib/repositories/') ||
            normalizedId.includes('/src/lib/data/')
          ) {
            return 'data-runtime'
          }

          return undefined
        },
      },
    },
  },
  server: {
    port: 5173
  }
})
