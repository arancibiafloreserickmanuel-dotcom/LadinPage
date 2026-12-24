import * as THREE from 'three'
import { COMMON } from './glsl'

/**
 * Los hallazgos: el ser elige un cubo, el cubo se abre en una imagen que llena la vista, salen recortes a
 * distintas profundidades con recuadros y códigos, y la cámara lo atraviesa. También las marcas
 * de búsqueda que se fijan en los bloques durante el vuelo.
 */

const { smoothstep: ss, lerp, clamp } = THREE.MathUtils
const ATLAS = 8
const FONT = 'ui-monospace, "SF Mono", Consolas, "Courier New", monospace'

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

const CARD_VERT = /* glsl */ `
varying vec2 vUv;
varying float vDepth, vSide;
void main() {
  vUv = uv;
  vSide = abs(normal.z) > 0.5 ? 0.0 : 1.0;
  vec4 mv = modelViewMatrix * vec4(position, 1.0);
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const CARD_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform vec4 uRect;        // trozo de la textura: origen y tamaño
uniform float uTime, uSeed, uAlpha, uSoft, uWhite, uColor, uGlitch, uGain, uNear;
varying vec2 vUv;
varying float vDepth, vSide;
${COMMON}
void main() {
  vec2 uv = vUv;
  // renglones que se corren de sitio mientras llega la imagen
  float row = floor(uv.y * 34.0), beat = floor(uTime * 11.0);
  uv.x += (h21(vec2(row, beat + uSeed)) - 0.5) * uGlitch * step(0.62, h21(vec2(row + 9.0, beat * 0.5 + uSeed)));
  vec2 at = uRect.xy + clamp(uv, 0.004, 0.996) * uRect.zw;
  vec3 c = pow(texture2D(uMap, at).rgb, vec3(2.2));
  float l = dot(c, vec3(0.25, 0.6, 0.15));
  c = mix(vec3(l) * vec3(0.93, 0.98, 1.0), c, uColor) * uGain;
  // recorte quemado: casi todo blanco, apenas asoma la foto
  c = mix(c, vec3(1.05, 1.04, 1.0) * (0.72 + 0.6 * l), uWhite);
  // trama de pantalla: renglones finos y, por zonas, una rejilla
  float w = fwidth(vUv.y) * 230.0;
  c *= 1.0 - 0.30 * step(0.5, fract(vUv.y * 230.0)) * (1.0 - smoothstep(0.35, 0.9, w));
  float zone = step(0.66, h21(floor(vUv * vec2(5.0, 3.0)) + uSeed));
  vec2 m = abs(fract(vUv * vec2(160.0, 90.0)) - 0.5);
  c *= 1.0 - 0.45 * zone * smoothstep(0.30, 0.42, max(m.x, m.y)) * (1.0 - smoothstep(0.35, 0.9, fwidth(vUv.x) * 160.0));
  vec2 e = min(vUv, 1.0 - vUv);
  float a = uAlpha * smoothstep(0.0, uSoft, e.x) * smoothstep(0.0, uSoft * 1.6, e.y);
  if (uSoft < 0.002) a = uAlpha;
  // al llegar encima se deshace por casillas y deja ver lo que hay detrás
  float gone = 1.0 - smoothstep(uNear * 0.25, uNear, vDepth);
  a *= step(gone * 1.02, h21(floor(vUv * vec2(26.0, 15.0)) + uSeed * 3.0) + 0.001);
  c *= mix(1.0, 0.35, vSide);
  gl_FragColor = vec4(c, a);
}
`
const INK_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime, uShow, uSeed, uAlpha;
varying vec2 vUv;
varying float vDepth, vSide;
${COMMON}
void main() {
  float a = texture2D(uMap, vUv).a;
  float col = floor(vUv.x * 22.0) / 22.0;                       // se escribe de izquierda a derecha
  float on = step(col, uShow * 1.05 - 0.02);
  float head = on * step(uShow * 1.05 - 0.1, col) * step(uShow, 0.98);
  float flick = 0.86 + 0.14 * step(0.3, h11(floor(uTime * 17.0) + uSeed));
  gl_FragColor = vec4(vec3(0.95, 0.985, 1.0) * (a * (1.25 + head)) * on * flick * uAlpha * smoothstep(0.4, 1.8, vDepth), 1.0);
}
`

/** Dibuja en un lienzo y lo devuelve como textura. */
function ink(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const c = canvas.getContext('2d')!
  c.fillStyle = c.strokeStyle = '#fff'
  c.textBaseline = 'top'
  draw(c)
  const t = new THREE.CanvasTexture(canvas)
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = 4
  return t
}
function type(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number, gap = 0.24) {
  c.font = `600 ${size}px ${FONT}`
  for (const ch of text) { c.fillText(ch, x, y); x += c.measureText(ch).width + size * gap }
}

interface Copy { id: string; name: string; years: string; tag: string; quote: string[]; side: string }

/** Rótulos de un hallazgo: qué se dibuja, tamaño en metros y dónde (x, y, distancia). */
function signs(t: Copy): { map: THREE.Texture; w: number; h: number; at: [number, number, number]; turn?: number; delay: number }[] {
  return [
    { map: ink(1024, 256, (c) => { type(c, t.id, 8, 10, 112, 0.2); type(c, t.name, 12, 146, 50, 0.34) }), w: 3.2, h: 0.8, at: [-1.7, -1.45, 5.6], delay: 0.42 },
    { map: ink(768, 512, (c) => {
        type(c, t.tag, 10, 8, 56, 0.2)
        c.lineWidth = 6
        c.beginPath(); c.moveTo(8, 92); c.lineTo(760, 92); c.lineTo(760, 500); c.lineTo(120, 500); c.lineTo(8, 388); c.closePath(); c.stroke()
        t.quote.forEach((q, i) => type(c, q, 58, 150 + i * 88, 50, 0.2))
      }), w: 2.3, h: 1.53, at: [2.15, -1.05, 5.0], delay: 0.5 },
    { map: ink(1024, 1024, (c) => {                                 // recuadro de selección con cruz
        c.lineWidth = 7; c.strokeRect(40, 40, 944, 944)
        c.lineWidth = 3; c.beginPath(); c.moveTo(512, 400); c.lineTo(512, 624); c.moveTo(400, 512); c.lineTo(624, 512); c.stroke()
      }), w: 3.4, h: 3.4, at: [-0.5, 0.25, 6.3], delay: 0.3 },
    { map: ink(512, 128, (c) => type(c, t.years, 6, 24, 72, 0.22)), w: 1.5, h: 0.375, at: [-1.45, 2.15, 6.2], delay: 0.36 },
    { map: ink(512, 96, (c) => type(c, t.side, 6, 14, 64, 0.2)), w: 1.6, h: 0.3, at: [1.42, 0.3, 6.0], turn: -Math.PI / 2, delay: 0.46 },
    { map: ink(640, 256, (c) => ['LEYENDO', `${t.side}.${t.id.slice(-3)}`, 'ENLACE 0.98'].forEach((q, i) => type(c, q, 6, 8 + i * 80, 52, 0.22))), w: 1.35, h: 0.54, at: [3.2, 1.55, 7.2], delay: 0.55 },
  ]
}

/** Sitio de cada rótulo en pantallas verticales. */
const STACK = [[0, -2.1], [0.2, -1.15], [-0.05, 0.6], [-0.6, 1.95], [1.05, 0.75], [0.6, 2.05]]

const COPY: Copy[] = [
  { id: '8198.78887', name: 'SEÑALES', years: '207.9', tag: 'RED', quote: ['TODO DATO', 'EMPIEZA COMO', 'UNA PREGUNTA.'], side: '1497.8' },
  { id: '1996.4051', name: 'OFICIOS', years: '08.19', tag: 'NEGOCIO', quote: ['CADA NEGOCIO', 'GUARDA UN', 'PATRÓN.'], side: '2154.3' },
]

/** Un hallazgo colocado en `at`, mirando hacia `dir`. */
export function createFind(n: number, atlas: THREE.Texture, at: THREE.Vector3, dir: THREE.Vector3, low: boolean, warm: (t: THREE.Texture) => void) {
  const group = new THREE.Group()
  group.position.copy(at)
  group.quaternion.setFromRotationMatrix(new THREE.Matrix4().lookAt(new THREE.Vector3(), dir, new THREE.Vector3(0, 1, 0)))
  const junk: { dispose(): void }[] = []
  const uTime = { value: 0 }
  const main = new THREE.TextureLoader().load(`/ser/hallazgo-${n + 1}.webp`, warm)
  main.colorSpace = THREE.NoColorSpace
  main.anisotropy = 4
  junk.push(main)
  const r = rng(301 + n * 57)
  const plane = new THREE.PlaneGeometry(1, 1), box = new THREE.BoxGeometry(1, 1, 1)
  junk.push(plane, box)

  const card = (geo: THREE.BufferGeometry, map: THREE.Texture, rect: THREE.Vector4, v: { soft: number; white: number; color: number; gain: number; near: number }) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: CARD_FRAG, transparent: true, depthWrite: false,
      uniforms: {
        uTime, uMap: { value: map }, uRect: { value: rect }, uSeed: { value: r() * 50 }, uAlpha: { value: 0 }, uSoft: { value: v.soft },
        uWhite: { value: v.white }, uColor: { value: v.color }, uGlitch: { value: 0 }, uGain: { value: v.gain }, uNear: { value: v.near },
      },
    })
    junk.push(m)
    const mesh = new THREE.Mesh(geo, m)
    group.add(mesh)
    return { mesh, u: m.uniforms }
  }
  const tile = (k: number, wide: number) => {                       // recorte apaisado de una foto del atlas
    const h = Math.min(1, 1 / wide), w = Math.min(1, wide)
    return new THREE.Vector4(((k % ATLAS) + 0.02 + (1 - w) / 2) / ATLAS, (Math.floor(k / ATLAS) + 0.02 + (1 - h) / 2) / ATLAS, (w * 0.96) / ATLAS, (h * 0.96) / ATLAS)
  }

  const DIST = 9.2, TALL = 7.4
  // el cubo elegido: primero es un cubo entre los demás y luego se abre en la imagen grande
  const full = new THREE.Vector4(0, 0, 1, 1)
  const hero = card(box, main, full, { soft: 0, white: 0, color: 0.45, gain: 1.15, near: 3.2 })
  const heroMesh = hero.mesh
  const quick = [7, 19, 34, 52].map((k) => tile((k + n * 23) % 64, 16 / 9))

  const cards = Array.from({ length: low ? 9 : 15 }, (_, i) => {
    const white = i % 4 === 0, wide = 0.75 + r() * 1.1, h = white ? 0.9 + r() * 1.5 : 0.7 + r() * 1.6
    const far = 3.4 + r() * 10, a = i * 2.399 + r() * 0.8, out = 0.36 + r() * 0.36
    const c = card(plane, atlas, tile(Math.floor(r() * 64), wide), {
      soft: 0.012 + 0.10 * Math.max(0, 1 - far / 8) * r(), white: white ? 0.93 : r() < 0.25 ? 0.4 : 0, color: 0, gain: 0.7 + r() * 0.7, near: 1.8,
    })
    c.mesh.scale.set(h * wide, h, 1)
    return { ...c, x: Math.cos(a) * out * far * 0.95, y: Math.sin(a) * out * far * 0.62, far, delay: 0.26 + r() * 0.3, along: r() < 0.6, drift: (r() - 0.5) * 1.6, white }
  })
  const words = signs(COPY[n]).map((s, i) => {
    const m = new THREE.ShaderMaterial({
      vertexShader: CARD_VERT, fragmentShader: INK_FRAG, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending,
      uniforms: { uTime, uMap: { value: s.map }, uShow: { value: 0 }, uSeed: { value: i * 7 + n }, uAlpha: { value: 0 } },
    })
    const mesh = new THREE.Mesh(plane, m)
    mesh.scale.set(s.w, s.h, 1)
    mesh.rotation.z = s.turn ?? 0
    mesh.renderOrder = 5
    group.add(mesh)
    junk.push(m, s.map)
    return { mesh, u: m.uniforms, ...s }
  })
  group.visible = false

  return {
    group,
    /** k: 0 se acerca · 0.2 lo elige · 0.5 abierto · 1 ya lo atravesó */
    update(time: number, k: number, aspect: number) {
      group.visible = k > 0 && k < 1
      if (!group.visible) return
      uTime.value = time
      const fit = clamp(aspect / 1.6, 0.42, 1.15)                     // en vertical todo se junta al centro
      const open = ss(k, 0.2, 0.44), pop = 1 - Math.pow(1 - open, 3)
      const side = 1.5
      heroMesh.scale.set(lerp(side, TALL * (16 / 9) * Math.max(1, aspect / (16 / 9)), pop), lerp(side, TALL, pop), lerp(side, 0.02, ss(k, 0.18, 0.34)))
      heroMesh.position.set(0, 0, -DIST)
      const turn = 1 - ss(k, 0.02, 0.26)
      heroMesh.rotation.set(turn * 0.9, turn * -2.4, turn * 0.3)
      // cortes rápidos: pasa por varias fotos antes de quedarse con la suya
      const cut = k > 0.17 && k < 0.40 ? Math.floor((k - 0.17) / 0.058) : -1
      hero.u.uMap.value = cut >= 0 && cut < 4 ? atlas : main
      hero.u.uRect.value = cut >= 0 && cut < 4 ? quick[cut] : full
      hero.u.uAlpha.value = ss(k, 0, 0.08)
      hero.u.uGlitch.value = 0.02 + 0.5 * ss(k, 0.14, 0.2) * (1 - ss(k, 0.3, 0.52)) + 0.25 * ss(k, 0.72, 0.9)
      hero.u.uGain.value = 1.05 + 1.1 * Math.max(0, 1 - Math.abs(k - 0.4) / 0.05)
      for (const c of cards) {
        const t = clamp((k - c.delay) / 0.2, 0, 1), e = 1 - Math.pow(1 - t, 4)
        const slide = (1 - e) * 5 + c.drift * (k - 0.5) * 1.5
        c.mesh.position.set((c.x * lerp(0.15, 1, e) + (c.along ? slide * Math.sign(c.x) : 0)) * fit, c.y * lerp(0.15, 1, e) + (c.along ? 0 : slide * Math.sign(c.y)), -c.far)
        c.u.uAlpha.value = e * (c.white ? 0.94 : 0.86) * (0.82 + 0.18 * Math.sin(time * 9 + c.far * 7))
        c.u.uGlitch.value = (1 - e) * 0.5 + 0.015
      }
      for (const [i, s] of words.entries()) {
        const tall = aspect < 0.8                                    // en vertical los rótulos van apilados
        const [x, y] = tall ? STACK[i] : s.at
        s.mesh.position.set(x * (tall ? 1 : fit), y, -s.at[2] - 1.9)
        s.mesh.scale.set(s.w * (tall ? 0.6 : 1), s.h * (tall ? 0.6 : 1), 1)
        s.u.uShow.value = clamp((k - s.delay) / 0.14, 0, 1)
        s.u.uAlpha.value = 1 - ss(k, 0.86, 0.97)
      }
    },
    dispose: () => junk.forEach((j) => j.dispose()),
  }
}

// ── Marcas de búsqueda sobre los bloques ────────────────────────────────────

const TAG_VERT = /* glsl */ `
attribute vec4 iAt;      // posición y tamaño
attribute vec2 iTag;     // casilla del lienzo, azar
uniform float uTime;
varying vec2 vUv, vCell;
varying float vOn, vRnd;
void main() {
  vec4 mv = viewMatrix * vec4(iAt.xyz, 1.0);
  float d = -mv.z;
  // se fija al acercarse: llega grande, se ajusta al bloque y se apaga al pasar
  float lock = 1.0 - smoothstep(13.0, 21.0, d);
  vOn = smoothstep(24.0, 19.0, d) * smoothstep(3.0, 6.5, d);
  mv.xy += (position.xy + vec2(0.18, 0.0)) * iAt.w * vec2(2.0, 1.25) * mix(1.9, 1.0, lock);
  vUv = uv; vCell = vec2(mod(iTag.x, 4.0), floor(iTag.x / 4.0)); vRnd = iTag.y;
  gl_Position = projectionMatrix * mv;
}
`
const TAG_FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime, uAlpha;
varying vec2 vUv, vCell;
varying float vOn, vRnd;
void main() {
  float a = texture2D(uMap, (vCell + vUv) / 4.0).a;
  float blink = step(0.25, fract(uTime * 5.0 + vRnd * 9.0)) + step(0.55, vOn);
  gl_FragColor = vec4(vec3(0.95, 0.985, 1.0) * a * vOn * min(1.0, blink) * uAlpha * 0.95, 1.0);
}
`
const LABELS = ['VOZ', 'PEDIDO', 'AGENDA', 'PRECIO', 'CLIENTE', 'STOCK', 'RUTA', 'PAGO', 'TURNO', 'MENSAJE', 'FACTURA', 'EQUIPO', 'HORARIO', 'RESERVA', 'CATÁLOGO', 'IDEA']

export function createTags(spots: THREE.Vector4[]) {
  const map = ink(2048, 1280, (c) => {
    LABELS.forEach((t, i) => {
      c.save()
      c.translate((i % 4) * 512, (3 - Math.floor(i / 4)) * 320)
      c.lineWidth = 5
      const [x0, y0, x1, y1, k] = [30, 40, 270, 280, 46]             // esquinas del recuadro
      for (const [x, y, sx, sy] of [[x0, y0, 1, 1], [x1, y0, -1, 1], [x0, y1, 1, -1], [x1, y1, -1, -1]]) {
        c.beginPath(); c.moveTo(x + k * sx, y); c.lineTo(x, y); c.lineTo(x, y + k * sy); c.stroke()
      }
      c.lineWidth = 2
      c.beginPath(); c.moveTo(270, 160); c.lineTo(296, 160); c.stroke()
      type(c, t, 304, 128, 30, 0.1)
      type(c, `${(i * 137 + 208) % 997}.${(i * 53 + 11) % 97}`, 304, 172, 24, 0.12)
      c.restore()
    })
  })
  const g = new THREE.InstancedBufferGeometry(), p = new THREE.PlaneGeometry(1, 1)
  g.setIndex(p.index)
  g.setAttribute('position', p.attributes.position)
  g.setAttribute('uv', p.attributes.uv)
  g.setAttribute('iAt', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((s) => s.toArray())), 4))
  g.setAttribute('iTag', new THREE.InstancedBufferAttribute(new Float32Array(spots.flatMap((_, i) => [(i * 7) % 16, (i * 0.618) % 1])), 2))
  g.instanceCount = spots.length
  const uniforms = { uTime: { value: 0 }, uMap: { value: map }, uAlpha: { value: 1 } }
  const m = new THREE.ShaderMaterial({ vertexShader: TAG_VERT, fragmentShader: TAG_FRAG, uniforms, transparent: true, depthWrite: false, depthTest: false, blending: THREE.AdditiveBlending })
  const mesh = new THREE.Mesh(g, m)
  mesh.frustumCulled = false
  mesh.renderOrder = 4
  return { mesh, uniforms, dispose() { g.dispose(); p.dispose(); m.dispose(); map.dispose() } }
}
