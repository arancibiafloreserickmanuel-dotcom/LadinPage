'use client'

// Entrada de "Nosotros": el ser del agente. Al bajar, la cámara entra en él,
// cruza el negro, vuela por un mundo de bloques y un cubo trae la mano de la
// sección siguiente. Al terminar, esta capa se funde y queda la mano real.
import { useEffect, useRef, useState } from 'react'
import { brandName } from '@/content/copy'
import { stage } from './stage'

// Se pide al leer este archivo, sin esperar a que la página termine de montarse
const scene = typeof window === 'undefined' ? null : import('./createIntroScene')
scene?.catch(() => {})

/** Recorrido de scroll, en alturas de pantalla. */
const LENGTH = 12.5

/**
 * Muestras de los degradados y sombras de las secciones de abajo. Se montan tapadas por el ser cuando todo está
 * listo: así el navegador los prepara entonces y no con un tirón al llegar a la mano.
 */
function Samples() {
  return (
    <div aria-hidden style={{ position: 'absolute', left: '50%', top: '42%', width: 90, height: 60, marginLeft: -45, overflow: 'hidden', borderRadius: 24, color: '#111', fontSize: 9 }}>
      <i style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 46% at 50% 42%, rgba(1,2,4,0.94) 0%, rgba(1,2,4,0.86) 52%, rgba(1,2,4,0) 100%)' }} />
      <i style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(1,2,4,0), #010204)' }} />
      <i style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, #010204 0%, #020204 18%, #030304 42%, #040405 66%, #050506 85%, #060607 100%)' }} />
      <i style={{ position: 'absolute', left: 9, top: 9, width: 50, height: 7, borderLeft: '1px solid', borderRight: '1px solid', backgroundImage: 'repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 10%)', opacity: 0.8 }} />
      <p style={{ margin: 0, position: 'relative', textShadow: '0 1px 12px #000' }}>Aa</p>
      <div style={{ position: 'absolute', inset: 0, opacity: 0.5 }}>
        <span style={{ fontWeight: 300, fontSize: '2.8rem', opacity: 0.45 }}>D</span>
        <span style={{ position: 'absolute', left: 4, top: 4, textShadow: '0 1px 12px #000' }}>Aa</span>
      </div>
      <i style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.02) 15%, rgba(0,0,0,0.08) 30%, rgba(0,0,0,0.22) 48%, rgba(0,0,0,0.46) 64%, rgba(0,0,0,0.74) 80%, rgba(0,0,0,0.93) 92%, #000000 100%)' }} />
    </div>
  )
}

export default function AgentIntro() {
  const trackRef = useRef<HTMLDivElement>(null)
  const layerRef = useRef<HTMLDivElement>(null)
  const hostRef = useRef<HTMLDivElement>(null)
  const textRef = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [loaded, setLoaded] = useState(false)

  useEffect(() => {
    const track = trackRef.current!, layer = layerRef.current!, host = hostRef.current!, text = textRef.current!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const low = window.innerWidth < 768 || (navigator.hardwareConcurrency ?? 4) <= 2
    let dead = false
    let cleanup = () => {}
    stage.begin()
    // si algo falla o tarda demasiado, el resto de la página no se queda esperando
    const limit = setTimeout(stage.release, 9000)

    const progress = () => {
      const r = track.getBoundingClientRect()
      return Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight))
    }
    if (still || progress() > 0.55) stage.rush()
    const onFrame = (p: number) => {
      const real = progress()
      stage.covered = !still && real < 0.975
      if (real > 0.55) stage.rush()                // ya casi se llega a la mano
      // el nombre se va hacia arriba mientras la cámara entra
      const out = Math.min(1, Math.max(0, p / 0.055))
      text.style.opacity = String(1 - out)
      text.style.transform = `translate3d(0, ${-out * 14}vh, 0)`
      // cuando el cubo ya llena la pantalla, se funde con la sección real
      const fade = Math.min(1, Math.max(0, (real - 1) * (LENGTH - 1)) / 0.2)
      layer.style.opacity = String(1 - fade)
      layer.style.visibility = fade >= 1 ? 'hidden' : 'visible'
    }

    scene!
      .then(({ createIntroScene }) => (dead ? () => {} : createIntroScene(host, { progress, onFrame, onReady: () => { stage.release(); stage.next(() => { if (!dead) setLoaded(true) }) } }, { low, still })))
      .then((dispose) => {
        if (dead) return dispose()
        cleanup = dispose
        setReady(true)
      })
      .catch((e) => { console.error('AgentIntro:', e); stage.end() })
    return () => {
      dead = true
      clearTimeout(limit)
      stage.end()
      cleanup()
    }
  }, [])

  return (
    <div ref={trackRef} className="agent-intro" style={{ position: 'relative', background: '#000' }}>
      {/* Con movimiento reducido no hay viaje: solo el ser quieto y se sigue bajando */}
      <style>{`
        .agent-intro { height: ${LENGTH * 100}svh; margin-bottom: -100svh; }
        .agent-intro > .layer { position: fixed; inset: 0; z-index: 5; }
        /* mismo tamaño y centro que en la escena: 42.6% es la altura del núcleo */
        .agent-intro .first { position: absolute; left: 50%; top: 42.6%; height: min(100%, 102vw); width: auto; max-width: none; transform: translate(-50%, -42.6%); animation: first-beat 3.4s ease-in-out infinite; }
        @keyframes first-beat { 50% { opacity: 0.78; transform: translate(-50%, -42.6%) scale(1.012); } }
        @media (prefers-reduced-motion: reduce) {
          .agent-intro .first { animation: none; }
          .agent-intro { height: 100svh; margin-bottom: 0; }
          .agent-intro > .layer { position: absolute; }
        }
      `}</style>
      <section ref={layerRef} aria-label={brandName} className="layer" style={{ background: '#000', color: '#fff', overflow: 'hidden', pointerEvents: 'none' }}>
        {loaded && <Samples />}
        {/* Foto del primer cuadro: el ser ya está ahí mientras se prepara el que se mueve, que aparece encima */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img className="first" src="/ser/primero.webp" alt="" fetchPriority="high" decoding="sync" />
        <div ref={hostRef} aria-hidden style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity 0.9s ease' }} />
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
