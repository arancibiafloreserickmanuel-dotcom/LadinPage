'use client'

import { useCallback, useEffect, useRef } from 'react'
import { motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import ScrollCanvas from '@/components/ScrollCanvas'
import { heroMedia } from '@/content/media'
import { heroCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import { setSpaceProgress, setSpaceScene } from '@/lib/music'

// Beat progress windows  [fadeIn_start, fadeIn_end, fadeOut_start, fadeOut_end]
const BEAT_WINDOWS = [
  [0.00, 0.10, 0.28, 0.38],
  [0.33, 0.44, 0.57, 0.67],
  [0.62, 0.73, 0.82, 0.89],
]

const Y_OFFSET = 28 // px parallax on entry/exit

export default function HeroSection() {
  const progressMV = useMotionValue(0)
  const { reduceMotion, lowPerformance } = useMotionPreferences()

  const beatOpacity0 = useTransform(progressMV, BEAT_WINDOWS[0], [0, 1, 1, 0])
  const beatY0       = useTransform(progressMV, BEAT_WINDOWS[0], [Y_OFFSET, 0, 0, -Y_OFFSET])
  const beatOpacity1 = useTransform(progressMV, BEAT_WINDOWS[1], [0, 1, 1, 0])
  const beatY1       = useTransform(progressMV, BEAT_WINDOWS[1], [Y_OFFSET, 0, 0, -Y_OFFSET])
  const beatOpacity2 = useTransform(progressMV, BEAT_WINDOWS[2], [0, 1, 1, 0])
  const beatY2       = useTransform(progressMV, BEAT_WINDOWS[2], [Y_OFFSET, 0, 0, -Y_OFFSET])

  const handleProgress = useCallback(
    (p: number) => { progressMV.set(p); setSpaceProgress(p) },
    [progressMV]
  )

  // Sonido: la escena del mundo suena mientras el hero está en pantalla
  const sectionRef = useRef<HTMLElement>(null)
  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => setSpaceScene(e.isIntersecting), { threshold: 0 })
    io.observe(el)
    return () => { io.disconnect(); setSpaceScene(false) }
  }, [])

  const isReduced = reduceMotion

  return (
    <section ref={sectionRef} aria-label="Hero">
      <ScrollCanvas
        desktopDir={heroMedia.desktop.dir}
        mobileDir={heroMedia.mobile.dir}
        totalFrames={heroMedia.desktop.totalFrames}
        // en celular, uno de cada tres cuadros y menos recorrido: se ve igual y baja la tercera parte
        step={lowPerformance ? 3 : 1}
        initialPreloadCount={30}
        scrollHeight={reduceMotion ? '100vh' : lowPerformance ? '420vh' : '600vh'}
        onProgress={handleProgress}
      >
        {/* ── Animated beats ──────────────────────────────────────────── */}
        {!isReduced && (
          <>
            <BeatLayer opacity={beatOpacity0} y={beatY0}>
              {heroCopy.beats[0]}
            </BeatLayer>
            <BeatLayer opacity={beatOpacity1} y={beatY1}>
              {heroCopy.beats[1]}
            </BeatLayer>
            <BeatLayer opacity={beatOpacity2} y={beatY2}>
              {heroCopy.beats[2]}
            </BeatLayer>
          </>
        )}

        {/* ── Static fallback (reduce-motion) ─────────────────────────── */}
        {isReduced && (
          <div className="absolute inset-0 flex flex-col items-center justify-center gap-8 px-6 pointer-events-none">
            {heroCopy.beats.slice(0, 3).map((beat) => (
              <p key={beat} className="font-display text-center max-w-2xl" style={beatTextStyle}>
                {beat}
              </p>
            ))}
          </div>
        )}

        {/* ── Indicador de scroll ───────────────────────────────────────── */}
        <ScrollHint progress={progressMV} />
      </ScrollCanvas>
    </section>
  )
}

// ── Helpers ──────────────────────────────────────────────────────────────────

// Texto sobre la escena 3D oscura: blanco (única excepción al texto negro)
const beatTextStyle: React.CSSProperties = {
  fontWeight:  400,
  fontSize:    'clamp(2.5rem, 6vw, 7rem)',
  color:       '#ffffff',
  lineHeight:  0.95,
  letterSpacing: '-0.04em',
}

function ScrollHint({ progress }: { progress: MotionValue<number> }) {
  const opacity = useTransform(progress, [0, 0.06], [1, 0])
  return (
    <motion.div
      aria-hidden="true"
      className="absolute left-0 right-0 flex items-center justify-center pointer-events-none"
      style={{
        bottom: 'clamp(20px, 4vh, 40px)',
        opacity,
        gap: '16px',
        color: '#ffffff',
        fontSize: '0.75rem',
        fontWeight: 500,
        textTransform: 'uppercase',
        letterSpacing: '-0.02em',
      }}
    >
      <span>+</span>
      <span>Scroll para explorar</span>
      <span>+</span>
    </motion.div>
  )
}

interface BeatLayerProps {
  opacity: MotionValue<number>
  y: MotionValue<number>
  children: React.ReactNode
}

function BeatLayer({ opacity, y, children }: BeatLayerProps) {
  return (
    <motion.div
      className="absolute inset-0 flex items-center justify-center px-8 pointer-events-none"
      style={{ opacity, y }}
      aria-hidden="true"
    >
      <p className="font-display text-center max-w-3xl" style={beatTextStyle}>
        {children}
      </p>
    </motion.div>
  )
}
