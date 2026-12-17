import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { EntryCard } from '../entries/EntryCard'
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
        <div className="field">
          <label htmlFor="search-text">Texto</label>
          <input
            id="search-text"
            type="search"
            value={text}
            placeholder="Busca en títulos y entradas"
            autoComplete="off"
            onChange={(event) => handleTextChange(event.target.value)}
          />
        </div>
        <div className="filter-row">
          <div className="field">
            <label htmlFor="search-tag">Etiqueta</label>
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
          </div>
          <div className="field">
            <label htmlFor="search-mood">Ánimo</label>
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
          </div>
        </div>

        {tagsState.status === 'error' && (
          <div className="form-error editor-error" role="alert">
            <span>No se pudieron cargar las etiquetas.</span>
            <button
              type="button"
              className="button-secondary button-compact"
              onClick={handleRetryTags}
            >
              Reintentar
            </button>
          </div>
        )}

        {hasFilters && (
          <button type="button" className="button-quiet button-compact" onClick={handleClearFilters}>
            Limpiar filtros
          </button>
        )}
      </div>

      {state.status === 'error' && (
        <div className="form-error editor-error" role="alert">
          <span>No se pudo buscar. Revisa la conexión e inténtalo de nuevo.</span>
          <button
            type="button"
            className="button-secondary button-compact"
            onClick={handleRetryResults}
          >
            Reintentar
          </button>
        </div>
      )}

      {state.status === 'loading' && (
        <p className="lead" role="status">
          Buscando…
        </p>
      )}

      {state.status === 'ready' && state.entries.length === 0 && (
        <section className="empty-state">
          <h2>No se encontraron entradas.</h2>
          <p className="lead">
            {hasFilters
              ? 'Prueba con otras palabras o quita algún filtro.'
              : 'Aún no hay entradas para mostrar.'}
          </p>
          {hasFilters ? (
            <button
              type="button"
              className="button-secondary button-compact"
              onClick={handleClearFilters}
            >
              Limpiar filtros
            </button>
          ) : (
            <Link className="button-primary button-link" to="/nueva">
              Escribir la primera
            </Link>
          )}
        </section>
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
