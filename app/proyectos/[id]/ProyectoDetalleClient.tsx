'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import type { Project } from '@/content/projects'
import NextPageBlock from '@/components/NextPageBlock'
import { useMotionPreferences } from '@/lib/motion'
import { liquidEdges } from '@/lib/liquid-edges'
import { useCompact } from '@/lib/compact'
import PhotoViewer, { type Photo } from '@/components/ui/PhotoViewer'
import styles from './proyecto.module.css'

interface Props { project: Project; next: { id: string; name: string } | null }

// Video: se reproduce solo y sin sonido al verse; un toque activa/quita el sonido; en bucle; se pausa al salir de vista.
function AutoVideo({ src, poster, compact }: { src: string; poster?: string; compact: boolean | null }) {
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
    }, compact ? { rootMargin: '60% 0px' } : { root: v.closest('[data-strip]'), rootMargin: '0px 60% 0px 60%' })
    near.observe(v)
    return () => { io.disconnect(); near.disconnect() }
  }, [compact])
  const toggle = () => {
    const v = ref.current
    if (!v) return
    v.muted = !v.muted
    setMuted(v.muted)
    if (v.paused) v.play().catch(() => {})
  }
  return (
    <button type="button" className={styles.video} onClick={toggle} aria-label={muted ? 'Activar el sonido del video' : 'Quitar el sonido del video'}>
      <video ref={ref} data-liquid src={src} poster={poster} muted loop playsInline preload="metadata" />
      <span className={styles.sound}>{muted ? (compact === false ? 'Clic para activar sonido' : 'Toca para oírlo') : 'Sonido activado'}</span>
    </button>
  )
}

export default function ProyectoDetalleClient({ project, next }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const { reduceMotion } = useMotionPreferences()
  const compact = useCompact()
  const [open, setOpen] = useState<{ index: number; from: DOMRect } | null>(null)
  const [photos] = useState<Photo[]>(() => project.images.map((src, i) => ({ src, alt: `${project.name} ${i + 1}`, text: project.texts?.[i] })))
  const closePhoto = useCallback(() => setOpen(null), [])

  useEffect(() => {
    if (compact !== false || reduceMotion) return // en celular se lee hacia abajo, sin tira de lado
    registerGSAPPlugins()
    const wrap = wrapRef.current
    const track = trackRef.current
    if (!wrap || !track) return
    // la tira se mueve de lado: las fotos tienen que estar listas antes de asomar
    track.querySelectorAll('img').forEach((m) => { m.loading = 'eager' })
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
  }, [compact, reduceMotion])

  const words = (t: string) => t.split(' ').map((w, i) => <span key={i}>{w} </span>)
  const [w, h] = project.shape
  const tall = h > w

  return (
    <main style={{ background: '#f0f1fa' }}>
      <div className={project.table ? styles.tabletop : undefined}>
      {project.table && <div aria-hidden className={styles.table} style={{ backgroundImage: `url(${project.table})` }} />}
      <div ref={wrapRef} data-strip className={`${styles.wrap} ${reduceMotion ? styles.still : ''}`}>
        <div ref={trackRef} className={styles.track}>

          {/* 1. Título, qué se hizo, diseño y botones */}
          <div className={styles.intro}>
            <div className={styles.head}>
              {project.logo && <Image src={project.logo} alt={`Logo de ${project.name}`} width={192} height={192} className={styles.logo} priority />}
              <h1 className="font-display">{project.name}</h1>
              <p className={styles.summary}>{project.summary}</p>
              <div className={styles.actions}>
                <Link href="/contacto" className={styles.button}>Solicitar demo</Link>
                {project.url && <a href={project.url} target="_blank" rel="noopener noreferrer" className={`${styles.button} ${styles.light} ${styles.compactOnly}`}>Verlo en vivo ↗</a>}
              </div>
            </div>
            <div className={styles.facts}>
              {project.services && <div>
                <p className={styles.label}>Qué se hizo</p>
                <ul>{project.services.map((s) => <li key={s}>{s}</li>)}</ul>
              </div>}
              {project.design && <div>
                <p className={styles.label}>Diseño</p>
                <p className={styles.design}>{project.design}</p>
              </div>}
            </div>
          </div>

          {/* 2. Videos en su formato */}
          {project.video && (
            <div className={`${styles.videos} ${project.moreVideos?.length ? styles.swipe : ''}`}>
              <AutoVideo src={project.video} poster={project.poster} compact={compact} />
              {project.moreVideos?.map((v) => <AutoVideo key={v} src={v} compact={compact} />)}
            </div>
          )}

          {/* 3. Imágenes en su formato, con su texto al lado (en celular, debajo) */}
          <h2 className={`font-display ${styles.compactOnly} ${styles.subtitle}`}>Por dentro</h2>
          <div className={`${styles.shots} ${tall ? styles.swipe : ''}`} style={{ '--w': w, '--h': h } as React.CSSProperties}>
            {project.images.map((src, i) => (
              <figure key={src} className={styles.shot}>
                <button
                  type="button"
                  className={styles.photo}
                  tabIndex={compact ? 0 : -1}
                  aria-label={`Ampliar imagen ${i + 1} de ${project.images.length}`}
                  onClick={(e) => { if (compact) setOpen({ index: i, from: e.currentTarget.getBoundingClientRect() }) }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img data-liquid src={src} alt={`${project.name} ${i + 1}`} loading="lazy" />
                  <span aria-hidden className={`${styles.compactOnly} ${styles.expand}`}>
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"><path d="M8.5 1.5h4v4M12.5 1.5l-4.5 4.5M5.5 12.5h-4v-4M1.5 12.5L6 8" /></svg>
                  </span>
                </button>
                {project.texts?.[i] && <figcaption data-read>
                  <b className={styles.compactOnly}>{i + 1} / {project.images.length}</b>
                  {words(project.texts[i])}
                </figcaption>}
              </figure>
            ))}
          </div>

          {project.url && (
            <a href={project.url} target="_blank" rel="noopener noreferrer" className={`${styles.button} ${styles.live}`}>
              Ver proyecto en vivo ↗
            </a>
          )}
        </div>
      </div>

      <div className={styles.gap} />
      </div>

      {open && <PhotoViewer photos={photos} start={open.index} from={open.from} onClose={closePhoto} />}

      {next
        ? <NextPageBlock nextSlug={next.id} nextName={next.name} href={`/proyectos/${next.id}`} />
        : <NextPageBlock nextSlug="contacto" nextName="Contáctanos" href="/contacto" />}
    </main>
  )
}
