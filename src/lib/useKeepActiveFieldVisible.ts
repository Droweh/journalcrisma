import { useEffect } from 'react'

const FIELD_SELECTOR = 'input, textarea, select'
const VISIBLE_MARGIN = 16
const KEYBOARD_SETTLE_MS = 300

// En iOS Safari el teclado virtual no encoge el layout viewport, pero sí el viewport visual.
// Tras abrir el teclado o cambiar de campo, desplazamos la página para que el campo activo no quede tapado.
export function useKeepActiveFieldVisible() {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return

    let timer = 0

    function keepVisible() {
      if (!viewport) return
      const active = document.activeElement
      if (!(active instanceof HTMLElement) || !active.matches(FIELD_SELECTOR)) return
      const rect = active.getBoundingClientRect()
      const visibleTop = viewport.offsetTop
      const visibleBottom = visibleTop + viewport.height
      if (rect.bottom > visibleBottom - VISIBLE_MARGIN) {
        window.scrollBy(0, rect.bottom - visibleBottom + VISIBLE_MARGIN)
      } else if (rect.top < visibleTop + VISIBLE_MARGIN) {
        window.scrollBy(0, rect.top - visibleTop - VISIBLE_MARGIN)
      }
    }

    function scheduleCheck(delay: number) {
      window.clearTimeout(timer)
      timer = window.setTimeout(keepVisible, delay)
    }

    function handleFocusIn(event: FocusEvent) {
      if (event.target instanceof HTMLElement && event.target.matches(FIELD_SELECTOR)) {
        scheduleCheck(KEYBOARD_SETTLE_MS)
      }
    }

    function handleResize() {
      scheduleCheck(KEYBOARD_SETTLE_MS)
    }

    window.addEventListener('focusin', handleFocusIn)
    window.addEventListener('resize', handleResize)
    viewport.addEventListener('resize', handleResize)
    return () => {
      window.clearTimeout(timer)
      window.removeEventListener('focusin', handleFocusIn)
      window.removeEventListener('resize', handleResize)
      viewport.removeEventListener('resize', handleResize)
    }
  }, [])
}
