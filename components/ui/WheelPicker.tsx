'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Rueda de nombres con foto (adaptado de Wheel Carousel): a la derecha los nombres giran
// sobre un arco (arrastre con inercia, rueda del ratón, flechas, clic), a la izquierda la
// foto del nombre activo cambia con desenfoque. Nada queda elegido hasta pulsar «Elegir».
// Documentado en ANIMACIONES.md.

export interface WheelItem { id: string; label: string; image?: string }

const CFG = { scrollSpeed: 0.007, dragSpeed: 0.016, radius: 330, spacing: 14, vis: 7, apex: 18, text: 'rgba(0,0,0,0.32)', sel: '#000', crossfade: 450 }
const shortest = (diff: number, c: number) => { let n = ((diff % c) + c) % c; if (n > c / 2) n -= c; return n }

export default function WheelPicker({ items, chosen, onChoose, height = 420 }: {
  items: WheelItem[]
  chosen: string
  onChoose: (id: string) => void
  height?: number
}) {
  const total = items.length
  const rootRef = useRef<HTMLDivElement>(null)
  const els = useRef<(HTMLDivElement | null)[]>([])
  const st = useRef({ rot: 0, vel: 0, dragging: false, raf: 0 as number | null, last: 0, dragY: 0, dragRot: 0, prevRot: 0, target: null as number | null, samples: [] as number[], moved: 0, total })
  st.current.total = total
  const startIdx = Math.max(0, items.findIndex((i) => i.id === chosen))
  const [sel, setSel] = useState(startIdx)
  const [layers, setLayers] = useState<{ key: number; idx: number; leaving?: boolean }[]>([{ key: 0, idx: startIdx }])
  const keyN = useRef(1)
  const itemsRef = useRef(items)
  itemsRef.current = items

  const apply = useCallback((cur: number) => {
    const { total: n } = st.current
    for (let i = 0; i < n; i++) {
      const el = els.current[i]
      if (!el) continue
      const dist = shortest(i - cur, n), ad = Math.abs(dist)
      if (ad > CFG.vis + 1.2) { if (el.style.display !== 'none') el.style.display = 'none'; continue }
      if (el.style.display !== 'block') el.style.display = 'block'
      const deg = dist * CFG.spacing, rad = (deg * Math.PI) / 180
      const tx = -CFG.radius * (1 - Math.cos(rad)), ty = CFG.radius * Math.sin(rad)
      const op = Math.cos(Math.min(ad / CFG.vis, 1) * Math.PI / 2), sc = 1 - Math.min(ad * 0.038, 0.42)
      el.style.transform = `translate3d(${tx.toFixed(2)}px,${ty.toFixed(2)}px,0) translateY(-50%) rotate(${deg.toFixed(2)}deg) scale(${sc.toFixed(4)})`
      el.style.opacity = Math.max(0, op).toFixed(3)
      el.style.color = ad < 0.5 ? CFG.sel : CFG.text
    }
  }, [])

  const step = useCallback((ts: number) => {
    const s = st.current
    if (!s.last) s.last = ts
    const dt = Math.min(Math.max(ts - s.last, 0.5), 32); s.last = ts
    const dts = dt / 1000
    let keep = false
    if (s.dragging) keep = true
    else if (s.target !== null) {
      const diff = shortest(s.target - s.rot, s.total)
      if (Math.abs(diff) > 0.0003) { const sd = 1 - Math.exp(-15 * dts); s.rot += diff * sd; s.vel = diff * sd * 0.5; keep = true }
      else { s.rot = ((s.target % s.total) + s.total) % s.total; s.target = null; s.vel = 0 }
    } else if (Math.abs(s.vel) > 0.0003) {
      s.rot += s.vel * (dt / 16.667); s.vel *= Math.pow(0.955, dt / 16.667); keep = true
    } else {
      s.vel = 0
      const nearest = Math.round(s.rot), d = nearest - s.rot
      if (Math.abs(d) > 0.0003) { s.rot += d * (1 - Math.exp(-18 * dts)); keep = true } else s.rot = nearest
    }
    apply(s.rot)
    const r = ((Math.round(s.rot) % s.total) + s.total) % s.total
    setSel((p) => (p === r ? p : r))
    if (keep) s.raf = requestAnimationFrame(step)
    else { s.raf = null; s.last = 0; apply(s.rot) }
  }, [apply])

  const schedule = useCallback(() => {
    const s = st.current
    if (s.raf === null || s.raf === 0) { s.last = 0; s.raf = requestAnimationFrame(step) }
  }, [step])

  const scrollTo = useCallback((i: number) => { st.current.target = i; st.current.vel = 0; schedule() }, [schedule])

  // fotos: la nueva entra con desenfoque, la anterior se va
  const lastSel = useRef(startIdx)
  useEffect(() => {
    if (sel === lastSel.current) return
    lastSel.current = sel
    const k = keyN.current++
    setLayers((ls) => [...ls.map((l) => ({ ...l, leaving: true })), { key: k, idx: sel }])
    const t = window.setTimeout(() => setLayers((ls) => ls.filter((l) => !l.leaving)), CFG.crossfade + 60)
    return () => window.clearTimeout(t)
  }, [sel])

  useEffect(() => {
    const s = st.current
    s.rot = startIdx
    apply(s.rot)
    const node = rootRef.current
    if (!node) return
    const onWheel = (e: WheelEvent) => {
      e.preventDefault(); s.target = null
      s.rot += e.deltaY * CFG.scrollSpeed; s.vel = e.deltaY * CFG.scrollSpeed * 0.26; schedule()
    }
    node.addEventListener('wheel', onWheel, { passive: false })
    return () => { node.removeEventListener('wheel', onWheel); if (s.raf) cancelAnimationFrame(s.raf); s.raf = null }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const onDown = (e: React.PointerEvent) => {
    const s = st.current
    s.dragging = true; s.moved = 0; s.target = null; s.vel = 0; s.dragY = e.clientY; s.dragRot = s.rot; s.prevRot = s.rot; s.samples = []
    try { e.currentTarget.setPointerCapture(e.pointerId) } catch {}
    schedule()
  }
  const onMove = (e: React.PointerEvent) => {
    const s = st.current
    if (!s.dragging) return
    const delta = e.clientY - s.dragY
    s.moved = Math.max(s.moved, Math.abs(delta))
    const nr = s.dragRot - delta * CFG.dragSpeed, rd = nr - s.prevRot
    s.samples.push(rd); if (s.samples.length > 4) s.samples.shift()
    let sum = 0, w = 0
    s.samples.forEach((v, k) => { sum += v * (k + 1); w += k + 1 })
    s.vel = w > 0 ? (sum / w) * 1.15 : rd; s.prevRot = nr; s.rot = nr
    schedule()
  }
  const onUp = (e: React.PointerEvent) => {
    const s = st.current
    if (!s.dragging) return
    s.dragging = false
    try { e.currentTarget.releasePointerCapture(e.pointerId) } catch {}
    schedule()
  }
  const onKey = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') { e.preventDefault(); scrollTo(sel + 1) }
    else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') { e.preventDefault(); scrollTo(sel - 1) }
  }

  const cur = items[sel]
  const isChosen = chosen === cur?.id

  return (
    <div className="wp-box" style={{ height }}>
      <style>{CSS}</style>
      <div ref={rootRef} className="wp-root" data-lenis-prevent tabIndex={0} role="listbox" aria-label="Rueda de opciones: arrastra, usa la rueda del ratón o las flechas"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp} onKeyDown={onKey}>
        <div className="wp-photo">
          <div className="wp-card">
            {layers.map((l) => {
              const it = items[l.idx]
              return it?.image
                // eslint-disable-next-line @next/next/no-img-element
                ? <img key={l.key} className={`wp-layer ${l.leaving ? 'leave' : l.key > 0 ? 'enter' : ''}`} src={it.image} alt={l.leaving ? '' : it.label} draggable={false} />
                : <div key={l.key} className={`wp-layer wp-none ${l.leaving ? 'leave' : l.key > 0 ? 'enter' : ''}`}>{it?.label}</div>
            })}
          </div>
        </div>
        <div className="wp-wheel">
          <div className="wp-marker" aria-hidden="true">
            <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="m9 18 6-6-6-6" /></svg>
          </div>
          {items.map((it, i) => (
            <div key={it.id} ref={(el) => { els.current[i] = el }} className="wp-item" role="option" aria-selected={i === sel}
              onClick={() => { if (st.current.moved > 5) return; scrollTo(i) }}>{it.label}</div>
          ))}
        </div>
      </div>
      <button type="button" className="wp-pick" data-done={isChosen} aria-pressed={isChosen} onClick={() => cur && onChoose(cur.id)}>
        {isChosen ? 'Elegido ✓' : `Elegir «${cur?.label ?? ''}»`}
      </button>
    </div>
  )
}

const CSS = `
.wp-box{position:relative;width:100%;display:flex;flex-direction:column;align-items:center;gap:14px}
.wp-root{position:relative;display:flex;align-items:stretch;justify-content:center;gap:56px;width:min(100%,820px);flex:1;min-height:0;width:100%;user-select:none;touch-action:none;outline:none;cursor:grab}
.wp-root:active{cursor:grabbing}
.wp-root:focus-visible{box-shadow:0 0 0 2px rgba(0,0,0,.25);border-radius:14px}
.wp-photo{flex:0 0 34%;height:100%;display:flex;align-items:center;justify-content:center;padding:4px 0;contain:layout paint}
.wp-card{position:relative;width:100%;max-height:100%;aspect-ratio:3/4;overflow:hidden;border-radius:20px;background:#fff;border:1px solid #e3e3ee;box-shadow:0 14px 34px -14px rgba(0,0,0,.25);transform:translate3d(0,0,0)}
.wp-layer{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;pointer-events:none}
.wp-none{display:flex;align-items:flex-end;padding:18px;background:linear-gradient(160deg,#17171b,#050506);color:#fff;font-size:1.3rem;font-weight:500;letter-spacing:-.02em}
.wp-layer.enter{animation:wpEnter .45s cubic-bezier(.16,1,.3,1)}
.wp-layer.leave{opacity:0;transform:scale(.95);filter:blur(12px);transition:all .45s cubic-bezier(.16,1,.3,1)}
.wp-wheel{position:relative;height:100%;flex:0 1 340px;width:340px;max-width:56%;overflow:hidden;contain:layout paint;
  -webkit-mask-image:linear-gradient(to bottom,transparent 0%,black 30%,black 70%,transparent 100%),linear-gradient(to right,transparent 0%,black 30%,black 70%,transparent 100%);
  mask-image:linear-gradient(to bottom,transparent 0%,black 30%,black 70%,transparent 100%),linear-gradient(to right,transparent 0%,black 30%,black 70%,transparent 100%);
  -webkit-mask-composite:source-in;mask-composite:intersect}
.wp-marker{position:absolute;top:50%;left:calc(18% - 18px);width:18px;height:18px;margin-left:-18px;transform:translate3d(0,-50%,0);color:#000;pointer-events:none}
.wp-item{position:absolute;top:50%;left:18%;transform-origin:left center;white-space:nowrap;cursor:pointer;will-change:transform;backface-visibility:hidden;font-size:26px;font-weight:600;letter-spacing:-.028em;line-height:1.15em;color:rgba(0,0,0,.32);display:none}
@keyframes wpEnter{0%{opacity:0;transform:scale(1.06) translateY(6px);filter:blur(12px) contrast(1.1)}60%{filter:blur(2px) contrast(1.03)}100%{opacity:1;transform:none;filter:none}}
.wp-pick{flex:none;height:46px;padding:0 28px;border-radius:999px;border:1px solid rgba(255,255,255,.2);cursor:pointer;color:#fff;font:inherit;font-size:.92rem;font-weight:500;background:linear-gradient(180deg,#26262c,#000);
  box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 10px 22px -10px rgba(0,0,0,.6);transition:scale 220ms cubic-bezier(.22,1,.36,1),background 200ms ease,color 200ms ease;max-width:100%}
.wp-pick:hover{scale:1.04}
.wp-pick:active{scale:.95}
.wp-pick[data-done="true"]{background:#fff;color:#000;border-color:#000}
.wp-pick:focus-visible{outline:2px solid #0b2a4a;outline-offset:3px}
@media (max-width:700px){.wp-root{gap:20px}.wp-item{font-size:20px}.wp-wheel{max-width:60%}}
@media (prefers-reduced-motion:reduce){.wp-layer.enter{animation:none}.wp-layer.leave{transition:none}}
`
