import { useEffect, useState } from 'react'
import {
  applyTheme,
  readThemePreference,
  saveThemePreference,
} from '../../lib/theme'
import type { ThemePreference } from '../../lib/theme'

export function useTheme() {
  const [preference, setPreferenceState] = useState<ThemePreference>(readThemePreference)

  useEffect(() => {
    applyTheme(preference)
    if (preference !== 'system') return
    const media = window.matchMedia('(prefers-color-scheme: dark)')
    const handleChange = () => {
      applyTheme('system')
    }
    media.addEventListener('change', handleChange)
    return () => media.removeEventListener('change', handleChange)
  }, [preference])

  function setPreference(next: ThemePreference) {
    saveThemePreference(next)
    setPreferenceState(next)
  }

  return { preference, setPreference }
}
