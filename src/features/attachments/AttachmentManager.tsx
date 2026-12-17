import { useEffect, useRef, useState } from 'react'
import type { ChangeEvent } from 'react'
import {
  compressImageFile,
  MAX_ATTACHMENTS_PER_ENTRY,
} from './compressImage'
import {
  deleteAttachment,
  getAttachmentUrls,
  listEntryAttachments,
  uploadAttachment,
} from './attachmentsApi'
import type { AttachmentRecord } from './attachmentsApi'

type LoadStatus = 'loading' | 'ready' | 'error'

export function AttachmentManager({ entryId }: { entryId: string }) {
  const [status, setStatus] = useState<LoadStatus>('loading')
  const [attachments, setAttachments] = useState<AttachmentRecord[]>([])
  const [urls, setUrls] = useState<Record<string, string>>({})
  const [reloadKey, setReloadKey] = useState(0)
  const [busy, setBusy] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)
  const [confirmRemoveId, setConfirmRemoveId] = useState<string | null>(null)
  const mountedRef = useRef(true)

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      const result = await listEntryAttachments(entryId)
      if (cancelled) return
      if (!result.ok) {
        setStatus('error')
        return
      }
      if (result.data.length === 0) {
        setAttachments([])
        setUrls({})
        setStatus('ready')
        return
      }
      const signed = await getAttachmentUrls(result.data)
      if (cancelled) return
      if (!signed.ok) {
        setStatus('error')
        return
      }
      setAttachments(result.data)
      setUrls(signed.data)
      setStatus('ready')
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [entryId, reloadKey])

  function handleRetry() {
    setStatus('loading')
    setActionError(null)
    setReloadKey((key) => key + 1)
  }

  async function handleFiles(selected: File[]) {
    if (busy || selected.length === 0) return
    setBusy(true)
    setActionError(null)

    const next = [...attachments]
    const errors: string[] = []
    let remaining = MAX_ATTACHMENTS_PER_ENTRY - next.length
    if (remaining <= 0) {
      setActionError(`Puedes adjuntar hasta ${MAX_ATTACHMENTS_PER_ENTRY} fotos por entrada.`)
      setBusy(false)
      return
    }

    let added = 0
    for (const file of selected) {
      if (remaining <= 0) {
        errors.push(`Puedes adjuntar hasta ${MAX_ATTACHMENTS_PER_ENTRY} fotos por entrada.`)
        break
      }
      const compressed = await compressImageFile(file)
      if (!compressed.ok) {
        errors.push(`${file.name}: ${compressed.message}`)
        continue
      }
      const result = await uploadAttachment(entryId, compressed.data)
      if (!result.ok) {
        errors.push(`No se pudo subir ${file.name}. Revisa la conexión e inténtalo de nuevo.`)
        continue
      }
      next.push(result.data)
      remaining -= 1
      added += 1
    }

    if (!mountedRef.current) return

    if (added > 0) {
      setAttachments(next)
      const signed = await getAttachmentUrls(next)
      if (!mountedRef.current) return
      if (signed.ok) {
        setUrls(signed.data)
      } else {
        errors.push('Las fotos se subieron, pero no se pudieron mostrar. Recarga la página.')
      }
    }

    setBusy(false)
    if (errors.length > 0) setActionError(errors.join(' '))
  }

  async function handleRemove(attachment: AttachmentRecord) {
    if (busy) return
    setBusy(true)
    setActionError(null)
    const result = await deleteAttachment(attachment)
    if (!mountedRef.current) return
    if (!result.ok) {
      setBusy(false)
      setConfirmRemoveId(null)
      setActionError('No se pudo quitar la foto. Revisa la conexión e inténtalo de nuevo.')
      return
    }
    setAttachments((current) => current.filter((item) => item.id !== attachment.id))
    setUrls((current) => {
      const copy = { ...current }
      delete copy[attachment.storage_path]
      return copy
    })
    setConfirmRemoveId(null)
    setBusy(false)
  }

  function handleInputChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? [])
    event.target.value = ''
    void handleFiles(files)
  }

  const limitReached = attachments.length >= MAX_ATTACHMENTS_PER_ENTRY

  return (
    <section className="attachments-section" aria-labelledby="attachments-title">
      <div className="attachments-head">
        <h2 id="attachments-title">Fotos</h2>
        <p className="field-hint">
          Hasta {MAX_ATTACHMENTS_PER_ENTRY} fotos. Se comprimen en tu dispositivo y solo se ven
          con tu cuenta.
        </p>
      </div>

      {status === 'loading' && (
        <p className="lead" role="status">
          Cargando fotos…
        </p>
      )}

      {status === 'error' && (
        <div className="form-error editor-error" role="alert">
          <span>No se pudieron cargar las fotos.</span>
          <button type="button" className="button-secondary button-compact" onClick={handleRetry}>
            Reintentar
          </button>
        </div>
      )}

      {status === 'ready' && (
        <>
          {attachments.length > 0 && (
            <ul className="attachment-edit-list" aria-label="Fotos adjuntas">
              {attachments.map((attachment) => {
                const url = urls[attachment.storage_path]
                return (
                  <li key={attachment.id} className="attachment-edit-item">
                    {url ? (
                      <img className="attachment-thumb" src={url} alt="Foto adjunta" />
                    ) : (
                      <span className="attachment-thumb attachment-thumb-empty" aria-hidden="true" />
                    )}
                    {confirmRemoveId === attachment.id ? (
                      <div
                        className="attachment-confirm"
                        role="group"
                        aria-label="Confirmar quitar foto"
                      >
                        <span>¿Quitar esta foto?</span>
                        <div className="confirm-actions">
                          <button
                            type="button"
                            className="button-danger button-compact"
                            disabled={busy}
                            onClick={() => void handleRemove(attachment)}
                          >
                            {busy ? 'Quitando…' : 'Sí, quitar'}
                          </button>
                          <button
                            type="button"
                            className="button-secondary button-compact"
                            disabled={busy}
                            onClick={() => setConfirmRemoveId(null)}
                          >
                            Cancelar
                          </button>
                        </div>
                      </div>
                    ) : (
                      <button
                        type="button"
                        className="button-quiet button-compact"
                        disabled={busy}
                        onClick={() => setConfirmRemoveId(attachment.id)}
                      >
                        Quitar
                      </button>
                    )}
                  </li>
                )
              })}
            </ul>
          )}

          <label
            className={
              busy || limitReached
                ? 'button-secondary button-compact file-button file-button-disabled'
                : 'button-secondary button-compact file-button'
            }
          >
            {busy
              ? 'Subiendo…'
              : limitReached
                ? 'Límite de fotos alcanzado'
                : 'Añadir fotos'}
            <input
              type="file"
              className="file-input"
              accept="image/jpeg,image/png,image/webp"
              multiple
              disabled={busy || limitReached}
              onChange={handleInputChange}
            />
          </label>

          {busy && (
            <p className="field-hint" role="status">
              Comprimiendo y subiendo fotos…
            </p>
          )}

          {actionError && (
            <p className="form-error" role="alert">
              {actionError}
            </p>
          )}
        </>
      )}
    </section>
  )
}
