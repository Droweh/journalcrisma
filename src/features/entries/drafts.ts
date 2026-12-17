import type { EntryFields } from './entriesApi'
import { normalizeMood } from './moods'

const DRAFT_PREFIX = 'journalcrisma:draft:'

function draftKey(entryId: string | null) {
  return `${DRAFT_PREFIX}${entryId ?? 'new'}`
}

export function readEntryDraft(entryId: string | null): EntryFields | null {
  try {
    const raw = window.localStorage.getItem(draftKey(entryId))
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (!parsed || typeof parsed !== 'object') return null
    const { entryDate, title, content, mood, tags } = parsed as Record<string, unknown>
    if (typeof entryDate !== 'string' || typeof title !== 'string' || typeof content !== 'string') {
      return null
    }
    return {
      entryDate,
      title,
      content,
      mood: normalizeMood(mood),
      tags: Array.isArray(tags)
        ? tags.filter((tag): tag is string => typeof tag === 'string')
        : [],
    }
  } catch {
    return null
  }
}

export function writeEntryDraft(entryId: string | null, fields: EntryFields) {
  try {
    window.localStorage.setItem(draftKey(entryId), JSON.stringify(fields))
  } catch {
    // Si el navegador bloquea el almacenamiento, el autoguardado en servidor sigue funcionando.
  }
}

export function removeEntryDraft(entryId: string | null) {
  try {
    window.localStorage.removeItem(draftKey(entryId))
  } catch {
    // Nada que limpiar si el almacenamiento no está disponible.
  }
}
