import { useEffect, useState } from 'react'

type BeforeInstallPromptEvent = Event & {
  prompt: () => Promise<void>
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed'; platform: string }>
}

export type InstallPlatform = 'ios-safari' | 'ios-other' | 'android' | 'desktop'
export type InstallOutcome = 'accepted' | 'dismissed' | 'unavailable'

type InstallSnapshot = {
  installed: boolean
  platform: InstallPlatform
  canPrompt: boolean
}

const INSTALLED_KEY = 'journalcrisma:installed'
const listeners = new Set<() => void>()
let deferredPrompt: BeforeInstallPromptEvent | null = null

function notify() {
  for (const listener of listeners) listener()
}

function readInstalledFlag() {
  try {
    return localStorage.getItem(INSTALLED_KEY) === '1'
  } catch {
    return false
  }
}

function isStandaloneMode() {
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true
  )
}

export function detectInstallPlatform(): InstallPlatform {
  const userAgent = navigator.userAgent
  const isIos =
    /iPad|iPhone|iPod/.test(userAgent) ||
    (/Macintosh/.test(userAgent) && navigator.maxTouchPoints > 1)
  if (isIos) {
    const otherBrowser = /CriOS|FxiOS|EdgiOS|OPiOS|GSA|FBAN|FBAV|Instagram|Line\//i.test(userAgent)
    return /Safari\//.test(userAgent) && !otherBrowser ? 'ios-safari' : 'ios-other'
  }
  if (/Android/i.test(userAgent)) return 'android'
  return 'desktop'
}

export function appPublicUrl() {
  return new URL(import.meta.env.BASE_URL, window.location.origin).href
}

function getSnapshot(): InstallSnapshot {
  return {
    installed: isStandaloneMode() || readInstalledFlag(),
    platform: detectInstallPlatform(),
    canPrompt: deferredPrompt !== null,
  }
}

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault()
  deferredPrompt = event as BeforeInstallPromptEvent
  notify()
})

window.addEventListener('appinstalled', () => {
  deferredPrompt = null
  try {
    localStorage.setItem(INSTALLED_KEY, '1')
  } catch {
    // Sin localStorage, el modo standalone sigue detectando la instalación.
  }
  notify()
})

window.matchMedia('(display-mode: standalone)').addEventListener('change', notify)

export function usePwaInstall() {
  const [snapshot, setSnapshot] = useState(getSnapshot)

  useEffect(() => {
    const update = () => setSnapshot(getSnapshot())
    listeners.add(update)
    update()
    return () => {
      listeners.delete(update)
    }
  }, [])

  return snapshot
}

export async function requestInstall(): Promise<InstallOutcome> {
  const event = deferredPrompt
  if (!event) return 'unavailable'
  // El evento solo sirve para un prompt; tras usarlo (o descartarlo) hay que esperar a que el navegador emita otro.
  deferredPrompt = null
  notify()
  try {
    await event.prompt()
    const choice = await event.userChoice
    return choice.outcome === 'accepted' ? 'accepted' : 'dismissed'
  } catch {
    return 'dismissed'
  }
}
