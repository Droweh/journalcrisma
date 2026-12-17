import { useEffect, useState } from 'react'
import {
  applyFontSize,
  readFontSizePreference,
  saveFontSizePreference,
} from '../../lib/fontSize'
import type { FontSizePreference } from '../../lib/fontSize'

export function useFontSize() {
  const [preference, setPreferenceState] = useState<FontSizePreference>(readFontSizePreference)

  useEffect(() => {
    applyFontSize(preference)
  }, [preference])

  function setPreference(next: FontSizePreference) {
    saveFontSizePreference(next)
    setPreferenceState(next)
  }

  return { preference, setPreference }
}
