import { supabase } from '../../lib/supabase'
import { isUuid } from '../entries/entriesApi'
import type { ApiResult } from '../entries/entriesApi'
import { MAX_UPLOAD_BYTES } from './compressImage'
import type { CompressedImage } from './compressImage'

export type AttachmentRecord = {
  id: string
  entry_id: string
  storage_path: string
  mime_type: string
  size_bytes: number
  width: number | null
  height: number | null
  created_at: string
}

const BUCKET = 'attachments'
const ATTACHMENT_COLUMNS =
  'id, entry_id, storage_path, mime_type, size_bytes, width, height, created_at'
export const SIGNED_URL_TTL_SECONDS = 900

async function removeObject(path: string) {
  try {
    await supabase.storage.from(BUCKET).remove([path])
  } catch {
    // Limpieza best-effort: si falla, el objeto sigue siendo privado y del dueño.
  }
}

export async function listEntryAttachments(
  entryId: string,
): Promise<ApiResult<AttachmentRecord[]>> {
  if (!isUuid(entryId)) return { ok: true, data: [] }
  try {
    const { data, error } = await supabase
      .from('attachments')
      .select(ATTACHMENT_COLUMNS)
      .eq('entry_id', entryId)
      .order('created_at', { ascending: true })
    if (error) return { ok: false }
    return { ok: true, data: (data ?? []) as AttachmentRecord[] }
  } catch {
    return { ok: false }
  }
}

export async function uploadAttachment(
  entryId: string,
  image: CompressedImage,
): Promise<ApiResult<AttachmentRecord>> {
  if (!isUuid(entryId)) return { ok: false }
  if (image.blob.size <= 0 || image.blob.size > MAX_UPLOAD_BYTES) return { ok: false }

  let uploadedPath: string | null = null
  try {
    const { data: sessionData, error: sessionError } = await supabase.auth.getSession()
    const ownerId = sessionData.session?.user.id
    if (sessionError || !ownerId) return { ok: false }

    const path = `${ownerId}/${entryId}/${crypto.randomUUID()}.jpg`

    const { error: uploadError } = await supabase.storage
      .from(BUCKET)
      .upload(path, image.blob, { contentType: image.mimeType, upsert: false })
    if (uploadError) return { ok: false }
    uploadedPath = path

    const { data, error } = await supabase
      .from('attachments')
      .insert({
        entry_id: entryId,
        storage_path: path,
        mime_type: image.mimeType,
        size_bytes: image.blob.size,
        width: image.width,
        height: image.height,
      })
      .select(ATTACHMENT_COLUMNS)
      .single()
    if (error || !data) {
      await removeObject(path)
      return { ok: false }
    }
    uploadedPath = null
    return { ok: true, data: data as AttachmentRecord }
  } catch {
    if (uploadedPath) await removeObject(uploadedPath)
    return { ok: false }
  }
}

export async function getAttachmentUrls(
  attachments: AttachmentRecord[],
): Promise<ApiResult<Record<string, string>>> {
  if (attachments.length === 0) return { ok: true, data: {} }
  try {
    const paths = attachments.map((attachment) => attachment.storage_path)
    const { data, error } = await supabase.storage
      .from(BUCKET)
      .createSignedUrls(paths, SIGNED_URL_TTL_SECONDS)
    if (error || !data) return { ok: false }
    const urls: Record<string, string> = {}
    for (const item of data) {
      if (item.error || !item.signedUrl || !item.path) return { ok: false }
      urls[item.path] = item.signedUrl
    }
    return { ok: true, data: urls }
  } catch {
    return { ok: false }
  }
}

export async function deleteAttachment(attachment: AttachmentRecord): Promise<ApiResult<true>> {
  if (!isUuid(attachment.id)) return { ok: false }
  try {
    const { error: storageError } = await supabase.storage
      .from(BUCKET)
      .remove([attachment.storage_path])
    if (storageError) return { ok: false }
    const { data, error } = await supabase
      .from('attachments')
      .delete()
      .eq('id', attachment.id)
      .select('id')
    if (error || !data || data.length === 0) return { ok: false }
    return { ok: true, data: true }
  } catch {
    return { ok: false }
  }
}

export async function removeEntryAttachmentObjects(entryId: string): Promise<ApiResult<true>> {
  if (!isUuid(entryId)) return { ok: false }
  const list = await listEntryAttachments(entryId)
  if (!list.ok) return { ok: false }
  if (list.data.length === 0) return { ok: true, data: true }
  try {
    const paths = list.data.map((attachment) => attachment.storage_path)
    const { error } = await supabase.storage.from(BUCKET).remove(paths)
    if (error) return { ok: false }
    return { ok: true, data: true }
  } catch {
    return { ok: false }
  }
}
