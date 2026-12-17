import { HashRouter } from 'react-router-dom'
import { AppRoutes } from './app/AppRoutes'
import { useAuth } from './features/auth/useAuth'
import { useKeepActiveFieldVisible } from './lib/useKeepActiveFieldVisible'
import './App.css'

function App() {
  const auth = useAuth()
  useKeepActiveFieldVisible()
  return (
    <HashRouter>
      <AppRoutes auth={auth} />
    </HashRouter>
  )
}

export default App
