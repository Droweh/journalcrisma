import { LoginForm } from './features/auth/LoginForm'
import { useAuth } from './features/auth/useAuth'
import './App.css'

function App() {
  const { status, session, notice, signIn, signOut } = useAuth()

  if (status === 'checking') {
    return (
      <main className="page">
        <p className="eyebrow">Journal privado</p>
        <p className="lead" role="status">
          Comprobando sesión…
        </p>
      </main>
    )
  }

  if (status !== 'authenticated' || !session) {
    return (
      <main className="page">
        <p className="eyebrow">Journal privado</p>
        <h1>Tu rincón para escribir.</h1>
        <p className="lead">
          Entra con tu correo y contraseña para abrir tu journal privado.
        </p>
        <LoginForm onSignIn={signIn} expired={notice === 'expired'} />
      </main>
    )
  }

  return (
    <main className="page">
      <p className="eyebrow">Journal privado</p>
      <h1>Qué gusto verte.</h1>
      <p className="lead">
        Sesión iniciada como <strong>{session.user.email}</strong>.
      </p>
      <p className="status">El journal está listo para las pantallas de escritura y lectura.</p>
      <button type="button" className="button-secondary" onClick={() => void signOut()}>
        Cerrar sesión
      </button>
    </main>
  )
}

export default App
