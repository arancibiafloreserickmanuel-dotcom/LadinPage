'use client'

import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { AnimatePresence, motion } from 'framer-motion'

// Selector con carrusel «Fluid Dock» (adaptado de Great UI): de fondo se reproducen las
// fotos, abajo un dock negro gooey con miniaturas (la activa crece), el nombre del oficio
// bajo el dock y un botón «Elegir». Nada queda elegido hasta pulsar «Elegir».
// Documentado en ANIMACIONES.md.

export interface DockItem { id: string; image: string; title: string }

const SLIDE = {
  enter: (d: number) => ({ x: d > 0 ? '100%' : '-100%' }),
  center: { x: '0%', zIndex: 1 },
  exit: (d: number) => ({ x: d < 0 ? '100%' : '-100%', zIndex: 0 }),
}

const BASE = 40, ACTIVE = 58, GAP = 12, PAD = 8

export default function FluidDockPicker({ items, chosen, onChoose, autoplayMs = 3600, height = 380 }: {
  items: DockItem[]
  chosen: string
  onChoose: (id: string) => void
  autoplayMs?: number
  height?: number
}) {
  const filterId = `fd-goo-${useId().replace(/:/g, '')}`
  const [idx, setIdx] = useState(() => Math.max(0, items.findIndex((i) => i.id === chosen)))
  const [dir, setDir] = useState(1)
  const [auto, setAuto] = useState(!chosen)
  const thumbs = useRef<(HTMLButtonElement | null)[]>([])
  const n = items.length
  const item = items[idx]
  const isChosen = chosen === item.id

  const go = useCallback((to: number, stop = true) => {
    const next = (to + n) % n
    setDir(to > idx || (idx === n - 1 && next === 0) ? 1 : -1)
    setIdx(next)
    if (stop) setAuto(false)
  }, [idx, n])

  // reproducción automática de fondo hasta que el usuario interactúe o elija
  useEffect(() => {
    if (!auto || chosen) return
    const t = window.setInterval(() => { setDir(1); setIdx((i) => (i + 1) % n) }, autoplayMs)
    return () => window.clearInterval(t)
  }, [auto, chosen, n, autoplayMs])

  useEffect(() => {
    thumbs.current[idx]?.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' })
  }, [idx])

  const slot = BASE + GAP
  const blobLeft = PAD - 7 + idx * slot

  return (
    <div className="fd-root" style={{ height }}>
      <style>{CSS}</style>
      <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
        <filter id={filterId} colorInterpolationFilters="sRGB">
          <feGaussianBlur in="SourceGraphic" stdDeviation="4.5" result="b" />
          <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
        </filter>
      </svg>

      {/* fondo: las fotos pasan solas */}
      <div className="fd-bg">
        <AnimatePresence initial={false} custom={dir}>
          <motion.div
            key={item.id} custom={dir} variants={SLIDE} initial="enter" animate="center" exit="exit"
            transition={{ type: 'spring', stiffness: 180, damping: 24 }} className="fd-slide"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={item.image} alt={item.title} draggable={false} />
          </motion.div>
        </AnimatePresence>
        <div className="fd-shade" />
      </div>

      {isChosen && <div className="fd-chosen" aria-hidden="true">Elegido ✓</div>}

      <div className="fd-bottom">
        <div className="fd-dockrow">
          <button type="button" className="fd-arrow" aria-label="Anterior" onClick={() => go(idx - 1)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="15 18 9 12 15 6" /></svg>
          </button>

          <div className="fd-scroll" data-lenis-prevent>
            <div className="fd-inner" style={{ padding: `22px ${PAD}px` }}>
              <div className="fd-goo" style={{ filter: `url(#${filterId})` }} aria-hidden="true">
                <div className="fd-pill" />
                <motion.div className="fd-blob" initial={false} animate={{ left: blobLeft, width: 54, height: ACTIVE + 14 }} transition={{ type: 'spring', stiffness: 280, damping: 24 }} />
              </div>
              <div className="fd-thumbs" style={{ height: ACTIVE, gap: GAP }} role="listbox" aria-label="Áreas">
                {items.map((it, i) => (
                  <motion.button
                    key={it.id} ref={(el) => { thumbs.current[i] = el }} type="button" role="option" aria-selected={i === idx}
                    aria-label={it.title} onClick={() => go(i)} className="fd-thumb"
                    initial={false} animate={{ width: BASE, height: i === idx ? ACTIVE : BASE }} transition={{ type: 'spring', stiffness: 350, damping: 26 }}
                  >
                    <motion.img src={it.image} alt="" draggable={false} initial={false} animate={{ scale: i === idx ? 1.1 : 1 }} transition={{ type: 'spring', stiffness: 350, damping: 26 }} />
                  </motion.button>
                ))}
              </div>
            </div>
          </div>

          <button type="button" className="fd-arrow" aria-label="Siguiente" onClick={() => go(idx + 1)}>
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round"><polyline points="9 18 15 12 9 6" /></svg>
          </button>
        </div>

        <p className="fd-name" aria-live="polite">{item.title}</p>
        <button type="button" className="fd-pick" data-done={isChosen} onClick={() => { onChoose(item.id); setAuto(false) }} aria-pressed={isChosen}>
          {isChosen ? 'Elegido ✓' : 'Elegir'}
        </button>
      </div>
    </div>
  )
}

const CSS = `
.fd-root{position:relative;width:100%;overflow:hidden;border-radius:28px;background:#111;isolation:isolate;user-select:none}
.fd-bg,.fd-slide{position:absolute;inset:0}
.fd-slide img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;pointer-events:none}
.fd-shade{position:absolute;inset:0;z-index:2;pointer-events:none;background:linear-gradient(180deg,rgba(0,0,0,.05) 30%,rgba(0,0,0,.6) 100%)}
.fd-chosen{position:absolute;top:16px;right:16px;z-index:5;padding:8px 16px;border-radius:999px;background:#fff;color:#000;font-size:.82rem;font-weight:500}
.fd-bottom{position:absolute;left:0;right:0;bottom:0;z-index:5;display:flex;flex-direction:column;align-items:center;gap:6px;padding:0 12px 18px}
.fd-dockrow{display:flex;align-items:center;gap:10px;max-width:100%}
.fd-arrow{flex:none;width:42px;height:42px;display:grid;place-items:center;border-radius:15px;border:1px solid rgba(255,255,255,.15);background:#000;color:#fff;cursor:pointer;transition:scale 200ms ease,background 200ms ease}
.fd-arrow:hover{scale:1.06;background:#1a1a1a}
.fd-arrow:active{scale:.94}
.fd-scroll{position:relative;max-width:calc(100vw - 190px);overflow-x:auto;overflow-y:hidden;scrollbar-width:none}
.fd-scroll::-webkit-scrollbar{display:none}
.fd-inner{position:relative;display:flex;align-items:center;width:max-content}
.fd-goo{position:absolute;inset:0;pointer-events:none;filter:drop-shadow(0 12px 28px rgba(0,0,0,.35))}
.fd-pill{position:absolute;left:0;top:50%;width:100%;height:54px;translate:0 -50%;border-radius:22px;background:#000}
.fd-blob{position:absolute;top:50%;translate:0 -50%;border-radius:22px;background:#000}
.fd-thumbs{position:relative;z-index:2;display:flex;align-items:center}
.fd-thumb{flex:none;position:relative;overflow:hidden;border:0;padding:0;border-radius:14px;cursor:pointer;background:#222}
.fd-thumb img{width:100%;height:100%;object-fit:cover;border-radius:14px;display:block}
.fd-thumb:focus-visible{outline:2px solid #fff;outline-offset:2px}
.fd-name{margin:2px 0 0;color:#fff;font-size:1.05rem;font-weight:500;letter-spacing:-.02em;text-shadow:0 1px 10px rgba(0,0,0,.5)}
.fd-pick{height:44px;padding:0 30px;border-radius:999px;border:1px solid rgba(255,255,255,.25);cursor:pointer;color:#fff;font:inherit;font-size:.9rem;font-weight:500;
  background:linear-gradient(180deg,rgba(255,255,255,.28),rgba(255,255,255,.08));-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.5),0 8px 20px -8px rgba(0,0,0,.6);transition:scale 220ms cubic-bezier(.22,1,.36,1),background 200ms ease,color 200ms ease}
.fd-pick:hover{scale:1.05}
.fd-pick:active{scale:.95}
.fd-pick[data-done="true"]{background:#fff;color:#000}
.fd-pick:focus-visible{outline:2px solid #fff;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.fd-pick,.fd-arrow{transition-duration:1ms}}
`
