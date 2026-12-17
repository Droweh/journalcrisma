export const MOODS = [
  { key: 'calm', label: 'Calma' },
  { key: 'happy', label: 'Alegría' },
  { key: 'grateful', label: 'Gratitud' },
  { key: 'sad', label: 'Tristeza' },
  { key: 'anxious', label: 'Ansiedad' },
  { key: 'tired', label: 'Cansancio' },
] as const

export type MoodKey = (typeof MOODS)[number]['key']

const MOOD_KEYS = new Set<string>(MOODS.map((mood) => mood.key))

export function isMoodKey(value: unknown): value is MoodKey {
  return typeof value === 'string' && MOOD_KEYS.has(value)
}

export function normalizeMood(value: unknown): MoodKey | null {
  return isMoodKey(value) ? value : null
}

export function moodLabel(value: string | null): string | null {
  if (!isMoodKey(value)) return null
  return MOODS.find((mood) => mood.key === value)?.label ?? null
}
