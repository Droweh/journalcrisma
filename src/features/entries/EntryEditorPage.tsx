import { useEffect, useRef, useState } from 'react'
import type { MouseEvent } from 'react'
import { useLocation, useNavigate, useSearchParams } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import { Field } from '../../components/Field'
import { isValidEntryDate, todayLocalDate } from '../../lib/dates'
import { SESSION_REFRESHED_EVENT } from '../../lib/events'
import { getEntry, saveEntry } from './entriesApi'
import type { EntryFields, SaveResult } from './entriesApi'
import {
  readEntryDraft,
  removeEntryDraft,
  waitForPendingDraftSync,
  writeEntryDraft,
} from './drafts'
import { MarkdownContent } from './MarkdownContent'
import { MOODS, normalizeMood } from './moods'
import { AttachmentManager } from '../attachments/AttachmentManager'

type EntryEditorPageProps = {
  entryId: string | null
}

type LoadState = 'loading' | 'ready' | 'not-found' | 'error'
type SaveStatus = 'local' | 'saving' | 'saved' | 'error'

const AUTOSAVE_DELAY_MS = 700
const SAVE_ERROR_MESSAGE =
  'No pudimos guardar. Tu texto sigue aquí y en el borrador local; revisa la conexión e inténtalo de nuevo.'
const SAVE_ERROR_NO_LOCAL_MESSAGE =
  'No pudimos guardar y este dispositivo no pudo conservar una copia local. Tu texto sigue en esta pantalla: no la cierres; revisa la conexión e inténtalo de nuevo.'
const LOCAL_BACKUP_WARNING =
  'Este dispositivo no pudo guardar una copia local del borrador. No cierres esta pantalla hasta que aparezca «Guardado».'
const DATE_ERROR_MESSAGE = 'Elige una fecha válida para guardar.'

function hasMeaningfulContent(fields: EntryFields) {
  return fields.title.trim() !== '' || fields.content.trim() !== ''
}

function tagsKey(tags: string[]) {
  return tags
    .map((tag) => tag.toLocaleLowerCase('es'))
    .sort()
    .join('\u0000')
}

function sameFields(a: EntryFields, b: EntryFields) {
  return (
    a.entryDate === b.entryDate &&
    a.title === b.title &&
    a.content === b.content &&
    a.mood === b.mood &&
    tagsKey(a.tags) === tagsKey(b.tags)
  )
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
  const [localDraftSaved, setLocalDraftSaved] = useState(true)
  const [preview, setPreview] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)
  const [tagInput, setTagInput] = useState('')
  const [tagError, setTagError] = useState<string | null>(null)

  const fieldsRef = useRef<EntryFields | null>(null)
  const entryIdRef = useRef<string | null>(entryId)
  const localDraftSavedRef = useRef(true)
  const revisionRef = useRef(0)
  const savingRef = useRef(false)
  const timerRef = useRef<number | null>(null)
  const mountedRef = useRef(true)
  const textareaRef = useRef<HTMLTextAreaElement | null>(null)
  const attemptSaveRef = useRef<() => Promise<void>>(async () => {})
  const scheduleSaveRef = useRef<(delay?: number) => void>(() => {})

  function saveLocalDraft(id: string | null, next: EntryFields) {
    const saved = writeEntryDraft(id, next)
    localDraftSavedRef.current = saved
    if (mountedRef.current) setLocalDraftSaved(saved)
    return saved
  }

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

    let result: SaveResult
    try {
      result = await saveEntry(currentId, currentFields)
    } catch {
      result = { ok: false }
    }
    savingRef.current = false

    if (!result.ok) {
      if (!currentId && result.partialId) {
        // La fila ya existe aunque fallaran sus etiquetas: seguir editando esa misma entrada.
        const partialId = result.partialId
        entryIdRef.current = partialId
        removeEntryDraft(null)
        if (fieldsRef.current) saveLocalDraft(partialId, fieldsRef.current)
        if (mountedRef.current) navigate(`/entrada/${partialId}/editar`, { replace: true })
        return
      }
      if (mountedRef.current) {
        setSaveStatus('error')
        setErrorMessage(localDraftSavedRef.current ? SAVE_ERROR_MESSAGE : SAVE_ERROR_NO_LOCAL_MESSAGE)
      }
      return
    }

    if (!currentId) {
      const createdId = result.data.id
      entryIdRef.current = createdId
      removeEntryDraft(null)
      if (revisionRef.current > sentRevision && fieldsRef.current) {
        saveLocalDraft(createdId, fieldsRef.current)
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
    saveLocalDraft(entryIdRef.current, next)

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

  function handleAddTag() {
    const current = fieldsRef.current
    if (!current) return
    const name = tagInput.trim().replace(/\s+/g, ' ')
    if (!name) return
    if (name.length > 40) {
      setTagError('Cada etiqueta puede tener hasta 40 caracteres.')
      return
    }
    if (current.tags.some((tag) => tag.toLocaleLowerCase('es') === name.toLocaleLowerCase('es'))) {
      setTagInput('')
      setTagError(null)
      return
    }
    handleFieldsChange({ ...current, tags: [...current.tags, name] })
    setTagInput('')
    setTagError(null)
  }

  function handleRemoveTag(tag: string) {
    const current = fieldsRef.current
    if (!current) return
    handleFieldsChange({ ...current, tags: current.tags.filter((item) => item !== tag) })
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
    if (saveStatus !== 'error') return
    function handleOnline() {
      void attemptSaveRef.current()
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener(SESSION_REFRESHED_EVENT, handleOnline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener(SESSION_REFRESHED_EVENT, handleOnline)
    }
  }, [saveStatus])

  useEffect(() => {
    if (loadState !== 'error') return
    function handleOnline() {
      handleReload()
    }
    window.addEventListener('online', handleOnline)
    window.addEventListener(SESSION_REFRESHED_EVENT, handleOnline)
    return () => {
      window.removeEventListener('online', handleOnline)
      window.removeEventListener(SESSION_REFRESHED_EVENT, handleOnline)
    }
  }, [loadState])

  useEffect(() => {
    let cancelled = false

    async function load() {
      await waitForPendingDraftSync()
      if (cancelled) return
      if (!entryId) {
        const initialDate =
          requestedDate && isValidEntryDate(requestedDate) ? requestedDate : todayLocalDate()
        const draft = readEntryDraft(null)
        const initial: EntryFields = draft ?? {
          entryDate: initialDate,
          title: '',
          content: '',
          mood: null,
          tags: [],
        }
        if (cancelled) return
        entryIdRef.current = null
        fieldsRef.current = initial
        setFields(initial)
        setTagInput('')
        setTagError(null)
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
        const offlineDraft = readEntryDraft(entryId)
        if (!offlineDraft) {
          setLoadState('error')
          return
        }
        entryIdRef.current = entryId
        fieldsRef.current = offlineDraft
        setFields(offlineDraft)
        setTagInput('')
        setTagError(null)
        revisionRef.current = 0
        setSaveStatus('error')
        setErrorMessage(
          isValidEntryDate(offlineDraft.entryDate) ? SAVE_ERROR_MESSAGE : DATE_ERROR_MESSAGE,
        )
        setLoadState('ready')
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
        mood: result.data.mood,
        tags: result.data.tags,
      }
      const draft = readEntryDraft(entryId)
      entryIdRef.current = entryId
      setTagInput('')
      setTagError(null)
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
        <ButtonLink to="/">Volver al inicio</ButtonLink>
      </main>
    )
  }

  if (loadState === 'error') {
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

  if (!fields) return null

  const statusLabel =
    saveStatus === 'saving'
      ? 'Guardando…'
      : saveStatus === 'saved'
        ? 'Guardado'
        : saveStatus === 'local'
          ? 'Borrador local'
          : 'Sin guardar'

  return (
    <main className="page page-top editor-page">
      <div className="editor-topbar">
        <Button variant="quiet" onClick={handleBack}>
          Volver
        </Button>
        <p className={`save-status save-status-${saveStatus}`} role="status" aria-live="polite">
          {statusLabel}
        </p>
      </div>

      {saveStatus === 'error' && errorMessage && (
        <div className="form-error editor-error" role="alert">
          <span>{errorMessage}</span>
          {errorMessage !== DATE_ERROR_MESSAGE && (
            <Button variant="secondary" size="compact" onClick={handleRetry}>
              Reintentar
            </Button>
          )}
        </div>
      )}

      {!localDraftSaved && saveStatus !== 'error' && saveStatus !== 'saved' && (
        <p className="form-error" role="alert">
          {LOCAL_BACKUP_WARNING}
        </p>
      )}

      <form className="entry-form" onSubmit={(event) => event.preventDefault()}>
        <Field id="entry-date" label="Fecha" className="field-date">
          <input
            id="entry-date"
            type="date"
            required
            value={fields.entryDate}
            onChange={(event) =>
              handleFieldsChange({ ...fields, entryDate: event.target.value })
            }
          />
        </Field>

        <Field
          id="entry-title"
          label={
            <>
              Título <span className="field-hint">(opcional)</span>
            </>
          }
        >
          <input
            id="entry-title"
            type="text"
            value={fields.title}
            placeholder="Sin título"
            autoComplete="off"
            onChange={(event) => handleFieldsChange({ ...fields, title: event.target.value })}
          />
        </Field>

        <Field id="entry-mood" label="Ánimo" className="field-mood">
          <select
            id="entry-mood"
            value={fields.mood ?? ''}
            onChange={(event) =>
              handleFieldsChange({ ...fields, mood: normalizeMood(event.target.value) })
            }
          >
            <option value="">Sin ánimo</option>
            {MOODS.map((mood) => (
              <option key={mood.key} value={mood.key}>
                {mood.label}
              </option>
            ))}
          </select>
        </Field>

        <Field id="entry-tag" label="Etiquetas">
          <div className="tag-editor">
            {fields.tags.length > 0 && (
              <ul className="tag-list" aria-label="Etiquetas añadidas">
                {fields.tags.map((tag) => (
                  <li key={tag} className="tag-chip">
                    <span>{tag}</span>
                    <button
                      type="button"
                      className="tag-remove"
                      aria-label={`Quitar etiqueta ${tag}`}
                      onClick={() => handleRemoveTag(tag)}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            <div className="tag-input-row">
              <input
                id="entry-tag"
                type="text"
                value={tagInput}
                placeholder="Añade una etiqueta"
                autoComplete="off"
                maxLength={40}
                onChange={(event) => {
                  setTagInput(event.target.value)
                  if (tagError) setTagError(null)
                }}
                onKeyDown={(event) => {
                  if (event.key === 'Enter') {
                    event.preventDefault()
                    handleAddTag()
                  }
                }}
              />
              <Button variant="secondary" size="compact" onClick={handleAddTag}>
                Añadir
              </Button>
            </div>
            {tagError && (
              <p className="field-error" role="alert">
                {tagError}
              </p>
            )}
          </div>
        </Field>

        <div className="field">
          <div className="editor-label-row">
            <label htmlFor="entry-content">Entrada</label>
            <Button
              variant="quiet"
              aria-pressed={preview}
              onClick={() => setPreview((value) => !value)}
            >
              {preview ? 'Seguir escribiendo' : 'Vista previa'}
            </Button>
          </div>

          {preview ? (
            <div className="markdown-preview" aria-label="Vista previa de la entrada">
              {fields.content.trim() ? (
                <MarkdownContent content={fields.content} />
              ) : (
                <p className="empty-hint">
                  Todavía no has escrito nada. Cuando empieces, verás aquí tu texto con formato.
                </p>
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

      {entryId ? (
        <AttachmentManager key={entryId} entryId={entryId} />
      ) : (
        <p className="field-hint">
          Las fotos se pueden añadir cuando la entrada se guarde por primera vez.
        </p>
      )}
    </main>
  )
}
