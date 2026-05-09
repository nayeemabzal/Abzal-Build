import type { BuildServices, WorkspaceShellView } from './contracts'
import {
  mockAccessPolicies,
  mockBillingSnapshot,
  mockEmployeeRecords,
  mockWorkspaceDefaults,
  mockWorkspaceFeatures,
  mockWorkspaceRecord,
} from '../data/mockWorkspaceDraft'
import {
  mockFeatureOverrideDrafts,
  mockRouteAccessDrafts,
  mockUserAccountDrafts,
} from '../data/mockWorkspaceAdminDraft'

export function createWorkspaceShellService(
): Pick<BuildServices['workspace'], 'getWorkspaceShellView'> {
  return {
    async getWorkspaceShellView(): Promise<WorkspaceShellView> {
      return {
        workspace: mockWorkspaceRecord,
        billingSnapshot: mockBillingSnapshot,
        defaults: mockWorkspaceDefaults,
        featureFlags: mockWorkspaceFeatures,
        featureOverrides: mockFeatureOverrideDrafts,
        routeAccess: mockRouteAccessDrafts,
        employees: mockEmployeeRecords,
        userAccounts: mockUserAccountDrafts,
        accessPolicies: mockAccessPolicies,
      }
    },
  }
}
