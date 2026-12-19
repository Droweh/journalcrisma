import { isValidEntryDate } from '../../lib/dates'
import { DRAFTS_SYNCED_EVENT } from '../../lib/events'
import { isUuid, saveEntry } from './entriesApi'
import type { EntryFields } from './entriesApi'
import { normalizeMood } from './moods'

const DRAFT_PREFIX = 'journalcrisma:draft:'

export type PendingDraft = {
  key: string
  entryId: string | null
  raw: string
  fields: EntryFields
}

let activeSync: Promise<number> | null = null

function draftKey(entryId: string | null) {
  return `${DRAFT_PREFIX}${entryId ?? 'new'}`
}

function hasMeaningfulContent(fields: EntryFields) {
  return fields.title.trim() !== '' || fields.content.trim() !== ''
}

function parseDraft(raw: string): EntryFields | null {
  try {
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

export function readEntryDraft(entryId: string | null): EntryFields | null {
  try {
    const raw = window.localStorage.getItem(draftKey(entryId))
    return raw ? parseDraft(raw) : null
  } catch {
    return null
  }
}

export function writeEntryDraft(entryId: string | null, fields: EntryFields): boolean {
  try {
    window.localStorage.setItem(draftKey(entryId), JSON.stringify(fields))
    return true
  } catch {
    // Sin copia local el autoguardado en servidor sigue; el editor avisa para no perder texto.
    return false
  }
}

export function removeEntryDraft(entryId: string | null) {
  try {
    window.localStorage.removeItem(draftKey(entryId))
  } catch {
    // Nada que limpiar si el almacenamiento no está disponible.
  }
}

export function listPendingDrafts(): PendingDraft[] {
  try {
    const drafts: PendingDraft[] = []
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (!key?.startsWith(DRAFT_PREFIX)) continue
      const suffix = key.slice(DRAFT_PREFIX.length)
      const entryId = suffix === 'new' ? null : isUuid(suffix) ? suffix : null
      if (suffix !== 'new' && !entryId) continue
      const raw = window.localStorage.getItem(key)
      if (!raw) continue
      const fields = parseDraft(raw)
      if (!fields || !isValidEntryDate(fields.entryDate)) continue
      if (!entryId && !hasMeaningfulContent(fields)) continue
      drafts.push({ key, entryId, raw, fields })
    }
    return drafts
  } catch {
    return []
  }
}

export function waitForPendingDraftSync(): Promise<number> {
  return activeSync ?? Promise.resolve(0)
}

export function syncPendingDrafts(): Promise<number> {
  if (activeSync) return activeSync
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return Promise.resolve(0)

  const run = (async () => {
    let synced = 0
    for (const draft of listPendingDrafts()) {
      const result = await saveEntry(draft.entryId, draft.fields)
      if (!result.ok) {
        if (draft.entryId === null && result.partialId) {
          // La fila ya existe aunque fallaran sus etiquetas: pasar el borrador a esa entrada.
          const nextKey = draftKey(result.partialId)
          try {
            if (
              window.localStorage.getItem(draft.key) === draft.raw &&
              !window.localStorage.getItem(nextKey)
            ) {
              window.localStorage.setItem(nextKey, draft.raw)
              window.localStorage.removeItem(draft.key)
            }
          } catch {
            // Si falla el almacenamiento, el borrador se queda como estaba.
          }
        }
        continue
      }
      try {
        if (window.localStorage.getItem(draft.key) === draft.raw) {
          window.localStorage.removeItem(draft.key)
        }
      } catch {
        // El borrador ya se guardó en el servidor; si no se puede borrar localmente se reintentará.
      }
      synced += 1
    }
    if (synced > 0) window.dispatchEvent(new Event(DRAFTS_SYNCED_EVENT))
    return synced
  })()

  activeSync = run
  const clear = () => {
    if (activeSync === run) activeSync = null
  }
  run.then(clear, clear)
  return run
}
