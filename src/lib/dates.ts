export function todayLocalDate(now = new Date()): string {
  const year = now.getFullYear()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function isValidEntryDate(value: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false
  const date = new Date(`${value}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value
}

function capitalize(text: string) {
  return text.charAt(0).toUpperCase() + text.slice(1)
}

export function formatEntryDate(value: string): string {
  if (!isValidEntryDate(value)) return value
  const [year, month, day] = value.split('-').map(Number)
  return new Intl.DateTimeFormat('es-ES', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(year, month - 1, day, 12))
}

export function formatLongDateWithWeekday(value: string): string {
  if (!isValidEntryDate(value)) return value
  const [year, month, day] = value.split('-').map(Number)
  return capitalize(
    new Intl.DateTimeFormat('es-ES', {
      weekday: 'long',
      day: 'numeric',
      month: 'long',
      year: 'numeric',
    }).format(new Date(year, month - 1, day, 12)),
  )
}

export function currentMonthKey(now = new Date()): string {
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
}

export function isValidMonthKey(value: string): boolean {
  return /^\d{4}-(0[1-9]|1[0-2])$/.test(value)
}

export function monthRange(monthKey: string): { start: string; end: string } | null {
  if (!isValidMonthKey(monthKey)) return null
  const [year, month] = monthKey.split('-').map(Number)
  const lastDay = new Date(year, month, 0, 12).getDate()
  return {
    start: `${monthKey}-01`,
    end: `${monthKey}-${String(lastDay).padStart(2, '0')}`,
  }
}

export function shiftMonth(monthKey: string, delta: number): string {
  const [year, month] = monthKey.split('-').map(Number)
  const date = new Date(year, month - 1 + delta, 1, 12)
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`
}

export function formatMonthTitle(monthKey: string): string {
  if (!isValidMonthKey(monthKey)) return monthKey
  const [year, month] = monthKey.split('-').map(Number)
  return capitalize(
    new Intl.DateTimeFormat('es-ES', { month: 'long', year: 'numeric' }).format(
      new Date(year, month - 1, 1, 12),
    ),
  )
}

export function getMonthCells(monthKey: string): (string | null)[] {
  if (!isValidMonthKey(monthKey)) return []
  const [year, month] = monthKey.split('-').map(Number)
  const firstWeekday = new Date(year, month - 1, 1, 12).getDay()
  const mondayOffset = (firstWeekday + 6) % 7
  const daysInMonth = new Date(year, month, 0, 12).getDate()
  const cells: (string | null)[] = Array.from({ length: mondayOffset }, () => null)
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(`${monthKey}-${String(day).padStart(2, '0')}`)
  }
  while (cells.length % 7 !== 0) cells.push(null)
  return cells
}
