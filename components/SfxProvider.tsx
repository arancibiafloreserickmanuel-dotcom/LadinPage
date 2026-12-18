'use client'

import { useEffect } from 'react'
import { playSfx, setSfxEnabled, type SfxName } from '@/lib/sfx'
import { setMusicEnabled } from '@/lib/music'

// Conecta el sonido de la interfaz con el botón de sonido de la barra.
// Botones (ver SONIDOS.md):
//   hover → btn-hover · pulsar → btn-press · soltar/click → btn-click
//   botón negro Goey → btn-goey al click · botón "Demo gratis" → btn-cta al click
// Los 5 sonidos de botón están activos.
const CLICK_SOUNDS = true
const BTN = 'button, .goey__btn, [data-sfx]'
const SKIP = '[role="checkbox"], [role="radio"], [role="switch"], [role="option"], [role="slider"], .lk'

function target(e: Event): { el: HTMLElement; kind: 'cta' | 'goey' | 'plain' | 'own' } | null {
  const el = (e.target as Element | null)?.closest?.(BTN) as HTMLElement | null
  if (!el || (el as HTMLButtonElement).disabled || el.closest(SKIP)) return null
  // data-sfx="own": el botón reproduce su propio sonido al click (p. ej. cerrar proyecto);
  // solo conserva el hover.
  if (el.dataset.sfx === 'own') return { el, kind: 'own' }
  if (el.closest('.demo-btn') || el.dataset.sfx === 'cta') return { el, kind: 'cta' }
  if (el.classList.contains('goey__btn')) return { el, kind: 'goey' }
  return { el, kind: 'plain' }
}

export default function SfxProvider() {
  useEffect(() => {
    const onSound = (e: Event) => {
      const on = Boolean((e as CustomEvent).detail?.on)
      setSfxEnabled(on)
      setMusicEnabled(on)
    }
    const onOver = (e: PointerEvent) => {
      if (e.pointerType !== 'mouse') return
      const t = target(e)
      if (!t) return
      if (e.relatedTarget instanceof Node && t.el.contains(e.relatedTarget)) return
      playSfx('btn-hover')
    }
    const onDown = (e: PointerEvent) => {
      const t = target(e)
      if (t && t.kind === 'plain') playSfx('btn-press', { gap: 0 })
    }
    const onClick = (e: MouseEvent) => {
      if (!CLICK_SOUNDS) return
      const t = target(e)
      if (!t || t.kind === 'own') return
      const n: SfxName = t.kind === 'cta' ? 'btn-cta' : t.kind === 'goey' ? 'btn-goey' : 'btn-click'
      playSfx(n, { gap: 0 })
    }
    window.addEventListener('ladin:sound', onSound)
    document.addEventListener('pointerover', onOver, { passive: true })
    document.addEventListener('pointerdown', onDown, { passive: true })
    document.addEventListener('click', onClick, { passive: true })
    return () => {
      window.removeEventListener('ladin:sound', onSound)
      document.removeEventListener('pointerover', onOver)
      document.removeEventListener('pointerdown', onDown)
      document.removeEventListener('click', onClick)
    }
  }, [])
  return null
}
