import { useEffect, useRef, useState } from 'react'
import type { Session } from '@supabase/supabase-js'
import { SESSION_REFRESHED_EVENT } from '../../lib/events'
import { applyFontSize } from '../../lib/fontSize'
import { supabase } from '../../lib/supabase'
import { applyTheme } from '../../lib/theme'

const APP_STORAGE_PREFIX = 'journalcrisma:'
const APP_CACHE_PREFIX = 'journalcrisma'
const AUTH_TOKEN_KEY_PATTERN = /^sb-.+-auth-token$/
const STORED_SESSION_FALLBACK_MS = 5000

export type AuthStatus = 'checking' | 'authenticated' | 'unauthenticated'
export type AuthNotice = 'expired' | null
export type SignInResult = { ok: true } | { ok: false; message: string }

async function clearLocalJournalData() {
  for (const storageName of ['localStorage', 'sessionStorage'] as const) {
    try {
      const storage = window[storageName]
      for (let i = storage.length - 1; i >= 0; i -= 1) {
        const key = storage.key(i)
        if (key?.startsWith(APP_STORAGE_PREFIX) || (key && AUTH_TOKEN_KEY_PATTERN.test(key))) {
          storage.removeItem(key)
        }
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
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return { ok: false, message: 'Sin conexión. Necesitas internet para iniciar sesión.' }
  }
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

function readStoredSession(): Session | null {
  try {
    for (let i = 0; i < window.localStorage.length; i += 1) {
      const key = window.localStorage.key(i)
      if (!key || !AUTH_TOKEN_KEY_PATTERN.test(key)) continue
      const raw = window.localStorage.getItem(key)
      if (!raw) continue
      const parsed: unknown = JSON.parse(raw)
      if (!parsed || typeof parsed !== 'object') continue
      const candidate = parsed as Partial<Session>
      if (
        typeof candidate.access_token === 'string' &&
        typeof candidate.refresh_token === 'string' &&
        candidate.user &&
        typeof candidate.user.id === 'string'
      ) {
        return candidate as Session
      }
    }
  } catch {
    // Con el almacenamiento bloqueado o dañado se sigue sin sesión.
  }
  return null
}

export function useAuth() {
  const [status, setStatus] = useState<AuthStatus>('checking')
  const [session, setSession] = useState<Session | null>(null)
  const [notice, setNotice] = useState<AuthNotice>(null)
  const hadSessionRef = useRef(false)
  const signingOutRef = useRef(false)
  const offlineRecoveryRef = useRef(false)

  useEffect(() => {
    let active = true
    let fallbackTimer: number | null = null

    // Un token guardado que ya no se puede renovar también es una sesión vencida: avisar al volver al login.
    if (readStoredSession()) hadSessionRef.current = true

    function clearFallback() {
      if (fallbackTimer !== null) {
        window.clearTimeout(fallbackTimer)
        fallbackTimer = null
      }
    }

    function enterStoredSession(): boolean {
      const storedSession = readStoredSession()
      if (!storedSession) return false
      offlineRecoveryRef.current = true
      hadSessionRef.current = true
      setSession(storedSession)
      setStatus('authenticated')
      return true
    }

    function enterWithoutSession() {
      if (!active) return
      clearFallback()
      // Sin red, Supabase no puede renovar un token vencido pero conserva la sesión guardada: abrir la cáscara y los borradores.
      if (navigator.onLine === false && enterStoredSession()) return
      setSession(null)
      setStatus('unauthenticated')
    }

    // auth-js reintenta hasta ~30 s renovar un token vencido sin red; con sesión guardada abrir la cáscara sin esperar.
    if (navigator.onLine === false) {
      enterStoredSession()
    } else {
      fallbackTimer = window.setTimeout(() => {
        fallbackTimer = null
        if (active) enterStoredSession()
      }, STORED_SESSION_FALLBACK_MS)
    }

    supabase.auth
      .getSession()
      .then(({ data }) => {
        if (!active) return
        clearFallback()
        if (signingOutRef.current) return
        if (data.session) {
          hadSessionRef.current = true
          setSession(data.session)
          setStatus('authenticated')
        } else {
          enterWithoutSession()
        }
      })
      .catch(() => {
        if (!active) return
        clearFallback()
        if (signingOutRef.current) return
        if (!enterStoredSession()) enterWithoutSession()
      })

    const { data: listener } = supabase.auth.onAuthStateChange((event, nextSession) => {
      if (!active) return
      if (event === 'SIGNED_OUT') {
        setSession(null)
        setStatus('unauthenticated')
        if (!signingOutRef.current && hadSessionRef.current) setNotice('expired')
        hadSessionRef.current = false
        offlineRecoveryRef.current = false
        return
      }
      if (signingOutRef.current) return
      if (nextSession) {
        const recovered = event === 'TOKEN_REFRESHED' && offlineRecoveryRef.current
        offlineRecoveryRef.current = false
        hadSessionRef.current = true
        setSession(nextSession)
        setStatus('authenticated')
        setNotice(null)
        if (recovered) window.dispatchEvent(new Event(SESSION_REFRESHED_EVENT))
      }
    })

    return () => {
      active = false
      clearFallback()
      listener.subscription.unsubscribe()
    }
  }, [])

  const signOut = async () => {
    signingOutRef.current = true
    try {
      // Limpiar antes de signOut evita que la UI pase al login con datos locales aún presentes.
      await clearLocalJournalData()
    } catch {
      // La limpieza local ya se hizo lo posible; la sesión se cierra igualmente.
    } finally {
      hadSessionRef.current = false
      offlineRecoveryRef.current = false
      setSession(null)
      setStatus('unauthenticated')
      setNotice(null)
    }
    try {
      // scope local limpia la sesión de este dispositivo aunque falle la red.
      await supabase.auth.signOut({ scope: 'local' })
    } catch {
      // La limpieza local ya se hizo y el estado ya está en el login.
    } finally {
      signingOutRef.current = false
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
