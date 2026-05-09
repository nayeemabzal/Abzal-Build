import {
  BUILD_SUPABASE_ENV_KEYS,
  readBuildSupabaseDraftEnv,
  type BuildSupabaseDraftEnv,
  type BuildSupabaseDraftEnvSource,
  validateBuildSupabaseDraftEnv,
} from './env'
import { BUILD_SUPABASE_DRAFT_PROJECT_READINESS } from './projectDraftPlan'

export interface BuildSupabaseDraftConfig {
  env: BuildSupabaseDraftEnv
  validation: ReturnType<typeof validateBuildSupabaseDraftEnv>
  warnings: string[]
  notes: string[]
  projectReadiness: typeof BUILD_SUPABASE_DRAFT_PROJECT_READINESS
}

export function createBuildSupabaseDraftConfig(
  source: BuildSupabaseDraftEnvSource = {},
): BuildSupabaseDraftConfig {
  const env = readBuildSupabaseDraftEnv(source)
  const validation = validateBuildSupabaseDraftEnv(env)

  return {
    env,
    validation,
    warnings: [
      'Draft only. Do not copy any Volt values into Build.',
      'Only read-only project validation is allowed in this draft provider mode.',
      BUILD_SUPABASE_DRAFT_PROJECT_READINESS.summary,
      validation.isConfigured
        ? 'Environment placeholders are present, and the first live project-read validation can run without enabling writes.'
        : `Provider remains in draft mode until ${validation.missingKeys.join(', ')} is supplied for the Build project.`,
    ],
    notes: [
      `Default schema draft: ${env.schema}`,
      `Expected provider-mode env key: ${BUILD_SUPABASE_ENV_KEYS.providerMode}`,
      `First read-swap scope: ${BUILD_SUPABASE_DRAFT_PROJECT_READINESS.routes.join(', ')}`,
      `Prepared repository methods: ${BUILD_SUPABASE_DRAFT_PROJECT_READINESS.repositoryMethods.join(', ')}`,
      'Non-project repositories stay mock-backed in supabase-draft mode.',
      'Storage buckets remain planning-only until a real Build Supabase project is provisioned.',
    ],
    projectReadiness: BUILD_SUPABASE_DRAFT_PROJECT_READINESS,
  }
}
