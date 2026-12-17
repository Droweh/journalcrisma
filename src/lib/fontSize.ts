export type FontSizePreference = 'normal' | 'large' | 'xlarge'

export const FONT_SIZE_STORAGE_KEY = 'journalcrisma:font-size'

export function isFontSizePreference(value: unknown): value is FontSizePreference {
  return value === 'normal' || value === 'large' || value === 'xlarge'
}

export function readFontSizePreference(): FontSizePreference {
  try {
    const stored = window.localStorage.getItem(FONT_SIZE_STORAGE_KEY)
    return isFontSizePreference(stored) ? stored : 'normal'
  } catch {
    return 'normal'
  }
}

export function applyFontSize(preference: FontSizePreference = readFontSizePreference()) {
  document.documentElement.dataset.fontSize = preference
}

export function saveFontSizePreference(preference: FontSizePreference) {
  try {
    if (preference === 'normal') window.localStorage.removeItem(FONT_SIZE_STORAGE_KEY)
    else window.localStorage.setItem(FONT_SIZE_STORAGE_KEY, preference)
  } catch {
    // Si el almacenamiento está bloqueado, el tamaño sigue activo en esta sesión.
  }
  applyFontSize(preference)
}
