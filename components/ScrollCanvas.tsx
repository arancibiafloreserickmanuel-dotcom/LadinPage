'use client'

import { useRef, useEffect, useCallback } from 'react'
import { useMotionPreferences } from '@/lib/motion'

interface ScrollCanvasProps {
  desktopDir: string
  mobileDir: string
  totalFrames: number
  /** CSS height of the scroll container, e.g. '300vh' */
  scrollHeight: string
  /** Cuántos frames precargar de entrada (el resto se carga bajo demanda mientras se scrollea) */
  initialPreloadCount?: number
  /** Usa uno de cada `step` cuadros */
  step?: number
  onProgress?: (p: number) => void
  children?: React.ReactNode
}

export default function ScrollCanvas({
  desktopDir,
  mobileDir,
  totalFrames,
  scrollHeight,
  initialPreloadCount = 30,
  step = 1,
  onProgress,
  children,
}: ScrollCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null)
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const cache        = useRef(new Map<number, HTMLImageElement>())
  const rafRef       = useRef(0)
  const dirRef       = useRef(desktopDir)
  const onProgressRef = useRef(onProgress)
  const reducedRef   = useRef(false)
  const drawn        = useRef('')

  const { reduceMotion } = useMotionPreferences()

  // Keep refs fresh without re-triggering rAF effect
  useEffect(() => { onProgressRef.current = onProgress }, [onProgress])
  useEffect(() => { reducedRef.current = reduceMotion }, [reduceMotion])

  // Mobile / desktop dir switch
  useEffect(() => {
    const pick = () => {
      dirRef.current = window.innerWidth < 768 ? mobileDir : desktopDir
    }
    pick()
    window.addEventListener('resize', pick)
    return () => window.removeEventListener('resize', pick)
  }, [desktopDir, mobileDir])

  // Sync canvas buffer size to viewport (no DPR — F7 optimization)
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      // El canvas vive dentro de un contenedor redondeado: su buffer = tamaño del contenedor
      const r = canvas.getBoundingClientRect()
      canvas.width  = Math.max(1, Math.round(r.width))
      canvas.height = Math.max(1, Math.round(r.height))
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  // Draw a single frame with cover-fill scaling
  const drawFrame = useCallback((idx: number) => {
    const canvas = canvasRef.current
    if (!canvas) return
    const img = cache.current.get(idx)
    if (!img?.complete || !img.naturalWidth) return
    const key = `${idx}|${canvas.width}x${canvas.height}`
    if (key === drawn.current) return // ya está dibujado
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    drawn.current = key
    const { width: cw, height: ch } = canvas
    const { naturalWidth: iw, naturalHeight: ih } = img
    const s  = Math.max(cw / iw, ch / ih)
    const dw = iw * s
    const dh = ih * s
    ctx.drawImage(img, (cw - dw) / 2, (ch - dh) / 2, dw, dh)
  }, [])

  // Carga un frame individual si todavía no está en cache (bajo demanda)
  const ensureFrameLoaded = useCallback((idx: number) => {
    if (cache.current.has(idx)) return
    const img = new Image()
    img.src = `${dirRef.current}/f_${String(idx).padStart(4, '0')}.webp`
    cache.current.set(idx, img)
  }, [])

  // Precarga SOLO los primeros `initialPreloadCount` frames — el resto se
  // carga progresivamente durante el scroll (ver lookahead en el loop de rAF).
  const preload = useCallback(() => {
    const count = Math.min(initialPreloadCount, totalFrames)
    for (let i = 1; i <= count; i += step) ensureFrameLoaded(i)
  }, [totalFrames, initialPreloadCount, step, ensureFrameLoaded])

  // IntersectionObserver: start loading when section is 200px away
  useEffect(() => {
    const el = containerRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { preload(); obs.disconnect() } },
      { rootMargin: '200px' }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [preload])

  // rAF draw loop — reads Lenis-lerped scroll via getBoundingClientRect
  // Falls back to setTimeout(16ms) in hidden/background tabs for testing
  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let timerId: ReturnType<typeof setTimeout> | null = null

    const schedule = (fn: () => void) => {
      if (document.hidden) {
        timerId = setTimeout(fn, 16)
      } else {
        rafRef.current = requestAnimationFrame(fn)
      }
    }

    const loop = () => {
      const rect       = container.getBoundingClientRect()
      // lejos de la pantalla no se hace nada
      if (rect.top > window.innerHeight * 1.5 || rect.bottom < 0) { schedule(loop); return }

      if (reducedRef.current) {
        const midIdx = Math.ceil(totalFrames / 2)
        ensureFrameLoaded(midIdx)
        drawFrame(midIdx)
        schedule(loop)
        return
      }

      const scrollable = container.offsetHeight - window.innerHeight

      if (scrollable > 0) {
        const p = Math.max(0, Math.min(1, -rect.top / scrollable))
        onProgressRef.current?.(p)
        const idx = Math.max(1, Math.min(totalFrames, Math.round((p * (totalFrames - 1)) / step) * step + 1))
        // Carga bajo demanda: el frame actual + una pequeña ventana adelante,
        // para que un scroll rápido no se encuentre con frames sin cargar.
        for (let j = idx; j <= Math.min(totalFrames, idx + 8 * step); j += step) ensureFrameLoaded(j)
        drawFrame(idx)
      }

      schedule(loop)
    }

    schedule(loop)
    return () => {
      cancelAnimationFrame(rafRef.current)
      if (timerId !== null) clearTimeout(timerId)
    }
  }, [totalFrames, step, drawFrame, ensureFrameLoaded])

  return (
    <div ref={containerRef} style={{ height: scrollHeight }} className="relative">
      {/* Sticky viewport — pins canvas while user scrolls through container height */}
      <div className="sticky top-0 h-screen bg-lavender-mist" style={{ padding: '72px clamp(12px, 1.6vw, 24px) clamp(12px, 1.6vw, 24px)' }}>
        {/* Contenedor 3D — radio 100px, sin borde ni sombra (DESIGN.md) */}
        <div
          className="relative w-full h-full overflow-hidden bg-slate-hollow"
          style={{ borderRadius: 'min(100px, 14vw)' }}
        >
          <canvas
            ref={canvasRef}
            className="absolute inset-0 w-full h-full"
            aria-hidden="true"
          />
          {/* Overlay content (text, CTA, fade layers) */}
          {children}
        </div>
      </div>
    </div>
  )
}
