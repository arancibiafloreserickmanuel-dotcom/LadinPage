'use client'

import { useLayoutEffect, useRef } from 'react'

// Barra deslizante "líquida" (adaptada del slider de Jhey), en azul mar oscuro.
// Un <input type="range"> invisible recibe el gesto; la perilla de vidrio, el relleno y
// la gota se dibujan con CSS a partir de --slider-complete (0-100) y --slider-liquid.
// Documentado en ANIMACIONES.md → «Controles líquidos».
interface Props {
  value: number
  min: number
  max: number
  step?: number
  onChange: (n: number) => void
  ariaLabel: string
}

const css = `
@layer ls-base, ls-anim;

@layer ls-base {
  .ls-root .slider {
    --height: 50;
    --width: 300;
    --border: 0px;
    --checked: #0b2a4a;
    --track: #d6d8e3;
    --transition: 0.12s;
    --ease: ease-out;
    position: relative;
    display: flex;
    align-items: center;
    width: 100%;
    height: 50px;
    border-radius: 12px;
    container-type: inline-size;
    color: #fff;
  }
  .ls-root .slider[data-active='true'] {
    --transition: 0.6s;
    --ease: linear(0 0%, 0.6091 3.69%, 1.0259 7.24%, 1.1733 9.05%, 1.283 10.92%, 1.3562 12.87%, 1.3948 14.95%, 1.4014 16.03%, 1.3999 17.16%, 1.3731 19.64%, 1.3202 22.27%, 1.1394 29.39%, 1.0582 33.17%, 0.9943 37.45%, 0.9734 39.64%, 0.9593 41.92%, 0.9505 45.08%, 0.9517 48.7%, 0.9924 63.02%, 1.0046 71.2%, 1.0061 78.24%, 1 100%);
  }
  .ls-root .slider:has(:focus-visible) { outline: 2px solid var(--checked); outline-offset: 4px; }
  .ls-root .slider__track { flex: 1; height: 50px; position: relative; container-type: inline-size; }

  .ls-root .knockout {
    height: calc(var(--height) * 1px);
    width: calc(var(--width) * 1px);
    border-radius: 100px;
    filter: url(#ls-remove-black);
    position: absolute;
    inset: 0;
    will-change: filter, scale;
    transform: translate3d(0, 0, 0);
    pointer-events: none;
  }
  .ls-root .slider__fill {
    height: 30%;
    border-radius: 12px;
    position: absolute;
    left: 0;
    width: 100%;
    top: 50%;
    translate: 0 -50%;
    clip-path: inset(0 0 0 0 round 12px);
    pointer-events: none;
    background: var(--track);
  }
  .ls-root .slider__fill::after {
    content: '';
    width: 120%;
    height: 100%;
    position: absolute;
    left: 0;
    top: 0;
    background: var(--checked);
    clip-path: inset(0 0 0 0 round 12px);
    transform: translateX(-100%);
  }
  .ls-root .indicator--masked {
    background: #0000;
    z-index: 12;
    height: 100%;
    width: 100%;
    position: absolute;
    top: 50%;
    left: 50%;
    translate: -50% -50%;
    container-type: inline-size;
    border-radius: 100px;
  }
  .ls-root .indicator--masked .mask {
    position: absolute;
    height: 100%;
    width: 62px;
    top: 50%;
    left: 0;
    background: #000;
    border-radius: 100px;
  }

  .ls-root .indicator__liquid {
    position: absolute;
    top: 50%;
    left: 0;
    width: 62px;
    height: 100%;
    container-type: inline-size;
    background: #fff;
    border-radius: 100px;
    box-shadow: inset 1px -1px 2px #ffffff80, inset 0 -1px 2px #ffffff80, inset -1px -1px 2px #ffffff80, inset 1px 1px 2px #4d4d4d80, inset -8px 4px 10px -6px #4d4d4d40, inset -1px 1px 6px #4d4d4d40, -1px -1px 8px #99999926, 1px 1px 2px #4d4d4d26, 2px 2px 6px #4d4d4d26, inset -2px -1px 2px #ffffff40, 3px 6px 16px -6px #4d4d4d80;
  }
  .ls-root .indicator__liquid .shadow {
    opacity: 0;
    position: absolute;
    inset: 0;
    border-radius: 100px;
    box-shadow: 1px -1px 2px hsl(0 0% 100% / 0.5) inset, 0px -1px 2px hsl(0 0% 100% / 0.5) inset, -1px -1px 2px hsl(0 0% 100% / 0.5) inset, 1px 1px 2px hsl(0 0% 30% / 0.5) inset, -8px 4px 10px -6px hsl(0 0% 30% / 0.25) inset, -1px 1px 6px hsl(0 0% 30% / 0.25) inset, -1px -1px 8px hsl(0 0% 60% / 0.15), 1px 1px 2px hsl(0 0% 30% / 0.15), 2px 2px 6px hsl(0 0% 30% / 0.15), -2px -1px 2px hsl(0 0% 100% / 0.25) inset, 3px 6px 16px -6px hsl(0 0% 30% / 0.5);
    z-index: 20;
  }
  .ls-root .indicator__liquid .cover { position: absolute; inset: 0; background: #fff; border-radius: 100px; }
  .ls-root .wrapper { position: absolute; inset: 0; border-radius: 100px; }
  .ls-root .liquids {
    position: absolute;
    inset: 0;
    transform: translate3d(0, 0, 0);
    border-radius: 100px;
    overflow: hidden;
    filter: url(#ls-goo) blur(0px);
  }
  .ls-root .liquids .liquid__shadow { position: absolute; inset: 0; border-radius: 100px; }
  .ls-root .liquids .liquid__track {
    height: calc(var(--height) * 1px);
    width: calc(var(--width) * 1px);
    background: var(--checked);
    border-radius: 100px;
    position: absolute;
    top: 50%;
  }
  .ls-root .liquids--track { --checked: var(--track); }
  .ls-root .liquids--fill { z-index: 20; }

  .ls-root input[type='range'] {
    position: absolute;
    left: 50%;
    translate: -50% 0;
    width: 100%;
    height: 50px;
    margin: 0;
    opacity: 0;
    z-index: 99999;
    outline: none;
    cursor: grab;
  }
  .ls-root input[type='range']:active { cursor: grabbing; }
}

@layer ls-anim {
  .ls-root .indicator__liquid { translate: calc((var(--slider-complete) / 100) * (100cqi - 100%)) -50%; transition-property: scale, translate; transition-duration: var(--transition), 0.12s; transition-timing-function: var(--ease), ease-out; }
  .ls-root .indicator--masked .mask { translate: calc((var(--slider-complete) / 100) * (100cqi - 100%)) -50%; transition-property: scale, translate; transition-duration: var(--transition), 0.12s; transition-timing-function: var(--ease), ease-out; }
  .ls-root .slider__fill::after { translate: calc(var(--slider-complete) * 1cqi) 0%; transition: translate 0.12s ease-out; }
  .ls-root .wrapper { clip-path: inset(0 0 0 0 round 100px); filter: blur(6px); transition: filter var(--transition) var(--ease); }
  .ls-root .indicator__liquid :is(.cover, .shadow) { transition: opacity var(--transition) var(--ease); }
  .ls-root .liquid__track {
    left: 0;
    translate: calc(-100% + (var(--slider-liquid) / 100) * 100cqi) -50%;
    transition-property: height, width, filter, left, translate;
    transition-duration: var(--transition), var(--transition), var(--transition), var(--transition), 0.12s;
    transition-timing-function: var(--ease), var(--ease), var(--ease), var(--ease), ease-out;
  }
  .ls-root .liquids--track .liquid__track { translate: 8cqi -50%; background: var(--track); }
  .ls-root .liquids .liquid__shadow {
    box-shadow: inset 0px 0px 3px 4px var(--checked), inset calc(((var(--slider-liquid) / 100) * 2px) + (2px - (var(--slider-liquid) / 100) * 4px)) 0px calc(2px + (var(--slider-liquid) / 100) * 1px) calc(1px + ((var(--slider-liquid) / 100) * 1px)) var(--checked);
  }
  .ls-root .liquids--track .liquid__shadow { box-shadow: inset 0px 0px 3px 4px var(--track), inset calc(((var(--slider-liquid) / 100) * 2px) + (2px - (var(--slider-liquid) / 100) * 4px)) 0px calc(2px + (var(--slider-liquid) / 100) * 1px) calc(1px + ((var(--slider-liquid) / 100) * 1px)) var(--track); }
  .ls-root .liquids--fill .liquid__shadow { opacity: calc(var(--slider-liquid) / 50); }

  /* Al arrastrar: la perilla se ensancha y se convierte en gota de líquido */
  .ls-root .slider[data-active='true'] .indicator--masked .mask,
  .ls-root .slider[data-active='true'] .indicator__liquid {
    scale: calc(1.4 + (var(--delta, 0) * 0.05)) calc(1.4 - (var(--delta, 0) * 0.05));
  }
  .ls-root .slider[data-active='true'] .wrapper { filter: blur(0px); }
  .ls-root .slider[data-active='true'] .indicator__liquid .shadow { opacity: 1; }
  .ls-root .slider[data-active='true'] .indicator__liquid .cover { opacity: 0; }
  .ls-root .slider[data-active='true'] .indicator__liquid .liquid__track {
    left: 0;
    height: calc(var(--height) * 0.25px);
    min-height: calc(var(--height) * 0.25px);
  }
}
`

// Mapeo de la gota: 0→0, 10 %→50, 80 %→50, 100 %→100 (igual que el polyfill original)
const liquidOf = (p: number) => (p <= 10 ? (p / 10) * 50 : p <= 80 ? 50 : 50 + ((p - 80) / 20) * 50)

export default function LiquidSlider({ value, min, max, step = 1, onChange, ariaLabel }: Props) {
  const slider = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    const el = slider.current
    if (!el) return
    const p = ((value - min) / (max - min)) * 100
    el.style.setProperty('--slider-complete', String(p))
    el.style.setProperty('--slider-liquid', String(liquidOf(p)))
  }, [value, min, max])

  // --width = ancho real en px (el relleno y la gota lo usan para dimensionarse)
  useLayoutEffect(() => {
    const el = slider.current
    if (!el) return
    const set = () => el.style.setProperty('--width', String(el.getBoundingClientRect().width))
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  const end = () => {
    const el = slider.current
    if (!el) return
    el.style.setProperty('--delta', '0')
    el.dataset.active = 'false'
    window.removeEventListener('pointermove', move)
    window.removeEventListener('pointerup', end)
    window.removeEventListener('pointercancel', end)
  }
  const move = (e: PointerEvent) => slider.current?.style.setProperty('--delta', String(Math.min(Math.abs(e.movementX), 5)))
  const down = () => {
    const el = slider.current
    if (!el) return
    el.dataset.active = 'true'
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', end)
    window.addEventListener('pointercancel', end)
  }

  return (
    <div className="ls-root">
      <style>{css}</style>
      <div ref={slider} className="slider" data-active="false">
        <div className="knockout">
          <div className="slider__fill" />
          <div className="indicator--masked"><div className="mask" /></div>
        </div>
        <div className="slider__track">
          <input
            type="range" min={min} max={max} step={step} value={value} aria-label={ariaLabel}
            onChange={(e) => onChange(Number(e.target.value))}
            onPointerDown={down}
          />
          <div className="indicator__liquid">
            <div className="shadow" />
            <div className="wrapper">
              <div className="liquids liquids--track"><div className="liquid__shadow" /><div className="liquid__track" /></div>
              <div className="liquids liquids--fill"><div className="liquid__shadow" /><div className="liquid__track" /></div>
            </div>
            <div className="cover" />
          </div>
        </div>
      </div>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
        <defs>
          <filter id="ls-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="b" />
            <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -10" result="m" />
            <feComposite in="m" operator="atop" />
          </filter>
          <filter id="ls-remove-black" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -255 -255 -255 0 1" result="black-pixels" />
            <feMorphology in="black-pixels" operator="dilate" radius="0.5" result="smoothed" />
            <feComposite in="SourceGraphic" in2="smoothed" operator="out" />
          </filter>
        </defs>
      </svg>
    </div>
  )
}
