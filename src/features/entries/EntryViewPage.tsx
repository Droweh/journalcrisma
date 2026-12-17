import { useEffect, useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { Modal } from '../../components/Modal'
import { formatLongDateWithWeekday } from '../../lib/dates'
import { removeEntryDraft } from './drafts'
import { deleteEntry, getEntry } from './entriesApi'
import type { EntryWithTags } from './entriesApi'
import { MarkdownContent } from './MarkdownContent'
import { moodLabel } from './moods'
import { AttachmentGallery } from '../attachments/AttachmentGallery'
import {
  getAttachmentUrls,
  listEntryAttachments,
  removeEntryAttachmentObjects,
} from '../attachments/attachmentsApi'
import type { AttachmentRecord } from '../attachments/attachmentsApi'

type ViewState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'not-found' }
  | {
      status: 'ready'
      entry: EntryWithTags
      attachments: AttachmentRecord[]
      urls: Record<string, string>
    }

export function EntryViewPage({ entryId }: { entryId: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const [state, setState] = useState<ViewState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [deleteError, setDeleteError] = useState(false)

  useEffect(() => {
    let cancelled = false

    async function load() {
      const [entryResult, attachmentsResult] = await Promise.all([
        getEntry(entryId),
        listEntryAttachments(entryId),
      ])
      if (cancelled) return
      if (!entryResult.ok || !attachmentsResult.ok) {
        setState({ status: 'error' })
        return
      }
      if (!entryResult.data) {
        setState({ status: 'not-found' })
        return
      }
      let urls: Record<string, string> = {}
      if (attachmentsResult.data.length > 0) {
        const signed = await getAttachmentUrls(attachmentsResult.data)
        if (cancelled) return
        if (!signed.ok) {
          setState({ status: 'error' })
          return
        }
        urls = signed.data
      }
      setState({
        status: 'ready',
        entry: entryResult.data,
        attachments: attachmentsResult.data,
        urls,
      })
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [entryId, reloadKey])

  function handleBack() {
    if (location.key !== 'default') navigate(-1)
    else navigate('/')
  }

  function handleReload() {
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  function closeDeleteModal() {
    if (deleting) return
    setConfirmingDelete(false)
    setDeleteError(false)
  }

  async function handleConfirmDelete() {
    if (deleting) return
    setDeleting(true)
    setDeleteError(false)
    // Primero se borran los archivos del bucket para no dejar copias ocultas si falla la fila.
    const assetsResult = await removeEntryAttachmentObjects(entryId)
    if (!assetsResult.ok) {
      setDeleting(false)
      setDeleteError(true)
      return
    }
    const result = await deleteEntry(entryId)
    if (!result.ok) {
      setDeleting(false)
      setDeleteError(true)
      return
    }
    removeEntryDraft(entryId)
    navigate('/', { replace: true })
  }

  if (state.status === 'loading') {
    return (
      <main className="page page-top">
        <Button variant="quiet" onClick={handleBack}>
          Volver
        </Button>
        <p className="lead" role="status">
          Cargando entrada…
        </p>
      </main>
    )
  }

  if (state.status === 'not-found') {
    return (
      <main className="page page-top">
        <h1>Entrada no encontrada.</h1>
        <p className="lead">Puede que ya no exista o que no pertenezca a esta cuenta.</p>
        <ButtonLink to="/">Volver al inicio</ButtonLink>
      </main>
    )
  }

  if (state.status === 'error') {
    return (
      <main className="page page-top">
        <h1>No pudimos cargar la entrada.</h1>
        <div className="form-error editor-error" role="alert">
          <span>Revisa la conexión e inténtalo de nuevo.</span>
          <Button variant="secondary" size="compact" onClick={handleReload}>
            Reintentar
          </Button>
        </div>
      </main>
    )
  }

  const { entry, attachments, urls } = state
  const mood = moodLabel(entry.mood)

  return (
    <main className="page page-top entry-view-page">
      <div className="editor-topbar">
        <Button variant="quiet" onClick={handleBack}>
          Volver
        </Button>
        <div className="view-actions">
          <ButtonLink
            variant="secondary"
            size="compact"
            to={`/entrada/${entry.id}/editar`}
          >
            Editar
          </ButtonLink>
          <Button
            variant="danger"
            size="compact"
            onClick={() => {
              setConfirmingDelete(true)
              setDeleteError(false)
            }}
          >
            Borrar
          </Button>
        </div>
      </div>

      {confirmingDelete && (
        <Modal labelledBy="delete-title" busy={deleting} onClose={closeDeleteModal}>
          <h2 id="delete-title">¿Borrar esta entrada?</h2>
          <p>
            {attachments.length > 0
              ? 'Se eliminará para siempre junto con sus fotos. Esta acción no se puede deshacer.'
              : 'Se eliminará para siempre. Esta acción no se puede deshacer.'}
          </p>
          {deleteError && (
            <p className="form-error" role="alert">
              No pudimos borrar la entrada; sigue guardada. Revisa la conexión e inténtalo de
              nuevo.
            </p>
          )}
          <div className="modal-actions">
            <Button
              variant="secondary"
              size="compact"
              disabled={deleting}
              onClick={closeDeleteModal}
            >
              Cancelar
            </Button>
            <Button
              variant="danger"
              size="compact"
              disabled={deleting}
              onClick={() => void handleConfirmDelete()}
            >
              {deleting ? 'Borrando…' : 'Borrar entrada'}
            </Button>
          </div>
        </Modal>
      )}

      <Card as="article" className="entry-article">
        <time dateTime={entry.entry_date} className="entry-view-date">
          {formatLongDateWithWeekday(entry.entry_date)}
        </time>
        <h1>{entry.title.trim() || 'Sin título'}</h1>
        {(mood || entry.tags.length > 0) && (
          <div className="entry-meta">
            {mood && <span className="mood-badge">{mood}</span>}
            {entry.tags.length > 0 && (
              <ul className="tag-list" aria-label="Etiquetas">
                {entry.tags.map((tag) => (
                  <li key={tag} className="tag-chip">
                    {tag}
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        {entry.content.trim() ? (
          <MarkdownContent content={entry.content} />
        ) : (
          <p className="empty-hint">
            {attachments.length > 0
              ? 'Esta entrada no tiene texto; sus fotos están justo abajo.'
              : 'Esta entrada está en blanco.'}
          </p>
        )}
        <AttachmentGallery attachments={attachments} urls={urls} />
      </Card>
    </main>
  )
}
