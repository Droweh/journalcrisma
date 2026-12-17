import { supabase } from '../../lib/supabase'
import type { ApiResult } from '../entries/entriesApi'
import { normalizeMood } from '../entries/moods'
import type { MoodKey } from '../entries/moods'

export type ExportAttachment = {
  id: string
  mime_type: string
  size_bytes: number
  width: number | null
  height: number | null
  created_at: string
}

export type ExportEntry = {
  id: string
  entry_date: string
  title: string
  content: string
  mood: MoodKey | null
  tags: string[]
  created_at: string
  updated_at: string
  attachments: ExportAttachment[]
}

type RawEntryRow = {
  id: string
  entry_date: string
  title: string
  content: string
  mood: string | null
  created_at: string
  updated_at: string
}

type RawAttachmentRow = ExportAttachment & { entry_id: string }
type RawEntryTagRow = { entry_id: string; tag_id: string }
type RawTagRow = { id: string; name: string }

// PostgREST limita las respuestas (1000 filas por defecto); se pide por páginas para no perder nada.
const PAGE_SIZE = 500

async function fetchAllRows<T>(
  fetchPage: (from: number, to: number) => PromiseLike<{ data: T[] | null; error: unknown }>,
): Promise<ApiResult<T[]>> {
  const rows: T[] = []
  for (let from = 0; ; from += PAGE_SIZE) {
    try {
      const { data, error } = await fetchPage(from, from + PAGE_SIZE - 1)
      if (error || !data) return { ok: false }
      rows.push(...data)
      if (data.length < PAGE_SIZE) return { ok: true, data: rows }
    } catch {
      return { ok: false }
    }
  }
}

export async function fetchJournalExport(): Promise<ApiResult<ExportEntry[]>> {
  const [entriesResult, tagsResult, linksResult, attachmentsResult] = await Promise.all([
    fetchAllRows<RawEntryRow>((from, to) =>
      supabase
        .from('entries')
        .select('id, entry_date, title, content, mood, created_at, updated_at')
        .order('entry_date', { ascending: true })
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<RawTagRow>((from, to) =>
      supabase
        .from('tags')
        .select('id, name')
        .order('name', { ascending: true })
        .order('id', { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<RawEntryTagRow>((from, to) =>
      supabase
        .from('entry_tags')
        .select('entry_id, tag_id')
        .order('entry_id', { ascending: true })
        .order('tag_id', { ascending: true })
        .range(from, to),
    ),
    fetchAllRows<RawAttachmentRow>((from, to) =>
      supabase
        .from('attachments')
        .select('id, entry_id, mime_type, size_bytes, width, height, created_at')
        .order('created_at', { ascending: true })
        .order('id', { ascending: true })
        .range(from, to),
    ),
  ])

  if (!entriesResult.ok || !tagsResult.ok || !linksResult.ok || !attachmentsResult.ok) {
    return { ok: false }
  }

  const tagNameById = new Map(tagsResult.data.map((tag) => [tag.id, tag.name]))
  const tagsByEntry = new Map<string, string[]>()
  for (const link of linksResult.data) {
    const name = tagNameById.get(link.tag_id)
    if (!name) continue
    const list = tagsByEntry.get(link.entry_id) ?? []
    list.push(name)
    tagsByEntry.set(link.entry_id, list)
  }
  for (const list of tagsByEntry.values()) list.sort((a, b) => a.localeCompare(b, 'es'))

  const attachmentsByEntry = new Map<string, ExportAttachment[]>()
  for (const attachment of attachmentsResult.data) {
    const { entry_id, ...metadata } = attachment
    const list = attachmentsByEntry.get(entry_id) ?? []
    list.push(metadata)
    attachmentsByEntry.set(entry_id, list)
  }

  return {
    ok: true,
    data: entriesResult.data.map((entry) => ({
      ...entry,
      mood: normalizeMood(entry.mood),
      tags: tagsByEntry.get(entry.id) ?? [],
      attachments: attachmentsByEntry.get(entry.id) ?? [],
    })),
  }
}
