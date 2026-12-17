import { useEffect, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import {
  currentMonthKey,
  formatLongDateWithWeekday,
  formatMonthTitle,
  getMonthCells,
  isValidEntryDate,
  isValidMonthKey,
  monthRange,
  shiftMonth,
  todayLocalDate,
} from '../../lib/dates'
import { DRAFTS_SYNCED_EVENT, SESSION_REFRESHED_EVENT } from '../../lib/events'
import { listEntriesForMonth } from '../entries/entriesApi'
import type { CalendarEntry } from '../entries/entriesApi'

type CalendarState =
  | { status: 'loading' }
  | { status: 'error'; monthKey: string }
  | { status: 'ready'; monthKey: string; entries: CalendarEntry[] }

const WEEKDAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom']

export function CalendarPage() {
  const [searchParams, setSearchParams] = useSearchParams()
  const mesParam = searchParams.get('mes') ?? ''
  const monthKey = isValidMonthKey(mesParam) ? mesParam : currentMonthKey()
  const range = monthRange(monthKey)
  const today = todayLocalDate()
  const diaParam = searchParams.get('dia') ?? ''
  const selectedDay =
    range && isValidEntryDate(diaParam) && diaParam >= range.start && diaParam <= range.end
      ? diaParam
      : range && today >= range.start && today <= range.end
        ? today
        : null

  const [state, setState] = useState<CalendarState>({ status: 'loading' })
  const [reloadKey, setReloadKey] = useState(0)

  useEffect(() => {
    const currentRange = monthRange(monthKey)
    if (!currentRange) return
    let cancelled = false
    void listEntriesForMonth(currentRange.start, currentRange.end).then((result) => {
      if (cancelled) return
      if (!result.ok) {
        setState({ status: 'error', monthKey })
        return
      }
      setState({ status: 'ready', monthKey, entries: result.data })
    })
    return () => {
      cancelled = true
    }
  }, [monthKey, reloadKey])

  useEffect(() => {
    function handleReload() {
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

  const viewStatus =
    state.status === 'ready' && state.monthKey === monthKey
      ? 'ready'
      : state.status === 'error' && state.monthKey === monthKey
        ? 'error'
        : 'loading'

  const entriesByDate = new Map<string, CalendarEntry[]>()
  if (state.status === 'ready' && state.monthKey === monthKey) {
    for (const entry of state.entries) {
      const list = entriesByDate.get(entry.entry_date) ?? []
      list.push(entry)
      entriesByDate.set(entry.entry_date, list)
    }
  }
  const selectedEntries = selectedDay ? (entriesByDate.get(selectedDay) ?? []) : []

  function goToMonth(nextMonth: string) {
    const next = new URLSearchParams()
    next.set('mes', nextMonth)
    setSearchParams(next)
  }

  function goToToday() {
    const next = new URLSearchParams()
    next.set('mes', currentMonthKey())
    next.set('dia', todayLocalDate())
    setSearchParams(next)
  }

  function selectDay(day: string) {
    const next = new URLSearchParams(searchParams)
    next.set('mes', monthKey)
    next.set('dia', day)
    setSearchParams(next)
  }

  function handleRetry() {
    setState({ status: 'loading' })
    setReloadKey((key) => key + 1)
  }

  return (
    <main className="page page-top">
      <p className="eyebrow">Tu journal</p>
      <h1>Calendario.</h1>

      <div className="calendar-toolbar">
        <button
          type="button"
          className="calendar-nav-button"
          aria-label="Mes anterior"
          onClick={() => goToMonth(shiftMonth(monthKey, -1))}
        >
          ‹
        </button>
        <div className="calendar-heading">
          <h2 className="calendar-title" aria-live="polite">
            {formatMonthTitle(monthKey)}
          </h2>
          <Button variant="quiet" size="compact" onClick={goToToday}>
            Ir a hoy
          </Button>
        </div>
        <button
          type="button"
          className="calendar-nav-button"
          aria-label="Mes siguiente"
          onClick={() => goToMonth(shiftMonth(monthKey, 1))}
        >
          ›
        </button>
      </div>

      {viewStatus === 'error' && (
        <div className="form-error editor-error" role="alert">
          <span>No pudimos cargar el calendario. Revisa la conexión e inténtalo de nuevo.</span>
          <Button variant="secondary" size="compact" onClick={handleRetry}>
            Reintentar
          </Button>
        </div>
      )}

      {viewStatus === 'loading' && (
        <p className="lead" role="status">
          Cargando calendario…
        </p>
      )}

      {viewStatus === 'ready' && (
        <>
          <div className="calendar-grid" role="group" aria-label={`Días de ${formatMonthTitle(monthKey)}`}>
            {WEEKDAYS.map((weekday) => (
              <div key={weekday} className="calendar-weekday" aria-hidden="true">
                {weekday}
              </div>
            ))}
            {getMonthCells(monthKey).map((day, index) => {
              if (!day) {
                return (
                  <span key={`empty-${index}`} className="calendar-cell calendar-cell-empty" aria-hidden="true" />
                )
              }
              const dayEntries = entriesByDate.get(day) ?? []
              const isSelected = day === selectedDay
              const isToday = day === today
              const countLabel =
                dayEntries.length === 0
                  ? 'sin entradas'
                  : dayEntries.length === 1
                    ? '1 entrada'
                    : `${dayEntries.length} entradas`
              return (
                <button
                  key={day}
                  type="button"
                  className={[
                    'calendar-cell',
                    'calendar-day',
                    isSelected ? 'calendar-day-selected' : '',
                    isToday ? 'calendar-day-today' : '',
                    dayEntries.length > 0 ? 'calendar-day-marked' : '',
                  ]
                    .filter(Boolean)
                    .join(' ')}
                  aria-label={`${formatLongDateWithWeekday(day)}, ${countLabel}`}
                  aria-pressed={isSelected}
                  onClick={() => selectDay(day)}
                >
                  <span className="calendar-day-number">{Number(day.slice(8, 10))}</span>
                  {dayEntries.length > 0 && <span className="calendar-dot" aria-hidden="true" />}
                </button>
              )
            })}
          </div>

          <section className="calendar-day-panel" aria-live="polite">
            {selectedDay ? (
              <>
                <div className="section-heading-row">
                  <h2>{formatLongDateWithWeekday(selectedDay)}</h2>
                  <ButtonLink size="compact" to={`/nueva?fecha=${selectedDay}`}>
                    Escribir este día
                  </ButtonLink>
                </div>
                {selectedEntries.length === 0 ? (
                  <p className="empty-hint">Este día está en blanco. ¿Te animas a estrenarlo?</p>
                ) : (
                  <ul className="day-entry-list">
                    {selectedEntries.map((entry) => (
                      <li key={entry.id}>
                        <Link to={`/entrada/${entry.id}`} className="day-entry-link">
                          <span>{entry.title.trim() || 'Sin título'}</span>
                          <span aria-hidden="true">→</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                )}
              </>
            ) : (
              <p className="empty-hint">Elige un día del calendario para ver lo que escribiste.</p>
            )}
          </section>
        </>
      )}
    </main>
  )
}
