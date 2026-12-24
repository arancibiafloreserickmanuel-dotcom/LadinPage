'use client'
// Un área en celular (y en equipos lentos): los negocios se leen hacia abajo y, al tocar uno,
// su foto crece hasta arriba de una pantalla con todo su detalle.
import { useCallback, useLayoutEffect, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import type { Category } from '@/content/categories'
import { businessCopyFallback as copy, getBusinessDescription } from '@/content/copy'
import { useFullScreen } from '@/lib/compact'
import styles from './category-list.module.css'

export default function CategoryList({ category, next }: { category: Category; next: Category | null }) {
  const businesses = category.businesses
  const [open, setOpen] = useState<{ index: number; from: DOMRect | null } | null>(null)
  const sheetRef = useRef<HTMLDivElement>(null)
  const heroRef = useRef<HTMLDivElement>(null)

  const hide = useCallback(() => setOpen(null), [])
  const close = useFullScreen(open !== null, hide)

  // «Atrás» del menú cierra el detalle antes de salir del área
  useLayoutEffect(() => {
    if (!open) return
    const w = window as unknown as { __closeBusinessDetail?: () => void }
    w.__closeBusinessDetail = close
    return () => { w.__closeBusinessDetail = undefined }
  }, [open, close])

  // la foto sale de su tarjeta: misma proporción, así solo cambia de tamaño y de sitio
  useLayoutEffect(() => {
    if (!open) return
    sheetRef.current?.scrollTo(0, 0)
    const hero = heroRef.current
    if (!open.from || !hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const to = hero.getBoundingClientRect()
    const k = open.from.width / to.width
    hero.animate([
      { transform: `translate(${open.from.left - to.left}px, ${open.from.top - to.top}px) scale(${k})`, borderRadius: `${20 / k}px` },
      { transform: 'none', borderRadius: '0 0 28px 28px' },
    ], { duration: 480, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
  }, [open])

  const shown = open && businesses[open.index]
  const following = open && businesses[(open.index + 1) % businesses.length]

  return (
    <div className={styles.page}>
      <header className={styles.header}>
        <p>{businesses.length} soluciones</p>
        <h1 className="font-display">{category.name}</h1>
      </header>

      <div className={styles.list}>
        {businesses.map((biz, i) => (
          <button key={biz.name} type="button" className={styles.card} aria-label={`Ver detalle de ${biz.name}`}
            onClick={(e) => setOpen({ index: i, from: e.currentTarget.getBoundingClientRect() })}>
            {biz.image && <Image src={biz.image} alt="" fill sizes="(max-width: 639px) 100vw, 460px" priority={i === 0} />}
            <span className={styles.name}>
              <b className="font-display">{biz.name}</b>
              <small>{getBusinessDescription(biz.name)}</small>
            </span>
            <span aria-hidden className={styles.plus} />
          </button>
        ))}
      </div>

      <div className={styles.end}>
        <Link id="pricing" href={`/pricing/${category.id}`} className={styles.main}>{copy.ctaLabel} de {category.name}</Link>
        {next && (
          <Link href={`/categoria/${next.id}`} className={`${styles.card} ${styles.next}`}>
            {next.portada && <Image src={next.portada} alt="" fill sizes="(max-width: 639px) 100vw, 900px" />}
            <span className={styles.name}>
              <small>Siguiente área</small>
              <b className="font-display">{next.name} →</b>
            </span>
          </Link>
        )}
      </div>

      {shown && following && (
        <div ref={sheetRef} className={styles.sheet} role="dialog" aria-modal="true" aria-label={shown.name} data-lenis-prevent>
          <div ref={heroRef} className={styles.hero}>
            {shown.image && <Image key={shown.image} src={shown.image} alt={shown.name} fill sizes="(max-width: 639px) 100vw, 900px" />}
          </div>
          <div key={shown.name} className={styles.info}>
            <p className={styles.count}>{open.index + 1} / {businesses.length}</p>
            <h2 className="font-display">{shown.name}</h2>
            <p className={styles.text}>{getBusinessDescription(shown.name)}</p>
            <h3>Qué incluye</h3>
            <ul>{copy.features.map((f) => <li key={f}>{f}</li>)}</ul>
            <button type="button" className={styles.following} onClick={() => setOpen({ index: (open.index + 1) % businesses.length, from: null })}>
              <span><small>Siguiente</small>{following.name}</span>
              <span aria-hidden>→</span>
            </button>
          </div>
          <div className={styles.bar}>
            <Link href="/contacto" className={styles.light}>Solicitar demo</Link>
            <Link href={`/pricing/${category.id}`} className={styles.main}>{copy.ctaLabel}</Link>
          </div>
        </div>
      )}
    </div>
  )
}
