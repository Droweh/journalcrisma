import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { fetchJournalExport } from '../export/exportApi'
import {
  buildJsonExport,
  buildMarkdownExport,
  downloadTextFile,
  EXPORT_MIME_TYPES,
  exportFileName,
} from '../export/exportFormat'
import type { ExportFormat } from '../export/exportFormat'

export type SettingsOutletContext = {
  email: string
  onSignOut: () => Promise<void>
}

const EXPORT_ERROR =
  'No se pudo preparar la exportación. Revisa la conexión e inténtalo de nuevo.'

export function SettingsPage() {
  const { email, onSignOut } = useOutletContext<SettingsOutletContext>()
  const [signingOut, setSigningOut] = useState(false)
  const [exporting, setExporting] = useState<ExportFormat | null>(null)
  const [exportNotice, setExportNotice] = useState<string | null>(null)
  const [exportError, setExportError] = useState<string | null>(null)

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await onSignOut()
    } finally {
      setSigningOut(false)
    }
  }

  async function handleExport(format: ExportFormat) {
    if (exporting) return
    setExporting(format)
    setExportNotice(null)
    setExportError(null)

    const result = await fetchJournalExport()
    if (!result.ok) {
      setExporting(null)
      setExportError(EXPORT_ERROR)
      return
    }

    const now = new Date()
    const content =
      format === 'markdown'
        ? buildMarkdownExport(result.data, now)
        : buildJsonExport(result.data, now)
    downloadTextFile(exportFileName(format, now), content, EXPORT_MIME_TYPES[format])

    setExporting(null)
    const count = result.data.length
    setExportNotice(
      `Descarga preparada: ${count === 1 ? '1 entrada' : `${count} entradas`}.`,
    )
  }

  return (
    <main className="page page-top">
      <p className="eyebrow">Ajustes</p>
      <h1>Tu cuenta.</h1>
      <p className="lead">
        Sesión iniciada como <strong>{email || 'tu cuenta'}</strong>.
      </p>

      <section className="settings-section" aria-labelledby="export-title">
        <h2 id="export-title">Exportar tu journal</h2>
        <p className="field-hint">
          Descarga todas tus entradas con su fecha, ánimo, etiquetas y texto en Markdown, o todos
          los datos en JSON (incluidos los metadatos de las fotos). Las imágenes no se incluyen en
          la descarga.
        </p>
        <div className="settings-actions">
          <button
            type="button"
            className="button-secondary"
            disabled={exporting !== null}
            onClick={() => void handleExport('markdown')}
          >
            {exporting === 'markdown' ? 'Preparando…' : 'Descargar Markdown'}
          </button>
          <button
            type="button"
            className="button-secondary"
            disabled={exporting !== null}
            onClick={() => void handleExport('json')}
          >
            {exporting === 'json' ? 'Preparando…' : 'Descargar JSON'}
          </button>
        </div>
        {exportNotice && (
          <p className="field-hint" role="status">
            {exportNotice}
          </p>
        )}
        {exportError && (
          <p className="form-error" role="alert">
            {exportError}
          </p>
        )}
      </section>

      <button
        type="button"
        className="button-secondary"
        disabled={signingOut}
        onClick={() => void handleSignOut()}
      >
        {signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </button>
    </main>
  )
}
