import { Link, Navigate, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import type { AuthState } from '../features/auth/useAuth'
import { LoginPage } from '../features/auth/LoginPage'
import { EntryEditorPage } from '../features/entries/EntryEditorPage'
import { TimelinePage } from '../features/entries/TimelinePage'

function LoadingScreen() {
  return (
    <main className="page page-centered">
      <p className="eyebrow">Journal privado</p>
      <p className="lead" role="status">
        Comprobando sesión…
      </p>
    </main>
  )
}

function LoginRoute({ auth }: { auth: AuthState }) {
  const location = useLocation()
  if (auth.status === 'checking') return <LoadingScreen />
  if (auth.status === 'authenticated') {
    const from = (location.state as { from?: unknown } | null)?.from
    const target =
      typeof from === 'string' && from.startsWith('/') && !from.startsWith('//') ? from : '/'
    return <Navigate to={target} replace />
  }
  return <LoginPage onSignIn={auth.signIn} expired={auth.notice === 'expired'} />
}

function ProtectedLayout({ auth }: { auth: AuthState }) {
  const location = useLocation()
  const navigate = useNavigate()

  if (auth.status === 'checking') return <LoadingScreen />
  if (auth.status !== 'authenticated' || !auth.session) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
  }

  async function handleSignOut() {
    await auth.signOut()
    navigate('/login', { replace: true, state: null })
  }

  return (
    <div className="app-shell">
      <header className="app-header">
        <Link to="/" className="app-brand">
          Journal privado
        </Link>
        <nav className="app-actions" aria-label="Acciones">
          <Link className="button-primary button-compact button-link" to="/nueva">
            Nueva entrada
          </Link>
          <button
            type="button"
            className="button-secondary button-compact"
            onClick={() => void handleSignOut()}
          >
            Cerrar sesión
          </button>
        </nav>
      </header>
      <div className="app-content">
        <Outlet />
      </div>
    </div>
  )
}

function EntryEditorRoute() {
  const { id } = useParams()
  return <EntryEditorPage key={id} entryId={id ?? null} />
}

export function AppRoutes({ auth }: { auth: AuthState }) {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute auth={auth} />} />
      <Route element={<ProtectedLayout auth={auth} />}>
        <Route index element={<TimelinePage />} />
        <Route path="nueva" element={<EntryEditorPage key="new" entryId={null} />} />
        <Route path="entrada/:id/editar" element={<EntryEditorRoute />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
