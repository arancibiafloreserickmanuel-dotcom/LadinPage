// Entrada a un área desde su tarjeta: el mismo enfoque y zoom que en Proyectos,
// arrancando desde el lado donde está la tarjeta.
import layers from '@/content/area-layers.json'
import { createDepthView, loadLayers } from './depth-view'
import { enterProject } from './project-entrance'

const folder = (id: string) => `/imagenes/${id}`
const meta = layers as Record<string, { focus: number[]; sharp: number }>

/** Descarga las capas antes del clic para que responda al momento. */
export function preloadArea(id: string) {
  if (meta[id]) loadLayers(folder(id)).catch(() => {})
}

/** `false` si no se puede hacer el efecto: quien llama navega sin él. */
export async function enterArea(id: string, card: HTMLElement, go: () => void) {
  const info = meta[id]
  if (!info) return false
  const images = await Promise.race([
    loadLayers(folder(id)).catch(() => null),
    new Promise<null>((done) => setTimeout(done, 2500, null)),
  ])
  if (!images || !card.isConnected) return false
  const canvas = document.createElement('canvas')
  // hace falta estar en la página para medirse antes del primer cuadro
  canvas.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;opacity:0;pointer-events:none;'
  document.body.appendChild(canvas)
  const view = createDepthView(canvas, images, { fit: [0, 0], sharp: info.sharp })
  if (!view) {
    canvas.remove()
    return false
  }
  const rect = card.getBoundingClientRect()
  enterProject({
    canvas, view, go,
    from: () => card.getBoundingClientRect(),
    start: { x: 0, y: 0 },
    side: rect.left + rect.width / 2 < window.innerWidth / 2 ? -1 : 1,
    open: 1, // la portada no tiene nada más allá de sus bordes: solo se acerca
    zoom: 0.55,
    focus: info.focus,
    speed: 2, // el mismo recorrido en la mitad de tiempo
  })
  return true
}
