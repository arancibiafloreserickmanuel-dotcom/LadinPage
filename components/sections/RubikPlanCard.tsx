'use client'

// Plan como cubo de Rubik (forma y movimiento tomados de github.com/Zahid074/Rubiks-Cube).
// De frente es una tarjeta plana y continua (HTML, interactiva). Cada cara del cubo es un modelo de pago:
// al cambiar de modelo se toma una "foto" de las dos caras (pago único / suscripción), se corta en piezas
// y el cubo se gira de perfil y se arma fila por fila hasta mostrar la otra cara; luego vuelve a frente.
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'
import { AnimatePresence, motion, useAnimationControls } from 'framer-motion'
import { type PlanModel, type PlanTierInfo } from '@/content/plans'
import PrimaryButton from '@/components/ui/PrimaryButton'
import { playSfxSlice, CUBE_TURNS } from '@/lib/sfx'

const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.')

// Tamaño de diseño (px). Todo se escala con CSS si la columna es más angosta.
const CW = 440
const ROWS = [100, 140, 200]
const CH = ROWS[0] + ROWS[1] + ROWS[2]
const MASCOT_H = 172
const CUBE_TOP = MASCOT_H - 22
const BOX_H = CUBE_TOP + CH
const CVW = CW * 1.8
const CVH = CH * 1.6
// Línea de tiempo (ms) del armado
const MOVE = 400          // duración de cada giro de capa
const SLOT = 440          // separación entre giros
const T_SCR = 1100        // empieza a desordenar
const N_MOV = 5
const T_SOL = T_SCR + N_MOV * SLOT + 200   // empieza a ordenar
const T_SOL_END = T_SOL + N_MOV * SLOT
const TOTAL_MS = T_SOL_END + 900
type Axis = 'x' | 'y' | 'z'
interface Move { axis: Axis; layer: -1 | 0 | 1; dir: 1 | -1 }
// Secuencias de giros por cubo (ejes y capas distintos, como al mezclar un cubo de Rubik)
const SCRAMBLES: Move[][] = [
  [{ axis: 'y', layer: 1, dir: 1 }, { axis: 'x', layer: 1, dir: -1 }, { axis: 'z', layer: 1, dir: 1 }, { axis: 'y', layer: -1, dir: -1 }, { axis: 'x', layer: -1, dir: 1 }],
  [{ axis: 'x', layer: -1, dir: 1 }, { axis: 'y', layer: 0, dir: -1 }, { axis: 'z', layer: -1, dir: 1 }, { axis: 'x', layer: 1, dir: 1 }, { axis: 'y', layer: 1, dir: -1 }],
  [{ axis: 'z', layer: 1, dir: -1 }, { axis: 'y', layer: -1, dir: 1 }, { axis: 'x', layer: 0, dir: 1 }, { axis: 'z', layer: -1, dir: -1 }, { axis: 'y', layer: 1, dir: 1 }],
]
// Voz sonora de cada cubo (izq → der): tono, panorama, volumen, giro inicial y desfase en ms
const CUBE_VOICES = [
  { rate: 1.0,  pan: -0.7, vol: 0.8, shift: 0, late: 0 },
  { rate: 0.8,  pan: 0,    vol: 0.9, shift: 1, late: 40 },
  { rate: 1.28, pan: 0.7,  vol: 0.7, shift: 0, late: -30 },
]
const MODELS: PlanModel[] = ['unico', 'suscripcion']

const clamp01 = (x: number) => Math.max(0, Math.min(1, x))
const seg = (t: number, a: number, b: number) => clamp01((t - a) / (b - a))
const easeIO = (x: number) => (x < 0.5 ? 2 * x * x : 1 - Math.pow(-2 * x + 2, 2) / 2)

/** "Foto" del contenido HTML de una cara: dibuja en un canvas cada elemento marcado con data-d. */
function snapshot(root: HTMLElement, k: number): HTMLCanvasElement {
  const S = 2
  const c = document.createElement('canvas')
  c.width = CW * S; c.height = CH * S
  const ctx = c.getContext('2d')!
  ctx.scale(S, S)
  ctx.fillStyle = '#ffffff'
  ctx.fillRect(0, 0, CW, CH)
  const rr = root.getBoundingClientRect()
  root.querySelectorAll<HTMLElement>('[data-d]').forEach((el) => {
    const r = el.getBoundingClientRect()
    const x = (r.left - rr.left) / k, y = (r.top - rr.top) / k, w = r.width / k, h = r.height / k
    const cs = getComputedStyle(el)
    const kind = el.dataset.d
    const fs = parseFloat(cs.fontSize) || 12
    ctx.font = `${cs.fontWeight} ${fs}px ${cs.fontFamily}`
    ;(ctx as unknown as { letterSpacing: string }).letterSpacing = cs.letterSpacing === 'normal' ? '0px' : cs.letterSpacing
    let text = (el.dataset.t ?? el.textContent ?? '').trim()
    if (cs.textTransform === 'uppercase') text = text.toUpperCase()
    ctx.textBaseline = 'middle'
    if (kind === 'btn' || kind === 'pill') {
      ctx.fillStyle = kind === 'btn' ? '#000000' : cs.backgroundColor
      ctx.beginPath()
      ctx.roundRect(x, y, w, h, h / 2)
      ctx.fill()
      ctx.fillStyle = kind === 'btn' ? '#ffffff' : cs.color
      ctx.textAlign = 'center'
      ctx.fillText(text, x + w / 2, y + h / 2 + 0.5)
      return
    }
    ctx.fillStyle = cs.color
    ctx.textAlign = 'left'
    const lh = parseFloat(cs.lineHeight) || fs * 1.3
    const maxLines = Math.max(1, Math.round(h / lh))
    const words = text.split(/\s+/)
    const lines: string[] = []
    let cur = ''
    for (const wd of words) {
      const test = cur ? cur + ' ' + wd : wd
      if (cur && ctx.measureText(test).width > w + 1) { lines.push(cur); cur = wd } else cur = test
    }
    if (cur) lines.push(cur)
    lines.slice(0, maxLines).forEach((ln, i) => ctx.fillText(ln, x, y + i * lh + lh / 2))
  })
  return c
}

interface Props {
  tier: PlanTierInfo
  model: PlanModel
  float: boolean
  /** retraso (ms) para escalonar los cubos */
  delay: number
  /** 1 = la mascota se va a la derecha mientras el cubo se arma; -1 = a la izquierda */
  side: 1 | -1
  animate: boolean
  /** variante de la secuencia de giros */
  variant?: number
}

export default function RubikPlanCard({ tier, model, float, delay, side, animate, variant = 0 }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const faceRefs = useRef<Record<PlanModel, HTMLDivElement | null>>({ unico: null, suscripcion: null })
  const playRef = useRef<((d: number, from: HTMLCanvasElement, to: HTMLCanvasElement, onStart: () => void, onEnd: () => void, idx: number) => void) | null>(null)
  const kRef = useRef(1)
  const shownRef = useRef<PlanModel>(model)
  const firstModel = useRef(true)
  const mascot = useAnimationControls()

  const [k, setK] = useState(1)
  const [ready, setReady] = useState(false)
  const [shown, setShown] = useState<PlanModel>(model)
  const [anim, setAnim] = useState(false)
  const [busy, setBusy] = useState(false)
  const [puddle, setPuddle] = useState(false)

  useEffect(() => { shownRef.current = shown }, [shown])

  // escala de la columna
  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const upd = () => { const v = Math.min(1, el.clientWidth / CW); kRef.current = v; setK(v) }
    const ro = new ResizeObserver(upd)
    ro.observe(el); upd()
    return () => ro.disconnect()
  }, [])

  // escena Three.js
  useEffect(() => {
    if (!animate) return
    let disposed = false
    let cleanup = () => {}
    ;(async () => {
      const THREE = await import('three')
      const { RoundedBoxGeometry } = await import('three/examples/jsm/geometries/RoundedBoxGeometry.js')
      if (disposed || !canvasRef.current) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ canvas: canvasRef.current, antialias: true, alpha: true })
      } catch { return }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setSize(CVW, CVH, false)
      renderer.shadowMap.enabled = true
      renderer.shadowMap.type = THREE.PCFSoftShadowMap

      const U = 0.01
      const w = (CW / 3) * U
      const SPREAD = 0.09

      const scene = new THREE.Scene()
      const fov = 22
      const camera = new THREE.PerspectiveCamera(fov, CVW / CVH, 0.1, 100)
      const dist = (CVH * U) / 2 / Math.tan((fov * Math.PI) / 360)
      camera.position.set(0, 0, w * 1.5 + dist)
      scene.add(new THREE.AmbientLight(0xffffff, 2.2))
      const key = new THREE.DirectionalLight(0xffffff, 1.5); key.position.set(-3, 6, 9)
      key.castShadow = true
      key.shadow.mapSize.set(1024, 1024)
      Object.assign(key.shadow.camera, { left: -5, right: 5, top: 5, bottom: -5, near: 1, far: 30 })
      key.shadow.bias = -0.0015
      key.shadow.radius = 4
      scene.add(key)
      const fill = new THREE.DirectionalLight(0xdfe6ff, 0.5); fill.position.set(7, -3, 4); scene.add(fill)

      const mkTex = () => {
        const t = new THREE.CanvasTexture(document.createElement('canvas'))
        t.colorSpace = THREE.SRGBColorSpace
        t.anisotropy = 4
        return t
      }
      const texFront = mkTex(), texBack = mkTex()
      const WHITE = new THREE.Color(0xf4f5fb), DARK = new THREE.Color(0x101015)
      const bodyMat = new THREE.MeshStandardMaterial({ color: WHITE.clone(), roughness: 0.5, metalness: 0.1 })
      const frontMat = new THREE.MeshLambertMaterial({ map: texFront })
      const backMat = new THREE.MeshLambertMaterial({ map: texBack })
      // colores de la marca para las otras caras
      const mkCol = (c: number) => new THREE.MeshStandardMaterial({ color: c, roughness: 0.35, metalness: 0.05 })
      const matRight = mkCol(0x0b2a4a)   // azul mar oscuro
      const matLeft = mkCol(0xe5412d)    // rojo sol
      const matTop = mkCol(0x0b0b0f)     // negro
      const matBottom = mkCol(0x0b2a4a)  // azul mar oscuro

      const cube = new THREE.Group()
      scene.add(cube)
      const geos: { dispose(): void }[] = []
      const body = new RoundedBoxGeometry(w, w, w, 5, w * 0.12)
      geos.push(body)
      const roundRect = (rad: number) => {
        const sh = new THREE.Shape(), x = -w / 2, y = -w / 2
        sh.moveTo(x + rad, y)
        sh.lineTo(x + w - rad, y); sh.quadraticCurveTo(x + w, y, x + w, y + rad)
        sh.lineTo(x + w, y + w - rad); sh.quadraticCurveTo(x + w, y + w, x + w - rad, y + w)
        sh.lineTo(x + rad, y + w); sh.quadraticCurveTo(x, y + w, x, y + w - rad)
        sh.lineTo(x, y + rad); sh.quadraticCurveTo(x, y, x + rad, y)
        return new THREE.ShapeGeometry(sh, 5)
      }
      const plainSticker = roundRect(w * 0.14)
      geos.push(plainSticker)
      const stickers: InstanceType<typeof THREE.Mesh>[] = []
      interface Cubie { obj: InstanceType<typeof THREE.Group>; grid: InstanceType<typeof THREE.Vector3> }
      const cubies: Cubie[] = []
      for (let iy = 1; iy >= -1; iy--) for (let ix = -1; ix <= 1; ix++) for (let iz = -1; iz <= 1; iz++) {
        const c = new THREE.Group()
        const bm = new THREE.Mesh(body, bodyMat)
        bm.castShadow = true; bm.receiveShadow = true
        c.add(bm)
        const r = 1 - iy // 0 arriba
        const put = (geo: InstanceType<typeof THREE.ShapeGeometry>, mat: InstanceType<typeof THREE.Material>, px: number, py: number, pz: number, rx: number, ry: number) => {
          const m = new THREE.Mesh(geo, mat)
          m.position.set(px, py, pz); m.rotation.set(rx, ry, 0)
          m.receiveShadow = true
          c.add(m); stickers.push(m)
        }
        const hw = w / 2 + 0.003
        for (const face of [1, -1] as const) {
          if (iz !== face) continue
          const g = roundRect(w * 0.05)
          const pos = g.attributes.position, uv = g.attributes.uv
          const col = face === 1 ? ix + 1 : 1 - ix
          for (let i = 0; i < uv.count; i++) {
            uv.setXY(i, (col + pos.getX(i) / w + 0.5) / 3, (2 - r + pos.getY(i) / w + 0.5) / 3)
          }
          geos.push(g)
          put(g, face === 1 ? frontMat : backMat, 0, 0, face * hw, 0, face === 1 ? 0 : Math.PI)
        }
        if (ix === 1) put(plainSticker, matRight, hw, 0, 0, 0, Math.PI / 2)
        if (ix === -1) put(plainSticker, matLeft, -hw, 0, 0, 0, -Math.PI / 2)
        if (iy === 1) put(plainSticker, matTop, 0, hw, 0, -Math.PI / 2, 0)
        if (iy === -1) put(plainSticker, matBottom, 0, -hw, 0, Math.PI / 2, 0)
        cube.add(c)
        cubies.push({ obj: c, grid: new THREE.Vector3(ix, iy, iz) })
      }

      // suelo que recibe la sombra del cubo
      const floorMat = new THREE.ShadowMaterial({ opacity: 0.22 })
      const floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), floorMat)
      floor.rotation.x = -Math.PI / 2
      floor.position.y = -w * 1.9
      floor.receiveShadow = true
      geos.push(floor.geometry)
      scene.add(floor)

      const AX = { x: new THREE.Vector3(1, 0, 0), y: new THREE.Vector3(0, 1, 0), z: new THREE.Vector3(0, 0, 1) }
      const st = cubies.map(() => ({ pos: new THREE.Vector3(), q: new THREE.Quaternion() }))
      const qr = new THREE.Quaternion()
      let moves: Move[] = []
      let starts: number[] = []
      const setMoves = (idx: number) => {
        const sc = SCRAMBLES[idx % SCRAMBLES.length]
        const sol = sc.slice().reverse().map((m) => ({ ...m, dir: (-m.dir) as 1 | -1 }))
        moves = [...sc, ...sol]
        starts = moves.map((_, i) => (i < N_MOV ? T_SCR + i * SLOT : T_SOL + (i - N_MOV) * SLOT))
      }

      const render = () => renderer.render(scene, camera)
      const apply = (t: number) => {
        const persp = easeIO(seg(t, 0, 900)) * (1 - easeIO(seg(t, T_SOL_END + 100, TOTAL_MS)))
        const open = easeIO(seg(t, 600, 1200)) * (1 - easeIO(seg(t, T_SOL_END - 100, T_SOL_END + 450)))
        const flip = easeIO(seg(t, T_SOL, T_SOL_END))
        cube.rotation.y = -0.45 * persp + Math.PI * flip
        cube.rotation.x = 0.26 * persp
        bodyMat.color.copy(WHITE).lerp(DARK, open)
        const ss = 1 - 0.1 * open
        stickers.forEach((m) => m.scale.set(ss, ss, 1))
        floorMat.opacity = 0.22 * Math.max(persp, open)
        cubies.forEach((c, i) => { st[i].pos.copy(c.grid); st[i].q.identity() })
        for (let m = 0; m < moves.length; m++) {
          const p = seg(t, starts[m], starts[m] + MOVE)
          if (p <= 0) break
          const mv = moves[m]
          qr.setFromAxisAngle(AX[mv.axis], mv.dir * (Math.PI / 2) * easeIO(p))
          for (const s of st) {
            if (Math.round(s.pos[mv.axis]) !== mv.layer) continue
            s.pos.applyQuaternion(qr)
            s.q.premultiply(qr)
            if (p >= 1) s.pos.set(Math.round(s.pos.x), Math.round(s.pos.y), Math.round(s.pos.z))
          }
        }
        const pitch = w * (1 + SPREAD * open)
        cubies.forEach((c, i) => {
          c.obj.position.copy(st[i].pos).multiplyScalar(pitch)
          c.obj.quaternion.copy(st[i].q)
        })
      }

      let raf = 0
      playRef.current = (d, from, to, onStart, onEnd, idx) => {
        cancelAnimationFrame(raf)
        setMoves(idx)
        texFront.image = from; texFront.needsUpdate = true
        texBack.image = to; texBack.needsUpdate = true
        apply(0); render()
        const startAt = performance.now() + d
        let started = false
        const loop = (now: number) => {
          const t = now - startAt
          if (t < 0) { raf = requestAnimationFrame(loop); return }
          if (!started) {
            started = true; onStart()
            // Un "clac" de plástico por cada giro de capa, programado para que el golpe
            // caiga cuando la capa encaja (~0.3 s después de empezar el giro).
            // Los 3 cubos se arman a la vez: cada uno suena distinto para que se note que son tres:
            // tono (grave / medio / agudo), posición en el estéreo (izq / centro / der), giros
            // alternados distinto y unos ms de desfase para que los golpes no se fundan en uno.
            const v = CUBE_VOICES[idx % CUBE_VOICES.length]
            starts.forEach((s, i) => {
              const [from, dur] = CUBE_TURNS[(i + v.shift) % CUBE_TURNS.length]
              playSfxSlice('cube-turn', from, dur, { delay: (s - t + 290 + v.late) / 1000, rate: v.rate, pan: v.pan, vol: v.vol })
            })
          }
          if (t >= TOTAL_MS) { onEnd(); return }
          apply(t); render()
          raf = requestAnimationFrame(loop)
        }
        raf = requestAnimationFrame(loop)
      }
      setReady(true)

      cleanup = () => {
        cancelAnimationFrame(raf)
        playRef.current = null
        geos.forEach((x) => x.dispose())
        bodyMat.dispose(); frontMat.dispose(); backMat.dispose(); floorMat.dispose()
        ;[matRight, matLeft, matTop, matBottom].forEach((m) => m.dispose())
        texFront.dispose(); texBack.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
      }
    })()
    return () => { disposed = true; cleanup() }
  }, [animate])

  // cambio de modelo de pago: la tarjeta se derrite en un charquito (la mascota se hunde), el cubo 3D se arma
  // y al volver a 2D la tarjeta sale del charquito y la mascota sube.
  const modelRef = useRef(model)
  const busyRef = useRef(false)
  const alive = useRef(true)
  useEffect(() => { alive.current = true; return () => { alive.current = false } }, [])
  const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms))

  const run = async () => {
    if (busyRef.current) return
    const target = modelRef.current
    const from = shownRef.current
    if (target === from) return
    const fa = faceRefs.current[from], fb = faceRefs.current[target]
    if (!animate || !ready || !playRef.current || !fa || !fb) { setShown(target); return }
    busyRef.current = true; setBusy(true)
    const imgFrom = snapshot(fa, kRef.current)
    const imgTo = snapshot(fb, kRef.current)
    await sleep(delay)
    if (!alive.current) return
    // 1) la mascota se hunde en un charquito mientras la tarjeta pasa a ser el cubo 3D (mismo contenido, misma posición)
    setPuddle(true)
    mascot.start({ y: CUBE_TOP, scale: 0.85 }, { duration: 0.7, ease: 'easeIn', delay: 0.3 })
    await new Promise<void>((resolve) => {
      // el cubo 3D empieza cuando la mascota ya se hundió; ahí desaparece el charquito (solo existe en 2D)
      playRef.current!(1150, imgFrom, imgTo, () => { setAnim(true); setPuddle(false) }, resolve, variant)
    })
    if (!alive.current) return
    // 2) vuelve a 2D con la cara nueva: sale la mascota del charquito
    setShown(target); setAnim(false)
    setPuddle(true)
    mascot.set({ y: CUBE_TOP, scale: 0.85 })
    await sleep(250)
    await mascot.start({ y: 0, scale: 1 }, { duration: 0.8, ease: [0.22, 1, 0.36, 1] })
    await sleep(150)
    setPuddle(false)
    busyRef.current = false; setBusy(false)
    if (modelRef.current !== target) run()
  }
  useEffect(() => {
    if (firstModel.current) { firstModel.current = false; return }
    modelRef.current = model
    run()
  }, [model]) // eslint-disable-line react-hooks/exhaustive-deps


  const rowBase: React.CSSProperties = {
    padding: '12px 22px',
    display: 'flex',
    flexDirection: 'column',
    justifyContent: 'center',
    overflow: 'hidden',
    boxSizing: 'border-box',
  }

  const face = (m: PlanModel) => {
    const offer = tier.offers[m]
    const [intro, ...rest] = offer.includes
    const hasInc = intro.startsWith('Todo lo de')
    const items = hasInc ? rest : offer.includes
    const active = m === shown
    return (
      <div
        key={m}
        ref={(el) => { faceRefs.current[m] = el }}
        aria-hidden={!active}
        style={{
          position: 'absolute', inset: 0, color: '#000',
          display: 'grid', gridTemplateRows: ROWS.map((r) => `${r}px`).join(' '),
          visibility: active ? 'visible' : 'hidden',
          pointerEvents: active ? 'auto' : 'none',
        }}
      >
        {/* fila 1: modo y para quién */}
        <div style={rowBase}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span data-d="text" style={{ fontSize: '0.7rem', lineHeight: '14px', textTransform: 'uppercase', color: '#6b6f7b', letterSpacing: '-0.01em' }}>{tier.mode}</span>
            {tier.badge && (
              <span data-d="pill" style={{ background: '#000', color: '#fff', fontSize: '0.6rem', lineHeight: '14px', textTransform: 'uppercase', padding: '4px 10px', borderRadius: 87.5, whiteSpace: 'nowrap' }}>
                {tier.badge}
              </span>
            )}
          </div>
          <h3 data-d="text" className="font-display" style={{ margin: '2px 0 0', fontSize: '2rem', fontWeight: 400, letterSpacing: '-0.03em', lineHeight: '34px' }}>{tier.name}</h3>
          <p data-d="text" style={{ margin: '4px 0 0', fontSize: '0.8rem', lineHeight: '16px' }}>{tier.forWho}</p>
        </div>

        {/* fila 2: precio, texto y botón */}
        <div style={rowBase}>
          <div style={{ display: 'flex', alignItems: 'baseline', gap: 6 }}>
            <span data-d="text" style={{ fontSize: '0.8rem', lineHeight: '16px', color: '#6b6f7b' }}>Bs.</span>
            <span data-d="text" className="font-display" style={{ fontSize: '2.3rem', fontWeight: 400, letterSpacing: '-0.04em', lineHeight: '40px' }}>{fmt(offer.price)}</span>
            <span data-d="text" style={{ fontSize: '0.8rem', lineHeight: '16px', color: '#6b6f7b' }}>{offer.period}</span>
          </div>
          <p data-d="text" style={{ margin: '4px 0 8px', fontSize: '0.72rem', color: '#6b6f7b', lineHeight: '14px', maxHeight: 28, overflow: 'hidden' }}>{offer.anchor}</p>
          <div data-d="btn" data-t={tier.cta} style={{ display: 'flex', borderRadius: 87.5, fontSize: '0.875rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '-0.02em', color: '#fff' }}>
            <PrimaryButton href={`/pricing?plan=${tier.id}&modelo=${m}`} mask="#ffffff" style={{ width: '100%', justifyContent: 'center' }} tabIndex={active ? 0 : -1}>
              {tier.cta}
            </PrimaryButton>
          </div>
        </div>

        {/* fila 3: qué incluye */}
        <div style={{ ...rowBase, justifyContent: 'flex-start', paddingTop: 14 }}>
          {hasInc && <p data-d="text" style={{ margin: '0 0 6px', fontSize: '0.78rem', lineHeight: '16px', fontWeight: 500 }}>{intro}</p>}
          <ul style={{ margin: 0, padding: 0, listStyle: 'none', display: 'grid', gap: 5 }}>
            {items.map((f) => (
              <li key={f} style={{ display: 'flex', gap: 8 }}>
                <span data-d="text" aria-hidden style={{ flex: 'none', fontWeight: 500, fontSize: '0.72rem', lineHeight: '15px' }}>+</span>
                <span data-d="text" style={{ fontSize: '0.72rem', lineHeight: '15px' }}>{f}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    )
  }

  return (
    <div ref={wrapRef} style={{ width: '100%', maxWidth: CW, margin: '0 auto', height: BOX_H * k }}>
      <div style={{ position: 'relative', width: CW, height: BOX_H, transform: `scale(${k})`, transformOrigin: 'top left' }}>
        {/* cubo 3D: solo se ve mientras se arma (más grande que la tarjeta para poder girar sin recortarse) */}
        <canvas
          ref={canvasRef}
          aria-hidden="true"
          style={{ position: 'absolute', left: (CW - CVW) / 2, top: CUBE_TOP + (CH - CVH) / 2, width: CVW, height: CVH, pointerEvents: 'none', display: anim ? 'block' : 'none', }}
        />

        {/* tarjeta frontal continua (sin separaciones): ambas caras, una visible */}
        <div
          style={{
            position: 'absolute', left: 0, top: CUBE_TOP, width: CW, height: CH, zIndex: 2,
            background: '#ffffff', borderRadius: 6, boxShadow: '0 6px 30px rgba(20,22,50,0.06)',
            display: anim ? 'none' : 'block',
            pointerEvents: busy ? 'none' : 'auto',
          }}
        >
          {MODELS.map(face)}
        </div>

        {/* mascota encima del cubo (recortada a la altura del charquito para poder hundirse) */}
        <div style={{ position: 'absolute', left: (CW - 150) / 2, top: 0, width: 150, height: CUBE_TOP, overflow: 'hidden', zIndex: 3, pointerEvents: 'none' }}>
          <motion.div animate={mascot} style={{ width: '100%', height: '100%', transformOrigin: '50% 100%' }}>
            <motion.div
              animate={float ? { y: [0, -6, 0] } : undefined}
              transition={float ? { duration: 3.6, repeat: Infinity, ease: 'easeInOut' } : undefined}
              style={{ position: 'relative', width: '100%', height: '100%' }}
            >
              <Image src={tier.image} alt={tier.imageAlt} fill sizes="150px" style={{ objectFit: 'contain', objectPosition: 'bottom' }} />
            </motion.div>
          </motion.div>
        </div>

        {/* charquito solo para la mascota */}
        <AnimatePresence>
          {puddle && (
            <motion.div
              key="puddle"
              initial={{ opacity: 0, scaleX: 0.3 }}
              animate={{ opacity: 1, scaleX: 1 }}
              exit={{ opacity: 0, scaleX: 1.2 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              style={{ position: 'absolute', left: (CW - 200) / 2, top: CUBE_TOP - 14, width: 200, height: 28, zIndex: 4, pointerEvents: 'none' }}
            >
              <div style={{ position: 'absolute', inset: 0, borderRadius: '50%', background: 'radial-gradient(ellipse at 50% 40%, #2a2a31 0%, #0b0b0e 60%, #000000 100%)', boxShadow: '0 6px 16px rgba(0,0,0,0.3), inset 0 2px 5px rgba(255,255,255,0.12)' }} />
              {[0, 0.6].map((d) => (
                <motion.div
                  key={d}
                  initial={{ scale: 0.4, opacity: 0.7 }}
                  animate={{ scale: 1.25, opacity: 0 }}
                  transition={{ duration: 1.3, repeat: Infinity, delay: d, ease: 'easeOut' }}
                  style={{ position: 'absolute', inset: 0, borderRadius: '50%', border: '1.5px solid rgba(0,0,0,0.45)' }}
                />
              ))}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  )
}
