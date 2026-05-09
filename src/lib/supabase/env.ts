export const BUILD_SUPABASE_ENV_KEYS = {
  providerMode: 'VITE_BUILD_DATA_PROVIDER',
  url: 'VITE_BUILD_SUPABASE_URL',
  anonKey: 'VITE_BUILD_SUPABASE_ANON_KEY',
  serviceRoleKey: 'BUILD_SUPABASE_SERVICE_ROLE_KEY',
  schema: 'BUILD_SUPABASE_SCHEMA',
  clientFilesBucket: 'BUILD_STORAGE_CLIENT_FILES_BUCKET',
  projectFilesBucket: 'BUILD_STORAGE_PROJECT_FILES_BUCKET',
  fieldPhotosBucket: 'BUILD_STORAGE_FIELD_PHOTOS_BUCKET',
  closeoutFilesBucket: 'BUILD_STORAGE_CLOSEOUT_FILES_BUCKET',
} as const

export interface BuildSupabaseDraftEnvSource {
  [key: string]: string | undefined
}

export interface BuildSupabaseDraftEnv {
  providerMode: string
  url?: string
  anonKey?: string
  serviceRoleKey?: string
  schema: string
  buckets: {
    clientFiles: string
    projectFiles: string
    fieldPhotos: string
    closeoutFiles: string
  }
}

export function readBuildSupabaseDraftEnv(
  source: BuildSupabaseDraftEnvSource = {},
): BuildSupabaseDraftEnv {
  return {
    providerMode: source[BUILD_SUPABASE_ENV_KEYS.providerMode] ?? 'mock',
    url: source[BUILD_SUPABASE_ENV_KEYS.url],
    anonKey: source[BUILD_SUPABASE_ENV_KEYS.anonKey],
    serviceRoleKey: source[BUILD_SUPABASE_ENV_KEYS.serviceRoleKey],
    schema: source[BUILD_SUPABASE_ENV_KEYS.schema] ?? 'public',
    buckets: {
      clientFiles:
        source[BUILD_SUPABASE_ENV_KEYS.clientFilesBucket] ?? 'client-files',
      projectFiles:
        source[BUILD_SUPABASE_ENV_KEYS.projectFilesBucket] ?? 'project-files',
      fieldPhotos:
        source[BUILD_SUPABASE_ENV_KEYS.fieldPhotosBucket] ?? 'field-photos',
      closeoutFiles:
        source[BUILD_SUPABASE_ENV_KEYS.closeoutFilesBucket] ?? 'closeout-files',
    },
  }
}

export function validateBuildSupabaseDraftEnv(env: BuildSupabaseDraftEnv) {
  const missingKeys = []

  if (!env.url) {
    missingKeys.push(BUILD_SUPABASE_ENV_KEYS.url)
  }

  if (!env.anonKey) {
    missingKeys.push(BUILD_SUPABASE_ENV_KEYS.anonKey)
  }

  return {
    isConfigured: missingKeys.length === 0,
    missingKeys,
  }
}
