'use client'

import { useCallback, useEffect, useRef, useState } from 'react'

// Selector «Blossom»: un núcleo que florece en 18 pétalos (6 internos + 12 externos),
// un aro que toma el tono elegido y un arco a la derecha para la luminosidad.
// Se abre/cierra al tocar el núcleo. Documentado en ANIMACIONES.md.

const OUTER = [
  { h: 47, s: 97, l: 65 }, { h: 37, s: 98, l: 65 }, { h: 27, s: 95, l: 64 }, { h: 14, s: 90, l: 64 },
  { h: 0, s: 85, l: 64 }, { h: 327, s: 75, l: 62 }, { h: 285, s: 51, l: 59 }, { h: 257, s: 65, l: 64 },
  { h: 225, s: 71, l: 65 }, { h: 202, s: 68, l: 65 }, { h: 151, s: 43, l: 63 }, { h: 96, s: 49, l: 67 },
]
const INNER = [
  { h: 50, s: 95, l: 85 }, { h: 26, s: 89, l: 89 }, { h: 345, s: 77, l: 88 },
  { h: 283, s: 47, l: 84 }, { h: 209, s: 70, l: 87 }, { h: 116, s: 42, l: 87 },
]
const BLOOM = 'linear(0, 0.060 3%, 0.200 7%, 0.420 13%, 0.680 20%, 0.900 28%, 1.020 35%, 1.060 45%, 1.025 53%, 0.997 62%, 1.0 68%)'
const STAGGER = 20

type HSL = { h: number; s: number; l: number }

export function hslToHex({ h, s, l }: HSL) {
  const S = s / 100, L = l / 100
  const k = (n: number) => (n + h / 30) % 12
  const a = S * Math.min(L, 1 - L)
  const f = (n: number) => L - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)))
  return '#' + [f(0), f(8), f(4)].map((v) => Math.round(v * 255).toString(16).padStart(2, '0')).join('')
}
export function hexToHsl(hex: string): HSL | null {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex.trim())
  if (!m) return null
  const n = parseInt(m[1], 16)
  const r = ((n >> 16) & 255) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min
  const l = (max + min) / 2
  let h = 0, s = 0
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1))
    if (max === r) h = ((g - b) / d) % 6
    else if (max === g) h = (b - r) / d + 2
    else h = (r - g) / d + 4
    h = (h * 60 + 360) % 360
  }
  return { h: Math.round(h), s: Math.round(s * 100), l: Math.round(l * 100) }
}

const W = 330, H = 300, CX = 150, CY = 150
const RING_R = 132
const ARC_R = 154
const ARC_FROM = -38, ARC_TO = 38 // grados respecto al eje derecho; arriba = claro
const L_MIN = 5, L_MAX = 95

const pt = (r: number, deg: number) => [CX + r * Math.cos((deg * Math.PI) / 180), CY + r * Math.sin((deg * Math.PI) / 180)]
const arcPath = (r: number, a0: number, a1: number) => {
  const [x0, y0] = pt(r, a0), [x1, y1] = pt(r, a1)
  return `M ${x0.toFixed(2)} ${y0.toFixed(2)} A ${r} ${r} 0 0 1 ${x1.toFixed(2)} ${y1.toFixed(2)}`
}

export default function BlossomPicker({
  value, onChange, initialExpanded = true, coreSize = 52, petalSize = 54,
}: {
  value: string
  onChange: (hex: string) => void
  initialExpanded?: boolean
  coreSize?: number
  petalSize?: number
}) {
  const [hsl, setHsl] = useState<HSL>(() => hexToHsl(value) ?? { h: 27, s: 95, l: 84 })
  const [open, setOpen] = useState(initialExpanded)
  const drag = useRef(false)
  const svgRef = useRef<SVGSVGElement>(null)
  const lastHex = useRef(value)

  // si el valor externo cambia (p. ej. al elegir uno guardado), nos alineamos
  useEffect(() => {
    if (value.toLowerCase() === lastHex.current.toLowerCase()) return
    const n = hexToHsl(value)
    if (n) { setHsl(n); lastHex.current = value }
  }, [value])

  const commit = useCallback((n: HSL) => {
    setHsl(n)
    const hex = hslToHex(n)
    lastHex.current = hex
    onChange(hex)
  }, [onChange])

  const hex = hslToHex(hsl)
  const lT = (hsl.l - L_MIN) / (L_MAX - L_MIN) // 0 oscuro .. 1 claro
  const thumbDeg = ARC_FROM + (1 - lT) * (ARC_TO - ARC_FROM)
  const [tx, ty] = pt(ARC_R, thumbDeg)

  const fromPointer = (e: React.PointerEvent) => {
    const r = svgRef.current!.getBoundingClientRect()
    const x = ((e.clientX - r.left) / r.width) * W - CX
    const y = ((e.clientY - r.top) / r.height) * H - CY
    let deg = (Math.atan2(y, x) * 180) / Math.PI
    deg = Math.max(ARC_FROM, Math.min(ARC_TO, deg))
    const t = 1 - (deg - ARC_FROM) / (ARC_TO - ARC_FROM)
    commit({ ...hsl, l: Math.round(L_MIN + t * (L_MAX - L_MIN)) })
  }

  const petals = [
    ...INNER.map((c, i) => ({ c, r: 44, deg: -90 + i * 60 + 30, i })),
    ...OUTER.map((c, i) => ({ c, r: 82, deg: -90 + i * 30, i: i + 6 })),
  ]

  const segs = 15
  const steps = Array.from({ length: segs }, (_, i) => {
    const a0 = ARC_FROM + ((ARC_TO - ARC_FROM) * i) / segs
    const a1 = ARC_FROM + ((ARC_TO - ARC_FROM) * (i + 1)) / segs + 0.4
    const t = 1 - (i + 0.5) / segs
    return { d: arcPath(ARC_R, a0, a1), color: hslToHex({ h: hsl.h, s: hsl.s, l: L_MIN + t * (L_MAX - L_MIN) }) }
  })

  const ringColor = hslToHex({ h: hsl.h, s: Math.min(hsl.s, 60), l: 90 })

  return (
    <div className="bp-root" style={{ width: W, height: H, maxWidth: '100%' }} data-open={open}>
      <style>{CSS}</style>

      <svg ref={svgRef} className="bp-svg" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
        <circle className="bp-ring" cx={CX} cy={CY} r={RING_R} fill="#f7f7f8" stroke={ringColor} strokeWidth={14} />
        <g className="bp-arc" aria-label="Luminosidad" role="slider" aria-valuemin={L_MIN} aria-valuemax={L_MAX} aria-valuenow={hsl.l} tabIndex={open ? 0 : -1}
          onKeyDown={(e) => {
            if (e.key === 'ArrowUp' || e.key === 'ArrowRight') { e.preventDefault(); commit({ ...hsl, l: Math.min(L_MAX, hsl.l + 3) }) }
            if (e.key === 'ArrowDown' || e.key === 'ArrowLeft') { e.preventDefault(); commit({ ...hsl, l: Math.max(L_MIN, hsl.l - 3) }) }
          }}
          onPointerDown={(e) => { drag.current = true; (e.currentTarget as Element).setPointerCapture(e.pointerId); fromPointer(e) }}
          onPointerMove={(e) => { if (drag.current) fromPointer(e) }}
          onPointerUp={() => { drag.current = false }}
          style={{ cursor: 'pointer', touchAction: 'none' }}>
          <path d={arcPath(ARC_R, ARC_FROM - 4, ARC_TO + 4)} stroke="transparent" strokeWidth={34} fill="none" />
          {steps.map((s, i) => <path key={i} d={s.d} stroke={s.color} strokeWidth={12} fill="none" strokeLinecap={i === 0 || i === segs - 1 ? 'round' : 'butt'} />)}
          <circle cx={tx} cy={ty} r={9} fill="#fff" stroke="rgba(0,0,0,.18)" strokeWidth={1} style={{ filter: 'drop-shadow(0 1px 3px rgba(0,0,0,.3))' }} />
        </g>
      </svg>

      {petals.map(({ c, r, deg, i }) => {
        const [px, py] = pt(r, deg)
        const sel = hslToHex(c) === hex
        return (
          <button
            key={i} type="button" className="bp-petal" aria-label={`Color ${hslToHex(c)}`} tabIndex={open ? 0 : -1} data-sel={sel}
            onClick={() => commit({ h: c.h, s: c.s, l: c.l })}
            style={{
              width: petalSize, height: petalSize, marginLeft: -petalSize / 2, marginTop: -petalSize / 2, background: `hsl(${c.h} ${c.s}% ${c.l}%)`,
              transform: open ? `translate(${px - CX}px, ${py - CY}px) scale(1)` : 'translate(0,0) scale(0.2)',
              opacity: open ? 1 : 0,
              transitionDelay: `${open ? i * STAGGER : (17 - i) * 8}ms`,
              zIndex: i < 6 ? 2 : 1,
            }}
          />
        )
      })}

      <button type="button" className="bp-core" aria-label={open ? 'Cerrar selector de color' : 'Abrir selector de color'} aria-expanded={open}
        onClick={() => setOpen((o) => !o)}
        style={{ width: coreSize, height: coreSize, background: hex }} />
    </div>
  )
}

const CSS = `
.bp-root{position:relative;user-select:none}
.bp-svg{position:absolute;inset:0;overflow:visible}
.bp-ring,.bp-arc{transition:opacity 300ms ease,transform 500ms cubic-bezier(.22,1,.36,1);transform-origin:150px 150px}
.bp-root[data-open="false"] .bp-ring{opacity:0;transform:scale(.55)}
.bp-root[data-open="false"] .bp-arc{opacity:0;pointer-events:none}
.bp-petal,.bp-core{position:absolute;left:150px;top:150px;margin:0;padding:0;border:0;border-radius:50%;cursor:pointer}
.bp-petal{transition:transform 650ms ${BLOOM},opacity 250ms ease;box-shadow:inset 0 0 0 1px rgba(255,255,255,.25)}
.bp-petal:hover{filter:brightness(1.06)}
.bp-petal[data-sel="true"]{box-shadow:inset 0 0 0 2px #fff,0 0 0 2px rgba(0,0,0,.25)}
.bp-core{z-index:3;translate:-50% -50%;margin:0;box-shadow:0 0 0 3px #fff,0 2px 10px rgba(0,0,0,.18);transition:background 120ms linear,scale 250ms cubic-bezier(.22,1,.36,1)}
.bp-core:hover{scale:1.06}
.bp-core:active{scale:.96}
.bp-petal:focus-visible,.bp-core:focus-visible{outline:2px solid #0b2a4a;outline-offset:3px}
@media (prefers-reduced-motion:reduce){.bp-petal,.bp-ring,.bp-arc{transition-duration:1ms!important;transition-delay:0ms!important}}
`
