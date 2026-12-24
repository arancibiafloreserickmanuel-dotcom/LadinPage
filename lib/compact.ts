'use client'
// Celular (parado o acostado) y tableta parada: las páginas que en computadora corren de lado
// aquí se leen hacia abajo. La misma condición está escrita en los .module.css que la usan.
import { useCallback, useEffect, useSyncExternalStore } from 'react'
import { getLenis } from './lenis'

export const COMPACT = '(max-width: 899px), (orientation: portrait), (max-height: 520px)'

const subscribe = (done: () => void) => {
  const mq = window.matchMedia(COMPACT)
  mq.addEventListener('change', done)
  return () => mq.removeEventListener('change', done)
}

/** `null` hasta que la página se conecta en el navegador. */
export function useCompact(): boolean | null {
  return useSyncExternalStore<boolean | null>(subscribe, () => window.matchMedia(COMPACT).matches, () => null)
}

/**
 * Para lo que se abre a pantalla completa: la página de atrás no se mueve y el botón
 * o gesto «atrás» del celular cierra esto en vez de sacar de la página.
 */
export function useFullScreen(open: boolean, onClose: () => void) {
  useEffect(() => {
    if (!open) return
    const root = document.documentElement
    const before = root.style.overflow
    root.style.overflow = 'hidden'
    getLenis()?.stop()
    if (!history.state?.fullScreen) history.pushState({ fullScreen: true }, '')
    window.addEventListener('popstate', onClose)
    return () => {
      window.removeEventListener('popstate', onClose)
      root.style.overflow = before
      getLenis()?.start()
    }
  }, [open, onClose])

  return useCallback(() => {
    onClose()
    if (history.state?.fullScreen) history.back()
  }, [onClose])
}
