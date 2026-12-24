'use client'

import { useRef, useEffect, useState } from 'react'
import Link from 'next/link'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import type { Project } from '@/content/projects'
import NextPageBlock from '@/components/NextPageBlock'
import { useMotionPreferences } from '@/lib/motion'
import { liquidEdges } from '@/lib/liquid-edges'

interface Props { project: Project; next: { id: string; name: string } | null }

const MEDIA_H = '70vh'

// Video: se reproduce solo y sin sonido al verse; un clic activa/quita el sonido; en bucle; se pausa al salir de vista.
function AutoVideo({ src, poster, style }: { src: string; poster?: string; style: React.CSSProperties }) {
  const ref = useRef<HTMLVideoElement>(null)
  const [muted, setMuted] = useState(true)
  useEffect(() => {
    const v = ref.current
    if (!v) return
    const io = new IntersectionObserver(([en]) => {
      if (en.isIntersecting) v.play().catch(() => {})
      else v.pause()
    }, { threshold: 0.4 })
    io.observe(v)
    // el video entero solo se descarga cuando está a menos de una pantalla
    const near = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return
      near.disconnect()
      v.preload = 'auto'
    }, { root: v.closest('[data-strip]'), rootMargin: '0px 60% 0px 60%' })
    near.observe(v)
    return () => { io.disconnect(); near.disconnect() }
  }, [])
  const toggle = () => {
    const v = ref.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    if (v.paused) v.play().catch(() => {})
  }
  return (
    <div style={{ position: 'relative', flex: '0 0 auto', height: MEDIA_H, cursor: 'pointer' }} onClick={toggle}>
      <video ref={ref} data-liquid src={src} poster={poster} muted loop playsInline preload="metadata" style={{ ...style, height: '100%' }} />
      <span style={{ position: 'absolute', left: 14, bottom: 14, background: 'rgba(0,0,0,0.65)', color: '#fff', borderRadius: 999, padding: '8px 14px', fontSize: '0.7rem', textTransform: 'uppercase', letterSpacing: '-0.01em', pointerEvents: 'none' }}>
        {muted ? 'Clic para activar sonido' : 'Sonido activado'}
      </span>
    </div>
  )
}

export default function ProyectoDetalleClient({ project, next }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { reduceMotion } = useMotionPreferences()

  useEffect(() => {
    if (reduceMotion) return
    registerGSAPPlugins()
    const wrap = wrapRef.current
    const track = trackRef.current
    if (!wrap || !track) return
    const ctx = gsap.context(() => {
      const dist = () => Math.max(0, track.scrollWidth - window.innerWidth)
      const tween = gsap.to(track, {
        x: () => -dist(),
        ease: 'none',
        scrollTrigger: { trigger: wrap, start: 'top top', end: () => `+=${dist()}`, pin: true, scrub: 0.6, invalidateOnRefresh: true },
      })
      // Animación de lectura: las palabras se encienden de a una mientras el texto cruza la pantalla
      track.querySelectorAll<HTMLElement>('[data-read]').forEach((el) => {
        gsap.fromTo(el.querySelectorAll('span'), { opacity: 0.18 }, {
          opacity: 1, stagger: 0.12, ease: 'none',
          scrollTrigger: { trigger: el, containerAnimation: tween, start: 'left 88%', end: 'left 38%', scrub: true },
        })
      })
      // las imágenes cargan después: recalcula el ancho del recorrido
      track.querySelectorAll('img, video').forEach((m) => {
        m.addEventListener('load', () => ScrollTrigger.refresh())
        m.addEventListener('loadedmetadata', () => ScrollTrigger.refresh())
      })
    }, wrap)
    // efecto de cristal líquido en los costados: solo imágenes y videos, el texto no
    const stopEdges = liquidEdges(wrap, [...track.querySelectorAll<HTMLImageElement | HTMLVideoElement>('[data-liquid]')])
    return () => {
      stopEdges()
      ctx.revert()
    }
  }, [reduceMotion])

  const words = (t: string) => t.split(' ').map((w, i) => <span key={i}>{w} </span>)
  const label: React.CSSProperties = { fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '-0.01em', color: '#6b6f7b', margin: '0 0 12px' }
  const media: React.CSSProperties = { height: MEDIA_H, width: 'auto', borderRadius: '16px', display: 'block', flex: '0 0 auto' }
  const textBox: React.CSSProperties = { width: 'min(26vw, 340px)', flex: '0 0 auto', fontSize: 'clamp(1rem, 1.5vw, 1.4rem)', lineHeight: 1.5, letterSpacing: '-0.01em', color: '#14141c' }

  return (
    <main style={{ background: '#f0f1fa' }}>
      <div ref={wrapRef} data-strip style={{ height: reduceMotion ? 'auto' : '100vh', overflow: reduceMotion ? 'visible' : 'hidden', position: 'relative', display: 'flex', alignItems: 'center', paddingTop: '56px' }}>
        <div ref={trackRef} style={{ display: 'flex', alignItems: 'center', gap: 'clamp(32px, 5vw, 80px)', padding: '0 max(16px, 5vw)', willChange: 'transform', position: 'relative', zIndex: 1, flexWrap: reduceMotion ? 'wrap' : 'nowrap' }}>

          {/* 1. Título, qué se hizo, diseño y botón */}
          <div style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 'clamp(32px, 5vw, 72px)' }}>
            <div style={{ width: 'min(46vw, 620px)' }}>
              {project.logo && <img src={project.logo} alt={`Logo de ${project.name}`} style={{ height: '64px', width: 'auto', marginBottom: '20px' }} />}
              <h1 className="font-display" style={{ fontWeight: 400, fontSize: 'clamp(2.75rem, 7vw, 7rem)', letterSpacing: '-0.04em', lineHeight: 1, margin: 0 }}>{project.name}</h1>
              <p style={{ marginTop: '28px', lineHeight: 1.6, color: '#14141c', fontSize: '0.95rem' }}>{project.summary}</p>
              <Link href="/contacto" style={{ display: 'inline-block', marginTop: '32px', background: '#000', color: '#fff', borderRadius: '87.5px', padding: '18px 32px', textTransform: 'uppercase', fontSize: '0.85rem', letterSpacing: '-0.01em' }}>
                Solicitar demo
              </Link>
            </div>
            <div style={{ width: 'min(20vw, 260px)', alignSelf: 'flex-start', paddingTop: '8px' }}>
              {project.services && <>
                <p style={label}>Qué se hizo</p>
                <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 28px', fontSize: '0.9rem', lineHeight: 1.7 }}>{project.services.map((s) => <li key={s}>{s}</li>)}</ul>
              </>}
              {project.design && <>
                <p style={label}>Diseño</p>
                <p style={{ margin: 0, fontSize: '0.9rem', lineHeight: 1.6 }}>{project.design}</p>
              </>}
            </div>
          </div>

          {/* 2. Video en su formato */}
          {project.video && (
            <AutoVideo src={project.video} poster={project.poster} style={media} />
          )}
          {project.moreVideos?.map((v) => <AutoVideo key={v} src={v} style={media} />)}

          {/* 3. Imágenes en su formato, con su texto al lado */}
          {project.images.map((src, i) => (
            <div key={src} style={{ flex: '0 0 auto', display: 'flex', alignItems: 'center', gap: 'clamp(24px, 3vw, 48px)' }}>
              <img data-liquid src={src} alt={`${project.name} ${i + 1}`} style={media} />
              {project.texts?.[i] && <p data-read style={{ ...textBox, margin: 0 }}>{words(project.texts[i])}</p>}
            </div>
          ))}

          {project.url && (
            <a href={project.url} target="_blank" rel="noopener noreferrer"
              style={{ flex: '0 0 auto', background: '#000', color: '#fff', borderRadius: '87.5px', padding: '18px 32px', textTransform: 'uppercase', fontSize: '0.85rem', letterSpacing: '-0.01em', whiteSpace: 'nowrap' }}>
              Ver proyecto en vivo ↗
            </a>
          )}
        </div>
      </div>

      <div style={{ height: '12vh' }} />
      {next
        ? <NextPageBlock nextSlug={next.id} nextName={next.name} href={`/proyectos/${next.id}`} />
        : <NextPageBlock nextSlug="contacto" nextName="Contáctanos" href="/contacto" />}
    </main>
  )
}
