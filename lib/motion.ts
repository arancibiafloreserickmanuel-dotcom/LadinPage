'use client'

import { useState, useEffect } from 'react'

export interface MotionPreferences {
  reduceMotion: boolean
  lowPerformance: boolean
}

let known: boolean | undefined

/** Se calcula una sola vez y solo cuando alguien lo pide: abrir WebGL para probarlo puede tardar más de un segundo. */
function detectLowPerformance(): boolean {
  if (typeof window === 'undefined') return false
  return (known ??= measure())
}

function measure(): boolean {

  const isMobile =
    /Android|iPhone|iPad|iPod/i.test(navigator.userAgent) ||
    ('maxTouchPoints' in navigator && navigator.maxTouchPoints > 1 && window.innerWidth < 768)

  const hasLimitedCPU =
    'hardwareConcurrency' in navigator && navigator.hardwareConcurrency <= 2

  // Check WebGL availability as GPU proxy
  let hasNoWebGL = false
  try {
    const canvas = document.createElement('canvas')
    const gl = canvas.getContext('webgl') ?? canvas.getContext('experimental-webgl')
    hasNoWebGL = !gl
  } catch {
    hasNoWebGL = true
  }

  return isMobile || hasLimitedCPU || hasNoWebGL
}

export function useMotionPreferences(): MotionPreferences {
  const [prefs, setPrefs] = useState<MotionPreferences>({
    reduceMotion: false,
    lowPerformance: false,
  })

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const update = () => {
      setPrefs({
        reduceMotion: mq.matches,
        lowPerformance: detectLowPerformance(),
      })
    }
    update()
    mq.addEventListener('change', update)
    return () => mq.removeEventListener('change', update)
  }, [])

  return prefs
}

// Server-safe synchronous check (always false on server; real values computed client-side via hook)
export const reduceMotion =
  typeof window !== 'undefined' &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches
