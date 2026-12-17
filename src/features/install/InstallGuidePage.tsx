import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Button, ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { appPublicUrl, requestInstall, usePwaInstall } from '../../lib/install'

type InstallGuidePageProps = {
  authenticated: boolean
}

function ShareGlyph() {
  return (
    <svg
      className="install-share-glyph"
      viewBox="0 0 24 24"
      width="20"
      height="20"
      aria-hidden="true"
      focusable="false"
    >
      <path d="M12 15V3m0 0L8 7m4-4 4 4" />
      <path d="M7 10H5.5A1.5 1.5 0 0 0 4 11.5v8A1.5 1.5 0 0 0 5.5 21h13a1.5 1.5 0 0 0 1.5-1.5v-8A1.5 1.5 0 0 0 18.5 10H17" />
    </svg>
  )
}

export function InstallGuidePage({ authenticated }: InstallGuidePageProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { installed, platform, canPrompt } = usePwaInstall()
  const [promptNotice, setPromptNotice] = useState<string | null>(null)
  const [copyStatus, setCopyStatus] = useState<'idle' | 'copied' | 'error'>('idle')
  const url = appPublicUrl()

  function handleBack() {
    if (location.key !== 'default') navigate(-1)
    else navigate(authenticated ? '/' : '/login')
  }

  async function handleInstall() {
    const outcome = await requestInstall()
    if (outcome === 'accepted') setPromptNotice('Instalando Journal…')
    else if (outcome === 'dismissed') {
      setPromptNotice('Sin problema. Puedes instalarla cuando quieras siguiendo los pasos de abajo.')
    }
  }

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(url)
      setCopyStatus('copied')
    } catch {
      setCopyStatus('error')
    }
  }

  const directInstall = (
    <div className="install-direct">
      <p className="field-hint">Se agregará a tu pantalla de inicio como una app.</p>
      <Button onClick={() => void handleInstall()}>Instalar Journal</Button>
    </div>
  )

  const installCardTitle = canPrompt ? 'Instálalo ahora' : 'En tres pasos'

  return (
    <main className="page page-top install-page">
      <div>
        <Button variant="quiet" onClick={handleBack}>
          Volver
        </Button>
      </div>
      <p className="eyebrow">Instalación</p>

      {installed && (
        <>
          <h1>Journal ya está instalado.</h1>
          <p className="lead">
            Estás usando Journal como app en este dispositivo. Ábrelo desde su ícono en la pantalla
            de inicio.
          </p>
          <ButtonLink to="/">Abrir Journal</ButtonLink>
        </>
      )}

      {!installed && platform === 'ios-safari' && (
        <>
          <h1>Lleva Journal a tu pantalla de inicio.</h1>
          <p className="lead">
            Instálalo desde Safari y ábrelo como una app, a pantalla completa. Después inicia sesión
            ahí dentro.
          </p>
          <Card as="section" className="install-card" aria-labelledby="install-steps-title">
            <h2 id="install-steps-title">En tres pasos</h2>
            <ol className="install-steps">
              <li>
                Toca el botón Compartir <ShareGlyph /> en Safari.
              </li>
              <li>Desliza la hoja hacia abajo y elige «Agregar a pantalla de inicio».</li>
              <li>Toca «Agregar». El ícono de Journal aparecerá en tu pantalla de inicio.</li>
            </ol>
          </Card>
          <p className="field-hint">
            Instálalo primero e inicia sesión desde la app instalada: guarda su propia sesión,
            separada de la de Safari. Necesitas iOS o iPadOS 16.4 o superior.
          </p>
        </>
      )}

      {!installed && platform === 'ios-other' && (
        <>
          <h1>Ábrelo en Safari para instalarlo.</h1>
          <p className="lead">
            En iPhone y iPad, la forma más confiable de instalar Journal es desde Safari.
          </p>
          <Card as="section" className="install-card" aria-labelledby="install-steps-title">
            <h2 id="install-steps-title">Cómo hacerlo</h2>
            <ol className="install-steps">
              <li>
                Copia este enlace:
                <code className="install-link">{url}</code>
              </li>
              <li>Abre Safari y pégalo en la barra de direcciones.</li>
              <li>
                Toca Compartir <ShareGlyph /> y elige «Agregar a pantalla de inicio».
              </li>
            </ol>
            <div>
              <Button variant="secondary" size="compact" onClick={() => void handleCopy()}>
                Copiar enlace
              </Button>
            </div>
            {copyStatus === 'copied' && (
              <p className="field-hint" role="status">
                Enlace copiado.
              </p>
            )}
            {copyStatus === 'error' && (
              <p className="form-error" role="alert">
                No pudimos copiar el enlace. Selecciónalo y cópialo a mano.
              </p>
            )}
          </Card>
          <p className="field-hint">
            Instálalo primero e inicia sesión desde la app instalada: guarda su propia sesión,
            separada de la de Safari.
          </p>
        </>
      )}

      {!installed && platform === 'android' && (
        <>
          <h1>Instala Journal en tu teléfono.</h1>
          <p className="lead">
            Agrégalo a tu pantalla de inicio para abrirlo como una app, también sin conexión.
          </p>
          <Card as="section" className="install-card" aria-labelledby="install-steps-title">
            <h2 id="install-steps-title">{installCardTitle}</h2>
            {canPrompt ? (
              directInstall
            ) : (
              <ol className="install-steps">
                <li>Abre el menú de tu navegador (los tres puntos ⋮).</li>
                <li>Elige «Instalar app» o «Agregar a pantalla de inicio».</li>
                <li>Confirma con «Instalar» o «Agregar».</li>
              </ol>
            )}
            {promptNotice && (
              <p className="field-hint" role="status">
                {promptNotice}
              </p>
            )}
          </Card>
          <p className="field-hint">
            Cuando esté instalada, ábrela desde su ícono en la pantalla de inicio e inicia sesión
            ahí.
          </p>
        </>
      )}

      {!installed && platform === 'desktop' && (
        <>
          <h1>Instala Journal en tu dispositivo.</h1>
          <p className="lead">
            Puedes instalarlo como app desde Chrome o Edge. En el teléfono, ábrelo en Safari o Chrome
            para seguir los pasos.
          </p>
          <Card as="section" className="install-card" aria-labelledby="install-steps-title">
            <h2 id="install-steps-title">{installCardTitle}</h2>
            {canPrompt ? (
              directInstall
            ) : (
              <ol className="install-steps">
                <li>Abre el menú de Chrome o Edge (⋮ o …).</li>
                <li>
                  Elige «Instalar Journal» o «Aplicaciones» → «Instalar esta página como app».
                </li>
                <li>Confirma con «Instalar».</li>
              </ol>
            )}
            {promptNotice && (
              <p className="field-hint" role="status">
                {promptNotice}
              </p>
            )}
          </Card>
        </>
      )}
    </main>
  )
}
