'use client'

import { useCallback } from 'react'
import { motion, useMotionValue, useTransform, type MotionValue } from 'framer-motion'
import ScrollCanvas from '@/components/ScrollCanvas'
import { heroMedia } from '@/content/media'
import { heroCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'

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
    (p: number) => progressMV.set(p),
    [progressMV]
  )

  const isReduced = reduceMotion || lowPerformance

  return (
    <section aria-label="Hero">
      <ScrollCanvas
        desktopDir={heroMedia.desktop.dir}
        mobileDir={heroMedia.mobile.dir}
        totalFrames={heroMedia.desktop.totalFrames}
        initialPreloadCount={30}
        scrollHeight="600vh"
        onProgress={isReduced ? undefined : handleProgress}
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

        {/* ── Fade to next section ──────────────────────────────────────── */}
        <div
          aria-hidden="true"
          style={{
            position:   'absolute',
            bottom:     0,
            left:       0,
            right:      0,
            height:     '45vh',
            background: 'linear-gradient(to bottom, transparent 0%, #0A0A0F 100%)',
            pointerEvents: 'none',
          }}
        />
      </ScrollCanvas>
    </section>
  )
}

// ── Helpers ──────────────────────────────────────────────────────────────────

const beatTextStyle: React.CSSProperties = {
  fontWeight:  300,
  fontSize:    'clamp(2rem, 4vw, 4.5rem)',
  color:       '#f5f7fa',
  lineHeight:  1.1,
  letterSpacing: '-0.01em',
  textShadow:  '0 2px 32px rgba(0,0,0,0.7), 0 0 80px rgba(0,0,0,0.4)',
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
