'use client'

// Sala de galería con un proyecto en grande en cada pared.
// Basada en la variación 09 ("Enfilade") de github.com/codrops/DepthScrollEffects (MIT © Codrops).
// Primer toque: la cámara se pone de frente a esa pared. Segundo toque: se entra al proyecto.
// Por ahora es una sola sala con dos proyectos; la idea de más salas está en VISION_FUTURA.md.
import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import type { Project } from '@/content/projects'
import { playSfx } from '@/lib/sfx'
import { createDepthView, loadLayers, type DepthView } from '@/lib/depth-view'
import { enterProject } from '@/lib/project-entrance'
import styles from './ProjectRoom.module.css'

type Side = -1 | 0 | 1

const LOOK = 13 // grados que gira la vista con el cursor
const LOOK_TOUCH = 33 // en celular hay que girar más para ver cada pared
const LOOK_FOCUSED = 4 // de frente a una pared, solo un leve movimiento
const WALK = 0.45 // desde cuánto más atrás se entra a la sala
const WALK_TIME = 1.8
const WALL_BLUR = 0.4 // cuánto se barre el fondo del cuadro antes de entrar

const mix = (a: number, b: number, t: number) => a + (b - a) * t
const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v))

interface Wall {
  side: -1 | 1
  link: HTMLAnchorElement
  picture: HTMLElement
  project: Project
  /** Dónde se para la cámara para verla de frente */
  x: number
  z: number
  layers?: HTMLImageElement[]
  view?: DepthView | null
  canvas?: HTMLCanvasElement
}

export default function ProjectRoom({ left, right }: { left?: Project; right?: Project }) {
  const ref = useRef<HTMLElement>(null)
  const leave = useRef<() => void>(() => {})
  const [side, setSide] = useState<Side>(0)
  const router = useRouter()

  useEffect(() => {
    const room = ref.current
    // sin animaciones, los cuadros son enlaces normales
    if (!room || matchMedia('(prefers-reduced-motion: reduce)').matches) return

    const goal = { x: 0, y: 0 }
    const eye = { x: 0, y: 0 }
    const narrow = matchMedia('(max-aspect-ratio: 1/1)')
    const noHover = matchMedia('(hover: none)')
    const back = room.querySelector<HTMLElement>('[data-back]')!
    const walls = [...room.querySelectorAll<HTMLAnchorElement>('a[data-look]')].map((link): Wall => {
      const s = Number(link.dataset.look) as -1 | 1
      return { side: s, link, picture: link.firstElementChild as HTMLElement, project: (s < 0 ? left : right)!, x: 0, z: 0 }
    })
    let target: Side = 0
    let turned = 0 // -1 pared izquierda … 1 pared derecha
    let entering = false
    let dead = false
    let touched = false
    let drag = { x: 0, moved: 0, on: false }
    let time = 0
    let last = 0
    let frame = 0
    let far = 0

    const measure = () => {
      const lens = parseFloat(getComputedStyle(room).perspective)
      far = lens * 2
      for (const wall of walls) {
        const w = wall.link.offsetWidth
        const z = new DOMMatrix(getComputedStyle(wall.link).transform).m43
        const scale = Math.min(1, (window.innerWidth * 0.86) / w)
        wall.x = wall.side * (back.offsetWidth / 2 - lens / scale)
        wall.z = z + (wall.side * w) / 2
      }
    }

    const load = async (wall: Wall) => {
      if (!wall.project.mural || wall.layers) return
      wall.layers = await loadLayers(wall.project.id).catch(() => undefined)
    }
    const prepare = (wall: Wall) => {
      if (wall.view !== undefined || !wall.layers || !wall.project.mural) return
      const canvas = document.createElement('canvas')
      const k = Math.min(window.devicePixelRatio || 1, 2, 1100 / wall.picture.offsetWidth)
      canvas.width = Math.round(wall.picture.offsetWidth * k)
      canvas.height = Math.round(wall.picture.offsetHeight * k)
      canvas.className = styles.live
      wall.view = createDepthView(canvas, wall.layers, wall.project.mural)
      if (!wall.view) return
      wall.canvas = canvas
      wall.picture.appendChild(canvas)
    }

    const focus = (to: Side) => {
      if (entering) return
      target = to
      setSide(to)
      if (to && noHover.matches) goal.x = 0 // sin cursor, el cuadro queda centrado
      const wall = walls.find((w) => w.side === to)
      if (wall) load(wall)
    }
    leave.current = () => focus(0)

    const pointer = () =>
      noHover.matches ? { x: Math.sin(time * 0.9) * 0.6, y: Math.cos(time * 0.7) * 0.3 } : eye

    const enter = async (wall: Wall) => {
      if (entering) return
      entering = true
      const go = () => router.push(wall.link.pathname)
      playSfx('project-open', { gap: 400 })
      goal.x = goal.y = 0
      await Promise.race([load(wall), new Promise((done) => setTimeout(done, 1500))])
      if (dead) return
      prepare(wall)
      if (!wall.view || !wall.canvas) return go()
      const { view, canvas } = wall
      const { x, y } = pointer()
      const amount = Math.abs(turned)
      wall.view = undefined // desde aquí lo dibuja la entrada
      enterProject({
        canvas, view, go,
        from: () => wall.picture.getBoundingClientRect(),
        start: { x, y, depth: amount, blur: WALL_BLUR * amount },
      })
    }

    const draw = (now: number) => {
      const dt = last ? (now - last) / 1000 : 0
      last = now
      time += dt
      // sin cursor, la vista pasea sola de una pared a la otra hasta que la tocan
      if (noHover.matches && !touched && time > WALK_TIME) goal.x = -Math.sin((time - WALK_TIME) * 0.55)
      const follow = 1 - Math.exp(-dt * 4)
      eye.x += (goal.x - eye.x) * follow
      eye.y += (goal.y - eye.y) * follow
      turned += (target - turned) * (1 - Math.exp(-dt * 3.4))
      if (Math.abs(target - turned) < 0.0005) turned = target

      const amount = Math.abs(turned)
      const wall = walls.find((w) => w.side === Math.sign(turned))
      const walk = WALK * (1 - Math.min(1, time / WALK_TIME)) ** 3
      const range = narrow.matches ? LOOK_TOUCH : LOOK
      const turn = mix(eye.x * range, Math.sign(turned) * 90 + eye.x * LOOK_FOCUSED, amount)
      room.style.setProperty('--turn', `${turn.toFixed(3)}deg`)
      room.style.setProperty('--tilt', `${(-eye.y * 3).toFixed(3)}deg`)
      room.style.setProperty('--cam-x', `${mix(0, wall?.x ?? 0, amount).toFixed(2)}px`)
      room.style.setProperty('--cam-z', `${mix(far * (1 + walk), wall?.z ?? 0, amount).toFixed(2)}px`)

      if (wall && !entering) {
        if (amount > 0.85) prepare(wall)
        if (wall.view) {
          const { offsetWidth: w, offsetHeight: h } = wall.picture
          wall.view.draw({ rect: { x: 0, y: 0, w, h }, ...pointer(), depth: amount, blur: WALL_BLUR * amount, near: 1, far: 1 + 0.08 * amount, tilt: 0 })
          wall.canvas!.style.opacity = '1'
        }
      }
      frame = requestAnimationFrame(draw)
    }

    const move = (e: PointerEvent) => {
      if (entering) return
      if (e.pointerType === 'mouse') {
        goal.x = (e.clientX / window.innerWidth) * 2 - 1
        goal.y = (e.clientY / window.innerHeight) * 2 - 1
        return
      }
      if (!drag.on) return
      const dx = e.clientX - drag.x
      drag.x = e.clientX
      drag.moved += dx
      // de frente a una pared, arrastrar hacia el otro lado la suelta
      if (target && -Math.sign(drag.moved) === -target && Math.abs(drag.moved) > 50) {
        goal.x = eye.x = target * 0.5
        focus(0)
      }
      if (!target) goal.x = clamp(goal.x - (dx / window.innerWidth) * 2.5, -1, 1)
    }
    const down = (e: PointerEvent) => {
      drag = { x: e.clientX, moved: 0, on: e.pointerType !== 'mouse' }
      if (e.pointerType === 'mouse') return
      touched = true
      goal.x = target ? 0 : eye.x
    }
    const up = () => {
      // al soltar el dedo mirando a un lado, esa pared queda de frente
      if (drag.on && !target && Math.abs(drag.moved) > 30 && Math.abs(goal.x) > 0.6) focus(Math.sign(goal.x) as Side)
      drag.on = false
    }
    const click = (e: MouseEvent) => {
      if (e.ctrlKey || e.metaKey || e.shiftKey || e.altKey) return
      const el = e.target as HTMLElement
      if (el.closest('button')) return
      const wall = walls.find((w) => w.link.contains(el))
      if (wall) e.preventDefault()
      if (entering || Math.abs(drag.moved) > 10) return
      if (wall) {
        const facing = target === wall.side && Math.abs(turned) > 0.6
        // detail 0: Enter o lector de pantalla
        if (facing || e.detail === 0) enter(wall)
        else focus(wall.side)
        return
      }
      if (target) return focus(0)
      const middle = back.getBoundingClientRect()
      const hit: Side = e.clientX < middle.left ? -1 : e.clientX > middle.right ? 1 : 0
      if (walls.some((w) => w.side === hit)) focus(hit)
    }
    // con el teclado, la cámara va a la pared enfocada
    const focusin = (e: FocusEvent) => {
      const wall = walls.find((w) => w.link === e.target)
      if (wall?.link.matches(':focus-visible')) focus(wall.side)
    }
    const key = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && target) focus(0)
    }

    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      last = 0
      if (entry.isIntersecting) frame = requestAnimationFrame(draw)
      else if (target) focus(0)
    })
    measure()
    const resized = new ResizeObserver(measure)
    resized.observe(room)
    seen.observe(room)
    room.addEventListener('pointermove', move)
    room.addEventListener('pointerdown', down)
    room.addEventListener('pointerup', up)
    room.addEventListener('pointercancel', up)
    // en captura: hay que decidir antes de que <Link> navegue
    room.addEventListener('click', click, true)
    room.addEventListener('focusin', focusin)
    window.addEventListener('keydown', key)
    return () => {
      dead = true
      cancelAnimationFrame(frame)
      seen.disconnect()
      resized.disconnect()
      room.removeEventListener('pointermove', move)
      room.removeEventListener('pointerdown', down)
      room.removeEventListener('pointerup', up)
      room.removeEventListener('pointercancel', up)
      room.removeEventListener('click', click, true)
      room.removeEventListener('focusin', focusin)
      window.removeEventListener('keydown', key)
      for (const wall of walls) {
        if (!wall.view) continue
        wall.view.dispose()
        wall.canvas?.remove()
      }
    }
  }, [left, right, router])

  return (
    <>
      <section ref={ref} className={styles.room}>
        <div className={styles.scene}>
          <div className={`${styles.surface} ${styles.ceiling}`} />
          <div className={`${styles.surface} ${styles.floor}`} />
          <div data-back className={`${styles.surface} ${styles.back}`}>
            <h1 className={`font-display ${styles.title}`}>Proyectos</h1>
          </div>
          <div className={`${styles.surface} ${styles.side} ${styles.left}`} />
          <div className={`${styles.surface} ${styles.side} ${styles.right}`} />
          {left && <Piece project={left} side="left" />}
          {right && <Piece project={right} side="right" />}
        </div>
        <button type="button" className={styles.leave} data-on={side !== 0} tabIndex={side ? 0 : -1} aria-hidden={!side} onClick={() => leave.current()}>
          Volver a la sala
        </button>
      </section>
      <div aria-hidden className={styles.after} />
    </>
  )
}

function Piece({ project, side }: { project: Project; side: 'left' | 'right' }) {
  const src = project.cover ?? project.images[0]
  const { mural } = project
  return (
    <Link
      href={`/proyectos/${project.id}`}
      draggable={false}
      data-look={side === 'left' ? -1 : 1}
      className={`${styles.piece} ${side === 'left' ? styles.onLeft : styles.onRight}`}
    >
      <div className={styles.picture}>
        {mural ? (
          // mismo encuadre que lib/depth-view.ts, para que al activarse el 3D no salte
          <Image
            src={`/proyectos/${project.id}/mural.webp`}
            alt={project.name}
            width={1600}
            height={1600}
            loading="eager"
            draggable={false}
            sizes="(max-width: 767px) 150vw, 1600px"
            className={styles.mural}
            style={{ height: `${(1600 / mural.fit[1]) * 100}%` }}
          />
        ) : (
          src && <Image src={src} alt={project.name} fill loading="eager" draggable={false} sizes="(max-width: 767px) 100vw, 1200px" className="object-cover object-center" />
        )}
      </div>
      <p className={styles.tags}>{project.tags.join(' • ')}</p>
      <p className={`font-display ${styles.name}`}>{project.name}</p>
    </Link>
  )
}
