import { useEffect, useState } from 'react'
import './App.css'

type Connection = 'checking' | 'connected' | 'unconfigured' | 'error'

const statusText: Record<Connection, string> = {
  checking: 'Comprobando conexión con Supabase…',
  connected: 'Despliegue automático activo · Supabase conectado',
  unconfigured: 'Despliegue automático activo · Supabase sin configurar',
  error: 'Despliegue automático activo · sin conexión con Supabase',
}

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL
const supabaseKey = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY

function App() {
  const [connection, setConnection] = useState<Connection>(() =>
    supabaseUrl && supabaseKey ? 'checking' : 'unconfigured',
  )

  useEffect(() => {
    if (!supabaseUrl || !supabaseKey) return

    fetch(`${supabaseUrl}/auth/v1/settings`, { headers: { apikey: supabaseKey } })
      .then((res) => setConnection(res.ok ? 'connected' : 'error'))
      .catch(() => setConnection('error'))
  }, [])

  return (
    <main className="page">
      <p className="eyebrow">Journal privado</p>
      <h1>El journal está tomando forma.</h1>
      <p className="lead">
        Esta es la página de prueba para confirmar que el despliegue automático
        funciona. Pronto aquí se podrá escribir y volver a leer.
      </p>
      <p className="status">{statusText[connection]}</p>
    </main>
  )
}

export default App
