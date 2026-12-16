'use client'

import { useRef, useEffect, useCallback } from 'react'
import { motion } from 'framer-motion'
import { introMedia } from '@/content/media'
import { brandName, introCopy } from '@/content/copy'

const DURATION_MS = 4000
const TOTAL_FRAMES = introMedia.desktop.totalFrames // 73

interface IntroSectionProps {
  onComplete: () => void
}

export default function IntroSection({ onComplete }: IntroSectionProps) {
  const canvasRef   = useRef<HTMLCanvasElement>(null)
  const cache       = useRef(new Map<number, HTMLImageElement>())
  const doneRef     = useRef(false)
  const dirRef      = useRef(introMedia.desktop.dir)

  // Pick desktop / mobile dir once on mount
  useEffect(() => {
    dirRef.current =
      window.innerWidth < 768 ? introMedia.mobile.dir : introMedia.desktop.dir
  }, [])

  // Lock native scroll while intro plays
  useEffect(() => {
    document.documentElement.style.overflow = 'hidden'
    return () => { document.documentElement.style.overflow = '' }
  }, [])

  // Canvas buffer = viewport size
  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      canvas.width  = Math.max(1, Math.round(r.width))
      canvas.height = Math.max(1, Math.round(r.height))
    }
    resize()
    window.addEventListener('resize', resize)
    return () => window.removeEventListener('resize', resize)
  }, [])

  // Carga un frame si todavía no está en cache (bajo demanda)
  const ensureFrameLoaded = useCallback((idx: number) => {
    if (cache.current.has(idx)) return
    const img = new Image()
    img.src = `${dirRef.current}/f_${String(idx).padStart(4, '0')}.webp`
    cache.current.set(idx, img)
  }, [])

  // Precarga solo los primeros 20 frames — el resto se carga bajo demanda
  // (ensureFrameLoaded) a medida que el intervalo de reproducción avanza.
  useEffect(() => {
    const initial = Math.min(20, TOTAL_FRAMES)
    for (let i = 1; i <= initial; i++) ensureFrameLoaded(i)
  }, [ensureFrameLoaded])

  // Draw a single frame with cover-fill scaling
  const drawFrame = useCallback((idx: number) => {
    ensureFrameLoaded(idx)
    const canvas = canvasRef.current
    if (!canvas) return
    const img = cache.current.get(idx)
    if (!img?.complete || !img.naturalWidth) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    const { width: cw, height: ch } = canvas
    const { naturalWidth: iw, naturalHeight: ih } = img
    const s = Math.max(cw / iw, ch / ih)
    ctx.drawImage(img, (cw - iw * s) / 2, (ch - ih * s) / 2, iw * s, ih * s)
  }, [ensureFrameLoaded])

  // Complete intro → triggers AnimatePresence exit in parent
  const complete = useCallback(() => {
    if (doneRef.current) return
    doneRef.current = true
    document.documentElement.style.overflow = ''
    onComplete()
  }, [onComplete])

  // Skip on wheel / touch / key
  useEffect(() => {
    const skip = () => complete()
    window.addEventListener('wheel',      skip, { once: true, passive: true })
    window.addEventListener('touchstart', skip, { once: true, passive: true })
    window.addEventListener('keydown',    skip, { once: true })
    return () => {
      window.removeEventListener('wheel',      skip)
      window.removeEventListener('touchstart', skip)
      window.removeEventListener('keydown',    skip)
    }
  }, [complete])

  // Auto-play using wall-clock time so it completes correctly even in
  // background/hidden tabs where Chrome throttles setInterval to ~1000ms.
  useEffect(() => {
    const startTime = Date.now()
    const id = setInterval(() => {
      if (doneRef.current) { clearInterval(id); return }
      const elapsed  = Date.now() - startTime
      const progress = Math.min(elapsed / DURATION_MS, 1)
      const idx      = Math.max(1, Math.min(TOTAL_FRAMES, Math.round(progress * (TOTAL_FRAMES - 1)) + 1))
      drawFrame(idx)
      if (progress >= 1) { clearInterval(id); complete() }
    }, 50) // 50ms in foreground → ~18fps; throttled to ~1000ms in background but completes at correct wall-clock time
    return () => clearInterval(id)
  }, [drawFrame, complete])

  return (
    <motion.div
      className="fixed inset-0 z-50 bg-lavender-mist"
      style={{ padding: '72px clamp(12px, 1.6vw, 24px) clamp(12px, 1.6vw, 24px)' }}
      exit={{ opacity: 0 }}
      transition={{ duration: 0.8, ease: 'easeInOut' }}
    >
      <div
        className="relative w-full h-full overflow-hidden bg-slate-hollow"
        style={{ borderRadius: 'min(100px, 14vw)' }}
      >
        <canvas
          ref={canvasRef}
          className="absolute inset-0 w-full h-full"
          aria-hidden="true"
        />

        {/* Brand overlay */}
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 pointer-events-none select-none">
          <h1
            className="font-display text-center"
            style={{
              fontWeight:    400,
              fontSize:      'clamp(3rem, 9vw, 9rem)',
              letterSpacing: '-0.05em',
              color:         '#ffffff',
              lineHeight:    0.9,
              padding:       '0 6vw',
            }}
          >
            {brandName}
          </h1>
          <p
            style={{
              fontFamily:    'var(--font-sans)',
              fontWeight:    500,
              fontSize:      'clamp(0.7rem, 0.9vw, 0.875rem)',
              letterSpacing: '-0.02em',
              color:         '#ffffff',
              textTransform: 'uppercase',
            }}
          >
            + {introCopy.tagline} +
          </p>
        </div>
      </div>
    </motion.div>
  )
}
