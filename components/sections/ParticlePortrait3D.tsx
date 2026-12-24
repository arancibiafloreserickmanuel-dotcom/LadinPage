'use client'

import { useEffect, useRef, useState } from 'react'
import { gsap } from '@/lib/gsap-setup'
import { useMotionPreferences } from '@/lib/motion'
import { playSfx, setSandLevel } from '@/lib/sfx'

interface Props {
  /** Retrato recortado con alfa (fondo quitado) */
  src: string
  /** Mapa de profundidad (blanco = más cerca) */
  depthSrc: string
  alt: string
  /** Para fondo oscuro: sin tarjeta, sin hombros y con granos claros */
  onDark?: boolean
  /** Fila de la foto (px) por encima de la cual la arena ya se fue */
  cutRef?: { current: number }
}

const VERT = /* glsl */ `
attribute vec3 aTarget;
attribute vec3 aScatter;
attribute vec3 aColor;
attribute vec4 aRand;           // x: retardo, y: fase, z: variación de tamaño, w: alfa de borde
uniform float uProgress;
uniform float uTime;
uniform float uSize;
uniform float uScale;
uniform float uScan;
uniform vec3  uMouse;
uniform float uRadius;
uniform vec3  uColor;
uniform float uCut;
varying vec3  vColor;
varying float vAlpha;

void main() {
  // Llegada: cada partícula sale de un punto disperso con su propio retardo
  float d = clamp(uProgress * 1.7 - aRand.x * 0.7, 0.0, 1.0);
  float e = d * d * (3.0 - 2.0 * d);
  vec3 p = mix(aScatter, aTarget, e);

  // Respiración suave
  p.z += sin(uTime * 0.9 + aRand.y * 6.2831) * 0.9 * e;

  // El cursor empuja las partículas cercanas (como un pincel de agua)
  vec2 dv = p.xy - uMouse.xy;
  float dist = length(dv);
  float f = smoothstep(uRadius, 0.0, dist);
  p.xy += normalize(dv + 0.001) * f * f * 7.0 * e;

  // La arena que ya es foto se levanta un poco y desaparece
  float gone = smoothstep(uCut, uCut + 40.0, aTarget.y);
  p.xy += (aRand.yz - 0.5) * 60.0 * gone * (1.0 - gone) * 4.0;

  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  float ink = aColor.x;                                   // 0 = claro, 1 = oscuro
  gl_PointSize = max(1.0, uSize * uScale / -mv.z * (0.30 + 0.90 * ink) * (0.85 + 0.3 * aRand.z) * (0.3 + 0.7 * aRand.w));

  // Línea de escaneo que recorre el rostro
  float sc = exp(-pow((p.y - uScan) / 26.0, 2.0));
  gl_PointSize *= 1.0 + 0.5 * sc;
  vColor = uColor;
  vAlpha = e * (0.35 + 0.65 * ink) * aRand.w * (1.0 - gone);
}
`

const FRAG = /* glsl */ `
varying vec3  vColor;
varying float vAlpha;
void main() {
  vec2 c = gl_PointCoord - 0.5;
  float r = length(c);
  if (r > 0.5 || vAlpha < 0.03) discard;
  float a = smoothstep(0.5, 0.36, r);
  gl_FragColor = vec4(vColor, a * vAlpha);
}
`

/**
 * 0 en el borde del recorte y 1 hacia dentro. El recorte trae un filo claro del
 * fondo original que sobre negro se ve como un contorno sucio.
 */
function inside(data: Uint8ClampedArray, w: number, h: number, x: number, y: number) {
  let sum = 0
  for (let dy = -8; dy <= 8; dy += 4) for (let dx = -8; dx <= 8; dx += 4) {
    const px = Math.max(0, Math.min(w - 1, x + dx)), py = Math.max(0, Math.min(h - 1, y + dy))
    sum += data[(py * w + px) * 4 + 3] / 255
  }
  return Math.min(1, Math.max(0, (sum / 25 - 0.45) / 0.5))
}

/** Deja solo cabeza y cuello: borra los hombros y apaga la base del cuello. */
function headOnly(x: number, y: number, w: number, h: number) {
  const smooth = (a: number, b: number, v: number) => {
    const t = Math.min(1, Math.max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)
  }
  const bottom = 1 - smooth(h * 0.66, h * 0.76, y)
  const sides = smooth(h * 0.6, h * 0.68, y) * smooth(w * 0.13, w * 0.21, Math.abs(x - w * 0.51))
  return bottom * (1 - sides)
}

function loadImage(src: string): Promise<HTMLImageElement> {
  return new Promise((res, rej) => {
    const im = new Image()
    im.onload = () => res(im)
    im.onerror = rej
    im.src = src
  })
}

function pixels(im: HTMLImageElement) {
  const c = document.createElement('canvas')
  c.width = im.naturalWidth
  c.height = im.naturalHeight
  const ctx = c.getContext('2d', { willReadFrequently: true })!
  ctx.drawImage(im, 0, 0)
  return { data: ctx.getImageData(0, 0, c.width, c.height).data, w: c.width, h: c.height }
}

export default function ParticlePortrait3D({ src, depthSrc, alt, onDark = false, cutRef }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null)
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const [fallback, setFallback] = useState(false)
  const { reduceMotion, lowPerformance } = useMotionPreferences()

  useEffect(() => {
    const wrap = wrapRef.current
    const canvas = canvasRef.current
    if (!wrap || !canvas) return
    let disposed = false
    let cleanup = () => {}

    ;(async () => {
      let THREE: typeof import('three')
      try {
        THREE = await import('three')
      } catch {
        setFallback(true)
        return
      }
      const [imgC, imgD] = await Promise.all([loadImage(src), loadImage(depthSrc)])
      if (disposed) return
      const C = pixels(imgC)
      const D = pixels(imgD)
      const W = C.w, H = C.h

      // ── Partículas en rejilla hexagonal (aspecto de "puntos de tinta") ─────────
      const spacing = lowPerformance ? 3.2 : 2.3
      const rowH = spacing * 0.866
      const pos: number[] = [], sca: number[] = [], col: number[] = [], rnd: number[] = []
      const DEPTH = 170
      for (let y = 0, row = 0; y < H; y += rowH, row++) {
        for (let x = (row % 2) * spacing * 0.5; x < W; x += spacing) {
          // Pequeño desorden para que no se vean filas ni líneas
          const jx = x + (Math.random() - 0.5) * spacing * 0.55, jy = y + (Math.random() - 0.5) * spacing * 0.55
          const ix = Math.max(0, Math.min(W - 1, Math.floor(jx))), iy = Math.max(0, Math.min(H - 1, Math.floor(jy)))
          const k = (iy * W + ix) * 4
          const a = C.data[k + 3] / 255
          if (a < 0.12) continue
          const depth = D.data[(iy * D.w + ix) * 4] / 255
          const lum = (0.2126 * C.data[k] + 0.7152 * C.data[k + 1] + 0.0722 * C.data[k + 2]) / 255
          let ink = onDark
            ? 0.2 + 0.8 * Math.pow(Math.min(1, lum / 0.6), 1.2)                              // sobre oscuro: las luces llevan los puntos
            : Math.pow(Math.min(1, Math.max(0, (1 - lum - 0.24) / 0.7)), 1.2)   // piel clara = pocos puntos, sombras = negro
          let keep = onDark ? headOnly(jx, jy, W, H) : 1
          if (onDark) {
            const core = inside(C.data, W, H, ix, iy)
            ink = 0.2 + (ink - 0.2) * core    // en el borde, grano tenue
            keep *= 0.25 + 0.75 * core
          }
          if (keep < 0.05) continue
          col.push(ink, ink, ink)
          pos.push(jx - W / 2, H / 2 - jy, (depth - 0.35) * DEPTH)
          const ang = Math.random() * Math.PI * 2, rad = 500 + Math.random() * 700
          sca.push(Math.cos(ang) * rad, Math.sin(ang) * rad * 0.7, (Math.random() - 0.3) * 900)
          rnd.push(Math.random(), Math.random(), Math.random(), a * keep)
        }
      }

      const geo = new THREE.BufferGeometry()
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('aTarget', new THREE.Float32BufferAttribute(pos, 3))
      geo.setAttribute('aScatter', new THREE.Float32BufferAttribute(sca, 3))
      geo.setAttribute('aColor', new THREE.Float32BufferAttribute(col, 3))
      geo.setAttribute('aRand', new THREE.Float32BufferAttribute(rnd, 4))

      const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, powerPreference: 'high-performance' })
      renderer.setClearColor(0xffffff, onDark ? 0 : 1)
      const scene = new THREE.Scene()
      const FOV = 28
      const camera = new THREE.PerspectiveCamera(FOV, 1, 10, 4000)

      const uniforms = {
        uProgress: { value: reduceMotion ? 1 : 0 },
        uTime: { value: 0 },
        uSize: { value: spacing * 1.0 },
        uScale: { value: 1 },
        uScan: { value: 9999 },
        uMouse: { value: new THREE.Vector3(9999, 9999, 0) },
        uRadius: { value: 55 },
        uCut: { value: 99999 },
        uColor: { value: onDark ? new THREE.Vector3(0.9, 0.92, 0.95) : new THREE.Vector3(0.02, 0.02, 0.03) },
      }
      const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, transparent: true, depthWrite: true })
      const points = new THREE.Points(geo, mat)
      points.frustumCulled = false
      scene.add(points)

      // ── Tamaño / cámara: encuadra la altura del retrato ────────────────────────
      const Y0 = H * 0.11   // la cabeza queda centrada (el pecho se desvanece)
      const dist = (H * 0.40) / Math.tan((FOV * Math.PI) / 360)
      const resize = () => {
        const r = wrap.getBoundingClientRect()
        const dpr = Math.min(window.devicePixelRatio || 1, 2)
        renderer.setPixelRatio(dpr)
        renderer.setSize(r.width, r.height, false)
        camera.aspect = r.width / r.height
        // Si el panel es más estrecho que el retrato, se aleja para que quepa el ancho
        const needW = (W * 0.82) / (2 * Math.tan((FOV * Math.PI) / 360) * camera.aspect)
        camera.position.set(0, Y0, Math.max(dist, needW))
        camera.updateProjectionMatrix()
        uniforms.uScale.value = (r.height * dpr) / (2 * Math.tan((FOV * Math.PI) / 360))
      }
      resize()
      const ro = new ResizeObserver(resize)
      ro.observe(wrap)

      // ── Cursor: paralaje de cámara + empuje de partículas ─────────────────────
      const ptr = { x: 0, y: 0, sx: 0, sy: 0, active: false }
      const ray = new THREE.Raycaster()
      const plane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0)
      const hit = new THREE.Vector3()
      // Sonido (SONIDOS.md): arena según la velocidad del cursor, dispersar al entrar, juntar al salir
      const snd = { speed: 0, lastX: 0, lastY: 0, lastT: 0, level: 0, enteredAt: 0 }
      const onMove = (e: PointerEvent) => {
        const r = wrap.getBoundingClientRect()
        ptr.x = ((e.clientX - r.left) / r.width) * 2 - 1
        ptr.y = -(((e.clientY - r.top) / r.height) * 2 - 1)
        ptr.active = true
        const now = performance.now()
        if (snd.lastT) {
          const dt = Math.max(8, now - snd.lastT)
          const v = Math.hypot(e.clientX - snd.lastX, e.clientY - snd.lastY) / dt // px/ms
          snd.speed = Math.max(snd.speed * 0.6, v)
        }
        snd.lastX = e.clientX; snd.lastY = e.clientY; snd.lastT = now
      }
      const onEnter = (e: PointerEvent) => {
        if (e.pointerType !== 'mouse') return
        snd.enteredAt = performance.now()
        snd.lastT = 0
        playSfx('face-scatter', { gap: 1500 })
      }
      const onLeave = () => {
        ptr.active = false
        snd.lastT = 0
        if (snd.enteredAt && performance.now() - snd.enteredAt > 500) playSfx('face-gather', { gap: 1500 })
        snd.enteredAt = 0
      }
      wrap.addEventListener('pointermove', onMove)
      wrap.addEventListener('pointerenter', onEnter)
      wrap.addEventListener('pointerleave', onLeave)

      // ── Bucle ──────────────────────────────────────────────────────────────────
      let visible = true
      let raf = 0
      const clock = new THREE.Clock()
      const mouseTarget = new THREE.Vector3(9999, 9999, 0)
      const frame = () => {
        raf = requestAnimationFrame(frame)
        if (!visible) return
        const t = clock.getElapsedTime()
        const cut = cutRef?.current ?? -100
        uniforms.uCut.value = cut <= -100 ? 99999 : H / 2 - cut
        uniforms.uTime.value = t
        ptr.sx += (ptr.x - ptr.sx) * 0.06
        ptr.sy += (ptr.y - ptr.sy) * 0.06
        const baseZ = camera.position.z
        camera.position.x = 0
        camera.position.y = Y0
        camera.position.z = baseZ
        camera.lookAt(0, Y0, 0)
        if (ptr.active) {
          ray.setFromCamera(new THREE.Vector2(ptr.x, ptr.y), camera)
          if (ray.ray.intersectPlane(plane, hit)) mouseTarget.copy(hit)
        } else mouseTarget.set(9999, 9999, 0)
        uniforms.uMouse.value.lerp(mouseTarget, ptr.active ? 0.25 : 0.08)
        // arena: quieto = silencio; ~1.2 px/ms (movimiento rápido) = volumen máximo
        snd.speed *= 0.93
        const lv = ptr.active ? Math.min(1, snd.speed / 1.2) : 0
        if (Math.abs(lv - snd.level) > 0.03 || (lv === 0 && snd.level !== 0)) { snd.level = lv; setSandLevel(lv) }
        // escaneo periódico de arriba a abajo
        const s = (t % 6) / 6
        uniforms.uScan.value = uniforms.uProgress.value > 0.95 ? H / 2 - s * 1.3 * H + 0.15 * H : 9999
        renderer.render(scene, camera)
      }
      if (reduceMotion) {
        renderer.render(scene, camera)
      } else {
        frame()
      }

      const io = new IntersectionObserver(([en]) => {
        visible = en.isIntersecting
        if (visible && uniforms.uProgress.value === 0 && !reduceMotion) {
          gsap.to(uniforms.uProgress, { value: 1, duration: 2.8, ease: 'power2.out' })
          playSfx('face-gather', { gap: 1500 })
        }
      }, { threshold: 0.25 })
      io.observe(wrap)

      cleanup = () => {
        cancelAnimationFrame(raf)
        io.disconnect(); ro.disconnect()
        wrap.removeEventListener('pointermove', onMove)
        wrap.removeEventListener('pointerenter', onEnter)
        wrap.removeEventListener('pointerleave', onLeave)
        setSandLevel(0)
        gsap.killTweensOf(uniforms.uProgress)
        geo.dispose(); mat.dispose(); renderer.dispose()
      }
    })().catch(() => setFallback(true))

    return () => { disposed = true; cleanup() }
  }, [src, depthSrc, onDark, cutRef, reduceMotion, lowPerformance])

  return (
    <div
      ref={wrapRef}
      role="img"
      aria-label={alt}
      style={{ position: 'relative', width: '100%', height: '100%', background: onDark ? 'transparent' : '#ffffff', borderRadius: '24px', overflow: 'hidden', touchAction: 'pan-y' }}
    >
      {fallback
        // eslint-disable-next-line @next/next/no-img-element
        ? <img src={src} alt={alt} style={{ width: '100%', height: '100%', objectFit: 'cover' }} />
        : <canvas ref={canvasRef} aria-hidden="true" style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', display: 'block' }} />}

      {/* Marcas tipo HUD */}
      {!onDark && <div aria-hidden="true" style={{ position: 'absolute', inset: 0, pointerEvents: 'none', color: 'rgba(0,0,0,0.55)', fontSize: '0.6rem', letterSpacing: '0.08em', textTransform: 'uppercase' }}>
        <span style={{ position: 'absolute', left: '14%', top: '13%', width: '46%', height: '7px', borderLeft: '1px solid currentColor', borderRight: '1px solid currentColor', backgroundImage: 'repeating-linear-gradient(90deg, currentColor 0 1px, transparent 1px 10%)', opacity: 0.8 }} />
        <span style={{ position: 'absolute', left: '16px', bottom: '14px' }}><span className="[@media(hover:none)]:hidden">Mueve el cursor</span><span className="hidden [@media(hover:none)]:inline">Pasa el dedo</span></span>
      </div>}
    </div>
  )
}
