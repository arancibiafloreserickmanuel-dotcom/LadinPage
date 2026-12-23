// Entrada a un proyecto: el cuadro crece hasta llenar la pantalla con el logo en 3D,
// se abre la página y el cuadro se desvanece hacia la cámara. El lienzo vive en <body>
// para que siga visible mientras Next cambia de página.
import type { DepthView } from './depth-view'

const GROW = 1.05 // s que tarda en llenar la pantalla
const HOLD = 2.1 // s hasta que se abre la página
const LEAVE = 0.7
const MAX_PIXELS = 1.8e6

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => { const t = clamp(v); return t * t * t * (t * (t * 6 - 15) + 10) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function enterProject({ canvas, view, from, start, go }: {
  canvas: HTMLCanvasElement
  view: DepthView
  /** Dónde está el cuadro en pantalla */
  from: () => DOMRect
  start: { x: number; y: number; depth: number; blur: number }
  go: () => void
}) {
  const path = location.pathname
  const touch = matchMedia('(hover: none)').matches
  let box = from()
  const eye = { x: start.x, y: start.y }
  const goal = { ...eye }

  const size = () => {
    const w = window.innerWidth
    const h = window.innerHeight
    const k = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(MAX_PIXELS / (w * h)))
    canvas.width = Math.round(w * k)
    canvas.height = Math.round(h * k)
  }
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;z-index:40;opacity:1;'
  document.body.appendChild(canvas)
  size()

  const move = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return
    goal.x = (e.clientX / window.innerWidth) * 2 - 1
    goal.y = (e.clientY / window.innerHeight) * 2 - 1
  }
  window.addEventListener('pointermove', move)
  window.addEventListener('resize', size)

  let time = 0
  let last = 0
  let gone = false
  let out = -1

  const frame = (now: number) => {
    const dt = last ? (now - last) / 1000 : 0
    last = now
    time += dt
    if (touch) {
      goal.x = Math.sin(time * 1.6) * 0.7
      goal.y = Math.cos(time * 1.2) * 0.3
    }
    const follow = 1 - Math.exp(-dt * 6)
    eye.x += (goal.x - eye.x) * follow
    eye.y += (goal.y - eye.y) * follow

    if (time < GROW) box = from()
    const grow = smooth(time / GROW)
    const deep = smooth((time - 0.15) / 1.1)
    const push = 1 - (1 - clamp(time / (HOLD + 0.6))) ** 2

    if (!gone && time >= HOLD) {
      gone = true
      go()
    }
    // la página nueva ya está debajo (o tarda demasiado): se desvanece
    if (gone && out < 0 && (location.pathname !== path || time > HOLD + 8)) out = -dt
    if (out >= 0 || (gone && location.pathname !== path)) out = Math.max(0, out) + Math.min(dt, 0.1)
    const leave = out > 0 ? clamp((out - 0.15) / LEAVE) : 0

    view.draw({
      rect: {
        x: mix(box.left, 0, grow),
        y: mix(box.top, 0, grow),
        w: mix(box.width, window.innerWidth, grow),
        h: mix(box.height, window.innerHeight, grow),
      },
      x: eye.x,
      y: eye.y,
      depth: mix(start.depth, 1, deep),
      blur: mix(start.blur, 1, deep),
      near: 1 + 0.12 * push + 0.4 * leave * leave,
      far: 1 + 0.3 * push + 0.3 * leave,
      tilt: -0.07 * deep,
    })
    canvas.style.opacity = String(1 - leave)
    if (leave > 0) canvas.style.pointerEvents = 'none'

    if (leave < 1) return requestAnimationFrame(frame)
    window.removeEventListener('pointermove', move)
    window.removeEventListener('resize', size)
    view.dispose()
    canvas.remove()
  }
  requestAnimationFrame(frame)
}
