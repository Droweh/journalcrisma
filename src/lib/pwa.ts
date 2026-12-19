import { useEffect, useRef, useState } from 'react'

export function useServiceWorkerUpdate() {
  const [updateReady, setUpdateReady] = useState(false)
  const waitingRef = useRef<ServiceWorker | null>(null)
  const reloadingRef = useRef(false)

  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    let cancelled = false
    let stopChecks: (() => void) | null = null

    function trackWaiting(worker: ServiceWorker | null) {
      if (!worker) return
      waitingRef.current = worker
      setUpdateReady(true)
    }

    function handleControllerChange() {
      if (!reloadingRef.current) return
      reloadingRef.current = false
      window.location.reload()
    }

    navigator.serviceWorker.addEventListener('controllerchange', handleControllerChange)

    navigator.serviceWorker
      .register(`${import.meta.env.BASE_URL}sw.js`, {
        scope: import.meta.env.BASE_URL,
        updateViaCache: 'none',
      })
      .then((registration) => {
        if (cancelled) return
        if (registration.waiting && registration.active && navigator.serviceWorker.controller) {
          trackWaiting(registration.waiting)
        }
        registration.addEventListener('updatefound', () => {
          const installing = registration.installing
          if (!installing) return
          // Solo es una actualización si ya había un worker activo: la primera instalación no debe avisar.
          const isUpdate = Boolean(registration.active)
          if (!isUpdate) return
          installing.addEventListener('statechange', () => {
            if (installing.state === 'installed' && navigator.serviceWorker.controller) {
              trackWaiting(installing)
            }
          })
        })
        const checkForUpdate = () => {
          if (document.visibilityState === 'visible') {
            void registration.update().catch(() => {})
          }
        }
        window.addEventListener('online', checkForUpdate)
        document.addEventListener('visibilitychange', checkForUpdate)
        stopChecks = () => {
          window.removeEventListener('online', checkForUpdate)
          document.removeEventListener('visibilitychange', checkForUpdate)
        }
      })
      .catch(() => {
        // Sin service worker la app sigue funcionando en línea.
      })

    return () => {
      cancelled = true
      stopChecks?.()
      navigator.serviceWorker.removeEventListener('controllerchange', handleControllerChange)
    }
  }, [])

  function applyUpdate() {
    const waiting = waitingRef.current
    if (!waiting) {
      window.location.reload()
      return
    }
    reloadingRef.current = true
    waiting.postMessage({ type: 'SKIP_WAITING' })
  }

  return { updateReady, applyUpdate }
}

export async function requestPersistentStorage() {
  try {
    if (!('storage' in navigator) || typeof navigator.storage.persist !== 'function') return
    if (typeof navigator.storage.persisted === 'function' && (await navigator.storage.persisted())) {
      return
    }
    await navigator.storage.persist()
  } catch {
    // Si el navegador no concede almacenamiento persistente, la base de datos sigue siendo la fuente de verdad.
  }
}
