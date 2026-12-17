'use client'

import { useEffect, useId, useMemo, useRef, useState } from 'react'

// Importar con animación de "generar": al subir una imagen aparece como si se
// generara — primero manchas borrosas y de mucho contraste bajo una superficie
// líquida (feTurbulence + feDisplacementMap), luego la forma, y al final el detalle.
// Un contador con ritmo propio (arranca rápido, se frena, se atasca, remata lento)
// se ve abajo a la izquierda. Documentado en ANIMACIONES.md.

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))
const mix = (a: number, b: number, t: number) => a + (b - a) * t
const smooth = (a: number, b: number, v: number) => {
  const u = clamp((v - a) / (b - a), 0, 1)
  return u * u * (3 - 2 * u)
}
const PAPER = 0.9
const INK = '#17181a'

type Knot = [number, number]
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const makeKnots = (): Knot[] => [
  [0, 0],
  [rnd(0.1, 0.16), rnd(0.1, 0.16)],
  [rnd(0.32, 0.38), rnd(0.22, 0.3)],
  [rnd(0.44, 0.49), rnd(0.5, 0.6)],
  [rnd(0.56, 0.61), rnd(0.62, 0.68)],
  [rnd(0.68, 0.72), rnd(0.84, 0.88)],
  [1, 1],
]
const along = (ks: Knot[], t: number) => {
  for (let i = 1; i < ks.length; i++) {
    const [t0, v0] = ks[i - 1]
    const [t1, v1] = ks[i]
    if (t > t1) continue
    const u = clamp((t - t0) / (t1 - t0), 0, 1)
    return mix(v0, v1, mix(u, u * u * (3 - 2 * u), 0.5))
  }
  return 1
}

const reduced = () => typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches

/** Una imagen importada que se "genera" al aparecer. */
export function ImportedImage({
  file, onRemove, width = 150, height = 180, pace = 4, ripple = 50, corner = 18,
}: {
  file: File; onRemove: () => void; width?: number; height?: number; pace?: number; ripple?: number; corner?: number
}) {
  const id = `imp-${useId().replace(/:/g, '')}`
  const [url, setUrl] = useState('')
  const still = useMemo(reduced, [])
  const [t, setT] = useState(0)
  const [held, setHeld] = useState(false)
  const curve = useRef<Knot[]>(makeKnots())
  const busy = t < 1

  useEffect(() => {
    const u = URL.createObjectURL(file)
    setUrl(u)
    return () => URL.revokeObjectURL(u)
  }, [file])

  useEffect(() => {
    const total = still ? 400 : pace * 1000
    let raf = 0, t0 = 0, hold = 0
    const tick = (now: number) => {
      if (!t0) t0 = now
      const v = Math.min(1, (now - t0) / total)
      setT(v)
      if (v < 1) raf = requestAnimationFrame(tick)
      else { setHeld(true); hold = window.setTimeout(() => setHeld(false), 650) }
    }
    raf = requestAnimationFrame(tick)
    return () => { cancelAnimationFrame(raf); window.clearTimeout(hold) }
  }, [pace, still])

  const loading = busy || held
  const pct = held ? 100 : Math.min(99, Math.floor(along(curve.current, t) * 100))

  const haze = smooth(0, 0.3, t)
  const form = smooth(0.1, 0.82, t)
  const grain = smooth(0.7, 1, t)
  const sd = mix(20, 1.6, 1 - Math.pow(1 - form, 2.2))
  const k = mix(2.4, 1, form)
  const warp = (clamp(ripple, 0, 100) / 100) * 32 * Math.pow(1 - smooth(0.05, 0.9, t), 1.5)
  const f = 0.006 + 0.0018 * Math.sin(t * 4.4)
  const cut = (PAPER - PAPER * k).toFixed(3)

  const fill: React.CSSProperties = { position: 'absolute', inset: 0, width: '100%', height: '100%', objectFit: 'cover', userSelect: 'none' }

  return (
    <div className="imp-card" style={{ width, height, borderRadius: corner }} title={file.name}>
      {url && busy && !still && (
        <>
          <svg aria-hidden="true" style={{ position: 'absolute', width: 0, height: 0 }}>
            <filter id={id} x="-10%" y="-10%" width="120%" height="120%" colorInterpolationFilters="sRGB">
              <feTurbulence type="fractalNoise" baseFrequency={`${f.toFixed(4)} ${(f * 1.3).toFixed(4)}`} numOctaves={2} seed={7} result="n" />
              <feDisplacementMap in="SourceGraphic" in2="n" scale={warp.toFixed(2)} xChannelSelector="R" yChannelSelector="G" result="d" />
              <feGaussianBlur in="d" stdDeviation={sd.toFixed(2)} />
              <feComponentTransfer>
                <feFuncR type="linear" slope={k.toFixed(3)} intercept={cut} />
                <feFuncG type="linear" slope={k.toFixed(3)} intercept={cut} />
                <feFuncB type="linear" slope={k.toFixed(3)} intercept={cut} />
              </feComponentTransfer>
            </filter>
          </svg>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={url} alt="" draggable={false} style={{ ...fill, filter: `url(#${id})`, opacity: haze * mix(0.7, 1, form), scale: `${mix(1.04, 1, smooth(0, 0.9, t))}` }} />
        </>
      )}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      {url && <img
        src={url} alt={file.name} draggable={false}
        style={{ ...fill, ...(busy ? { opacity: still ? t : grain, filter: still ? undefined : `blur(${mix(1.6, 0, grain).toFixed(2)}px)` } : {}) }}
      />}
      <span className="imp-pct" data-on={loading} role="status" aria-live="off">{pct}%</span>
      <button type="button" className="imp-x" aria-label={`Quitar ${file.name}`} onClick={onRemove} disabled={loading}>×</button>
    </div>
  )
}

/** Zona de importar: tarjeta con botón «Importar» (clic o arrastrar) + imágenes generadas + otros archivos como chips. */
export default function ImportZone({
  files, onChange, accept, label = 'Importar', hint,
}: {
  files: File[]; onChange: (f: File[]) => void; accept?: string; label?: string; hint?: string
}) {
  const ref = useRef<HTMLInputElement>(null)
  const [over, setOver] = useState(false)
  const images = files.filter((f) => f.type.startsWith('image/'))
  const others = files.filter((f) => !f.type.startsWith('image/'))
  const add = (list: FileList | File[] | null) => { if (list && list.length) onChange([...files, ...Array.from(list)]) }

  return (
    <div className="imp-zone">
      <style>{CSS}</style>
      <input ref={ref} type="file" multiple accept={accept} hidden onChange={(e) => { add(e.target.files); e.target.value = '' }} />
      <div className="imp-row">
        <div
          className="imp-card imp-empty" data-over={over} style={{ width: 190, height: 180, borderRadius: 18 }}
          onDragOver={(e) => { e.preventDefault(); setOver(true) }}
          onDragLeave={() => setOver(false)}
          onDrop={(e) => { e.preventDefault(); setOver(false); add(e.dataTransfer.files) }}
        >
          <button type="button" className="imp-go" onClick={() => ref.current?.click()} aria-label={label}><span>{label}</span></button>
          <span className="imp-hint">{hint ?? 'o arrastra aquí'}</span>
        </div>
        {images.map((f) => (
          <ImportedImage key={f.name + f.size + f.lastModified} file={f} onRemove={() => onChange(files.filter((x) => x !== f))} />
        ))}
      </div>
      {others.length > 0 && (
        <ul className="imp-chips">
          {others.map((f, i) => (
            <li key={f.name + i}>
              {f.name}
              <button type="button" aria-label={`Quitar ${f.name}`} onClick={() => onChange(files.filter((x) => x !== f))}>×</button>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}

const CSS = `
.imp-row{display:flex;flex-wrap:wrap;gap:14px;align-items:flex-start}
.imp-card{position:relative;overflow:hidden;isolation:isolate;background:#fff;box-shadow:0 0 0 1px #e3e3ee}
.imp-empty{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:10px;transition:box-shadow 200ms ease}
.imp-empty[data-over="true"]{box-shadow:0 0 0 2px ${INK}}
.imp-go{display:flex;align-items:center;height:42px;padding:0 20px;border:0;border-radius:20px;background:color-mix(in srgb,${INK} 6%,#fff);font:inherit;font-size:14px;font-weight:500;color:${INK};letter-spacing:-0.01em;cursor:pointer;transition:scale 220ms cubic-bezier(0.22,1,0.36,1)}
.imp-go:hover{scale:.97}
.imp-go:active{scale:.96}
.imp-go:focus-visible{outline:none;box-shadow:0 0 0 2px #fff,0 0 0 4px rgba(23,24,26,.45)}
.imp-hint{font-size:12px;color:#8a8a99}
.imp-pct{position:absolute;left:10px;bottom:10px;z-index:2;display:grid;place-items:center;height:22px;padding:0 8px;border-radius:999px;background:color-mix(in srgb,#fff 80%,transparent);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);font-size:11px;font-weight:500;line-height:1;color:${INK};font-variant-numeric:tabular-nums;opacity:0;translate:0 4px;transition:opacity 220ms ease,translate 220ms ease;pointer-events:none}
.imp-pct[data-on="true"]{opacity:1;translate:0 0}
.imp-x{position:absolute;top:8px;right:8px;z-index:2;width:26px;height:26px;border:0;border-radius:50%;background:#fff;color:${INK};font-size:15px;line-height:1;cursor:pointer;opacity:0;transition:opacity 200ms ease}
.imp-card:hover .imp-x,.imp-x:focus-visible{opacity:1}
.imp-x:disabled{display:none}
.imp-chips{list-style:none;margin:14px 0 0;padding:0;display:flex;flex-wrap:wrap;gap:8px}
.imp-chips li{background:#fff;border:1px solid #e3e3ee;border-radius:87.5px;padding:6px 6px 6px 14px;font-size:.85rem;display:flex;align-items:center;gap:8px}
.imp-chips button{border:none;background:${INK};color:#fff;width:22px;height:22px;border-radius:50%;cursor:pointer;font-size:12px}
@media (prefers-reduced-motion:reduce){.imp-go,.imp-pct{transition-duration:160ms}}
`
