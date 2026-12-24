'use client'
// Foto a pantalla completa para el celular: se pasa de lado, se acerca con dos dedos o con dos
// toques, y se cierra bajándola, con «Atrás» o con el gesto de volver del teléfono.
import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'
import BackButton from './BackButton'
import { useFullScreen } from '@/lib/compact'
import styles from './PhotoViewer.module.css'

export interface Photo { src: string; alt: string; text?: string }

const MAX = 4
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

export default function PhotoViewer({ photos, start, from, onClose }: {
  photos: Photo[]
  start: number
  /** Dónde estaba la foto en la página: desde ahí crece */
  from: DOMRect
  onClose: () => void
}) {
  const [index, setIndex] = useState(start)
  const [zoomed, setZoomed] = useState(false)
  const rootRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const stripRef = useRef<HTMLDivElement>(null)
  const footRef = useRef<HTMLDivElement>(null)
  const photoRef = useRef<HTMLImageElement>(null)
  const view = useRef({ s: 1, x: 0, y: 0 })
  const zoomTo = useRef<(s: number, x?: number, y?: number) => void>(() => {})
  const close = useFullScreen(true, onClose)

  const go = useCallback((step: number) => {
    setIndex((i) => clamp(i + step, 0, photos.length - 1))
  }, [photos.length])

  // crece desde su sitio en la página
  useLayoutEffect(() => {
    const img = photoRef.current
    if (!img || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const grow = () => {
      const to = img.getBoundingClientRect()
      if (!to.width) return
      const x = from.left + from.width / 2 - to.left - to.width / 2
      const y = from.top + from.height / 2 - to.top - to.height / 2
      img.animate([{ transform: `translate(${x}px, ${y}px) scale(${from.width / to.width})` }, { transform: 'none' }], { duration: 380, easing: 'cubic-bezier(0.2, 0.8, 0.2, 1)' })
    }
    if (img.complete) grow()
    else img.addEventListener('load', grow, { once: true })
  }, [from])

  // la foto deja libre justo el alto que ocupa su texto
  useLayoutEffect(() => {
    const root = rootRef.current, foot = footRef.current
    if (!root || !foot) return
    const fit = () => root.style.setProperty('--foot', `${Math.max(90, foot.offsetHeight - 16)}px`)
    fit()
    window.addEventListener('resize', fit)
    return () => window.removeEventListener('resize', fit)
  }, [index])

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') close()
      if (e.key === 'ArrowRight') go(1)
      if (e.key === 'ArrowLeft') go(-1)
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [close, go])

  useLayoutEffect(() => {
    const root = rootRef.current!, strip = stripRef.current!, shade = shadeRef.current!, img = photoRef.current!
    const v = view.current
    const fingers = new Map<number, { x: number; y: number }>()
    let base = { w: 1, h: 1, cx: 0, cy: 0 } // la foto sin acercar
    let mode: '' | 'side' | 'down' | 'pan' | 'pinch' = ''
    let first = { x: 0, y: 0, t: 0 }
    let moved = { x: 0, y: 0 }
    let hold = { s: 1, x: 0, y: 0, d: 1, mx: 0, my: 0 }
    let lastTap = { t: 0, x: 0, y: 0 }

    const measure = () => {
      const box = img.parentElement!.getBoundingClientRect(), at = strip.getBoundingClientRect()
      base = { w: img.offsetWidth, h: img.offsetHeight, cx: box.left - at.left + box.width / 2, cy: box.top - at.top + box.height / 2 }
    }
    const paint = (soft = false) => {
      const w = window.innerWidth, h = window.innerHeight
      // sin dejar huecos: si la foto es más grande que la pantalla, llega hasta el borde y no más
      const gx = Math.max(0, (base.w * v.s - w) / 2), gy = Math.max(0, (base.h * v.s - h) / 2)
      const ox = w / 2 - base.cx, oy = h / 2 - base.cy
      if (v.s > 1) {
        v.x = gx ? clamp(v.x, ox - gx, ox + gx) : 0
        v.y = gy ? clamp(v.y, oy - gy, oy + gy) : clamp(v.y, Math.min(0, oy), Math.max(0, oy))
      } else v.x = v.y = 0
      img.style.transition = soft ? 'transform 0.28s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none'
      img.style.transform = v.s === 1 ? '' : `translate(${v.x}px, ${v.y}px) scale(${v.s})`
    }
    const slide = (x: number, y: number, soft: boolean) => {
      strip.style.transition = soft ? 'transform 0.26s cubic-bezier(0.2, 0.8, 0.2, 1)' : 'none'
      strip.style.transform = x || y ? `translate(${x}px, ${y}px)` : ''
      shade.style.opacity = y ? String(1 - Math.min(0.75, Math.abs(y) / 420)) : ''
    }
    zoomTo.current = (s, x = base.cx, y = base.cy) => {
      measure()
      const k = s / v.s
      v.x = x - base.cx - (x - base.cx - v.x) * k
      v.y = y - base.cy - (y - base.cy - v.y) * k
      v.s = s
      paint(true)
      setZoomed(s > 1)
    }

    v.s = 1; v.x = v.y = 0
    setZoomed(false)
    slide(0, 0, false)
    measure()
    paint()

    const pair = () => {
      const [a, b] = [...fingers.values()]
      return { d: Math.max(1, Math.hypot(a.x - b.x, a.y - b.y)), mx: (a.x + b.x) / 2, my: (a.y + b.y) / 2 }
    }
    const down = (e: PointerEvent) => {
      if ((e.target as HTMLElement).closest('button')) return
      if (!fingers.size) mode = ''
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      root.setPointerCapture(e.pointerId)
      measure()
      if (fingers.size === 2) {
        mode = 'pinch'
        slide(0, 0, true)
        hold = { ...v, ...pair() }
      } else if (fingers.size === 1) {
        first = { x: e.clientX, y: e.clientY, t: e.timeStamp }
        moved = { x: 0, y: 0 }
        hold = { ...hold, ...v }
      }
    }
    const move = (e: PointerEvent) => {
      if (!fingers.has(e.pointerId)) return
      fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
      if (mode === 'pinch') {
        if (fingers.size < 2) return
        const p = pair()
        v.s = clamp((hold.s * p.d) / hold.d, 1, MAX)
        const k = v.s / hold.s
        v.x = p.mx - base.cx - (hold.mx - base.cx - hold.x) * k
        v.y = p.my - base.cy - (hold.my - base.cy - hold.y) * k
        paint()
        return
      }
      moved = { x: e.clientX - first.x, y: e.clientY - first.y }
      if (!mode) {
        if (Math.hypot(moved.x, moved.y) < 8) return
        mode = v.s > 1 ? 'pan' : Math.abs(moved.x) > Math.abs(moved.y) ? 'side' : 'down'
      }
      if (mode === 'pan') {
        v.x = hold.x + moved.x
        v.y = hold.y + moved.y
        paint()
      } else if (mode === 'side') {
        const end = (moved.x > 0 && index === 0) || (moved.x < 0 && index === photos.length - 1)
        slide(moved.x * (end ? 0.25 : 1), 0, false)
      } else slide(0, Math.max(0, moved.y), false)
    }
    const up = (e: PointerEvent) => {
      if (!fingers.delete(e.pointerId)) return
      if (mode === 'pinch') {
        if (fingers.size) return // falta levantar el otro dedo
        if (v.s < 1.08) v.s = 1
        paint(true)
        setZoomed(v.s > 1)
        return
      }
      if (fingers.size) return
      const speed = 1 / Math.max(1, e.timeStamp - first.t)
      if (mode === 'side') {
        const step = moved.x < 0 ? 1 : -1
        const far = Math.abs(moved.x) > window.innerWidth * 0.25 || Math.abs(moved.x * speed) > 0.45
        if (far && photos[index + step] && e.type === 'pointerup') {
          slide(-step * window.innerWidth, 0, true)
          setTimeout(() => go(step), 240)
        } else slide(0, 0, true)
      } else if (mode === 'down') {
        if (e.type === 'pointerup' && (moved.y > 120 || (moved.y > 40 && moved.y * speed > 0.6))) close()
        else slide(0, 0, true)
      } else if (!mode && e.type === 'pointerup') {
        const twice = e.timeStamp - lastTap.t < 320 && Math.hypot(e.clientX - lastTap.x, e.clientY - lastTap.y) < 40
        lastTap = { t: twice ? 0 : e.timeStamp, x: e.clientX, y: e.clientY }
        if (twice) zoomTo.current(v.s > 1 ? 1 : closeUp(), e.clientX, e.clientY)
      }
    }
    const resize = () => { v.s = 1; measure(); paint(); setZoomed(false) }

    root.addEventListener('pointerdown', down)
    root.addEventListener('pointermove', move)
    root.addEventListener('pointerup', up)
    root.addEventListener('pointercancel', up)
    window.addEventListener('resize', resize)
    return () => {
      img.style.transform = img.style.transition = ''
      root.removeEventListener('pointerdown', down)
      root.removeEventListener('pointermove', move)
      root.removeEventListener('pointerup', up)
      root.removeEventListener('pointercancel', up)
      window.removeEventListener('resize', resize)
    }
  }, [index, photos, go, close])

  /** Cuánto acercar de un toque: una captura ancha llena el alto de la pantalla. */
  const closeUp = () => {
    const img = photoRef.current
    return img ? clamp((window.innerHeight * 0.86) / Math.max(1, img.offsetHeight), 2, 3) : 2
  }

  return createPortal(
    <div ref={rootRef} className={`${styles.viewer} ${zoomed ? styles.zoomed : ''}`} role="dialog" aria-modal="true" aria-label={photos[index].alt} data-lenis-prevent>
      <div ref={shadeRef} className={styles.shade} />
      <div ref={stripRef} className={styles.strip}>
        {[index - 1, index, index + 1].map((i) => photos[i] && (
          <div key={photos[i].src} className={styles.slide} style={{ transform: `translateX(${(i - index) * 100}%)` }}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img ref={i === index ? photoRef : undefined} src={photos[i].src} alt={photos[i].alt} draggable={false} />
          </div>
        ))}
      </div>
      <BackButton onClick={close} style={{ position: 'absolute', top: 16, left: 16 }} />
      <span className={styles.count}>{index + 1} / {photos.length}</span>
      <div ref={footRef} className={styles.foot}>
        <p>{photos[index].text}</p>
        <button type="button" className={styles.zoom} aria-label={zoomed ? 'Alejar' : 'Acercar'} onClick={() => zoomTo.current(zoomed ? 1 : closeUp())}>
          <svg width="18" height="18" viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" aria-hidden>
            <circle cx="7.5" cy="7.5" r="5.5" /><path d="M12 12l4 4M5 7.5h5" />{!zoomed && <path d="M7.5 5v5" />}
          </svg>
        </button>
      </div>
    </div>,
    document.body,
  )
}
