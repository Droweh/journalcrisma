import { useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/Button'
import { Field } from '../../components/Field'
import { useOnlineStatus } from '../../lib/useOnlineStatus'
import type { SignInResult } from './useAuth'

type LoginFormProps = {
  onSignIn: (email: string, password: string) => Promise<SignInResult>
  expired: boolean
}

export function LoginForm({ onSignIn, expired }: LoginFormProps) {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const online = useOnlineStatus()

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (submitting) return
    setError(null)
    setSubmitting(true)
    try {
      const result = await onSignIn(email, password)
      if (!result.ok) setError(result.message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <form className="login-form" onSubmit={handleSubmit}>
      {!online && (
        <p className="form-notice" role="status">
          Sin conexión. Necesitas internet para iniciar sesión.
        </p>
      )}
      {expired && !error && (
        <p className="form-notice" role="status">
          Tu sesión venció. Vuelve a iniciar sesión.
        </p>
      )}
      <Field id="email" label="Correo">
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          inputMode="email"
          autoCapitalize="none"
          spellCheck={false}
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </Field>
      <Field id="password" label="Contraseña">
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
      </Field>
      {error && (
        <p className="form-error" role="alert">
          {error}
        </p>
      )}
      <Button type="submit" disabled={submitting}>
        {submitting ? 'Entrando…' : 'Entrar'}
      </Button>
    </form>
  )
}
