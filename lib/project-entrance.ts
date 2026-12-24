// Entrada a un proyecto o a un área: el cuadro se despega como una tarjeta hasta tapar la pantalla,
// el zoom sigue avanzando mientras aparece el 3D, se abre la página y el cuadro se desvanece hacia la cámara. El lienzo vive en <body>
// para que siga visible mientras Next cambia de página.
import type { DepthView } from './depth-view'

const GROW = 1.25 // s que tarda cada esquina en llegar
// cada esquina sale a su tiempo (arriba izq., arriba der., abajo der., abajo izq.)
const LAG = [0.14, 0, 0.22, 0.34]
const FULL = GROW + Math.max(...LAG)
const HOLD = 3.2 // s hasta que se abre la página
const LEAVE = 0.7
const MAX_PIXELS = 1.8e6

const clamp = (v: number) => Math.min(1, Math.max(0, v))
const smooth = (v: number) => { const t = clamp(v); return t * t * t * (t * (t * 6 - 15) + 10) }
const mix = (a: number, b: number, t: number) => a + (b - a) * t

export function enterProject({ canvas, view, from, start, go, side = -1, open = 0.66, zoom = 1, focus = [0, 0], speed = 1 }: {
  canvas: HTMLCanvasElement
  view: DepthView
  /** Dónde está el cuadro en pantalla */
  from: () => DOMRect
  start: { x: number; y: number }
  go: () => void
  /** De qué lado está la imagen: -1 izquierda, 1 derecha. La transición arranca desde ese lado */
  side?: -1 | 1
  /** Cuánto se abre el encuadre al despegar (1 = no se abre) y cuánto avanza después */
  open?: number
  zoom?: number
  /** El objeto que queda nítido (-0.5…0.5 de la portada) */
  focus?: number[]
  /** Acelera toda la transición sin cambiar su recorrido (2 = dura la mitad) */
  speed?: number
}) {
  const lag = side < 0 ? LAG : [LAG[1], LAG[0], LAG[3], LAG[2]]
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
    time += dt * speed
    if (touch) {
      goal.x = Math.sin(time * 1.6) * 0.7
      goal.y = Math.cos(time * 1.2) * 0.3
    }
    const follow = 1 - Math.exp(-dt * 6)
    eye.x += (goal.x - eye.x) * follow
    eye.y += (goal.y - eye.y) * follow

    if (time < 0.1) box = from()
    const grow = smooth(time / FULL)
    // el 3D empieza cuando el zoom ya va avanzado y sube despacio
    const deep = smooth((time - 0.7) / 2)
    // el zoom no se detiene al llenar la pantalla: cada vez va más rápido
    const push = Math.min(1.2, 0.13 * Math.max(0, time - 0.8) ** 1.5)

    if (!gone && time >= HOLD) {
      gone = true
      go()
    }
    // la página nueva ya está debajo (o tarda demasiado): se desvanece
    if (gone && out < 0 && (location.pathname !== path || time > HOLD + 8 * speed)) out = -dt * speed
    if (out >= 0 || (gone && location.pathname !== path)) out = Math.max(0, out) + Math.min(dt, 0.1) * speed
    const leave = out > 0 ? clamp((out - 0.15) / LEAVE) : 0

    const w = window.innerWidth
    const h = window.innerHeight
    const corners = [[box.left, box.top, 0, 0], [box.right, box.top, w, 0], [box.right, box.bottom, w, h], [box.left, box.bottom, 0, h]]
    view.draw({
      quad: corners.flatMap(([x0, y0, x1, y1], i) => {
        const t = smooth((time - lag[i]) / GROW)
        return [mix(x0, x1, t), mix(y0, y1, t)]
      }),
      radius: Math.min(56, w * 0.08) * Math.sin(Math.PI * clamp(time / FULL)) ** 0.6,
      x: eye.x,
      y: eye.y,
      depth: deep,
      // barrido extra mientras la tarjeta va en el aire
      blur: 1.2 * deep + 0.45 * Math.sin(Math.PI * clamp(time / FULL)),
      // primero el encuadre se abre (se ve más fondo) y desde ahí avanza sin parar
      near: mix(1, open, grow) * (1 + push * zoom) * (1 + 0.45 * leave * leave),
      far: mix(1, Math.min(1, open + 0.06), grow) * (1 + 1.7 * push * zoom) * (1 + 0.6 * leave),
      tilt: side * (0.05 * deep + 0.04 * push) * zoom,
      // el encuadre se va centrando en el objeto
      pan: [focus[0] * deep * 0.7, focus[1] * deep * 0.7],
      focus,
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
