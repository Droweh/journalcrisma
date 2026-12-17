import { isValidEntryDate } from '../../lib/dates'
import { supabase } from '../../lib/supabase'
import { isMoodKey, normalizeMood } from './moods'
import type { MoodKey } from './moods'

export type EntryFields = {
  entryDate: string
  title: string
  content: string
  mood: MoodKey | null
  tags: string[]
}

export type EntryRecord = {
  id: string
  entry_date: string
  title: string
  content: string
  mood: MoodKey | null
  updated_at?: string
}

export type EntryWithTags = EntryRecord & {
  tags: string[]
}

export type EntryListItem = {
  id: string
  entry_date: string
  title: string
  content: string
  mood: MoodKey | null
  tags: string[]
}

export type TagOption = {
  id: string
  name: string
}

export type CalendarEntry = {
  id: string
  entry_date: string
  title: string
}

export type ApiResult<T> = { ok: true; data: T } | { ok: false }
export type SaveResult = { ok: true; data: EntryRecord } | { ok: false; partialId?: string }

type RawEntryRow = {
  id: string
  entry_date: string
  title: string
  content: string
  mood: string | null
  updated_at?: string
}

type EntryLinkRow = {
  entry_id: string
  tag_id: string
}

const ENTRY_COLUMNS = 'id, entry_date, title, content, mood, updated_at'
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value)
}

function toEntryRecord(row: RawEntryRow): EntryRecord {
  return {
    ...row,
    mood: normalizeMood(row.mood),
  }
}

function toEntryRow(fields: EntryFields) {
  return {
    entry_date: fields.entryDate,
    title: fields.title,
    content: fields.content,
    mood: fields.mood,
  }
}

function normalizeTagNames(tags: string[]): string[] | null {
  if (!Array.isArray(tags)) return null
  const seen = new Set<string>()
  const result: string[] = []
  for (const raw of tags) {
    if (typeof raw !== 'string') return null
    const name = raw.trim().replace(/\s+/g, ' ')
    if (!name || name.length > 40) return null
    const key = name.toLocaleLowerCase('es')
    if (seen.has(key)) continue
    seen.add(key)
    result.push(name)
  }
  return result
}

function sanitizeSearchText(text: string): string {
  let result = ''
  for (const char of text) {
    const code = char.charCodeAt(0)
    if (code < 32 || code === 127 || '(),"\\*'.includes(char)) result += ' '
    else result += char
  }
  return result.replace(/\s+/g, ' ').trim()
}

async function getEntryTagsMap(entryIds: string[]): Promise<ApiResult<Map<string, string[]>>> {
  const map = new Map<string, string[]>()
  if (entryIds.length === 0) return { ok: true, data: map }
  try {
    const { data: links, error: linksError } = await supabase
      .from('entry_tags')
      .select('entry_id, tag_id')
      .in('entry_id', entryIds)
    if (linksError) return { ok: false }

    const tagIds = [...new Set((links ?? []).map((link) => (link as EntryLinkRow).tag_id))]
    if (tagIds.length === 0) return { ok: true, data: map }

    const { data: tags, error: tagsError } = await supabase
      .from('tags')
      .select('id, name')
      .in('id', tagIds)
    if (tagsError) return { ok: false }

    const nameById = new Map<string, string>()
    for (const tag of (tags ?? []) as TagOption[]) nameById.set(tag.id, tag.name)

    for (const link of (links ?? []) as EntryLinkRow[]) {
      const name = nameById.get(link.tag_id)
      if (!name) continue
      const list = map.get(link.entry_id) ?? []
      list.push(name)
      map.set(link.entry_id, list)
    }
    for (const list of map.values()) list.sort((a, b) => a.localeCompare(b, 'es'))
    return { ok: true, data: map }
  } catch {
    return { ok: false }
  }
}

async function withTags(
  rows: RawEntryRow[],
): Promise<ApiResult<EntryListItem[]>> {
  const records = rows.map(toEntryRecord)
  const tagsResult = await getEntryTagsMap(records.map((record) => record.id))
  if (!tagsResult.ok) return { ok: false }
  return {
    ok: true,
    data: records.map((record) => ({
      ...record,
      tags: tagsResult.data.get(record.id) ?? [],
    })),
  }
}

export async function getEntry(id: string): Promise<ApiResult<EntryWithTags | null>> {
  if (!isUuid(id)) return { ok: true, data: null }
  try {
    const { data, error } = await supabase
      .from('entries')
      .select(ENTRY_COLUMNS)
      .eq('id', id)
      .maybeSingle()
    if (error) return { ok: false }
    if (!data) return { ok: true, data: null }
    const record = toEntryRecord(data as RawEntryRow)
    const tagsResult = await getEntryTagsMap([record.id])
    if (!tagsResult.ok) return { ok: false }
    return {
      ok: true,
      data: { ...record, tags: tagsResult.data.get(record.id) ?? [] },
    }
  } catch {
    return { ok: false }
  }
}

export async function listEntries(): Promise<ApiResult<EntryListItem[]>> {
  try {
    const { data, error } = await supabase
      .from('entries')
      .select(ENTRY_COLUMNS)
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) return { ok: false }
    return withTags((data ?? []) as RawEntryRow[])
  } catch {
    return { ok: false }
  }
}

export async function listTags(): Promise<ApiResult<TagOption[]>> {
  try {
    const { data, error } = await supabase.from('tags').select('id, name').order('name', {
      ascending: true,
    })
    if (error) return { ok: false }
    return { ok: true, data: (data ?? []) as TagOption[] }
  } catch {
    return { ok: false }
  }
}

export type SearchFilters = {
  text: string
  tagId: string | null
  mood: MoodKey | null
}

export async function searchEntries(filters: SearchFilters): Promise<ApiResult<EntryListItem[]>> {
  try {
    let allowedIds: string[] | null = null
    if (filters.tagId) {
      if (!isUuid(filters.tagId)) return { ok: true, data: [] }
      const { data: links, error: linksError } = await supabase
        .from('entry_tags')
        .select('entry_id')
        .eq('tag_id', filters.tagId)
      if (linksError) return { ok: false }
      allowedIds = [
        ...new Set((links ?? []).map((link) => (link as { entry_id: string }).entry_id)),
      ]
      if (allowedIds.length === 0) return { ok: true, data: [] }
    }

    let query = supabase.from('entries').select(ENTRY_COLUMNS)
    if (allowedIds) query = query.in('id', allowedIds)
    if (filters.mood) {
      if (!isMoodKey(filters.mood)) return { ok: false }
      query = query.eq('mood', filters.mood)
    }
    const text = sanitizeSearchText(filters.text)
    if (text) query = query.or(`title.ilike.%${text}%,content.ilike.%${text}%`)

    const { data, error } = await query
      .order('entry_date', { ascending: false })
      .order('created_at', { ascending: false })
    if (error) return { ok: false }
    return withTags((data ?? []) as RawEntryRow[])
  } catch {
    return { ok: false }
  }
}

export async function listEntriesForMonth(
  start: string,
  end: string,
): Promise<ApiResult<CalendarEntry[]>> {
  try {
    const { data, error } = await supabase
      .from('entries')
      .select('id, entry_date, title')
      .gte('entry_date', start)
      .lte('entry_date', end)
      .order('entry_date', { ascending: true })
      .order('created_at', { ascending: true })
    if (error) return { ok: false }
    return { ok: true, data: (data ?? []) as CalendarEntry[] }
  } catch {
    return { ok: false }
  }
}

async function syncEntryTags(entryId: string, tagNames: string[]): Promise<boolean> {
  try {
    const { data: existingTags, error: tagsError } = await supabase
      .from('tags')
      .select('id, name')
    if (tagsError) return false

    const idByName = new Map<string, string>()
    for (const tag of (existingTags ?? []) as TagOption[]) {
      idByName.set(tag.name.toLocaleLowerCase('es'), tag.id)
    }

    const missingNames = tagNames.filter(
      (name) => !idByName.has(name.toLocaleLowerCase('es')),
    )
    if (missingNames.length > 0) {
      const { data: inserted, error: insertError } = await supabase
        .from('tags')
        .insert(missingNames.map((name) => ({ name })))
        .select('id, name')
      if (insertError || !inserted) return false
      for (const tag of inserted as TagOption[]) {
        idByName.set(tag.name.toLocaleLowerCase('es'), tag.id)
      }
    }

    const wantedIds = new Set<string>()
    for (const name of tagNames) {
      const id = idByName.get(name.toLocaleLowerCase('es'))
      if (!id) return false
      wantedIds.add(id)
    }

    const { data: currentLinks, error: linksError } = await supabase
      .from('entry_tags')
      .select('tag_id')
      .eq('entry_id', entryId)
    if (linksError) return false
    const currentIds = new Set(
      (currentLinks ?? []).map((link) => (link as { tag_id: string }).tag_id),
    )
    const toRemove = [...currentIds].filter((id) => !wantedIds.has(id))
    const toAdd = [...wantedIds].filter((id) => !currentIds.has(id))

    if (toRemove.length > 0) {
      const { error } = await supabase
        .from('entry_tags')
        .delete()
        .eq('entry_id', entryId)
        .in('tag_id', toRemove)
      if (error) return false
    }
    if (toAdd.length > 0) {
      const { error } = await supabase
        .from('entry_tags')
        .insert(toAdd.map((tag_id) => ({ entry_id: entryId, tag_id })))
      if (error) return false
    }
    return true
  } catch {
    return false
  }
}

export async function saveEntry(id: string | null, fields: EntryFields): Promise<SaveResult> {
  const tagNames = normalizeTagNames(fields.tags)
  if (
    (id !== null && !isUuid(id)) ||
    !isValidEntryDate(fields.entryDate) ||
    typeof fields.title !== 'string' ||
    typeof fields.content !== 'string' ||
    (fields.mood !== null && !isMoodKey(fields.mood)) ||
    !tagNames
  ) {
    return { ok: false }
  }

  try {
    let entryId = id
    let record: EntryRecord
    if (!entryId) {
      const { data, error } = await supabase
        .from('entries')
        .insert(toEntryRow(fields))
        .select(ENTRY_COLUMNS)
        .single()
      if (error || !data) return { ok: false }
      record = toEntryRecord(data as RawEntryRow)
      entryId = record.id
    } else {
      const { data, error } = await supabase
        .from('entries')
        .update(toEntryRow(fields))
        .eq('id', entryId)
        .select(ENTRY_COLUMNS)
        .single()
      if (error || !data) return { ok: false }
      record = toEntryRecord(data as RawEntryRow)
    }

    const tagsOk = await syncEntryTags(entryId, tagNames)
    if (!tagsOk) return { ok: false, partialId: entryId }
    return { ok: true, data: record }
  } catch {
    return { ok: false }
  }
}

export async function deleteEntry(id: string): Promise<ApiResult<true>> {
  if (!isUuid(id)) return { ok: false }
  try {
    const { error } = await supabase.from('entries').delete().eq('id', id)
    if (error) return { ok: false }
    return { ok: true, data: true }
  } catch {
    return { ok: false }
  }
}
