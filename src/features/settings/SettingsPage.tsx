import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { Field } from '../../components/Field'
import { isFontSizePreference } from '../../lib/fontSize'
import { usePwaInstall } from '../../lib/install'
import { isThemePreference } from '../../lib/theme'
import { fetchJournalExport } from '../export/exportApi'
import {
  buildJsonExport,
  buildMarkdownExport,
  downloadTextFile,
  EXPORT_MIME_TYPES,
  exportFileName,
} from '../export/exportFormat'
import type { ExportFormat } from '../export/exportFormat'
import { useFontSize } from './useFontSize'
import { useTheme } from './useTheme'

export type SettingsOutletContext = {
  email: string
  onSignOut: () => Promise<void>
}

const EXPORT_ERROR =
  'No pudimos preparar la exportación. Revisa la conexión e inténtalo de nuevo.'

export function SettingsPage() {
  const { email, onSignOut } = useOutletContext<SettingsOutletContext>()
  const { preference: themePreference, setPreference: setThemePreference } = useTheme()
  const { preference: fontSizePreference, setPreference: setFontSizePreference } = useFontSize()
  const { installed } = usePwaInstall()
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

      <Card as="section" className="settings-section" aria-labelledby="appearance-title">
        <h2 id="appearance-title">Apariencia</h2>
        <Field
          id="theme-select"
          label="Tema"
          hint="Elige cómo se ve el journal en este dispositivo."
        >
          <select
            id="theme-select"
            value={themePreference}
            onChange={(event) => {
              if (isThemePreference(event.target.value)) setThemePreference(event.target.value)
            }}
          >
            <option value="system">Según el sistema</option>
            <option value="light">Claro</option>
            <option value="dark">Oscuro</option>
          </select>
        </Field>
        <Field
          id="font-size-select"
          label="Tamaño de letra"
          hint="Ajusta el tamaño del texto en este dispositivo."
        >
          <select
            id="font-size-select"
            value={fontSizePreference}
            onChange={(event) => {
              if (isFontSizePreference(event.target.value)) setFontSizePreference(event.target.value)
            }}
          >
            <option value="normal">Normal</option>
            <option value="large">Grande</option>
            <option value="xlarge">Muy grande</option>
          </select>
        </Field>
      </Card>

      <Card as="section" className="settings-section" aria-labelledby="export-title">
        <h2 id="export-title">Exportar tu journal</h2>
        <p className="field-hint">
          Descarga todas tus entradas con su fecha, ánimo, etiquetas y texto en Markdown, o todos
          los datos en JSON (incluidos los metadatos de las fotos). Las imágenes no se incluyen en
          la descarga.
        </p>
        <div className="settings-actions">
          <Button
            variant="secondary"
            disabled={exporting !== null}
            onClick={() => void handleExport('markdown')}
          >
            {exporting === 'markdown' ? 'Preparando…' : 'Descargar Markdown'}
          </Button>
          <Button
            variant="secondary"
            disabled={exporting !== null}
            onClick={() => void handleExport('json')}
          >
            {exporting === 'json' ? 'Preparando…' : 'Descargar JSON'}
          </Button>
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
      </Card>

      {!installed && (
        <Card as="section" className="settings-section" aria-labelledby="install-title">
          <h2 id="install-title">Instalar en tu teléfono</h2>
          <p className="field-hint">
            Agrega Journal a tu pantalla de inicio para abrirlo como una app, también sin conexión.
          </p>
          <ButtonLink to="/instalar" variant="secondary">
            Ver cómo instalarlo
          </ButtonLink>
        </Card>
      )}

      <Button
        variant="secondary"
        disabled={signingOut}
        onClick={() => void handleSignOut()}
      >
        {signingOut ? 'Cerrando sesión…' : 'Cerrar sesión'}
      </Button>
    </main>
  )
}
