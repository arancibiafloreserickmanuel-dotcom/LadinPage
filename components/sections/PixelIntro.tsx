'use client'

import { useEffect, useRef, useState } from 'react'
import { createScene } from '@/components/mascot/PixelIntroScene'

interface PixelIntroProps {
  /** Empieza ya en el estado final (al volver desde una categoría) */
  startDone?: boolean
}

// Intro de la landing: escena pixel 2D interactiva de la mascota. Ocupa su propio espacio
// (una pantalla completa) ANTES de "Elige tu área"; las áreas no se ven hasta bajar.
export default function PixelIntro({ startDone = false }: PixelIntroProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const sceneRef = useRef<ReturnType<typeof createScene> | null>(null)
  const [caption, setCaption] = useState('')
  const [done, setDone] = useState(false)

  useEffect(() => {
    const canvas = canvasRef.current
    const section = sectionRef.current
    if (!canvas || !section) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const scene = createScene({ canvas, reduced, startDone, onCaption: setCaption, onDone: () => setDone(true) })
    sceneRef.current = scene
    void scene.start()

    const ro = new ResizeObserver(() => scene.resize())
    ro.observe(canvas)
    const io = new IntersectionObserver(([e]) => scene.setVisible(e.isIntersecting), { threshold: 0.05 })
    io.observe(section)
    const onVis = () => scene.visibilityChanged()
    const onSound = (e: Event) => scene.setSound(Boolean((e as CustomEvent).detail?.on))
    document.addEventListener('visibilitychange', onVis)
    window.addEventListener('ladin:sound', onSound)
    return () => {
      scene.destroy(); ro.disconnect(); io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
      window.removeEventListener('ladin:sound', onSound)
    }
  }, [startDone])

  const goToAreas = () => document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' })

  return (
    <section
      ref={sectionRef}
      id="inicio-mascota"
      aria-label="Introducción interactiva"
      onPointerMove={(e) => sceneRef.current?.pointer(e.clientX, e.clientY, e.timeStamp)}
      onPointerDown={(e) => sceneRef.current?.pointerDown(e.clientX, e.clientY, e.timeStamp)}
      onPointerLeave={() => sceneRef.current?.pointerLeave()}
      style={{ position: 'relative', height: '100vh', minHeight: '520px', background: '#f0f1fa', overflow: 'hidden', touchAction: 'pan-y' }}
    >
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', imageRendering: 'pixelated', display: 'block' }}
      />
      <p role="status" aria-live="polite" style={{ position: 'absolute', width: 1, height: 1, overflow: 'hidden', clip: 'rect(0 0 0 0)', whiteSpace: 'nowrap' }}>
        {caption}
      </p>
      {!done && (
        <button
          type="button"
          onClick={() => { sceneRef.current?.skip(); }}
          style={{
            position: 'absolute', left: '16px', bottom: '16px', background: '#ffffff', color: '#000000', border: 'none',
            borderRadius: '87.5px', padding: '10px 18px', fontSize: '0.75rem', textTransform: 'uppercase',
            letterSpacing: '-0.01em', cursor: 'pointer', boxShadow: 'rgba(0,0,0,0.04) 0px 6px 10px 0px',
          }}
        >
          Saltar intro
        </button>
      )}
      {done && (
        <button
          type="button"
          onClick={goToAreas}
          style={{
            position: 'absolute', left: '50%', bottom: '12px', transform: 'translateX(-50%)', width: '120px', height: '48px',
            background: 'transparent', border: 'none', cursor: 'pointer', color: 'transparent',
          }}
        >
          Ver áreas
        </button>
      )}
    </section>
  )
}
