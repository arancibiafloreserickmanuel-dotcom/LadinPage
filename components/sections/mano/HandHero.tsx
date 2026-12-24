'use client'

// Inicio de "Nosotros": presentación del equipo. El mismo retrato de arena de
// más abajo, sobre una mano bajo un haz de luz.
// Basado en github.com/cullenwebber/three-volumetric-light.
import { useEffect, useRef, useState } from 'react'
import ParticlePortrait3D from '@/components/sections/ParticlePortrait3D'
import { stage } from '@/components/sections/ser/stage'

const ROLE = 'Desarrollador principal.'
const WHAT = 'Diseño y construyo software a medida, de la primera idea al despliegue.'
const HOW = 'Mezclo código, diseño 3D e inteligencia artificial para que cada proyecto se vea distinto y funcione de verdad.'

export default function HandHero() {
  const ref = useRef<HTMLDivElement>(null)
  const [ready, setReady] = useState(false)
  const [portrait, setPortrait] = useState(false)
  const trackRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const overlayRef = useRef<HTMLDivElement>(null)
  const cutRef = useRef(-100)

  useEffect(() => {
    const host = ref.current
    if (!host) return
    let dead = false
    let cleanup = () => {}
    // hace fila detrás de la entrada: primero la mano, luego el retrato
    stage.next(() => import('./createHandScene')
      .then(({ createHandScene }) =>
        dead ? () => {} : createHandScene(host, {
          track: trackRef.current!,
          card: cardRef.current!,
          shade: shadeRef.current!,
          overlay: overlayRef.current!,
          cutRef,
        }),
      ))
      .then((dispose) => {
        if (dead) return dispose()
        cleanup = dispose
        setReady(true)
      })
      .catch((e) => console.error('HandHero:', e))
    stage.next(() => { if (!dead) setPortrait(true) })
    return () => {
      dead = true
      cleanup()
    }
  }, [])

  return (
    <>
    {/* El alto extra es el recorrido de scroll de la secuencia */}
    <div ref={trackRef} style={{ height: '360svh', background: '#010204' }}>
    <section
      aria-label="Nuestro equipo"
      style={{ position: 'sticky', top: 0, height: '100svh', minHeight: 560, background: '#010204', overflow: 'hidden', color: '#ffffff' }}
    >
      <div ref={ref} aria-hidden style={{ position: 'absolute', inset: 0, opacity: ready ? 1 : 0, transition: 'opacity 1.2s ease' }} />

      {/* Marcas y textos: no bloquean el cursor */}
      <div ref={overlayRef} style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {[6, 28, 72, 94].map((x) => (
          <span key={x} aria-hidden className="hidden md:block" style={{ position: 'absolute', left: `${x}%`, top: '50%', opacity: 0.45, fontWeight: 300, fontSize: '1.3rem' }}>+</span>
        ))}

        <h2
          className="font-display top-[11%] right-0 left-0 text-center md:left-auto md:right-[5vw] md:top-[15%]"
          style={{ position: 'absolute', margin: 0, fontWeight: 300, textTransform: 'uppercase', fontSize: 'clamp(1.1rem, 2.6vw, 2.8rem)', letterSpacing: '0.42em', marginRight: '-0.42em' }}
        >
          Desarrollador
        </h2>

        <p
          className="hidden md:block md:right-[5vw] md:bottom-[20%] md:max-w-[320px]"
          style={{ position: 'absolute', zIndex: 1, margin: 0, fontSize: '0.85rem', lineHeight: 1.6, textShadow: '0 1px 12px #000' }}
        >
          {ROLE} {WHAT} {HOW}
        </p>

        {/* En celular el texto va abajo, grande y sobre su propio fondo oscuro */}
        <div className="absolute inset-x-0 bottom-0 z-[1] px-5 pt-28 pb-10 md:hidden" style={{ background: 'linear-gradient(to bottom, rgba(1,2,4,0) 0%, rgba(1,2,4,0.82) 34%, #010204 62%)' }}>
          <p className="font-display" style={{ margin: 0, fontSize: 'clamp(1.35rem, 6.2vw, 1.75rem)', lineHeight: 1.18, letterSpacing: '-0.03em', textWrap: 'balance' }}>{WHAT}</p>
          <p style={{ margin: '14px 0 0', fontSize: '1rem', lineHeight: 1.5, color: 'rgba(255,255,255,0.78)' }}>{HOW}</p>
        </div>
      </div>

      {/* El mismo retrato de abajo (mismo componente), sin tarjeta y en granos claros */}
      <div
        ref={cardRef}
        className="left-[7vw] top-[15%] h-[52%] w-[86vw] md:left-[37%] md:top-[6%] md:h-[75%] md:w-auto md:-translate-x-1/2 md:aspect-[4/5]"
        style={{ position: 'absolute' }}
      >
        {/* sombra suave detrás de la cabeza para que el haz no se mezcle con los granos */}
        <div ref={shadeRef} aria-hidden style={{ position: 'absolute', inset: 0, background: 'radial-gradient(ellipse 50% 46% at 50% 42%, rgba(1,2,4,0.94) 0%, rgba(1,2,4,0.86) 52%, rgba(1,2,4,0) 100%)' }} />
        {portrait && <ParticlePortrait3D onDark cutRef={cutRef} src="/nosotros/retrato.webp" depthSrc="/nosotros/depth.png" alt="Retrato del desarrollador hecho de arena" />}
      </div>

      {/* Solo el borde inferior se apaga a negro, sin lavar la mano ni la cara */}
      <div aria-hidden style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '12%', pointerEvents: 'none', background: 'linear-gradient(to bottom, rgba(1,2,4,0), #010204)' }} />
    </section>
    </div>

    {/* La transición al fondo claro ocurre fuera del efecto */}
    <div aria-hidden style={{ height: '32vh', background: 'linear-gradient(to bottom, #010204 0%, #15171f 18%, #4a4d5a 42%, #9fa1ae 66%, #d9dbe6 85%, #f0f1fa 100%)' }} />
    </>
  )
}
