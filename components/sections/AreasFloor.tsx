'use client'

// Portada de las áreas: las portadas puestas en el piso bajo el título. Al bajar, cada fila
// se va entera hacia su lado; las tarjetas ordenadas vuelven luego desde esos mismos lados.
import { useEffect, useRef } from 'react'
import { categories } from '@/content/categories'
import { categoriesCopy } from '@/content/copy'
import styles from './AreasFloor.module.css'

const covers = categories.map((c) => c.portada).filter((p): p is string => Boolean(p))
const LINES = [0, 1, 2, 3].map((line) => Array.from({ length: 8 }, (_, i) => covers[(line * 3 + i) % covers.length]))

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const mix = (a: number[], b: number[], t: number) => `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * t)).join(',')})`

export default function AreasFloor() {
  const stage = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const el = stage.current
    if (!el) return
    const lines = [...el.querySelectorAll<HTMLElement>('[data-line]')]
    const sticky = el.firstElementChild as HTMLElement
    const title = el.querySelector<HTMLElement>('h2')!
    const floor = sticky.firstElementChild as HTMLElement
    let frame = 0
    let last = -1

    const draw = () => {
      frame = requestAnimationFrame(draw)
      const box = el.getBoundingClientRect()
      const p = clamp(-box.top / Math.max(1, box.height - sticky.offsetHeight))
      if (p === last) return
      last = p
      const leave = clamp((p - 0.3) / 0.55) ** 2
      lines.forEach((line, i) => {
        const way = i % 2 ? 1 : -1
        // primero se deslizan y después se van enteras; las de adelante salen antes
        const out = clamp(leave * (1 + i * 0.12))
        line.style.transform = `translateX(${way * (p * 14 + out * 320)}vw)`
      })
      // en perspectiva las filas del fondo tardan en salir: al final no puede asomar ninguna
      const gone = clamp((p - 0.82) / 0.1)
      floor.style.opacity = String(1 - gone)
      floor.style.visibility = gone === 1 ? 'hidden' : 'visible'
      // del negro del piso al fondo claro donde quedan ordenadas
      const light = clamp((p - 0.6) / 0.35)
      sticky.style.backgroundColor = mix([17, 17, 17], [240, 241, 250], light)
      title.style.color = mix([255, 255, 255], [0, 0, 0], light)
    }
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      last = -1
      if (entry.isIntersecting) frame = requestAnimationFrame(draw)
    })
    seen.observe(el)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
    }
  }, [])

  return (
    <div ref={stage} className={styles.stage}>
      <div className={styles.sticky} style={{ backgroundColor: '#111111' }}>
        <div className={styles.floor} aria-hidden>
          <div className={styles.wrap}>
            {LINES.map((line, i) => (
              <div key={i} data-line className={styles.line}>
                {line.map((src, j) => (
                  <div key={j} className={styles.tile} style={{ backgroundImage: `url('${src}')` }} />
                ))}
              </div>
            ))}
          </div>
        </div>
        <h2 className={`font-display ${styles.title}`} style={{ color: '#ffffff' }}>
          {categoriesCopy.sectionTitle}
        </h2>
      </div>
    </div>
  )
}
