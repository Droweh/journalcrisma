import { useState } from 'react'
import { useOutletContext } from 'react-router-dom'

export type SettingsOutletContext = {
  email: string
  onSignOut: () => Promise<void>
}

export function SettingsPage() {
  const { email, onSignOut } = useOutletContext<SettingsOutletContext>()
  const [signingOut, setSigningOut] = useState(false)

  async function handleSignOut() {
    if (signingOut) return
    setSigningOut(true)
    try {
      await onSignOut()
    } finally {
      setSigningOut(false)
    }
  }

  return (
    <main className="page page-top">
      <p className="eyebrow">Ajustes</p>
      <h1>Tu cuenta.</h1>
      <p className="lead">
        Sesión iniciada como <strong>{email || 'tu cuenta'}</strong>.
      </p>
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
