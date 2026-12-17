export type ThemePreference = 'system' | 'light' | 'dark'
type ResolvedTheme = 'light' | 'dark'

export const THEME_STORAGE_KEY = 'journalcrisma:theme'

const THEME_COLORS: Record<ResolvedTheme, string> = {
  light: '#F6F0E4',
  dark: '#1E1A16',
}

const STATUS_BAR_STYLES: Record<ResolvedTheme, string> = {
  light: 'default',
  dark: 'black-translucent',
}

const DARK_QUERY = '(prefers-color-scheme: dark)'

export function isThemePreference(value: unknown): value is ThemePreference {
  return value === 'system' || value === 'light' || value === 'dark'
}

export function readThemePreference(): ThemePreference {
  try {
    const stored = window.localStorage.getItem(THEME_STORAGE_KEY)
    return isThemePreference(stored) ? stored : 'system'
  } catch {
    return 'system'
  }
}

function resolveTheme(preference: ThemePreference): ResolvedTheme {
  if (preference !== 'system') return preference
  return window.matchMedia(DARK_QUERY).matches ? 'dark' : 'light'
}

export function applyTheme(preference: ThemePreference = readThemePreference()): ResolvedTheme {
  const resolved = resolveTheme(preference)
  document.documentElement.dataset.theme = resolved
  document
    .querySelector('meta[name="theme-color"]')
    ?.setAttribute('content', THEME_COLORS[resolved])
  document
    .querySelector('meta[name="apple-mobile-web-app-status-bar-style"]')
    ?.setAttribute('content', STATUS_BAR_STYLES[resolved])
  return resolved
}

export function saveThemePreference(preference: ThemePreference): ResolvedTheme {
  try {
    if (preference === 'system') window.localStorage.removeItem(THEME_STORAGE_KEY)
    else window.localStorage.setItem(THEME_STORAGE_KEY, preference)
  } catch {
    // Si el almacenamiento está bloqueado, el tema sigue activo en esta sesión.
  }
  return applyTheme(preference)
}
