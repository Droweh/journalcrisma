import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { formatEntryDate } from '../../lib/dates'
import { DRAFTS_SYNCED_EVENT, SESSION_REFRESHED_EVENT } from '../../lib/events'
import { listEntries } from './entriesApi'
import type { EntryListItem } from './entriesApi'
import { listPendingDrafts } from './drafts'
import type { PendingDraft } from './drafts'
import { EntryCard } from './EntryCard'

type TimelineState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; entries: EntryListItem[] }

export function TimelinePage() {
  const [state, setState] = useState<TimelineState>({ status: 'loading' })
  const [pendingDrafts, setPendingDrafts] = useState<PendingDraft[]>(() => listPendingDrafts())
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void listEntries().then((result) => {
      if (cancelled) return
      if (!result.ok) {
        setPendingDrafts(listPendingDrafts())
        setState({ status: 'error' })
        return
      }
      setPendingDrafts(listPendingDrafts())
      setState({ status: 'ready', entries: result.data })
    })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  useEffect(() => {
    function handleReload() {
      setPendingDrafts(listPendingDrafts())
      setReloadKey((key) => key + 1)
    }
    window.addEventListener('online', handleReload)
    window.addEventListener(SESSION_REFRESHED_EVENT, handleReload)
    window.addEventListener(DRAFTS_SYNCED_EVENT, handleReload)
    return () => {
      window.removeEventListener('online', handleReload)
      window.removeEventListener(SESSION_REFRESHED_EVENT, handleReload)
      window.removeEventListener(DRAFTS_SYNCED_EVENT, handleReload)
    }
  }, [])

  function handleRetry() {
    setPendingDrafts(listPendingDrafts())
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  return (
    <main className="page page-top">
      <p className="eyebrow">Tu journal</p>
      <h1>Tus entradas.</h1>

      {state.status === 'error' && (
        <div className="form-error editor-error" role="alert">
          <span>No pudimos cargar tus entradas. Revisa la conexión e inténtalo de nuevo.</span>
          <Button variant="secondary" size="compact" onClick={handleRetry}>
            Reintentar
          </Button>
        </div>
      )}

      {pendingDrafts.length > 0 && (
        <section className="card offline-drafts" aria-labelledby="offline-drafts-title">
          <h2 id="offline-drafts-title">Borradores guardados en este dispositivo</h2>
          <p className="field-hint">
            Se sincronizarán con tu journal en cuanto sea posible. Ábrelos para revisarlos o seguir
            escribiendo.
          </p>
          <ul className="offline-draft-list">
            {pendingDrafts.map((draft) => (
              <li key={draft.key}>
                <Link
                  className="offline-draft-link"
                  to={draft.entryId ? `/entrada/${draft.entryId}/editar` : '/nueva'}
                >
                  <span>{draft.fields.title.trim() || 'Sin título'}</span>
                  <span className="offline-draft-date">
                    {formatEntryDate(draft.fields.entryDate)}
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {state.status === 'loading' && (
        <p className="lead" role="status">
          Cargando entradas…
        </p>
      )}

      {state.status === 'ready' && state.entries.length === 0 && (
        <EmptyState
          title="Tu cuaderno está en blanco."
          action={<ButtonLink to="/nueva">Escribir la primera</ButtonLink>}
        >
          Aún no hay entradas. Cuando quieras, escribe la primera página: se guarda sola mientras
          escribes.
        </EmptyState>
      )}

      {state.status === 'ready' && state.entries.length > 0 && (
        <ul className="entry-list">
          {state.entries.map((entry) => (
            <EntryCard key={entry.id} entry={entry} />
          ))}
        </ul>
      )}
    </main>
  )
}
