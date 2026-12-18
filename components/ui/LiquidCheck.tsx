'use client'

import { useId, useState } from 'react'

// Casilla «líquida»: mezcla del toggle líquido y del efecto gooey.
// · En reposo: gota gooey (gris → azul mar oscuro `#0b2a4a`) con la palomita dibujándose.
// · Al marcar: una gota crece desde el centro y dos burbujas se desprenden y se funden de vuelta.
// · Al presionar: queda el cristal líquido del toggle (perilla de vidrio que se estira).
// Se usa en listas de selección múltiple (`CheckList`).

const NAVY = '#0b2a4a'
const BOUNCE = 'linear(0 0%, 0.6091 3.69%, 1.0259 7.24%, 1.1733 9.05%, 1.283 10.92%, 1.3562 12.87%, 1.3948 14.95%, 1.4014 16.03%, 1.3731 19.64%, 1.3202 22.27%, 1.1394 29.39%, 1.0582 33.17%, 0.9943 37.45%, 0.9734 39.64%, 0.9593 41.92%, 0.9505 45.08%, 0.9517 48.7%, 0.9924 63.02%, 1.0046 71.2%, 1.0061 78.24%, 1 100%)'

export default function LiquidCheck({ checked, onChange, label, hint, radio }: { checked: boolean; onChange: (v: boolean) => void; label: string; hint?: string; radio?: boolean }) {
  const gooId = `lk-goo-${useId().replace(/:/g, '')}`
  const [pulse, setPulse] = useState(0)

  return (
    <button
      type="button" role={radio ? 'radio' : 'checkbox'} aria-checked={checked} className="lk" data-on={checked}
      onClick={() => { setPulse((n) => n + 1); onChange(radio ? true : !checked) }}
    >
      <style>{CSS}</style>
      <span className="lk-box">
        <svg aria-hidden="true" width="0" height="0" style={{ position: 'absolute' }}>
          <filter id={gooId} x="-70%" y="-70%" width="240%" height="240%" colorInterpolationFilters="sRGB">
            <feGaussianBlur in="SourceGraphic" stdDeviation="3.2" result="b" />
            <feColorMatrix in="b" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" />
          </filter>
        </svg>
        <span className="lk-goo" style={{ filter: `url(#${gooId})` }}>
          <i className="lk-base" />
          <i className="lk-drop" />
          {pulse > 0 && <i key={'a' + pulse} className="lk-b lk-b1" />}
          {pulse > 0 && <i key={'b' + pulse} className="lk-b lk-b2" />}
          {pulse > 0 && <i key={'c' + pulse} className="lk-b lk-b3" />}
          {pulse > 0 && <i key={'d' + pulse} className="lk-b lk-b4" />}
        </span>
        <span className="lk-glass" />
        <svg className="lk-tick" viewBox="0 0 40 40" aria-hidden="true"><path d="M11.5 21.5 L17.5 27.5 L29 13" /></svg>
      </span>
      <span className="lk-text">
        <span className="lk-label">{label}</span>
        {hint && <span className="lk-hint">{hint}</span>}
      </span>
    </button>
  )
}

type Opt = string | { value: string; label: string }
const val = (o: Opt) => (typeof o === 'string' ? o : o.value)
const lab = (o: Opt) => (typeof o === 'string' ? o : o.label)

/** Lista de opciones excluyentes (selección única) con el mismo diseño líquido. */
export function RadioList({ options, value, onChange, min = 200 }: { options: Opt[]; value: string; onChange: (v: string) => void; min?: number }) {
  return (
    <div role="radiogroup" style={{ display: 'grid', gridTemplateColumns: `repeat(auto-fill, minmax(${min}px, 1fr))`, gap: 10 }}>
      {options.map((o) => (
        <LiquidCheck key={val(o)} radio label={lab(o)} checked={value === val(o)} onChange={() => onChange(val(o))} />
      ))}
    </div>
  )
}

/** Lista de casillas líquidas (selección múltiple). */
export function CheckList({ options, value, onChange }: { options: string[]; value: string[]; onChange: (v: string[]) => void }) {
  return (
    <div role="group" style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 10 }}>
      {options.map((o) => (
        <LiquidCheck key={o} label={o} checked={value.includes(o)} onChange={(on) => onChange(on ? [...value, o] : value.filter((x) => x !== o))} />
      ))}
    </div>
  )
}

const CSS = `
.lk{--c:#c3c6d2;--ease:ease-out;display:flex;align-items:center;gap:14px;width:100%;padding:9px 18px 9px 9px;text-align:left;cursor:pointer;font:inherit;color:#000;
  background:#fff;border:1px solid #e3e3ee;border-radius:999px;transition:border-color 250ms ease,box-shadow 250ms ease,background 250ms ease;-webkit-tap-highlight-color:transparent}
.lk[data-on="true"]{--c:${NAVY};border-color:${NAVY};box-shadow:0 8px 20px -12px rgba(11,42,74,.55)}
.lk:hover{border-color:#b8bccb}
.lk[data-on="true"]:hover{border-color:${NAVY}}
.lk:focus-visible{outline:3px solid rgba(11,42,74,.35);outline-offset:2px}
.lk-box{position:relative;flex:none;width:40px;height:40px}
.lk-goo{position:absolute;inset:0}
.lk-goo i{position:absolute;display:block;border-radius:50%;background:var(--c);transition:background 250ms ease}
.lk-base{inset:0;transition:scale .6s ${BOUNCE},background 250ms ease!important}
.lk-drop{inset:0;scale:0;transition:scale .5s cubic-bezier(.34,1.56,.64,1),background 250ms ease!important}
.lk[data-on="true"] .lk-drop{scale:1}
.lk-b{width:13px;height:13px;left:13.5px;top:13.5px;animation:lk-fly 760ms cubic-bezier(.3,1.4,.5,1) both}
.lk-b2{width:10px;height:10px;left:15px;top:15px;--x:15px;--y:-12px;animation-delay:60ms}
.lk-b1{--x:-19px;--y:-10px}
.lk-b3{width:9px;height:9px;left:15.5px;top:15.5px;--x:-12px;--y:17px;animation-delay:100ms}
.lk-b4{width:11px;height:11px;left:14.5px;top:14.5px;--x:19px;--y:13px;animation-delay:30ms}
@keyframes lk-fly{0%{transform:translate(0,0) scale(.5)}42%{transform:translate(var(--x),var(--y)) scale(1)}100%{transform:translate(0,0) scale(.1)}}
.lk-tick{position:absolute;inset:0;width:100%;height:100%;pointer-events:none}
.lk-tick path{fill:none;stroke:#fff;stroke-width:4;stroke-linecap:round;stroke-linejoin:round;stroke-dasharray:32;stroke-dashoffset:32;transition:stroke-dashoffset .25s ease-out}
.lk[data-on="true"] .lk-tick path{stroke-dashoffset:0;transition:stroke-dashoffset .4s ease-out .12s}
.lk-glass{position:absolute;inset:3px;border-radius:50%;opacity:0;scale:.6;pointer-events:none;background:rgba(255,255,255,.22);-webkit-backdrop-filter:blur(1.5px);backdrop-filter:blur(1.5px);
  box-shadow:1px -1px 2px hsl(0 0% 100% / .5) inset,0 -1px 2px hsl(0 0% 100% / .5) inset,-1px -1px 2px hsl(0 0% 100% / .5) inset,1px 1px 2px hsl(0 0% 30% / .5) inset,-8px 4px 10px -6px hsl(0 0% 30% / .25) inset,-1px 1px 6px hsl(0 0% 30% / .25) inset,-1px -1px 8px hsl(0 0% 60% / .15),1px 1px 2px hsl(0 0% 30% / .15),2px 2px 6px hsl(0 0% 30% / .15),-2px -1px 2px hsl(0 0% 100% / .25) inset,3px 6px 16px -6px hsl(0 0% 30% / .5);
  transition:opacity .2s ease-out,scale .6s ${BOUNCE}}
.lk:active .lk-glass{opacity:1;scale:1.55 1.3}
.lk{transition:border-color 250ms ease,box-shadow 250ms ease,background 250ms ease,scale 400ms ${BOUNCE}}
.lk:active{scale:.975 .94}
.lk[data-on="true"]{background:linear-gradient(180deg,#fff,#f2f5fb)}
.lk-box::after{content:"";position:absolute;inset:-5px;border-radius:50%;border:2px solid ${NAVY};opacity:0;scale:.6;pointer-events:none}
.lk[data-on="true"] .lk-box::after{animation:lk-ring .7s ease-out}
@keyframes lk-ring{0%{opacity:.5;scale:.7}100%{opacity:0;scale:1.5}}
.lk:active .lk-base{scale:.74}
.lk:active .lk-tick{opacity:.0}
.lk-tick{transition:opacity .15s ease}
.lk-text{display:flex;flex-direction:column;gap:2px;min-width:0}
.lk-label{font-size:.95rem;line-height:1.25;color:#000}
.lk-hint{font-size:.78rem;color:#6b6f7b}
@media (prefers-reduced-motion:reduce){.lk *,.lk{transition-duration:1ms!important;animation:none!important}}
`
