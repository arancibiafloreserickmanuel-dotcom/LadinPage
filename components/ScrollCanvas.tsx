'use client'

import { useRef, useEffect } from 'react'
import { useMotionPreferences } from '@/lib/motion'

const OPEN = 0.12                    // tramo en que la tarjeta se abre hasta llenar la pantalla
const PAGE = '240,241,250'           // color de la página, al que se funde el final
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))
const ease = (t: number) => t * t * (3 - 2 * t)
/** La tarjeta: k = 1 cerrada (márgenes y esquinas redondas), k = 0 a pantalla completa. */
const card = (k: number) => `inset(${72 * k}px ${12 * k}px ${12 * k}px round ${14 * k}vw)`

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
  /** Avance de los cuadros (0..1), ya suavizado y descontada la apertura */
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
  const viewRef      = useRef<HTMLDivElement>(null)
  const canvasRef    = useRef<HTMLCanvasElement>(null)
  const onProgressRef = useRef(onProgress)

  const { reduceMotion } = useMotionPreferences()

  useEffect(() => { onProgressRef.current = onProgress }, [onProgress])

  useEffect(() => {
    const container = containerRef.current, view = viewRef.current, canvas = canvasRef.current
    const ctx = canvas?.getContext('2d', { alpha: false })
    if (!container || !view || !canvas || !ctx) return

    // ── Cuadros: se descomprimen antes de usarse, para no frenar el scroll ──
    const last = Math.floor((totalFrames - 1) / step)          // cuadros disponibles: 0..last
    const cache = new Map<number, HTMLImageElement>(), ready = new Set<number>()
    let dir = window.innerWidth < 768 ? mobileDir : desktopDir
    let drawn = ''
    const need = (i: number) => {
      if (i < 0 || i > last || cache.has(i)) return
      const img = new Image()
      cache.set(i, img)
      img.src = `${dir}/f_${String(i * step + 1).padStart(4, '0')}.webp`
      img.decode().then(() => { if (cache.get(i) === img) ready.add(i) }).catch(() => { if (cache.get(i) === img) cache.delete(i) })
    }
    // si el pedido aún no llegó, el más cercano que haya
    const nearest = (i: number) => {
      for (let d = 0; d <= last; d++) { if (ready.has(i - d)) return i - d; if (ready.has(i + d)) return i + d }
      return -1
    }

    const resize = () => {
      // no más píxeles de los que traen los cuadros: se ve igual y dibuja menos
      const r = Math.min(window.devicePixelRatio || 1, Math.max(1, 1280 / Math.max(1, view.clientHeight)))
      const w = Math.max(1, Math.round(view.clientWidth * r)), h = Math.max(1, Math.round(view.clientHeight * r))
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; drawn = '' }
      const d = window.innerWidth < 768 ? mobileDir : desktopDir
      if (d !== dir) { dir = d; cache.clear(); ready.clear(); drawn = '' }
    }
    resize()
    window.addEventListener('resize', resize)

    const paint = (i: number, alpha: number) => {
      const img = cache.get(i)!
      const s = Math.max(canvas.width / img.naturalWidth, canvas.height / img.naturalHeight)
      const w = img.naturalWidth * s, h = img.naturalHeight * s
      ctx.globalAlpha = alpha
      ctx.drawImage(img, (canvas.width - w) / 2, (canvas.height - h) / 2, w, h)
    }
    /** at: posición entre cuadros; cada uno se funde con el siguiente. */
    const draw = (at: number) => {
      const i = Math.floor(at), a = nearest(i)
      if (a < 0) return
      const mix = a === i && ready.has(i + 1) ? Math.round(ease(at - i) * 40) / 40 : 0
      const key = `${a}|${mix}`
      if (key === drawn) return
      drawn = key
      paint(a, 1)
      if (mix > 0) paint(i + 1, mix)
    }

    // ── Avance ──
    let raf = 0, smooth = -1, at = 0, before = performance.now(), shape = ''
    const frame = (now: number) => {
      raf = requestAnimationFrame(frame)
      const dt = Math.min(0.1, (now - before) / 1000)
      before = now
      if (reduceMotion) { const mid = Math.round(last / 2); need(mid); draw(mid); return }

      const target = clamp01(-container.getBoundingClientRect().top / Math.max(1, container.offsetHeight - view.offsetHeight))
      // misma inercia que en escritorio: sigue al dedo, pero nunca a golpes
      smooth = smooth < 0 ? target : smooth + (target - smooth) * (1 - Math.exp(-dt * 6))
      const q = clamp01((smooth - OPEN * 0.6) / (1 - OPEN * 0.6))
      onProgressRef.current?.(q)

      const next = card(1 - ease(clamp01(smooth / OPEN)))
      if (next !== shape) view.style.clipPath = shape = next

      // al detenerse se asienta en un cuadro entero: nunca queda una imagen doble
      const goal = q * last, still = Math.abs(target - smooth) < 0.0008
      at = still ? at + (Math.round(goal) - at) * (1 - Math.exp(-dt * 7)) : goal
      if (still && Math.abs(Math.round(at) - at) < 0.02) at = Math.round(at)
      const i = Math.floor(at)
      for (let j = i - 1; j <= i + 12; j++) need(j)
      draw(at)
    }

    // solo trabaja cerca de la pantalla
    const io = new IntersectionObserver(([e]) => {
      cancelAnimationFrame(raf)
      if (!e.isIntersecting) return
      for (let i = 0; i <= Math.min(last, initialPreloadCount / step); i++) need(i)
      smooth = -1
      before = performance.now()
      raf = requestAnimationFrame(frame)
    }, { rootMargin: '60% 0px' })
    io.observe(container)

    return () => {
      io.disconnect()
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
    }
  }, [desktopDir, mobileDir, totalFrames, step, initialPreloadCount, reduceMotion])

  return (
    <div ref={containerRef} style={{ height: scrollHeight }} className="relative">
      <div className="sticky top-0 h-screen overflow-hidden bg-lavender-mist">
        {/* Empieza como tarjeta y se abre hasta llenar la pantalla */}
        <div ref={viewRef} className="absolute inset-0 bg-black" style={{ clipPath: card(1) }}>
          <canvas ref={canvasRef} className="absolute inset-0 w-full h-full" aria-hidden="true" />
          {children}
        </div>
      </div>
      {/* Desvanecido final: la última imagen se funde con el color de la página, sin línea de corte */}
      {!reduceMotion && (
        <div
          aria-hidden="true"
          className="absolute left-0 right-0 bottom-0 pointer-events-none"
          style={{
            height: '60vh',
            background: `linear-gradient(to bottom, rgba(${PAGE},0) 0%, rgba(${PAGE},0.04) 15%, rgba(${PAGE},0.14) 30%, rgba(${PAGE},0.32) 45%, rgba(${PAGE},0.55) 60%, rgba(${PAGE},0.78) 75%, rgba(${PAGE},0.93) 88%, rgb(${PAGE}) 100%)`,
          }}
        />
      )}
    </div>
  )
}
