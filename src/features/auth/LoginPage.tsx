import { LoginForm } from './LoginForm'
import type { SignInResult } from './useAuth'

type LoginPageProps = {
  onSignIn: (email: string, password: string) => Promise<SignInResult>
  expired: boolean
}

export function LoginPage({ onSignIn, expired }: LoginPageProps) {
  return (
    <main className="page page-centered">
      <p className="eyebrow">Journal privado</p>
      <h1>Tu rincón para escribir.</h1>
      <p className="lead">
        Entra con tu correo y contraseña para abrir tu journal privado.
      </p>
      <LoginForm onSignIn={onSignIn} expired={expired} />
    </main>
  )
}
