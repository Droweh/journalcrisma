import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { isValidEntryDate, todayLocalDate } from '../../lib/dates'
import { createEntry, getEntry, updateEntry } from './entriesApi'
import type { ApiResult, EntryFields, EntryRecord } from './entriesApi'
import { readEntryDraft, removeEntryDraft, writeEntryDraft } from './drafts'
import { MarkdownContent } from './MarkdownContent'

type EntryEditorPageProps = {
  entryId: string | null
}

type LoadState = 'loading' | 'ready' | 'not-found' | 'error'
type SaveStatus = 'local' | 'saving' | 'saved' | 'error'

const AUTOSAVE_DELAY_MS = 700
const SAVE_ERROR_MESSAGE = 'No se pudo guardar. Revisa la conexión e inténtalo de nuevo.'
const DATE_ERROR_MESSAGE = 'Elige una fecha válida.'

function hasMeaningfulContent(fields: EntryFields) {
  return fields.title.trim() !== '' || fields.content.trim() !== ''
}

function sameFields(a: EntryFields, b: EntryFields) {
  return a.entryDate === b.entryDate && a.title === b.title && a.content === b.content
}

export function EntryEditorPage({ entryId }: EntryEditorPageProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const requestedDate = searchParams.get('fecha')

  const [fields, setFields] = useState<EntryFields | null>(null)
  const [loadState, setLoadState] = useState<LoadState>('loading')
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('local')
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [preview, setPreview] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const fieldsRef = useRef<EntryFields | null>(null)
  const entryIdRef = useRef<string | null>(entryId)
  const revisionRef = useRef(0)
  const savingRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const attemptSaveRef = useRef<() => Promise<void>>(async () => {})
  const scheduleSaveRef = useRef<(delay?: number) => void>(() => {})

  function clearTimer() {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current)
      timerRef.current = null
    }
  }

  function scheduleSave(delay = AUTOSAVE_DELAY_MS) {
    clearTimer()
    timerRef.current = window.setTimeout(() => {
      timerRef.current = null
      void attemptSaveRef.current()
    }, delay)
  }

  async function attemptSave() {
    if (savingRef.current) return
    const currentFields = fieldsRef.current
    if (!currentFields) return
    const currentId = entryIdRef.current
    if (!currentId && !hasMeaningfulContent(currentFields)) {
      if (mountedRef.current) setSaveStatus('local')
      return
    }
    if (!isValidEntryDate(currentFields.entryDate)) {
      clearTimer()
      if (mountedRef.current) {
        setSaveStatus('error')
        setErrorMessage(DATE_ERROR_MESSAGE)
      }
      return
    }

    clearTimer()
    savingRef.current = true
    const sentRevision = revisionRef.current
    if (mountedRef.current) {
      setSaveStatus('saving')
      setErrorMessage(null)
    }

    let result: ApiResult<EntryRecord>
    try {
      result = currentId
        ? await updateEntry(currentId, currentFields)
        : await createEntry(currentFields)
    } catch {
      result = { ok: false }
    }
    savingRef.current = false

    if (!result.ok) {
      if (mountedRef.current) {
        setSaveStatus('error')
        setErrorMessage(SAVE_ERROR_MESSAGE)
      }
      return
    }

    if (!currentId) {
      const createdId = result.data.id
      entryIdRef.current = createdId
      removeEntryDraft(null)
      if (revisionRef.current > sentRevision && fieldsRef.current) {
        writeEntryDraft(createdId, fieldsRef.current)
      } else {
        removeEntryDraft(createdId)
      }
      if (mountedRef.current) {
        navigate(`/entrada/${createdId}/editar`, { replace: true })
      }
      return
    }

    if (revisionRef.current === sentRevision) {
      removeEntryDraft(currentId)
      if (mountedRef.current) {
        setSaveStatus('saved')
        setErrorMessage(null)
      }
    } else if (mountedRef.current) {
      setSaveStatus('saving')
      scheduleSave(200)
    }
  }

  useEffect(() => {
    attemptSaveRef.current = attemptSave
    scheduleSaveRef.current = scheduleSave
  })

  function handleFieldsChange(next: EntryFields) {
    fieldsRef.current = next
    setFields(next)
    revisionRef.current += 1
    writeEntryDraft(entryIdRef.current, next)

    if (!isValidEntryDate(next.entryDate)) {
      clearTimer()
      setSaveStatus('error')
      setErrorMessage(DATE_ERROR_MESSAGE)
      return
    }
    if (!entryIdRef.current && !hasMeaningfulContent(next)) {
      clearTimer()
      setSaveStatus('local')
      setErrorMessage(null)
      return
    }
    setSaveStatus('saving')
    setErrorMessage(null)
    scheduleSave()
  }

  useEffect(() => {
    mountedRef.current = true
    return () => {
      mountedRef.current = false
      if (timerRef.current !== null) {
        window.clearTimeout(timerRef.current)
        timerRef.current = null
      }
    }
  }, [])

  useEffect(() => {
    let cancelled = false

    async function load() {
      if (!entryId) {
        const initialDate =
          requestedDate && isValidEntryDate(requestedDate) ? requestedDate : todayLocalDate()
        const draft = readEntryDraft(null)
        const initial: EntryFields = draft ?? {
          entryDate: initialDate,
          title: '',
          content: '',
        }
        if (cancelled) return
        entryIdRef.current = null
        fieldsRef.current = initial
        setFields(initial)
        revisionRef.current = 0
        setLoadState('ready')
        if (draft && hasMeaningfulContent(initial)) {
          if (isValidEntryDate(initial.entryDate)) {
            revisionRef.current = 1
            setSaveStatus('saving')
            scheduleSaveRef.current()
          } else {
            setSaveStatus('error')
            setErrorMessage(DATE_ERROR_MESSAGE)
          }
        } else {
          setSaveStatus('local')
        }
        return
      }

      const result = await getEntry(entryId)
      if (cancelled) return
      if (!result.ok) {
        setLoadState('error')
        return
      }
      if (!result.data) {
        setLoadState('not-found')
        return
      }

      const serverFields: EntryFields = {
        entryDate: result.data.entry_date,
        title: result.data.title,
        content: result.data.content,
      }
      const draft = readEntryDraft(entryId)
      entryIdRef.current = entryId
      setLoadState('ready')

      if (draft && !sameFields(draft, serverFields)) {
        fieldsRef.current = draft
        setFields(draft)
        revisionRef.current = 1
        if (isValidEntryDate(draft.entryDate)) {
          setSaveStatus('saving')
          scheduleSaveRef.current()
        } else {
          setSaveStatus('error')
          setErrorMessage(DATE_ERROR_MESSAGE)
        }
      } else {
        if (draft) removeEntryDraft(entryId)
        fieldsRef.current = serverFields
        setFields(serverFields)
        revisionRef.current = 0
        setSaveStatus('saved')
      }
    }

    void load()
    return () => {
      cancelled = true
    }
  }, [entryId, requestedDate, reloadKey])

  function handleBack() {
    if (location.key !== 'default') navigate(-1)
    else navigate('/')
  }

  function handleRetry() {
    if (savingRef.current) return
    setSaveStatus('saving')
    setErrorMessage(null)
    void attemptSaveRef.current()
  }

  function handleReload() {
    setLoadState('loading')
    setErrorMessage(null)
    setReloadKey((key) => key + 1)
  }

  function keepTextareaFocus(event: MouseEvent<HTMLButtonElement>) {
    event.preventDefault()
  }

  function applyBold() {
    const current = fieldsRef.current
    const textarea = textareaRef.current
    if (!current || !textarea) return
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const selected = current.content.slice(start, end)
    const inner = selected || 'texto'
    const nextContent = `${current.content.slice(0, start)}**${inner}**${current.content.slice(end)}`
    handleFieldsChange({ ...current, content: nextContent })
    const selectionStart = start + 2
    const selectionEnd = selectionStart + inner.length
    window.requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(selectionStart, selectionEnd)
    })
  }

  function applyLinePrefix(prefix: '- ' | '> ') {
    const current = fieldsRef.current
    const textarea = textareaRef.current
    if (!current || !textarea) return
    const value = current.content
    const start = textarea.selectionStart
    const end = textarea.selectionEnd
    const blockStart = value.lastIndexOf('\n', start - 1) + 1
    const searchFrom = end > start && value[end - 1] === '\n' ? end - 1 : end
    const nextNewline = value.indexOf('\n', searchFrom)
    const blockEnd = nextNewline === -1 ? value.length : nextNewline
    const block = value.slice(blockStart, blockEnd)
    const lines = block.split('\n')
    const nonEmpty = lines.filter((line) => line.trim() !== '')
    const allPrefixed = nonEmpty.length > 0 && nonEmpty.every((line) => line.startsWith(prefix))
    const nextLines = lines.map((line) => {
      if (line.trim() === '') return line
      if (allPrefixed) return line.slice(prefix.length)
      return line.startsWith(prefix) ? line : prefix + line
    })
    const nextBlock = nextLines.join('\n')
    const nextContent = value.slice(0, blockStart) + nextBlock + value.slice(blockEnd)
    handleFieldsChange({ ...current, content: nextContent })
    const selectionStart = allPrefixed ? Math.max(blockStart, start - prefix.length) : start + prefix.length
    const selectionEnd = Math.max(selectionStart, end + (nextBlock.length - block.length))
    window.requestAnimationFrame(() => {
      textarea.focus()
      textarea.setSelectionRange(selectionStart, selectionEnd)
    })
  }

  if (loadState === 'loading') {
    return (
      <main className="page page-top">
        <p className="lead" role="status">
          Cargando entrada…
        </p>
      </main>
    )
  }

  if (loadState === 'not-found') {
    return (
      <main className="page page-top">
        <h1>Entrada no encontrada.</h1>
        <p className="lead">Puede que ya no exista o que no pertenezca a esta cuenta.</p>
        <Link className="button-primary button-link" to="/">
          Volver al inicio
        </Link>
      </main>
    )
  }

  if (loadState === 'error') {
    return (
      <main className="page page-top">
        <h1>No se pudo cargar la entrada.</h1>
        <div className="form-error editor-error" role="alert">
          <span>Revisa la conexión e inténtalo de nuevo.</span>
          <button
            type="button"
            className="button-secondary button-compact"
            onClick={handleReload}
          >
            Reintentar
          </button>
        </div>
      </main>
    )
  }

  if (!fields) return null

  const statusLabel =
    saveStatus === 'saving'
      ? 'Guardando…'
      : saveStatus === 'saved'
        ? 'Guardado'
        : saveStatus === 'local'
          ? 'Borrador local'
          : 'No se pudo guardar'

  return (
    <main className="page page-top editor-page">
      <div className="editor-topbar">
        <button type="button" className="button-quiet" onClick={handleBack}>
          Volver
        </button>
        <p className={`save-status save-status-${saveStatus}`} role="status" aria-live="polite">
          {statusLabel}
        </p>
      </div>

      {saveStatus === 'error' && errorMessage && (
        <div className="form-error editor-error" role="alert">
          <span>{errorMessage}</span>
          <button type="button" className="button-secondary button-compact" onClick={handleRetry}>
            Reintentar
          </button>
        </div>
      )}

      <form className="entry-form" onSubmit={(event) => event.preventDefault()}>
        <div className="field field-date">
          <label htmlFor="entry-date">Fecha</label>
          <input
            id="entry-date"
            type="date"
            required
            value={fields.entryDate}
            onChange={(event) =>
              handleFieldsChange({ ...fields, entryDate: event.target.value })
            }
          />
        </div>

        <div className="field">
          <label htmlFor="entry-title">
            Título <span className="field-hint">(opcional)</span>
          </label>
          <input
            id="entry-title"
            type="text"
            value={fields.title}
            placeholder="Sin título"
            autoComplete="off"
            onChange={(event) => handleFieldsChange({ ...fields, title: event.target.value })}
          />
        </div>

        <div className="field">
          <div className="editor-label-row">
            <label htmlFor="entry-content">Entrada</label>
            <button
              type="button"
              className="button-quiet"
              aria-pressed={preview}
              onClick={() => setPreview((value) => !value)}
            >
              {preview ? 'Seguir escribiendo' : 'Vista previa'}
            </button>
          </div>

          {preview ? (
            <div className="markdown-preview" aria-label="Vista previa de la entrada">
              {fields.content.trim() ? (
                <MarkdownContent content={fields.content} />
              ) : (
                <p className="empty-hint">Todavía no has escrito nada.</p>
              )}
            </div>
          ) : (
            <>
              <div className="format-toolbar" role="toolbar" aria-label="Formato básico">
                <button
                  type="button"
                  className="format-button"
                  onMouseDown={keepTextareaFocus}
                  onClick={applyBold}
                >
                  Negrita
                </button>
                <button
                  type="button"
                  className="format-button"
                  onMouseDown={keepTextareaFocus}
                  onClick={() => applyLinePrefix('- ')}
                >
                  Lista
                </button>
                <button
                  type="button"
                  className="format-button"
                  onMouseDown={keepTextareaFocus}
                  onClick={() => applyLinePrefix('> ')}
                >
                  Cita
                </button>
              </div>
              <textarea
                id="entry-content"
                ref={textareaRef}
                className="editor-textarea"
                value={fields.content}
                placeholder="Escribe aquí…"
                rows={14}
                spellCheck
                onChange={(event) =>
                  handleFieldsChange({ ...fields, content: event.target.value })
                }
              />
            </>
          )}
        </div>
      </form>
    </main>
  )
}
