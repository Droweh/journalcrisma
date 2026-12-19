import type { MouseEvent } from 'react'
import { Link, Navigate, NavLink, Outlet, Route, Routes, useLocation, useNavigate, useParams } from 'react-router-dom'
import { ButtonLink } from '../components/Button'
import { useOnlineStatus } from '../lib/useOnlineStatus'
import type { AuthState } from '../features/auth/useAuth'
import { LoginPage } from '../features/auth/LoginPage'
import { CalendarPage } from '../features/calendar/CalendarPage'
import { EntryEditorPage } from '../features/entries/EntryEditorPage'
import { EntryViewPage } from '../features/entries/EntryViewPage'
import { TimelinePage } from '../features/entries/TimelinePage'
import { InstallGuidePage } from '../features/install/InstallGuidePage'
import { SearchPage } from '../features/search/SearchPage'
import { SettingsPage } from '../features/settings/SettingsPage'
import type { SettingsOutletContext } from '../features/settings/SettingsPage'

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

function navLinkClass({ isActive }: { isActive: boolean }) {
  return isActive ? 'app-nav-link app-nav-link-active' : 'app-nav-link'
}

function ProtectedLayout({ auth }: { auth: AuthState }) {
  const location = useLocation()
  const navigate = useNavigate()
  const online = useOnlineStatus()

  if (auth.status === 'checking') return <LoadingScreen />
  if (auth.status !== 'authenticated' || !auth.session) {
    return <Navigate to="/login" replace state={{ from: `${location.pathname}${location.search}` }} />
  }

  async function handleSignOut() {
    await auth.signOut()
    navigate('/login', { replace: true, state: null })
  }

  const hideNav = location.pathname === '/nueva' || location.pathname.startsWith('/entrada/')
  const outletContext: SettingsOutletContext = {
    email: auth.session.user.email ?? '',
    onSignOut: handleSignOut,
  }

  function handleSkipToContent(event: MouseEvent<HTMLAnchorElement>) {
    event.preventDefault()
    document.getElementById('main-content')?.focus()
  }

  return (
    <div className={hideNav ? 'app-shell app-shell-focus' : 'app-shell'}>
      <a className="skip-link" href="#main-content" onClick={handleSkipToContent}>
        Saltar al contenido
      </a>
      <header className="app-header">
        <Link to="/" className="app-brand">
          Journal privado
        </Link>
        <nav className="app-actions" aria-label="Acciones">
          <ButtonLink to="/nueva" size="compact">
            Nueva entrada
          </ButtonLink>
        </nav>
      </header>
      {!online && (
        <p className="offline-banner" role="status">
          Sin conexión. Puedes seguir escribiendo: tus borradores se guardan en este dispositivo y
          se sincronizan al volver.
        </p>
      )}
      <div id="main-content" className="app-content" tabIndex={-1}>
        <Outlet context={outletContext} />
      </div>
      {!hideNav && (
        <nav className="app-nav" aria-label="Navegación principal">
          <div className="app-nav-inner">
            <NavLink to="/" end className={navLinkClass}>
              Inicio
            </NavLink>
            <NavLink to="/calendario" className={navLinkClass}>
              Calendario
            </NavLink>
            <NavLink to="/buscar" className={navLinkClass}>
              Buscar
            </NavLink>
            <NavLink to="/ajustes" className={navLinkClass}>
              Ajustes
            </NavLink>
          </div>
        </nav>
      )}
    </div>
  )
}

function EntryEditorRoute() {
  const { id } = useParams()
  return <EntryEditorPage key={id} entryId={id ?? null} />
}

function EntryViewRoute() {
  const { id } = useParams()
  return <EntryViewPage key={id} entryId={id ?? ''} />
}

export function AppRoutes({ auth }: { auth: AuthState }) {
  return (
    <Routes>
      <Route path="/login" element={<LoginRoute auth={auth} />} />
      <Route
        path="instalar"
        element={<InstallGuidePage authenticated={auth.status === 'authenticated'} />}
      />
      <Route element={<ProtectedLayout auth={auth} />}>
        <Route index element={<TimelinePage />} />
        <Route path="nueva" element={<EntryEditorPage key="new" entryId={null} />} />
        <Route path="entrada/:id" element={<EntryViewRoute />} />
        <Route path="entrada/:id/editar" element={<EntryEditorRoute />} />
        <Route path="calendario" element={<CalendarPage />} />
        <Route path="buscar" element={<SearchPage />} />
        <Route path="ajustes" element={<SettingsPage />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  )
}
