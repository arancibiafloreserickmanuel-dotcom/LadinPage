'use client'

// Entrada de "Nosotros": el ser del agente. Al bajar, la cámara entra en él,
// cruza el negro, vuela por un mundo de bloques y un cubo trae la mano de la
// sección siguiente. Al terminar, esta capa se funde y queda la mano real.
import { useEffect, useRef, useState } from 'react'
import { brandName } from '@/content/copy'

/** Recorrido de scroll, en alturas de pantalla. */
const LENGTH = 12.5

export default function AgentIntro() {
  const trackRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const track = trackRef.current!, layer = layerRef.current!, host = hostRef.current!, text = textRef.current!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const low = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 4) <= 2
    let dead = false
    let cleanup = () => {}

    const progress = () => {
      const r = track.getBoundingClientRect()
      return Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))
    }
    const onFrame = (p: number) => {
      const real = progress()
      // el nombre se va hacia arriba mientras la cámara entra
      const out = Math.min(1, Math.max(0, p / 0.055))
      text.style.opacity = String(1 - out)
      text.style.transform = `translate3d(0, ${-out * 14}vh, 0)`
      // cuando el cubo ya llena la pantalla, se funde con la sección real
      const fade = Math.min(1, Math.max(0, (real - 1) * (LENGTH - 1)) / 0.2)
      layer.style.opacity = String(1 - fade)
      layer.style.visibility = fade >= 1 ? 'hidden' : 'visible'
    }

    import('./createIntroScene')
      .then(({ createIntroScene }) => (dead ? () => {} : createIntroScene(host, { progress, onFrame }, { low, still })))
      .then((dispose) => {
        if (dead) return dispose()
        cleanup = dispose
        setReady(true)
      })
      .catch((e) => console.error('AgentIntro:', e))
    return () => {
      dead = true
      cleanup()
    }
  }, [])

  return (
    <div ref={trackRef} className="agent-intro" style={{ position: 'relative', background: '#000' }}>
      {/* Con movimiento reducido no hay viaje: solo el ser quieto y se sigue bajando */}
      <style>{`
        .agent-intro { height: ${LENGTH * 100}svh; margin-bottom: -100svh; }
        .agent-intro > .layer { position: fixed; inset: 0; z-index: 5; }
        @media (prefers-reduced-motion: reduce) {
          .agent-intro { height: 100svh; margin-bottom: 0; }
          .agent-intro > .layer { position: absolute; }
        }
      `}</style>
      <section ref={layerRef} aria-label={brandName} className="layer" style={{ background: '#000', color: '#fff', overflow: 'hidden', pointerEvents: 'none' }}>
        <div ref={hostRef} aria-hidden style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity 1.6s ease' }} />
        <div ref={textRef} style={{ position: 'absolute', inset: 0, willChange: 'transform, opacity' }}>
          {[6, 28, 50, 72, 94].map((x) => (
            <span key={x} aria-hidden className="hidden md:block" style={{ position: 'absolute', left: `${x}%`, top: '50%', transform: 'translateX(-50%)', opacity: 0.45, fontWeight: 300, fontSize: '1.3rem' }}>+</span>
          ))}
          <div style={{ position: 'absolute', left: '5vw', right: '5vw', bottom: 'max(28px, 4vh)' }}>
            <p className="font-display" style={{ margin: 0, fontWeight: 500, whiteSpace: 'nowrap', lineHeight: 0.92, letterSpacing: '-0.05em', fontSize: `min(${(158 / brandName.length).toFixed(2)}vw, 42vh)` }}>
              {brandName}
            </p>
            <p style={{ margin: '18px 0 0', textAlign: 'right', fontSize: 'clamp(0.75rem, 1.2vw, 1.1rem)', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>
              Desplázate para explorar
            </p>
          </div>
        </div>
      </section>
    </div>
  )
}
