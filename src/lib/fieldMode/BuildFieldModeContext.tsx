import React from 'react'
import type { BuildUserAccountDraft } from '../data/backendTypes'

export type BuildFieldModePreference = 'auto' | 'on' | 'off'

interface BuildFieldModeValue {
  preference: BuildFieldModePreference
  active: boolean
  currentUserIsFieldUser: boolean
  setPreference: (preference: BuildFieldModePreference) => void
}

const STORAGE_KEY = 'abzal-build-field-mode'

const BuildFieldModeContext = React.createContext<BuildFieldModeValue | null>(null)

function readStoredFieldModePreference(): BuildFieldModePreference {
  if (typeof window === 'undefined') {
    return 'auto'
  }

  const stored = window.localStorage.getItem(STORAGE_KEY)

  return stored === 'on' || stored === 'off' || stored === 'auto' ? stored : 'auto'
}

export function useBuildFieldModeState(currentUser?: BuildUserAccountDraft | null) {
  const [preference, setPreference] =
    React.useState<BuildFieldModePreference>(readStoredFieldModePreference)

  const currentUserIsFieldUser = currentUser?.accountType === 'field-user'
  const active =
    preference === 'on' || (preference === 'auto' && currentUserIsFieldUser)

  React.useEffect(() => {
    if (typeof window === 'undefined') {
      return
    }

    window.localStorage.setItem(STORAGE_KEY, preference)
  }, [preference])

  return React.useMemo(
    () => ({
      preference,
      active,
      currentUserIsFieldUser,
      setPreference,
    }),
    [active, currentUserIsFieldUser, preference],
  )
}

export function BuildFieldModeProvider({
  value,
  children,
}: {
  value: BuildFieldModeValue
  children: React.ReactNode
}) {
  return <BuildFieldModeContext.Provider value={value}>{children}</BuildFieldModeContext.Provider>
}

export function useBuildFieldMode() {
  const value = React.useContext(BuildFieldModeContext)

  if (!value) {
    throw new Error('BuildFieldModeProvider is missing from the shell tree.')
  }

  return value
}

export function getBuildFieldModeLabel(preference: BuildFieldModePreference) {
  if (preference === 'on') {
    return 'Field Mode On'
  }

  if (preference === 'off') {
    return 'Field Mode Off'
  }

  return 'Field Mode Auto'
}
