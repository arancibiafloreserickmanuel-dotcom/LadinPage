'use client'

import { useEffect, useLayoutEffect, useRef } from 'react'
import { gsap } from 'gsap'

// Botón de alternancia "líquido" (adaptado del toggle de Jhey): la perilla se estira como
// gota al presionarla, se puede arrastrar o tocar, y el color pasa de gris a azul mar oscuro.
// Controlado: `pressed` manda; `onChange` avisa cuando el usuario lo cambia.
interface Props {
  pressed: boolean
  onChange: (pressed: boolean) => void
  label: string
  /** Medidas en px (por defecto 132×56, borde 5). Para filas compactas: width 76, height 34, border 3 */
  width?: number
  height?: number
  border?: number
}

const NAVY_HUE = 209 // azul mar oscuro #0b2a4a

const css = `
@layer lt-toggle, lt-transitions;

@layer lt-transitions {
  .lt-root { --transition: 0.2s; --ease: ease-out; }
  .lt-root [data-pressed=true] .liquid__track { min-height: calc(var(--height) * 0.5px); }
  .lt-root[data-bounce='true']:has(:is(button:active, [data-pressed="true"])) {
    --transition: 0.6s;
    --ease: linear(0 0%, 0.6091 3.69%, 1.0259 7.24%, 1.1733 9.05%, 1.283 10.92%, 1.3562 12.87%, 1.3948 14.95%, 1.4014 16.03%, 1.3999 17.16%, 1.3731 19.64%, 1.3202 22.27%, 1.1394 29.39%, 1.0582 33.17%, 0.9943 37.45%, 0.9734 39.64%, 0.9593 41.92%, 0.9505 45.08%, 0.9517 48.7%, 0.9924 63.02%, 1.0046 71.2%, 1.0061 78.24%, 1 100%);
  }
  .lt-root .indicator--masked .mask {
    translate: calc((var(--complete) / 100) * (100cqi - 60cqi - (0 * var(--border)))) -50%;
    transition-property: height, width, margin, scale;
    transition-duration: var(--transition);
    transition-timing-function: var(--ease);
    will-change: height, width, margin;
  }
  .lt-root .wrapper {
    clip-path: inset(0 0 0 0 round 100px);
    filter: blur(6px);
    opacity: 0; /* en reposo no se ve: el borde queda nítido (la perilla blanca lo tapa) */
    transition: filter var(--transition) var(--ease), opacity 0.12s linear 0.12s;
  }
  .lt-root [aria-pressed='true']:not([data-active='true']) .liquid__track { left: calc(var(--border) * 6); }
  .lt-root .liquid__track {
    left: 0;
    transition-property: height, width, filter, left;
    transition-duration: var(--transition);
    transition-timing-function: var(--ease);
    translate: calc((var(--complete) / 100) * (100cqi - 100% - (6 * var(--border)))) -50%;
  }
  .lt-root[data-mapped=false] .liquid__track {
    transition-property: height, width, filter, left, background;
    transition-duration: var(--transition), var(--transition), var(--transition), var(--transition), calc(var(--transition) * 0.5);
    transition-timing-function: var(--ease), var(--ease), var(--ease), var(--ease), ease-out;
  }
  .lt-root .indicator__liquid {
    translate: calc((var(--complete) / 100) * (100cqi - 100% - (2 * var(--border)))) -50%;
    transition-property: scale;
    transition-duration: var(--transition);
    transition-timing-function: var(--ease);
  }
  .lt-root .indicator__liquid :is(.cover, .shadow) { transition: opacity var(--transition) var(--ease); }
  .lt-root [data-active='true'] .indicator--masked .mask,
  .lt-root .liquid-toggle:active .indicator--masked .mask {
    height: calc((100% - (2 * var(--border))) * (1.65 - (var(--delta, 0) * 0.025)));
    width: calc((60% - (2 * var(--border))) * (1.65 + (var(--delta, 0) * 0.025)));
    margin-left: calc((60% - (2 * var(--border))) * ((.65 + (var(--delta, 0) * 0.025)) * -0.5));
  }
  .lt-root [data-active='true'] .indicator__liquid,
  .lt-root .liquid-toggle:active .indicator__liquid {
    scale: calc(1.65 + (var(--delta, 0) * 0.025)) calc(1.65 - (var(--delta, 0) * 0.025));
  }
  .lt-root [data-active='true'] .wrapper,
  .lt-root .liquid-toggle:active .wrapper { filter: blur(0px); opacity: 1; transition-delay: 0s; }
  .lt-root [data-active='true'] .indicator__liquid .shadow,
  .lt-root .liquid-toggle:active .indicator__liquid .shadow { opacity: 1; }
  .lt-root [data-active='true'] .indicator__liquid .cover,
  .lt-root .liquid-toggle:active .indicator__liquid .cover { opacity: 0; }
  .lt-root [data-active='true'] .indicator__liquid .liquid__track,
  .lt-root .liquid-toggle:active .indicator__liquid .liquid__track {
    left: calc(var(--border) * 3);
    height: calc((var(--height) * 1px) - (6 * var(--border)));
  }
}

@layer lt-toggle {
  .lt-root[data-mapped=false] .liquid-toggle {
    --progress: round(down, var(--complete), 85);
    --checked: hsl(
      var(--hue, ${NAVY_HUE}),
      calc((12 + (var(--progress) / 85 * 62)) * 1%),
      calc((68 - (var(--progress) / 85 * 52)) * 1%)
    );
  }
  .lt-root[data-mapped=false] .indicator,
  .lt-root[data-mapped=false] .indicator--masked { transition: background calc(var(--transition) * 0.5) ease-out; }
  .lt-root[data-mapped=false] .liquid__shadow { transition: box-shadow calc(var(--transition) * 0.5) ease-out; }

  .lt-root .liquid-toggle {
    --border: 5px;
    --width: 132;
    --height: 56;
    height: calc(var(--height) * 1px);
    width: calc(var(--width) * 1px);
    border-radius: 100px;
    border: 0;
    padding: 0;
    cursor: pointer;
    position: relative;
    overflow: visible;
    container-type: inline-size;
    background: #0000;
    transition: outline var(--transition) var(--ease);
    outline-offset: 2px;
    touch-action: none;
    flex-shrink: 0;
  }
  .lt-root .liquid-toggle * { pointer-events: none; }
  .lt-root .liquid-toggle:focus-visible { outline: 4px solid color-mix(in oklch, var(--checked), #0000); }
  .lt-root .liquid-toggle:active { outline: none; }
  .lt-root .liquid-toggle[data-active='true']:focus-visible { outline: 4px solid #0000; }

  .lt-root .indicator {
    border-radius: 100px;
    pointer-events: none;
    height: 100%;
    width: 100%;
    background: var(--checked);
    position: absolute;
    top: 50%;
    scale: 1;
    left: 50%;
    translate: -50% -50%;
  }
  .lt-root .knockout {
    height: calc(var(--height) * 1px);
    width: calc(var(--width) * 1px);
    border-radius: 100px;
    filter: url(#lt-remove-black);
    position: absolute;
    inset: 0;
    will-change: filter, scale;
    transform: translate3d(0, 0, 0);
  }
  .lt-root .indicator--masked {
    background: var(--checked);
    z-index: 12;
    height: 100%;
    width: 100%;
    translate: -50% -50%;
    container-type: inline-size;
  }
  .lt-root .indicator--masked .mask {
    position: absolute;
    height: calc(100% - (2 * var(--border)));
    width: calc(60% - (2 * var(--border)));
    top: 50%;
    background: #000;
    left: var(--border);
    border-radius: 100px;
  }
  .lt-root .wrapper { position: absolute; inset: 0; border-radius: 100px; }
  .lt-root .liquids {
    position: absolute;
    inset: 0;
    transform: translate3d(0, 0, 0);
    border-radius: 100px;
    overflow: hidden;
    filter: url(#lt-goo);
  }
  .lt-root .liquids .liquid__shadow {
    position: absolute;
    inset: 0;
    box-shadow: inset 0px 0px 3px 4px var(--checked),
      inset calc(((var(--complete) / 100) * 8px) + -4px) 0px 3px 4px var(--checked);
    border-radius: 100px;
  }
  .lt-root .liquids .liquid__track {
    height: calc((var(--height) * 1px) - (0 * var(--border)));
    width: calc((var(--width) * 1px) - (0 * var(--border)));
    background: var(--checked);
    border-radius: 100px;
    position: absolute;
    top: 50%;
  }
  .lt-root .indicator__liquid {
    position: absolute;
    height: calc(100% - (2 * var(--border)));
    width: calc(60% - (2 * var(--border)));
    container-type: inline-size;
    top: 50%;
    background: #0000;
    left: var(--border);
    border-radius: 100px;
  }
  .lt-root .indicator__liquid .shadow {
    opacity: 0;
    position: absolute;
    inset: 0;
    border-radius: 100px;
    box-shadow: 1px -1px 2px hsl(0 0% 100% / 0.5) inset,
      0px -1px 2px hsl(0 0% 100% / 0.5) inset,
      -1px -1px 2px hsl(0 0% 100% / 0.5) inset,
      1px 1px 2px hsl(0 0% 30% / 0.5) inset,
      -8px 4px 10px -6px hsl(0 0% 30% / 0.25) inset,
      -1px 1px 6px hsl(0 0% 30% / 0.25) inset,
      -1px -1px 8px hsl(0 0% 60% / 0.15), 1px 1px 2px hsl(0 0% 30% / 0.15),
      2px 2px 6px hsl(0 0% 30% / 0.15),
      -2px -1px 2px hsl(0 0% 100% / 0.25) inset,
      3px 6px 16px -6px hsl(0 0% 30% / 0.5);
    z-index: 20;
  }
  .lt-root .indicator__liquid .cover {
    position: absolute; inset: 0; border-radius: 100px;
    background: radial-gradient(120% 120% at 30% 20%, #fff 0%, #fff 45%, #eef0f6 100%);
    inset: -0.5px; box-shadow: 0 1px 2px rgba(0, 0, 0, 0.35), 0 0 0 1px rgba(255, 255, 255, 0.95) inset, 0 -2px 3px rgba(11, 42, 74, 0.12) inset;
  }
}
`

export default function LiquidToggle({ pressed, onChange, label, width, height, border }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)
  const btnRef = useRef<HTMLButtonElement>(null)
  const cb = useRef(onChange)
  cb.current = onChange
  const pressedRef = useRef(pressed)

  // Estado inicial y cambios externos (p. ej. clic en las etiquetas)
  useLayoutEffect(() => {
    const t = btnRef.current
    if (!t) return
    if (pressedRef.current === pressed && t.style.getPropertyValue('--complete')) return
    gsap.killTweensOf(t)
    if (!t.style.getPropertyValue('--complete')) gsap.set(t, { '--complete': pressed ? 100 : 0 })
    else gsap.to(t, { '--complete': pressed ? 100 : 0, duration: 0.3, ease: 'power2.out' })
    pressedRef.current = pressed
  }, [pressed])

  useEffect(() => {
    const toggle = btnRef.current
    if (!toggle) return
    let drag: { kill: () => void }[] = []
    let dead = false
    const isPressed = () => toggle.getAttribute('aria-pressed') === 'true'
    const finish = (next: boolean) => {
      toggle.dataset.active = 'false'
      toggle.dataset.pressed = 'false'
      toggle.setAttribute('aria-pressed', String(next))
      pressedRef.current = next
      cb.current(next)
    }

    const toggleState = () => {
      toggle.dataset.pressed = 'true'
      toggle.dataset.active = 'true'
      const was = isPressed()
      gsap.timeline({ onComplete: () => { gsap.delayedCall(0.05, () => finish(!was)) } })
        .to(toggle, { '--complete': was ? 0 : 100, duration: 0.12, delay: 0.18 })
    }

    import('gsap/Draggable').then(({ Draggable }) => {
      if (dead) return
      gsap.registerPlugin(Draggable)
      const proxy = document.createElement('div')
      drag = Draggable.create(proxy, {
        allowContextMenu: true,
        handle: toggle,
        onDragStart: function (this: any) {
          const b = toggle.getBoundingClientRect()
          this.dragBounds = isPressed() ? b.left - this.pointerX : b.left + b.width - this.pointerX
          toggle.dataset.active = 'true'
        },
        onDrag: function (this: any) {
          const dragged = this.x - this.startX
          const complete = gsap.utils.clamp(0, 100,
            isPressed() ? gsap.utils.mapRange(this.dragBounds, 0, 0, 100, dragged) : gsap.utils.mapRange(0, this.dragBounds, 0, 100, dragged))
          this.complete = complete
          gsap.set(toggle, { '--complete': complete, '--delta': Math.min(Math.abs(this.deltaX), 12) })
        },
        onDragEnd: function (this: any) {
          const done = this.complete >= 50
          gsap.fromTo(toggle, { '--complete': this.complete }, {
            '--complete': done ? 100 : 0, duration: 0.15,
            onComplete: () => { gsap.delayedCall(0.05, () => finish(done)) },
          })
        },
        onPress: function (this: any) {
          this.__pressTime = Date.now()
          toggle.dataset.active = 'true'
          toggle.dataset.pressed = 'true'
        },
        onRelease: function (this: any) {
          gsap.set(toggle, { '--delta': 0 })
          if (Date.now() - this.__pressTime <= 150) { toggleState(); return }
          if (!this.isDragging) { toggle.dataset.active = 'false'; toggle.dataset.pressed = 'false' }
        },
      }) as unknown as { kill: () => void }[]
    })

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter') toggleState()
      if (e.key === ' ') e.preventDefault()
    }
    const onKeyUp = (e: KeyboardEvent) => { if (e.key === ' ') toggleState() }
    toggle.addEventListener('keydown', onKeyDown)
    toggle.addEventListener('keyup', onKeyUp)
    return () => {
      dead = true
      drag.forEach((d) => d.kill())
      toggle.removeEventListener('keydown', onKeyDown)
      toggle.removeEventListener('keyup', onKeyUp)
    }
  }, [])

  return (
    <div ref={rootRef} className="lt-root" data-bounce="true" data-mapped="false" style={{ display: 'inline-block', position: 'relative' }}>
      <style>{css}</style>
      <button
        ref={btnRef} type="button" aria-label={label} aria-pressed={pressed} className="liquid-toggle"
        style={{
          ...(width ? { ['--width' as string]: width } : null),
          ...(height ? { ['--height' as string]: height } : null),
          ...(border ? { ['--border' as string]: `${border}px` } : null),
        }}
      >
        <div className="knockout">
          <div className="indicator indicator--masked"><div className="mask" /></div>
        </div>
        <div className="indicator__liquid">
          <div className="shadow" />
          <div className="wrapper">
            <div className="liquids">
              <div className="liquid__shadow" />
              <div className="liquid__track" />
            </div>
          </div>
          <div className="cover" />
        </div>
      </button>
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden focusable="false">
        <defs>
          <filter id="lt-goo">
            <feGaussianBlur in="SourceGraphic" stdDeviation="2" result="b" />
            <feColorMatrix in="b" type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 16 -10" result="m" />
            <feComposite in="m" operator="atop" />
          </filter>
          <filter id="lt-remove-black" colorInterpolationFilters="sRGB">
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  -255 -255 -255 0 1" result="black-pixels" />
            <feMorphology in="black-pixels" operator="dilate" radius="0.5" result="smoothed" />
            <feComposite in="SourceGraphic" in2="smoothed" operator="out" />
          </filter>
        </defs>
      </svg>
    </div>
  )
}

/** Alternancia de dos opciones con etiquetas a los lados: «Pago único  (botón)  Suscripción». */
export function LiquidChoice({ options, value, onChange, ariaLabel, style }: {
  options: [{ value: string; label: string }, { value: string; label: string }]
  value: string
  onChange: (v: string) => void
  ariaLabel: string
  style?: React.CSSProperties
}) {
  const label = (o: { value: string; label: string }) => (
    <button
      type="button" onClick={() => onChange(o.value)}
      style={{ border: 'none', background: 'transparent', cursor: 'pointer', padding: 0, fontSize: '0.95rem', fontWeight: 500, color: value === o.value ? '#000000' : '#6b6f7b', transition: 'color 200ms ease' }}
    >
      {o.label}
    </button>
  )
  return (
    <div role="group" aria-label={ariaLabel} style={{ display: 'inline-flex', alignItems: 'center', gap: '18px', ...style }}>
      {label(options[0])}
      <LiquidToggle pressed={value === options[1].value} onChange={(p) => onChange(p ? options[1].value : options[0].value)} label={ariaLabel} />
      {label(options[1])}
    </div>
  )
}
