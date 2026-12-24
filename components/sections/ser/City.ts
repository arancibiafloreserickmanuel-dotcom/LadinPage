import * as THREE from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { COMMON } from './glsl'

/** El mundo de datos: un cañón de bloques, un muro de cubos con imágenes y el cubo que se acerca. */

export const FOV = 50
export const END_Z = -120          // donde se detiene la cámara
const WALL_Z = END_Z - 9           // muro de cubos con imágenes
const CUBE = 1.6
const ATLAS = 8                    // el atlas es de 8 × 8 fotos

const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

const BLOCK_VERT = /* glsl */ `
uniform float uTime, uStretch;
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
  w.z += sign(position.z) * vStretch;
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const BLOCK_FRAG = /* glsl */ `
uniform float uTime, uReveal, uFog;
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

  vec3 col = vec3(light) + vec3(0.9, 0.95, 1.0) * (edge * (0.05 + 0.55 * vR.x * vR.x) + win * 0.85 + plate * 0.9) * flick;
  col *= lit / (1.0 + vStretch * 0.35);
  col *= exp(-vDepth * uFog) * smoothstep(0.2, 1.3, vDepth);
  gl_FragColor = vec4(col, 1.0);
}
`

const CUBE_VERT = /* glsl */ `
attribute vec4 iInfo;     // foto, retraso, -, -
uniform vec3 uSize;       // tamaño real (el cubo principal cambia de proporción)
uniform float uHero;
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
uniform float uTime, uHero, uImages, uFog, uFlat, uVideoOn, uDim;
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
    vec3 v = texture2D(uVideo, uv * uCover + 0.5).rgb;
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

function buildBlocks(low: boolean) {
  const r = rng(29)
  const pos: number[] = [], size: number[] = [], rnd: number[] = []
  const put = (x: number, y: number, z: number, sx: number, sy: number, sz: number) => {
    pos.push(x, y, z)
    size.push(sx * 0.955, sy * 0.955, sz * 0.955)
    rnd.push(r(), r(), r(), r())
  }
  // cada casilla se parte en bloques más pequeños, como piezas que encajan
  const split = (u: number, v: number, s: number, out: (u: number, v: number, s: number) => void) => {
    if (s > 1.5 ? r() < 0.88 : s > 0.75 ? r() < (low ? 0.3 : 0.62) : s > 0.4 && !low && r() < 0.16) {
      const h = s / 2
      for (const [a, b] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) split(u + (a * h) / 2, v + (b * h) / 2, h, out)
    } else out(u, v, s)
  }
  const C = 2.2
  for (let z = 6; z > END_Z - 26; z -= C) {
    const hall = THREE.MathUtils.smoothstep(-z, -END_Z - 34, -END_Z - 8)
    const W = 3.1 + hall * 5.5
    const H = 4.2 + hall * 2.6
    for (const sx of [-1, 1])
      for (let y = -9.9; y <= 10; y += C) {
        const back = Math.sin(z * 0.23 + sx * 2) * 0.9 + Math.sin(y * 0.6 + z * 0.11) * 0.8 + 1.2
        split(z, y, C, (u, v, s) => {
          const d = s * (0.7 + r() * 1.7)
          put(sx * (W + back + r() * 0.9 + d / 2), v, u, d, s, s)
        })
      }
    for (const sy of [-1, 1])
      for (let x = -W - 1; x <= W + 1; x += C) {
        const back = Math.sin(z * 0.31 + sy) * 0.6 + Math.cos(x * 0.8 + z * 0.17) * 0.6 + 0.9
        split(x, z, C, (u, v, s) => {
          const d = s * (0.7 + r() * 1.9)
          put(u, sy * (H + back + r() * 0.7 + d / 2), v, s, d, s)
        })
      }
    // piezas sueltas en el aire, siempre fuera del paso de la cámara
    for (let i = 0; i < 3; i++) {
      const a = r() * Math.PI * 2, s = 0.12 + r() * 0.34
      put(Math.cos(a) * (2.1 + r() * 0.8 + hall * 3), Math.sin(a) * (2.3 + r() * 1.2 + hall * 2.5), z + r() * C, s, s, s)
    }
  }
  const g = new THREE.InstancedBufferGeometry()
  const box = new THREE.BoxGeometry(1, 1, 1)
  g.setIndex(box.index)
  g.setAttribute('position', box.attributes.position)
  g.setAttribute('normal', box.attributes.normal)
  g.setAttribute('iPos', new THREE.InstancedBufferAttribute(new Float32Array(pos), 3))
  g.setAttribute('iSize', new THREE.InstancedBufferAttribute(new Float32Array(size), 3))
  g.setAttribute('iRnd', new THREE.InstancedBufferAttribute(new Float32Array(rnd), 4))
  g.instanceCount = pos.length / 3
  return g
}

const ss = THREE.MathUtils.smoothstep
const lerp = THREE.MathUtils.lerp

export function createCity(atlas: THREE.Texture, video: THREE.Texture, low: boolean) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x000000)
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.08, 120)
  const shared = {
    uTime: { value: 0 }, uStretch: { value: 0 }, uReveal: { value: 0 }, uFog: { value: 0.045 }, uImages: { value: 0 }, uDim: { value: 1 },
  }

  const blocks = buildBlocks(low)
  const blockMat = new THREE.ShaderMaterial({ vertexShader: BLOCK_VERT, fragmentShader: BLOCK_FRAG, uniforms: shared })
  const city = new THREE.Mesh(blocks, blockMat)
  city.frustumCulled = false
  scene.add(city)

  // ── Muro de cubos con imágenes ──
  const COLS = 9, ROWS = 5, GAP = CUBE * 1.05
  const spots: { x: number; y: number; z: number; from: THREE.Vector3; delay: number; turn: number }[] = []
  const r = rng(77)
  for (let j = 0; j < ROWS; j++)
    for (let i = 0; i < COLS; i++) {
      const x = (i - (COLS - 1) / 2) * GAP, y = (j - (ROWS - 1) / 2) * GAP
      if (!x && !y) continue                      // hueco del cubo principal
      const a = Math.floor(r() * 4)
      const from = new THREE.Vector3(a === 0 ? 1 : a === 1 ? -1 : 0, a === 2 ? 1 : a === 3 ? -1 : 0, 0.6 + r()).multiplyScalar(3 + r() * 6)
      spots.push({ x, y, z: WALL_Z + (r() - 0.5) * 0.9, from, delay: r(), turn: r() < 0.3 ? (r() < 0.5 ? 1 : -1) : 0 })
    }
  const cubeGeo = new RoundedBoxGeometry(1, 1, 1, 3, 0.07)
  cubeGeo.setAttribute('iInfo', new THREE.InstancedBufferAttribute(
    new Float32Array(spots.flatMap((s, i) => [(i * 13 + 5) % 64, s.delay, 0, 0])), 4))
  const cubeUniforms = (hero: boolean) => ({
    ...shared,
    uSize: { value: new THREE.Vector3(CUBE, CUBE, CUBE) },
    uHero: { value: hero ? 1 : 0 }, uFlat: { value: 0 }, uVideoOn: { value: 0 },
    uAtlas: { value: atlas }, uVideo: { value: video }, uCover: { value: new THREE.Vector2(1, 1) },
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
  const state = { z: 0, speed: 0 }

  return {
    scene,
    camera,
    /** trip: viaje por la ciudad 0..1 · come: el cubo se acerca 0..1 */
    update(time: number, dt: number, trip: number, come: number, videoAspect: number, pointer: { x: number; y: number }) {
      const u = shared
      u.uTime.value = time
      const eased = ss(Math.pow(trip, 1.25), 0, 1)
      const z = lerp(0, END_Z, eased) - Math.sin(time * 0.3) * 0.15 * (1 - come)
      const v = Math.abs(z - state.z) / Math.max(dt, 1e-3)
      state.z = z
      state.speed = THREE.MathUtils.damp(state.speed, Math.min(v, 90), 7, dt)
      u.uStretch.value = Math.min(3.2, Math.max(0, state.speed - 2.5) * 0.055)
      u.uReveal.value = lerp(0.035, 1, ss(trip, 0.06, 0.5))
      u.uImages.value = ss(trip, 0.7, 0.97)
      u.uDim.value = 1 - 0.72 * ss(come, 0.05, 0.6)            // el muro se apaga y queda el cubo

      const calm = 1 - ss(trip, 0.78, 1)
      camera.position.set(
        Math.sin(z * 0.055) * 0.9 * calm + pointer.x * 0.25 * (1 - come),
        Math.cos(z * 0.043) * 0.6 * calm * ss(trip, 0, 0.2) + pointer.y * 0.18 * (1 - come), z)
      camera.rotation.set(
        Math.sin(z * 0.043) * 0.03 * calm,
        -Math.cos(z * 0.055) * 0.06 * calm,
        Math.sin(z * 0.032) * 0.22 * calm)

      // los cubos del muro llegan, encajan y algunos giran
      const dock = ss(trip, 0.62, 0.99)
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
      const dStart = camera.position.z - far, dEnd = camera.position.z - endZ
      const zed = camera.position.z - dStart * Math.pow(dEnd / dStart, near)
      const arc = Math.sin(near * Math.PI)
      hero.position.set(arc * 0.75, arc * 0.28, zed)
      hero.rotation.set(arc * 0.42, (1 - ss(come, 0.08, 0.86)) * -Math.PI * 2 + arc * 0.12, arc * -0.12)
      heroMat.uniforms.uFlat.value = flat
      heroMat.uniforms.uVideoOn.value = 1
      const faceAspect = size.x / size.y
      const cover = heroMat.uniforms.uCover.value as THREE.Vector2
      // al final el video queda a la medida exacta de la pantalla
      cover.set(faceAspect > videoAspect ? 1 : faceAspect / videoAspect, faceAspect > videoAspect ? videoAspect / faceAspect : 1)
      cover.multiplyScalar(lerp(1, over, wide))
      return { speed: state.speed, flat }
    },
    dispose() {
      ;[blocks, blockMat, cubeGeo, wallMat, heroGeo, heroMat, wall].forEach((x) => x.dispose())
    },
  }
}
