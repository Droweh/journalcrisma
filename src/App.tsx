import { useEffect } from 'react'
import { HashRouter } from 'react-router-dom'
import { AppRoutes } from './app/AppRoutes'
import { ErrorBoundary } from './components/ErrorBoundary'
import { UpdateNotice } from './components/UpdateNotice'
import { useAuth } from './features/auth/useAuth'
import { syncPendingDrafts } from './features/entries/drafts'
import { requestPersistentStorage, useServiceWorkerUpdate } from './lib/pwa'
import { useKeepActiveFieldVisible } from './lib/useKeepActiveFieldVisible'
import './App.css'

function isEditorHash(hash: string) {
  return hash.startsWith('#/nueva') || /^#\/entrada\/[^/]+\/editar/.test(hash)
}

function App() {
  const auth = useAuth()
  const { updateReady, applyUpdate } = useServiceWorkerUpdate()
  useKeepActiveFieldVisible()
  const authenticated = auth.status === 'authenticated'
  const accessToken = auth.session?.access_token ?? null

  useEffect(() => {
    document.getElementById('boot-splash')?.remove()
  }, [])

  useEffect(() => {
    if (!authenticated) return
    void requestPersistentStorage()
  }, [authenticated])

  useEffect(() => {
    if (!authenticated) return
    function runSync() {
      if (isEditorHash(window.location.hash)) return
      void syncPendingDrafts()
    }
    runSync()
    const handleOnline = () => runSync()
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') runSync()
    }
    window.addEventListener('online', handleOnline)
    document.addEventListener('visibilitychange', handleVisibility)
    return () => {
      window.removeEventListener('online', handleOnline)
      document.removeEventListener('visibilitychange', handleVisibility)
    }
  }, [authenticated, accessToken])

  return (
    <ErrorBoundary>
      <HashRouter>
        <AppRoutes auth={auth} />
      </HashRouter>
      <UpdateNotice open={updateReady} onUpdate={applyUpdate} />
    </ErrorBoundary>
  )
}

export default App
