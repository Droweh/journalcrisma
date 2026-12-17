import { supabase } from '../../lib/supabase'

export type EntryFields = {
  entryDate: string
  title: string
  content: string
}

export type EntryRecord = {
  id: string
  entry_date: string
  title: string
  content: string
  updated_at?: string
}

export type EntryListItem = {
  id: string
  entry_date: string
  title: string
  content: string
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false }

const ENTRY_COLUMNS = 'id, entry_date, title, content, updated_at'

function toRow(fields: EntryFields) {
  return {
    entry_date: fields.entryDate,
    title: fields.title,
    content: fields.content,
  }
}

export async function createEntry(fields: EntryFields): Promise<ApiResult<EntryRecord>> {
  try {
    const { data, error } = await supabase
      .from('entries')
      .insert(toRow(fields))
      .select(ENTRY_COLUMNS)
      .single()
    if (error || !data) return { ok: false }
    return { ok: true, data: data as EntryRecord }
  } catch {
    return { ok: false }
  }
}

export async function updateEntry(id: string, fields: EntryFields): Promise<ApiResult<EntryRecord>> {
  try {
    const { data, error } = await supabase
      .from('entries')
      .update(toRow(fields))
      .eq('id', id)
      .select(ENTRY_COLUMNS)
      .single()
    if (error || !data) return { ok: false }
    return { ok: true, data: data as EntryRecord }
  } catch {
    return { ok: false }
  }
}

export async function getEntry(id: string): Promise<ApiResult<EntryRecord | null>> {
  try {
    const { data, error } = await supabase
      .from('entries')
      .select(ENTRY_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    if (error) return { ok: false }
    return { ok: true, data: (data as EntryRecord | null) ?? null }
  } catch {
    return { ok: false }
  }
}

export async function listEntries(): Promise<ApiResult<EntryListItem[]>> {
  try {
    const { data, error } = await supabase
      .from('entries')
      .select('id, entry_date, title, content')
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) return { ok: false }
    return { ok: true, data: (data as EntryListItem[] | null) ?? [] }
  } catch {
    return { ok: false }
  }
}
