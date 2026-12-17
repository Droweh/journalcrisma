import { formatEntryDate, todayLocalDate } from '../../lib/dates'
import { moodLabel } from '../entries/moods'
import type { ExportEntry } from './exportApi'

export type ExportFormat = 'markdown' | 'json'

export const EXPORT_MIME_TYPES: Record<ExportFormat, string> = {
  markdown: 'text/markdown;charset=utf-8',
  json: 'application/json;charset=utf-8',
}

export function exportFileName(format: ExportFormat, now: Date): string {
  return `journal-${todayLocalDate(now)}.${format === 'markdown' ? 'md' : 'json'}`
}

export function buildMarkdownExport(entries: ExportEntry[], exportedAt: Date): string {
  const dateLabel = formatEntryDate(todayLocalDate(exportedAt))
  const countLabel = entries.length === 1 ? '1 entrada' : `${entries.length} entradas`
  const lines: string[] = ['# Journal privado', '', `Exportado el ${dateLabel} · ${countLabel}.`, '']

  for (const entry of entries) {
    lines.push('---', '', `## ${formatEntryDate(entry.entry_date)}`, '')
    if (entry.title.trim() !== '') lines.push(`### ${entry.title}`, '')

    const meta: string[] = []
    const mood = moodLabel(entry.mood)
    if (mood) meta.push(`- **Ánimo:** ${mood}`)
    if (entry.tags.length > 0) meta.push(`- **Etiquetas:** ${entry.tags.join(', ')}`)
    if (entry.attachments.length > 0) {
      meta.push(`- **Fotos adjuntas:** ${entry.attachments.length} (no incluidas en la descarga)`)
    }
    if (meta.length > 0) lines.push(...meta, '')

    lines.push(entry.content, '')
  }

  return `${lines.join('\n')}\n`
}

export function buildJsonExport(entries: ExportEntry[], exportedAt: Date): string {
  const payload = {
    format: 'journalcrisma-export',
    version: 1,
    exported_at: exportedAt.toISOString(),
    entries: entries.map((entry) => ({
      id: entry.id,
      entry_date: entry.entry_date,
      title: entry.title,
      content: entry.content,
      mood: entry.mood,
      mood_label: moodLabel(entry.mood),
      tags: entry.tags,
      created_at: entry.created_at,
      updated_at: entry.updated_at,
      attachments: entry.attachments,
    })),
  }
  return `${JSON.stringify(payload, null, 2)}\n`
}

export function downloadTextFile(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType })
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  anchor.rel = 'noopener'
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 1000)
}
