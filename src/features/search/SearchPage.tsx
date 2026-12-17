import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import { EmptyState } from '../../components/EmptyState'
import { Field } from '../../components/Field'
import { EntryCard } from '../entries/EntryCard'
import { DRAFTS_SYNCED_EVENT, SESSION_REFRESHED_EVENT } from '../../lib/events'
import { listTags, searchEntries } from '../entries/entriesApi'
import type { EntryListItem, TagOption } from '../entries/entriesApi'
import { MOODS, normalizeMood } from '../entries/moods'

type ResultsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; entries: EntryListItem[] }

type TagsState =
  | { status: 'loading' }
  | { status: 'error' }
  | { status: 'ready'; tags: TagOption[] }

const SEARCH_DELAY_MS = 250

export function SearchPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const q = searchParams.get('q') ?? ''
  const tagParam = searchParams.get('etiqueta') ?? ''
  const rawMood = searchParams.get('animo') ?? ''
  const mood = normalizeMood(rawMood)

  const [text, setText] = useState(q)
  const [state, setState] = useState<ResultsState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)
  const [tagsState, setTagsState] = useState<TagsState>({ status: 'loading' })
  const [tagsReloadKey, setTagsReloadKey] = useState(0)

  useEffect(() => {
    let cancelled = false
    void listTags().then((result) => {
      if (cancelled) return
      if (!result.ok) {
        setTagsState({ status: 'error' })
        return
      }
      setTagsState({ status: 'ready', tags: result.data })
    })
    return () => {
      cancelled = true
    }
  }, [tagsReloadKey])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(() => {
      if (cancelled) return
      setState({ status: 'loading' })
      void searchEntries({ text: q, tagId: tagParam || null, mood }).then((result) => {
        if (cancelled) return
        if (!result.ok) {
          setState({ status: 'error' })
          return
        }
        setState({ status: 'ready', entries: result.data })
      })
    }, SEARCH_DELAY_MS)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [q, tagParam, mood, reloadKey])

  useEffect(() => {
    function handleReload() {
      setTagsReloadKey((key) => key + 1)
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

  const tags = tagsState.status === 'ready' ? tagsState.tags : []
  const selectedTagValue = tags.some((tag) => tag.id === tagParam) ? tagParam : ''
  const hasFilters = q.trim() !== '' || tagParam !== '' || rawMood !== ''

  function updateParam(key: string, value: string) {
    const next = new URLSearchParams(searchParams)
    if (value) next.set(key, value)
    else next.delete(key)
    setSearchParams(next, { replace: true })
  }

  function handleTextChange(value: string) {
    setText(value)
    updateParam('q', value)
  }

  function handleClearFilters() {
    setText('')
    setSearchParams(new URLSearchParams(), { replace: true })
  }

  function handleRetryResults() {
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  function handleRetryTags() {
    setTagsState({ status: 'loading' })
    setTagsReloadKey((key) => key + 1)
  }

  return (
    <main className="page page-top">
      <p className="eyebrow">Tu journal</p>
      <h1>Buscar.</h1>

      <div className="search-filters">
        <Field id="search-text" label="Texto">
          <input
            id="search-text"
            type="search"
            value={text}
            placeholder="Busca en títulos y entradas"
            autoComplete="off"
            onChange={(event) => handleTextChange(event.target.value)}
          />
        </Field>
        <div className="filter-row">
          <Field id="search-tag" label="Etiqueta">
            <select
              id="search-tag"
              value={selectedTagValue}
              disabled={tagsState.status !== 'ready'}
              onChange={(event) => updateParam('etiqueta', event.target.value)}
            >
              <option value="">Todas las etiquetas</option>
              {tags.map((tag) => (
                <option key={tag.id} value={tag.id}>
                  {tag.name}
                </option>
              ))}
            </select>
          </Field>
          <Field id="search-mood" label="Ánimo">
            <select
              id="search-mood"
              value={mood ?? ''}
              onChange={(event) => updateParam('animo', event.target.value)}
            >
              <option value="">Cualquier ánimo</option>
              {MOODS.map((item) => (
                <option key={item.key} value={item.key}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
        </div>

        {tagsState.status === 'error' && (
          <div className="form-error editor-error" role="alert">
            <span>No pudimos cargar las etiquetas. Revisa la conexión e inténtalo de nuevo.</span>
            <Button variant="secondary" size="compact" onClick={handleRetryTags}>
              Reintentar
            </Button>
          </div>
        )}

        {hasFilters && (
          <Button variant="quiet" size="compact" onClick={handleClearFilters}>
            Limpiar filtros
          </Button>
        )}
      </div>

      {state.status === 'error' && (
        <div className="form-error editor-error" role="alert">
          <span>No pudimos completar la búsqueda. Revisa la conexión e inténtalo de nuevo.</span>
          <Button variant="secondary" size="compact" onClick={handleRetryResults}>
            Reintentar
          </Button>
        </div>
      )}

      {state.status === 'loading' && (
        <p className="lead" role="status">
          Buscando…
        </p>
      )}

      {state.status === 'ready' && state.entries.length === 0 && (
        <EmptyState
          title={hasFilters ? 'Nada que coincida con tu búsqueda.' : 'Tu cuaderno está en blanco.'}
          action={
            hasFilters ? (
              <Button variant="secondary" size="compact" onClick={handleClearFilters}>
                Limpiar filtros
              </Button>
            ) : (
              <ButtonLink to="/nueva">Escribir la primera</ButtonLink>
            )
          }
        >
          {hasFilters
            ? 'Prueba con otras palabras o quita algún filtro; seguro que encuentras lo que buscas.'
            : 'Todavía no hay entradas para buscar. Escribe la primera y vuelve cuando quieras.'}
        </EmptyState>
      )}

      {state.status === 'ready' && state.entries.length > 0 && (
        <>
          <p className="results-count" role="status">
            {state.entries.length === 1 ? '1 entrada' : `${state.entries.length} entradas`}
          </p>
          <ul className="entry-list">
            {state.entries.map((entry) => (
              <EntryCard key={entry.id} entry={entry} />
            ))}
          </ul>
        </>
      )}
    </main>
  )
}
