import { ButtonLink } from '../../components/Button'
import { Card } from '../../components/Card'
import { usePwaInstall } from '../../lib/install'
import { LoginForm } from './LoginForm'
import type { SignInResult } from './useAuth'

type LoginPageProps = {
  onSignIn: (email: string, password: string) => Promise<SignInResult>
  expired: boolean
}

export function LoginPage({ onSignIn, expired }: LoginPageProps) {
  const { installed, platform } = usePwaInstall()
  const showInstallHint = !installed && platform !== 'desktop'

  return (
    <main className="page page-centered login-page">
      <div className="login-hero">
        <p className="eyebrow">Journal privado</p>
        <h1>Tu rincón para escribir.</h1>
        <p className="lead">
          Hola de nuevo. Entra con tu correo y contraseña; tu cuaderno te está esperando.
        </p>
      </div>
      {showInstallHint && (
        <Card as="section" className="login-install" aria-labelledby="login-install-title">
          <p id="login-install-title" className="login-install-title">
            ¿Lo estrenas en tu teléfono?
          </p>
          <p className="field-hint">
            Instálalo primero en tu pantalla de inicio y luego inicia sesión desde la app.
          </p>
          <ButtonLink to="/instalar" variant="secondary" size="compact">
            Cómo instalarlo
          </ButtonLink>
        </Card>
      )}
      <Card className="login-card">
        <LoginForm onSignIn={onSignIn} expired={expired} />
      </Card>
      <p className="login-privacy">Solo tu cuenta puede leer lo que escribes.</p>
    </main>
  )
}
