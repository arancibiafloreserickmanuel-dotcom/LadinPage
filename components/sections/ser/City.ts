import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { COMMON } from './glsl'
import { createVision, VISION_FOV } from './Vision'
import { createFind, createTags } from './Finds'

/**
 * El mundo de datos por dentro. El ser sale de su taller y busca: sube, cruza, cae, vuelve a subir,
 * se detiene en dos hallazgos y al final ordena los cubos en un muro. Uno de ellos trae la mano.
 */

export const FOV = VISION_FOV
const END_Z = -150                 // donde se detiene la cámara
const WALL_Z = END_Z - 9           // muro de cubos con imágenes
const CUBE = 1.6
const ATLAS = 8                    // el atlas es de 8 × 8 fotos

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

const BLOCK_VERT = /* glsl */ `
uniform float uTime, uStretch;
uniform vec3 uDir;           // hacia dónde vuela la cámara
attribute vec3 iPos, iSize;
attribute vec4 iRnd;
varying vec3 vP, vN, vSize;
varying vec4 vR;
varying float vDepth, vStretch;
${COMMON}
void main() {
  vec3 p = position * iSize;
  vec3 c = iPos;
  // algunos bloques se deslizan una casilla, se paran y encajan
  if (iRnd.w > 0.80) {
    float k = uTime * (0.16 + 0.22 * iRnd.y) + iRnd.x * 20.0;
    float a = h11(floor(k) + iRnd.z * 31.0), b = h11(floor(k) + 1.0 + iRnd.z * 31.0);
    float off = (mix(a, b, smoothstep(0.55, 0.95, fract(k))) - 0.5) * 2.2;
    if (iRnd.z < 0.6) c.z += off; else c.y += off * 0.6;
  }
  vP = p; vN = normal; vSize = iSize; vR = iRnd;
  vec4 w = vec4(c + p, 1.0);
  vStretch = uStretch * (0.3 + 1.7 * iRnd.x);
  w.xyz += uDir * sign(dot(position, uDir)) * vStretch;
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const BLOCK_FRAG = /* glsl */ `
uniform sampler2D uAtlas;
uniform float uTime, uReveal, uFog, uQuiet;
varying vec3 vP, vN, vSize;
varying vec4 vR;
varying float vDepth, vStretch;
${COMMON}
void main() {
  vec3 an = abs(vN);
  vec2 q, hs;
  if (an.x > 0.5) { q = vP.zy; hs = vSize.zy * 0.5; }
  else if (an.y > 0.5) { q = vP.xz; hs = vSize.xz * 0.5; }
  else { q = vP.xy; hs = vSize.xy * 0.5; }
  float px = max(fwidth(q.x), fwidth(q.y));

  // pocos bloques encendidos al principio; luego se va entendiendo el lugar
  float lit = smoothstep(vR.y, vR.y + 0.08, uReveal * 1.08);
  float flick = 0.75 + 0.25 * sin(uTime * (0.6 + vR.x * 2.0) + vR.z * 30.0);

  // canto fino que atrapa la luz
  vec2 e = hs - abs(q);
  float ew = max(0.012, px * 1.1);
  float edge = (1.0 - smoothstep(ew * 0.4, ew * 1.3, min(e.x, e.y))) * min(1.0, 0.018 / px + 0.25);
  float light = 0.012 + 0.05 * an.z + 0.02 * max(0.0, vN.y);
  float grad = 0.5 + 0.5 * (q.y / hs.y);
  light += 0.03 * grad * step(0.5, vR.z);

  // luces: ventanas y renglones de datos
  vec2 grid = vR.z > 0.45 ? vec2(9.0, 13.0) : vec2(5.0, 22.0);
  vec2 g = (q + hs) * grid;
  vec2 cell = floor(g), f = fract(g);
  float hsh = h21(cell + vR.xy * 91.0 + floor(uTime * 0.7 + vR.x * 5.0) * 0.37 * step(0.7, vR.w));
  float on = step(1.0 - 0.34 * vR.x * vR.x - 0.02, hsh);
  float shape = step(0.16, f.x) * step(f.x, 0.84) * step(0.3, f.y) * step(f.y, 0.72);
  float gone = smoothstep(0.25, 0.9, px * grid.y);
  float win = mix(on * shape, 0.10 * vR.x, gone) * (0.35 + 1.9 * fract(hsh * 57.0));

  // unos pocos bloques son placas de luz
  float plate = step(0.972, vR.w) * (0.45 + 0.55 * grad);

  // algunos bloques muestran un recorte de imagen en vez de luces
  vec3 pic = vec3(0.0);
  float has = step(0.60, vR.w) * step(vR.w, 0.685) * step(0.5, an.z) * step(0.45, hs.x);
  if (has > 0.5) {
    float n = floor(vR.z * 64.0);
    vec2 at = (vec2(mod(n, 8.0), floor(n / 8.0)) + 0.5 + q / (hs * 2.0) * 0.94) / 8.0;
    float l = pow(texture2D(uAtlas, at).r, 2.2);
    pic = vec3(mix(l * 0.9, 0.55 + 0.5 * l, step(0.72, vR.x)));       // unos salen quemados, casi blancos
    win = 0.0;
  }

  vec3 col = pic * 0.85 + vec3(light) + vec3(0.9, 0.95, 1.0) * (edge * (0.05 + 0.55 * vR.x * vR.x) + win * 0.85 + plate * 0.9) * flick;
  col *= 1.45 * uQuiet * lit / (1.0 + vStretch * 0.22);
  col *= exp(-vDepth * uFog) * smoothstep(0.2, 1.3, vDepth);
  gl_FragColor = vec4(col, 1.0);
}
`

const CUBE_VERT = /* glsl */ `
attribute vec4 iInfo;     // foto, retraso, -, -
uniform vec3 uSize;       // tamaño real (el cubo principal cambia de proporción)
varying vec3 vO, vON, vWN, vWV;
varying vec4 vInfo;
varying float vDepth;
const float R = 0.07;
void main() {
  // separa esquina y redondeo: así el bisel no se deforma al estirar el cubo
  vec3 core = position - normal * R;
  vec3 p = core / (1.0 - 2.0 * R) * (uSize - 2.0 * R * ${CUBE.toFixed(1)}) + normal * R * ${CUBE.toFixed(1)};
  vO = p; vON = normal; vInfo = iInfo;
  #ifdef USE_INSTANCING
  mat4 m = modelMatrix * instanceMatrix;
  #else
  mat4 m = modelMatrix;
  #endif
  vec4 w = m * vec4(p, 1.0);
  vWN = mat3(m) * normal;
  vWV = cameraPosition - w.xyz;
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const CUBE_FRAG = /* glsl */ `
uniform sampler2D uAtlas, uVideo;
uniform vec3 uSize;
uniform vec2 uCover;       // recorte del video para que llene la cara sin deformarse
uniform float uTime, uHero, uImages, uFog, uFlat, uVideoOn, uDim, uDirt;
varying vec3 vO, vON, vWN, vWV;
varying vec4 vInfo;
varying float vDepth;
${COMMON}
void main() {
  vec3 an = abs(vON);
  vec2 uv; float side;
  if (an.z >= an.x && an.z >= an.y) { uv = vec2(vO.x * sign(vON.z), vO.y) / uSize.xy; side = vON.z > 0.0 ? 0.0 : 1.0; }
  else if (an.x >= an.y) { uv = vec2(-vO.z * sign(vON.x), vO.y) / uSize.zy; side = vON.x > 0.0 ? 2.0 : 3.0; }
  else { uv = vec2(vO.x, -vO.z * sign(vON.y)) / uSize.xz; side = vON.y > 0.0 ? 4.0 : 5.0; }

  vec3 N = normalize(vWN), V = normalize(vWV);
  float fres = pow(1.0 - max(0.0, dot(N, V)), 4.0);
  float bevel = smoothstep(0.04, 0.35, 1.0 - max(an.x, max(an.y, an.z)));
  vec3 r = reflect(-V, N);
  float soft = smoothstep(0.35, 0.95, r.y) * 0.35 + smoothstep(0.6, 0.98, abs(r.x)) * 0.25;

  // la foto se forma por casillas, como datos que llegan
  float show = clamp(uImages * 1.9 - vInfo.y * 0.9, 0.0, 1.0);
  float tile = step(h21(floor((uv + 0.5) * 14.0) + vInfo.x), show * 1.02);
  float scan = tile * (1.0 - show) * 0.8;

  vec3 pic;
  if (uHero > 0.5 && side < 0.5) {
    // la señal llega sucia: renglones corridos y colores separados que se van juntando
    float row = floor(uv.y * 42.0), beat = floor(uTime * 12.0);
    float slip = (h21(vec2(row, beat)) - 0.5) * 0.30 * uDirt * step(0.6, h21(vec2(row + 3.0, beat)));
    vec2 vt = uv * uCover + 0.5 + vec2(slip, 0.0);
    float split = 0.022 * uDirt;
    vec3 v = vec3(texture2D(uVideo, vt + vec2(split, 0.0)).r, texture2D(uVideo, vt).g, texture2D(uVideo, vt - vec2(split, 0.0)).b);
    v *= 1.0 - 0.25 * uDirt * step(0.5, fract(uv.y * 120.0));
    pic = pow(v, vec3(2.2));
    // deshace el revelado final para que el video salga con sus tonos exactos
    pic = -log(1.0 - min(pic, vec3(0.985))) / 1.35;
    pic *= uVideoOn;
  } else {
    float n = mod(floor(vInfo.x + 0.5) + side * 7.0, ${(ATLAS * ATLAS).toFixed(1)});
    vec2 at = (vec2(mod(n, ${ATLAS.toFixed(1)}), floor(n / ${ATLAS.toFixed(1)})) + 0.03 + (uv + 0.5) * 0.94) / ${ATLAS.toFixed(1)};
    vec2 dx = dFdx(uv) * 0.94 / ${ATLAS.toFixed(1)}, dy = dFdy(uv) * 0.94 / ${ATLAS.toFixed(1)};
    pic = pow(textureGrad(uAtlas, at, dx, dy).rgb, vec3(2.2)) * mix(0.30, 0.42, uHero);
  }
  float face = 1.0 - bevel;
  vec3 glass = vec3(0.010) + vec3(0.9, 0.95, 1.0) * (soft * 0.10 + fres * 0.35 + bevel * (0.14 + soft * 0.7));
  vec3 col = glass * (1.0 - uFlat) + (pic * tile + scan * vec3(0.5)) * mix(face, 1.0, uFlat);
  col *= mix(exp(-vDepth * uFog) * smoothstep(0.15, 0.9, vDepth), 1.0, max(uFlat, uHero * uFlat));
  gl_FragColor = vec4(col * mix(uDim, 1.0, uHero), 1.0);
}
`

// ── El recorrido ────────────────────────────────────────────────────────────

const P = (x: number, y: number, z: number) => new THREE.Vector3(x, y, z)
const START = 15
const POINTS = [
  P(0, 0, START), P(0, 0, 6), P(0, 0, -5), P(0, 0.6, -16),             // cruza el taller
  P(1, 8, -26), P(4, 17, -35),                                         // sube
  P(7, 20.5, -45), P(9, 21, -57),                                      // primer hallazgo
  P(15, 20, -65), P(23, 14, -70),                                      // a un lado
  P(28, 3, -77), P(28, -7, -86),                                       // cae
  P(25, -10.5, -97), P(20.5, -10.8, -109),                             // segundo hallazgo
  P(13, -6.5, -118), P(4, -1.2, -128), P(0, 0, -138), P(0, 0, END_Z), P(0, 0, END_Z - 10), // vuelve a subir, hasta el muro
]
const curve = new THREE.CatmullRomCurve3(POINTS, false, 'centripetal')
curve.arcLengthDivisions = 900
const TOTAL = curve.getLength()
const LENGTHS = curve.getLengths()
/** Metros recorridos al llegar al punto i (admite decimales). */
const arcAt = (i: number) => {
  const k = (i / (POINTS.length - 1)) * 900, a = Math.floor(k), b = Math.min(900, a + 1)
  return LENGTHS[a] + (LENGTHS[b] - LENGTHS[a]) * (k - a)
}
const at = (arc: number, out = new THREE.Vector3()) => curve.getPointAt(Math.min(1, Math.max(0, arc / TOTAL)), out)

// Scroll → punto del recorrido: frena para mirar y acelera para buscar.
const KEYS: [number, number][] = [
  [0.15, 0], [0.262, 0.42], [0.335, 2.6], [0.378, 4], [0.430, 6], [0.505, 6.13], [0.545, 6.62], [0.572, 7.3], [0.612, 9.6], [0.652, 12], [0.715, 12.13], [0.748, 12.62], [0.772, 13.3], [0.806, 15.3], [0.845, 17], [1, 17],
]
const FINDS: [number, number, number][] = [[0.405, 0.572, 6], [0.628, 0.772, 12]]   // desde, hasta, punto
const KX = KEYS.map((k) => k[0]), KY = KEYS.map((k) => arcAt(k[1]))
// pendientes de una curva monótona: nunca retrocede ni da tirones
const SLOPE = KY.map((_, i) => (KY[i + 1] - KY[i]) / (KX[i + 1] - KX[i]))
const TAN = KY.map((_, i) => {
  const a = SLOPE[i - 1], b = SLOPE[i]
  return i === 0 || i === KY.length - 1 || a * b <= 0 ? 0 : (2 * a * b) / (a + b)
})
function travel(q: number) {
  if (q <= KX[0]) return KY[0]
  let i = 0
  while (i < KX.length - 2 && q > KX[i + 1]) i++
  const h = KX[i + 1] - KX[i], t = Math.min(1, (q - KX[i]) / h), t2 = t * t, t3 = t2 * t
  return (2 * t3 - 3 * t2 + 1) * KY[i] + (t3 - 2 * t2 + t) * h * TAN[i] + (3 * t2 - 2 * t3) * KY[i + 1] + (t3 - t2) * h * TAN[i + 1]
}
// Miradas: gira la cabeza de golpe, como quien busca (scroll, giro, inclinación)
const LOOKS: [number, number, number][] = [
  [0.335, 0, 0], [0.352, 0.34, 0.10], [0.372, -0.30, 0.16], [0.392, 0.16, -0.12], [0.412, 0, 0],
  [0.566, 0, 0], [0.582, 0.42, 0.05], [0.600, -0.20, -0.22], [0.622, 0.26, 0.10], [0.638, 0, 0],
  [0.765, 0, 0], [0.780, -0.36, 0.12], [0.797, 0.30, -0.10], [0.815, 0, 0],
]
function look(q: number) {
  for (let i = 1; i < LOOKS.length; i++) {
    const [a, y0, p0] = LOOKS[i - 1], [b, y1, p1] = LOOKS[i]
    if (q >= a && q <= b) { const t = ss((q - a) / (b - a), 0.1, 0.9); return [lerp(y0, y1, t), lerp(p0, p1, t)] }
  }
  return [0, 0]
}

const ss = THREE.MathUtils.smoothstep
const lerp = THREE.MathUtils.lerp

/** Hueco libre alrededor del camino: estrecho al volar, amplio en los hallazgos y ante el muro. */
function room(arc: number) {
  let r = 3.1
  for (const [, , i] of FINDS) { const a = arcAt(i); r += 4.6 * ss(arc, a - 5, a + 3) * (1 - ss(arc, a + 12, a + 19)) }
  return r + 6.6 * ss(arc, arcAt(15), arcAt(16.4))
}

function buildBlocks(low: boolean) {
  const r = rng(29)
  const pos: number[] = [], size: number[] = [], rnd: number[] = []
  const tags: THREE.Vector4[] = []
  const put = (x: number, y: number, z: number, s: number) => {
    // piezas alargadas en un eje: rompe la cuadrícula sin dejar de encajar
    const k = r(), long = 1 + r() * 1.3
    pos.push(x, y, z)
    size.push(s * 0.955 * (k < 0.33 ? long : 1), s * 0.955 * (k >= 0.33 && k < 0.6 ? long : 1), s * 0.955 * (k >= 0.6 ? long : 1))
    rnd.push(r(), r(), r(), r())
  }
  const split = (x: number, y: number, z: number, s: number, near: number) => {
    // cerca del camino las piezas son más pequeñas; al fondo, bloques grandes
    if (s > 0.5 && r() < (s > 1.5 ? (near < 2 ? 0.92 : 0.5) : low ? 0.03 : near < 1.6 ? 0.20 : 0.04)) {
      const h = s / 2
      for (let i = 0; i < 8; i++) if (r() < 0.60) split(x + (i & 1 ? h : -h) / 2, y + (i & 2 ? h : -h) / 2, z + (i & 4 ? h : -h) / 2, h, near)
    } else put(x, y, z, s)
  }
  const C = 2.2, DEEP = low ? 2.9 : 4.4
  const samples: { p: THREE.Vector3; r: number }[] = []
  for (let a = arcAt(2.2); a <= TOTAL; a += 1.1) samples.push({ p: at(a), r: room(a) })
  const seen = new Set<string>()
  samples.forEach(({ p, r: rad }, n) => {
    const m = Math.ceil((rad + DEEP) / C), cx = Math.round(p.x / C), cy = Math.round(p.y / C), cz = Math.round(p.z / C)
    for (let i = -m; i <= m; i++) for (let j = -m; j <= m; j++) for (let k = -m; k <= m; k++) {
      const key = `${cx + i},${cy + j},${cz + k}`
      if (seen.has(key)) continue
      const x = (cx + i) * C, y = (cy + j) * C, z = (cz + k) * C
      let gap = 1e9                                                   // distancia al borde del hueco
      for (let q = Math.max(0, n - 14); q < Math.min(samples.length, n + 15); q++) {
        const o = samples[q]
        gap = Math.min(gap, Math.hypot(x - o.p.x, y - o.p.y, z - o.p.z) - o.r)
      }
      if (gap < 1.1 || gap > DEEP || z > -7) { if (gap < 1.1) seen.add(key); continue }
      seen.add(key)
      if (r() < 0.86) split(x, y, z, C, gap)
      if (gap < 1.9 && r() < 0.05 && z > END_Z + 18) tags.push(new THREE.Vector4(x, y, z, 1.1 + r() * 0.9))
    }
    // piezas sueltas en el aire, siempre fuera del paso de la cámara
    for (let i = 0; i < 2; i++) {
      const a = r() * Math.PI * 2, d = rad * (0.72 + r() * 0.3)
      const s = 0.1 + r() * 0.3
      if (p.z < -9) put(p.x + Math.cos(a) * d, p.y + Math.sin(a) * d, p.z + r(), s)
    }
  })
  const g = new THREE.InstancedBufferGeometry()
  const box = new THREE.BoxGeometry(1, 1, 1)
  g.setIndex(box.index)
  g.setAttribute('position', box.attributes.position)
  g.setAttribute('normal', box.attributes.normal)
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('iSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 3))
  g.setAttribute('iRnd', new THREE.InstancedBufferAttribute(new Float32Array(rnd), 4))
  g.instanceCount = pos.length / 3
  return { geometry: g, tags }
}

export function createCity(atlas: THREE.Texture, video: THREE.Texture, low: boolean, warm: (t: THREE.Texture) => void) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x000000)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 120)
  const shared = {
    uTime: { value: 0 }, uStretch: { value: 0 }, uReveal: { value: 0 }, uFog: { value: 0.045 }, uImages: { value: 0 }, uDim: { value: 1 }, uQuiet: { value: 1 },
    uDir: { value: new THREE.Vector3(0, 0, 1) }, uAtlas: { value: atlas },
  }

  const vision = createVision(START, warm)
  scene.add(vision.mesh)
  const { geometry: blocks, tags: spotsNear } = buildBlocks(low)
  const blockMat = new THREE.ShaderMaterial({ vertexShader: BLOCK_VERT, fragmentShader: BLOCK_FRAG, uniforms: shared })
  const city = new THREE.Mesh(blocks, blockMat)
  city.frustumCulled = false
  scene.add(city)
  const tags = createTags(spotsNear)
  scene.add(tags.mesh)
  const finds = FINDS.map(([, , i], n) => {
    const a = at(arcAt(i))
    const f = createFind(n, atlas, a, at(arcAt(i + 0.8)).sub(a).normalize(), low, warm)
    scene.add(f.group)
    return f
  })

  // ── Muro de cubos con imágenes ──
  const COLS = 3, ROWS = 3, GAP = CUBE * 1.12     // pocos: ocho y el que trae la mano
  const spots: { x: number; y: number; z: number; from: THREE.Vector3; delay: number; turn: number }[] = []
  const r = rng(77)
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const x = (i - (COLS - 1) / 2) * GAP, y = (j - (ROWS - 1) / 2) * GAP
      if (!x && !y) continue                      // hueco del cubo principal
      const a = Math.floor(r() * 4)
      const from = new THREE.Vector3(a === 0 ? 1 : a === 1 ? -1 : 0, a === 2 ? 1 : a === 3 ? -1 : 0, 0.6 + r()).multiplyScalar(4 + r() * 8)
      spots.push({ x, y, z: WALL_Z + (r() - 0.5) * 0.9, from, delay: r(), turn: r() < 0.3 ? (r() < 0.5 ? 1 : -1) : 0 })
    }
  const cubeGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.07)
  cubeGeo.setAttribute('iInfo', new THREE.InstancedBufferAttribute(
    new Float32Array(spots.flatMap((s, i) => [(i * 13 + 5) % 64, s.delay, 0, 0])), 4))
  const cubeUniforms = (hero: boolean) => ({
    ...shared,
    uSize: { value: new THREE.Vector3(CUBE, CUBE, CUBE) },
    uHero: { value: hero ? 1 : 0 }, uDirt: { value: 0 }, uFlat: { value: 0 }, uVideoOn: { value: 0 },
    uVideo: { value: video }, uCover: { value: new THREE.Vector2(1, 1) },
  })
  const cubeMat = (hero: boolean) => new THREE.ShaderMaterial({ vertexShader: CUBE_VERT, fragmentShader: CUBE_FRAG, uniforms: cubeUniforms(hero) })
  const wallMat = cubeMat(false)
  const wall = new THREE.InstancedMesh(cubeGeo, wallMat, spots.length)
  wall.frustumCulled = false
  scene.add(wall)

  const heroGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.07)
  heroGeo.setAttribute('iInfo', new THREE.Float32BufferAttribute(new Float32Array(heroGeo.attributes.position.count * 4).fill(0).map((_, i) => (i % 4 === 0 ? 21 : 0)), 4))
  const heroMat = cubeMat(true)
  const hero = new THREE.Mesh(heroGeo, heroMat)
  hero.frustumCulled = false
  scene.add(hero)

  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), one = new THREE.Vector3(1, 1, 1)
  const state = { arc: 0, speed: 0 }
  const here = new THREE.Vector3(), ahead = new THREE.Vector3(), UP = new THREE.Vector3(0, 1, 0), turn = new THREE.Quaternion(), idle = { x: 0, y: 0 }

  return {
    scene,
    camera,
    /** q: recorrido completo 0..1 · come: el cubo se acerca 0..1 */
    update(time: number, dt: number, q0: number, come: number, videoAspect: number, pointer: { x: number; y: number }) {
      const u = shared
      u.uTime.value = tags.uniforms.uTime.value = time
      const arc = travel(q0)
      const v = Math.abs(arc - state.arc) / Math.max(dt, 1e-3)
      state.arc = arc
      state.speed = THREE.MathUtils.damp(state.speed, Math.min(v, 90), 7, dt)
      u.uStretch.value = Math.min(3.0, Math.max(0, state.speed - 2.5) * 0.05)
      u.uReveal.value = lerp(0.05, 1, ss(q0, 0.25, 0.42))
      u.uImages.value = ss(q0, 0.785, 0.852)
      u.uQuiet.value = 1 - ss(q0, 0.79, 0.845)                 // el mundo se apaga: quedan solo unos pocos cubos
      u.uDim.value = 1 - 0.72 * ss(come, 0.05, 0.6)            // el muro se apaga y queda el cubo

      // la cámara mira hacia donde va, con giros de cabeza al buscar
      at(arc, here)
      at(Math.min(TOTAL, arc + 5.5), ahead)
      u.uDir.value.copy(ahead).sub(here).normalize()
      const free = 1 - come, calm = (1 - ss(q0, 0.8, 0.845)) * ss(q0, 0.27, 0.36)
      camera.position.copy(here)
      camera.position.y += Math.sin(time * 0.5) * 0.05 * free
      camera.up.copy(UP)
      camera.lookAt(here.add(u.uDir.value.clone().multiplyScalar(10)))
      const [yaw, pitch] = look(q0)
      // aun quieta sigue viva: pequeños cambios de punto de mira
      const beat = Math.floor(time * 0.9)
      idle.x = THREE.MathUtils.damp(idle.x, Math.sin(beat * 12.9) * 0.035, 6, dt)
      idle.y = THREE.MathUtils.damp(idle.y, Math.sin(beat * 7.7) * 0.022, 6, dt)
      camera.quaternion.multiply(turn.setFromEuler(e.set(pitch + idle.y * calm + pointer.y * 0.04 * free, yaw + idle.x * calm - pointer.x * 0.06 * free, -yaw * 0.35 + Math.sin(arc * 0.05) * 0.10 * calm)))
      camera.translateX(pointer.x * 0.22 * free)
      camera.translateY(pointer.y * 0.14 * free)

      vision.update(time, camera.aspect, ss(q0, 0.145, 0.225), THREE.MathUtils.clamp((q0 - 0.245) / 0.095, 0, 1), Math.min(2.2, state.speed * 0.05))
      finds.forEach((f, i) => f.update(time, (q0 - FINDS[i][0]) / (FINDS[i][1] - FINDS[i][0]), camera.aspect))
      const busy = FINDS.reduce((m, [a, b]) => Math.max(m, ss(q0, a + 0.02, a + 0.04) * (1 - ss(q0, b - 0.02, b))), 0)
      tags.uniforms.uAlpha.value = ss(q0, 0.30, 0.34) * (1 - ss(q0, 0.80, 0.83)) * (1 - busy)
      city.visible = q0 > 0.2 && q0 < 0.846
      wall.visible = hero.visible = q0 > 0.74

      // los cubos del muro llegan, encajan y algunos giran
      const dock = ss(q0, 0.75, 0.848)
      spots.forEach((s, i) => {
        const k = 1 - Math.pow(1 - THREE.MathUtils.clamp(dock * 1.7 - s.delay * 0.7, 0, 1), 3)
        const step = Math.floor(time * 0.22 + s.delay * 6)
        const spin = s.turn * (step + ss(time * 0.22 + s.delay * 6 - step, 0.62, 1)) * (Math.PI / 2)
        p.set(s.x + s.from.x * (1 - k), s.y + s.from.y * (1 - k), s.z + s.from.z * (1 - k) - come * 2.5)
        q.setFromEuler(e.set((1 - k) * s.turn * 2, spin, 0))
        wall.setMatrixAt(i, m.compose(p, q, one))
      })
      wall.instanceMatrix.needsUpdate = true

      // ── El cubo principal: se separa, avanza girando y llena la pantalla ──
      const aspect = camera.aspect
      const over = 1.16                                          // el bisel queda fuera de la pantalla
      const face = CUBE * over
      const fit = CUBE / 2 / Math.tan((FOV * Math.PI) / 360)     // distancia a la que la cara llena la vista
      const out = ss(come, 0, 0.3)
      const near = ss(come, 0.14, 0.94)
      const flat = ss(come, 0.72, 0.95)
      const wide = ss(come, 0.55, 0.92)
      const size = heroMat.uniforms.uSize.value as THREE.Vector3
      size.set(lerp(CUBE, face * Math.max(aspect, 0.2), wide), lerp(CUBE, face, wide), CUBE)
      const endZ = END_Z - fit - CUBE / 2
      const far = WALL_Z + out * 2
      // avance a ritmo constante de tamaño: no da un salto al final
      const dStart = END_Z - far, dEnd = END_Z - endZ
      const zed = END_Z - dStart * Math.pow(dEnd / dStart, near)
      const sway = Math.sin(near * Math.PI)
      hero.position.set(sway * 0.75, sway * 0.28, zed)
      hero.rotation.set(sway * 0.42, (1 - ss(come, 0.08, 0.86)) * -Math.PI * 2 + sway * 0.12, sway * -0.12)
      heroMat.uniforms.uFlat.value = flat
      heroMat.uniforms.uVideoOn.value = 1
      const dirt = ss(come, 0.10, 0.34) * (1 - ss(come, 0.58, 0.88))
      heroMat.uniforms.uDirt.value = dirt
      const faceAspect = size.x / size.y
      const cover = heroMat.uniforms.uCover.value as THREE.Vector2
      // al final el video queda a la medida exacta de la pantalla
      cover.set(faceAspect > videoAspect ? 1 : faceAspect / videoAspect, faceAspect > videoAspect ? videoAspect / faceAspect : 1)
      cover.multiplyScalar(lerp(1, over, wide))
      return { speed: state.speed, flat, dirt, busy }
    },
    dispose() {
      finds.forEach((f) => f.dispose())
      vision.dispose()
      tags.dispose()
      ;[blocks, blockMat, cubeGeo, wallMat, heroGeo, heroMat, wall].forEach((x) => x.dispose())
    },
  }
}
