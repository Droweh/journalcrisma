import { useEffect, useState } from 'react'
import { Button, ButtonLink } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { listEntries } from './entriesApi'
import type { EntryListItem } from './entriesApi'
import { EntryCard } from './EntryCard'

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
          <span>No pudimos cargar tus entradas. Revisa la conexión e inténtalo de nuevo.</span>
          <Button variant="secondary" size="compact" onClick={handleRetry}>
            Reintentar
          </Button>
        </div>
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
