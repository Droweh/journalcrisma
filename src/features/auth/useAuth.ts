import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { applyFontSize } from '../../lib/fontSize'
import { supabase } from '../../lib/supabase'
import { applyTheme } from '../../lib/theme'

const APP_STORAGE_PREFIX = 'journalcrisma:'
const APP_CACHE_PREFIX = 'journalcrisma'

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'
export type AuthNotice = 'expired' | null
export type SignInResult = { ok: true } | { ok: false; message: string }

async function clearLocalJournalData() {
  for (const storageName of ['localStorage', 'sessionStorage'] as const) {
    try {
      const storage = window[storageName]
      for (let i = storage.length - 1; i >= 0; i -= 1) {
        const key = storage.key(i)
        if (key?.startsWith(APP_STORAGE_PREFIX)) storage.removeItem(key)
      }
    } catch {
      // El navegador puede bloquear el almacenamiento; la sesión ya se cierra en Supabase.
    }
  }

  if ('caches' in window) {
    try {
      const names = await window.caches.keys()
      await Promise.all(
        names
          .filter((name) => name.startsWith(APP_CACHE_PREFIX))
          .map((name) => window.caches.delete(name)),
      )
    } catch {
      // Cache Storage puede no estar disponible; no impide cerrar sesión.
    }
  }

  applyTheme()
  applyFontSize()
}

async function signInWithPassword(email: string, password: string): Promise<SignInResult> {
  try {
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (!error) return { ok: true }
    if (error.status === 429) {
      return {
        ok: false,
        message: 'Demasiados intentos seguidos. Espera unos minutos y vuelve a probar.',
      }
    }
    if (error.code === 'invalid_credentials' || error.status === 400) {
      return { ok: false, message: 'El correo o la contraseña no son correctos. Inténtalo de nuevo.' }
    }
    return {
      ok: false,
      message: 'No pudimos iniciar sesión. Revisa la conexión e inténtalo de nuevo.',
    }
  } catch {
    return {
      ok: false,
      message: 'No pudimos iniciar sesión. Revisa la conexión e inténtalo de nuevo.',
    }
  }
}

export function useAuth() {
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [session, setSession] = useState<Session | null>(null)
  const [notice, setNotice] = useState<AuthNotice>(null)
  const hadSessionRef = useRef(false)
  const signingOutRef = useRef(false)

  useEffect(() => {
    let active = true

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        if (data.session) {
          hadSessionRef.current = true
          setSession(data.session)
          setStatus('authenticated')
        } else {
          setSession(null)
          setStatus('unauthenticated')
        }
      })
      .catch(() => {
        if (!active) return
        setSession(null)
        setStatus('unauthenticated')
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        setSession(null)
        setStatus('unauthenticated')
        if (!signingOutRef.current && hadSessionRef.current) setNotice('expired')
        hadSessionRef.current = false
        signingOutRef.current = false
        return
      }
      if (nextSession) {
        hadSessionRef.current = true
        setSession(nextSession)
        setStatus('authenticated')
        setNotice(null)
      }
    })

    return () => {
      active = false
      listener.subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    signingOutRef.current = true
    try {
      // Limpiar antes de signOut evita que la UI pase al login con datos locales aún presentes.
      await clearLocalJournalData()
      // scope local limpia la sesión de este dispositivo aunque falle la red.
      await supabase.auth.signOut({ scope: 'local' })
    } catch {
      // La limpieza local ya se hizo y el estado se reinicia en finally.
    } finally {
      hadSessionRef.current = false
      signingOutRef.current = false
      setSession(null)
      setStatus('unauthenticated')
      setNotice(null)
    }
  }

  return {
    status,
    session,
    notice,
    signIn: signInWithPassword,
    signOut,
  }
}

export type AuthState = ReturnType<typeof useAuth>
