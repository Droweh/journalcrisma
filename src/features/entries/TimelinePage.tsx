import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { formatEntryDate } from '../../lib/dates'
import { listEntries } from './entriesApi'
import type { EntryListItem } from './entriesApi'

type TimelineState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; entries: EntryListItem[] }

export function TimelinePage() {
  const [state, setState] = useState<TimelineState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void listEntries().then((result) => {
      if (cancelled) return
      if (!result.ok) {
        setState({ status: 'error' })
        return
      }
      setState({ status: 'ready', entries: result.data })
    })
    return () => {
      cancelled = true
    }
  }, [reloadKey])

  function handleRetry() {
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  return (
    <main className="page page-top">
      <p className="eyebrow">Tu journal</p>
      <h1>Tus entradas.</h1>

      {state.status === 'error' && (
        <div className="form-error editor-error" role="alert">
          <span>No se pudieron cargar las entradas. Revisa la conexión e inténtalo de nuevo.</span>
          <button type="button" className="button-secondary button-compact" onClick={handleRetry}>
            Reintentar
          </button>
        </div>
      )}

      {state.status === 'loading' && (
        <p className="lead" role="status">
          Cargando entradas…
        </p>
      )}

      {state.status === 'ready' && state.entries.length === 0 && (
        <section className="empty-state">
          <h2>Aún no hay entradas.</h2>
          <p className="lead">Empieza por la primera cuando quieras; se guarda sola.</p>
          <Link className="button-primary button-link" to="/nueva">
            Escribir la primera
          </Link>
        </section>
      )}

      {state.status === 'ready' && state.entries.length > 0 && (
        <ul className="entry-list">
          {state.entries.map((entry) => {
            const text = entry.content.trim()
            return (
              <li key={entry.id} className="entry-card">
                <Link to={`/entrada/${entry.id}/editar`} className="entry-card-link">
                  <time dateTime={entry.entry_date} className="entry-date">
                    {formatEntryDate(entry.entry_date)}
                  </time>
                  <h2>{entry.title.trim() || 'Sin título'}</h2>
                  {text && (
                    <p className="entry-excerpt">
                      {text.slice(0, 140)}
                      {text.length > 140 ? '…' : ''}
                    </p>
                  )}
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
