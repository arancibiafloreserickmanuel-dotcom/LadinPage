import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { createBeing } from './Being'
import { buildBlocks, createCity } from './City'
import { loadTexture } from './texture'

const { clamp, damp, lerp, smoothstep: ss } = THREE.MathUtils

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'

/** El rayo negro que dispara el ser: brazos quebrados que salen del núcleo y tapan la pantalla. */
const HOLE = /* glsl */ `
float hh(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
float vn(vec2 p) {
  vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hh(i), hh(i + vec2(1, 0)), f.x), mix(hh(i + vec2(0, 1)), hh(i + vec2(1, 1)), f.x), f.y);
}
// un juego de n rayos: cada uno con sus propios quiebres rectos, fino y afilado hacia la punta
float arms(float a, float r, float open, float n, float seed, float thick) {
  float x = a / 6.2831853 * n, id = mod(floor(x), n) + seed;
  float s = r / (0.10 + 0.25 * open), i = floor(s * 2.2), j = floor(s * 7.0);
  float bend = (mix(hh(vec2(i, id)), hh(vec2(i + 1.0, id)), fract(s * 2.2)) - 0.5) * 0.5
             + (mix(hh(vec2(j, id + 40.0)), hh(vec2(j + 1.0, id + 40.0)), fract(s * 7.0)) - 0.5) * 0.14;
  float off = abs(fract(x) - 0.5 - (hh(vec2(id, 9.0)) - 0.5) * 0.3 - bend * min(1.0, s)) / n * 6.2831853 * r;
  float len = open * (0.8 + 5.0 * hh(vec2(id, 2.0)));
  float w = thick * (0.45 + 0.55 * hh(vec2(id, 5.0))) * min(1.0, open * 6.0) * (1.0 - r / len);
  return w <= 0.0013 ? -9.0 : (w - off) / w * 0.6;
}
// > 0 dentro de lo negro; el valor crece hacia dentro
float bolt(vec2 q, float open) {
  float r = length(q) + 1e-5, a = atan(q.y, q.x);
  float edge = open * (mix(0.05, 0.42, smoothstep(0.25, 1.3, open)) + 0.14 * vn(q / r * 2.0 + 20.0) * smoothstep(0.1, 0.9, open)
    + (0.30 * pow(vn(q / r * 16.0 + 31.0), 3.0) + 0.42 * pow(vn(q / r * 34.0 + 8.0), 5.0)) * smoothstep(0.35, 0.8, open));   // se abre en astillas
  float core = (edge - r) / max(0.02, open * 0.24);
  return max(core, max(arms(a, r, open, 9.0, 3.0, 0.0165), arms(a, r, open, 16.0, 60.0, 0.0075)));
}
`
/** Junta el ser y el mundo de datos: el segundo se ve dentro del rayo negro. */
const JOIN = /* glsl */ `
uniform sampler2D uA, uB;
uniform float uHole, uAspect;
uniform vec2 uCenter;
varying vec2 vUv;
${HOLE}
void main() {
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0) - uCenter;
  float k = uHole <= 0.0 ? -9.0 : bolt(q, uHole);
  float in_ = smoothstep(0.0, 0.35, k);
  vec3 a = uHole > 2.4 ? vec3(0.0) : texture2D(uA, vUv).rgb;
  vec3 b = uHole <= 0.0 ? vec3(0.0) : texture2D(uB, vUv).rgb;
  // un solo punto roto, al difuminarse el resplandor, dejaría la pantalla en negro
  a = min(max(a, 0.0), 60.0); b = min(max(b, 0.0), 60.0);
  // filo plateado del rayo
  float rim = exp(-pow((k - 0.1) * 5.0, 2.0)) * (1.0 - smoothstep(0.5, 1.6, uHole)) * 0.8;
  gl_FragColor = vec4(a * (1.0 - in_) + b * in_ + rim * vec3(0.93, 0.965, 1.0), 1.0);
}
`
/** Revelado final: estela radial con la velocidad, tono y grano. */
const FINAL = /* glsl */ `
uniform sampler2D uT;
uniform float uBlur, uTime, uClean, uHole, uAspect, uCrush, uChroma, uWarp, uSlip, uFlash;
uniform vec4 uShake;       // desplazamiento, giro y empujón de la cámara al caer el rayo
uniform vec2 uCenter;
varying vec2 vUv;
${HOLE}
void main() {
  vec2 d = vUv - 0.5;
  float n = hh(gl_FragCoord.xy + fract(uTime) * 61.0);
  float cs = cos(uShake.z), sn = sin(uShake.z);
  d.x *= uAspect; d = mat2(cs, -sn, sn, cs) * d; d.x /= uAspect;
  d = d * (1.0 - uShake.w) + uShake.xy;
  // lente: curva los bordes sin salirse de la imagen
  float rr = dot(d, d);
  d *= (1.0 + uWarp * rr) / (1.0 + uWarp * 0.5);
  // franjas que se corren de sitio cuando llega una señal
  float row = floor(vUv.y * 26.0), beat = floor(uTime * 13.0);
  d.x += (hh(vec2(row, beat)) - 0.5) * 0.10 * uSlip * step(0.80, hh(vec2(row + 5.0, beat)));
  vec3 c = vec3(0.0), sum = vec3(0.0);
  // estela radial; el rojo queda atrás y el azul adelante, como en una lente de cine
  float len = max(uBlur, uChroma);
  if (len > 0.001) {
    for (int i = 0; i < 14; i++) {
      float t = (float(i) + n) / 14.0;
      vec3 w = mix(vec3(1.0), clamp(1.5 - abs(vec3(0.0, 0.5, 1.0) - t) * 2.6, 0.0, 1.0), min(0.42, uChroma * 16.0));
      c += texture2D(uT, 0.5 + d * (1.0 - len * t)).rgb * w;
      sum += w;
    }
    c /= sum;
  } else c = texture2D(uT, 0.5 + d).rgb;
  c *= mix(1.0 - 1.1 * rr, 1.0, uClean);
  // el resplandor del núcleo no debe aclarar el hueco: tiene que verse negro
  if (uHole > 0.0 && uHole < 1.4) {
    float in_ = smoothstep(-0.1, 0.35, bolt(d * vec2(uAspect, 1.0) - uCenter, uHole));
    c = mix(c, max(vec3(0.0), c - 0.10) * smoothstep(0.5, 1.3, uHole), in_ * (1.0 - smoothstep(0.6, 1.4, uHole)));
  }
  c *= 1.0 + uFlash;
  c = max(vec3(0.0), c - uCrush);
  c = mix(c * smoothstep(-0.02, 0.22, max(c.r, c.b)), c, uClean);   // hunde los grises: el fondo queda negro
  c = 1.0 - exp(-c * 1.35);
  c = pow(c, vec3(1.0 / 2.2));
  c += (n - 0.5) * mix(0.022, 0.0, uClean);
  gl_FragColor = vec4(c, 1.0);
}
`

export interface IntroHooks {
  /** progreso 0..1 del recorrido y >1 cuando ya terminó */
  progress(): number
  onFrame(p: number): void
  /** todo el recorrido está preparado */
  onReady(): void
}

export async function createIntroScene(host: HTMLElement, hooks: IntroHooks, opts: { low: boolean; still: boolean }) {
  const { low, still } = opts
  let gone = false
  const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace
  renderer.autoClear = true
  let scale = Math.min(window.devicePixelRatio, low ? 1 : 1.25)

  const being = createBeing(low)
  const beingScene = new THREE.Scene()
  beingScene.background = new THREE.Color(0x000000)
  beingScene.add(being.group)
  const beingCam = new THREE.PerspectiveCamera(40, 1, 0.02, 40)

  const portrait = window.innerWidth < window.innerHeight
  const video = document.createElement('video')
  Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto', src: portrait ? '/ser/mano-movil.mp4' : '/ser/mano.mp4' })
  const videoTex = new THREE.VideoTexture(video)
  videoTex.colorSpace = THREE.NoColorSpace
  // cada imagen se sube a la GPU en cuanto el ser ya se mueve, no a mitad del viaje
  let live = () => {}
  const moving = new Promise<void>((r) => { live = r })
  const warm = (t: THREE.Texture) => { moving.then(() => { if (!gone) renderer.initTexture(t) }) }
  const atlas = loadTexture('/ser/atlas.webp', warm)

  const target = (samples: number) => new THREE.WebGLRenderTarget(1, 1, { type: THREE.HalfFloatType, samples })
  const rtA = target(low ? 0 : 2), rtB = target(low ? 2 : 4), rtC = target(0)
  rtC.depthBuffer = false
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.2, 0.45, 0.25)
  const join = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: JOIN, depthTest: false, depthWrite: false,
    uniforms: { uA: { value: rtA.texture }, uB: { value: rtB.texture }, uHole: { value: 0 }, uAspect: { value: 1 }, uCenter: { value: new THREE.Vector2() } },
  })
  const final = new THREE.ShaderMaterial({
    vertexShader: VERT, fragmentShader: FINAL, depthTest: false, depthWrite: false,
    uniforms: { uT: { value: rtC.texture }, uBlur: { value: 0 }, uTime: { value: 0 }, uClean: { value: 0 }, uCrush: { value: 0 }, uChroma: { value: 0 }, uWarp: { value: 0 }, uSlip: { value: 0 }, uFlash: { value: 0 }, uShake: { value: new THREE.Vector4() }, uHole: join.uniforms.uHole, uAspect: join.uniforms.uAspect, uCenter: join.uniforms.uCenter },
  })
  const joinQuad = new FullScreenQuad(join), finalQuad = new FullScreenQuad(final)

  let city: ReturnType<typeof createCity> | null = null, cityReady = false, settled = Infinity
  let width = 1, height = 1
  const resize = () => {
    width = host.clientWidth || 1
    height = host.clientHeight || 1
    renderer.setPixelRatio(scale)
    renderer.setSize(width, height)
    const w = Math.round(width * scale), h = Math.round(height * scale)
    ;[rtA, rtB, rtC].forEach((t) => t.setSize(w, h))
    bloom.setSize(w, h)
    beingCam.aspect = width / height
    beingCam.updateProjectionMatrix()
    if (city) {
      city.camera.aspect = width / height
      city.camera.updateProjectionMatrix()
    }
    being.uniforms.uRes.value.set(w, h)
    join.uniforms.uAspect.value = width / height
  }
  resize()
  host.appendChild(renderer.domElement)

  // Los shaders se preparan en paralelo y sin congelar la página. Primero solo el ser, que es lo que se ve.
  const prepare = (scene: THREE.Object3D, camera: THREE.Camera, into: THREE.WebGLRenderTarget | null) => {
    renderer.setRenderTarget(into)
    const done = renderer.compileAsync(scene, camera)
    renderer.setRenderTarget(null)
    return done
  }
  const flat2d = new THREE.PlaneGeometry(2, 2).deleteAttribute('normal')   // igual que FullScreenQuad: mismo programa
  const lens = new THREE.Mesh(flat2d, final), seam = new THREE.Mesh(flat2d, join)
  const first = Promise.all([prepare(beingScene, beingCam, rtA), prepare(seam, beingCam, rtC), prepare(lens, beingCam, null)])

  // El mundo de datos se arma mientras tanto; hasta que esté listo, dentro del rayo solo hay negro.
  const pause = (ms = 30) => new Promise<void>((r) => setTimeout(r, ms))
  const buildCity = async () => {
    await pause()
    if (gone) return
    const blocks = await buildBlocks(low)
    if (gone) return blocks.geometry.dispose()
    await document.fonts.ready                     // los rótulos se dibujan con la letra del sitio
    if (gone) return blocks.geometry.dispose()
    const c = city = createCity(blocks, atlas, videoTex, low, warm)
    c.camera.aspect = width / height
    c.camera.updateProjectionMatrix()
    await first
    await pause(500)                               // antes, que el ser empiece a moverse sin competencia
    if (gone) return
    await prepare(c.scene, c.camera, rtB)
    // ensayo de cada tramo, uno por turno: así nada se prepara a mitad del scroll
    for (const q of [0.25, 0.5, 0.71, 0.9]) {
      await pause()
      if (gone) return
      c.update(0, 0.016, q, clamp((q - 0.855) / 0.135, 0, 1), 16 / 9, { x: 0, y: 0 })
      renderer.setRenderTarget(rtB)
      renderer.render(c.scene, c.camera)
      renderer.setRenderTarget(null)
    }
    c.update(0, 60, 0, 0, 16 / 9, { x: 0, y: 0 })
    cityReady = true
    settled = performance.now() + 1500
    hooks.onReady()
  }
  if (!still) buildCity().catch((e) => { console.error('AgentIntro:', e); hooks.onReady() })
  await first
  setTimeout(live, 400)

  const pointer = { x: 0, y: 0 }, soft = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = 1 - (e.clientY / window.innerHeight) * 2
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  const center = new THREE.Vector3()
  let time = 12, p = hooks.progress(), last = performance.now(), raf = 0, slow = 0, seen = 0, energy = 0

  // El golpe: al cruzar este punto cae el rayo, en su propio tiempo y no al ritmo del scroll
  const HIT = 0.098
  let hitAt = -9, armed = true
  const draw = (dt: number) => {
    time += still ? 0 : dt
    const goal = hooks.progress()
    p = still ? 0 : damp(p, goal, 8, dt)
    if (Math.abs(goal - p) > 0.4) p = goal                    // al recargar a mitad de página no recorre todo
    const q = clamp(p, 0, 1)
    soft.x = damp(soft.x, pointer.x, 2, dt)
    soft.y = damp(soft.y, pointer.y, 2, dt)

    // ── Reparto del recorrido ──
    const dive = ss(q, 0.012, 0.19)                // la cámara entra en el ser
    const hole = ss(q, 0.095, 0.195)               // el rayo negro sale hacia nosotros y tapa la vista
    // 0.17–0.33 su taller, en cubos con profundidad · 0.33–0.85 busca por el mundo de datos (ver City)
    const come = clamp((q - 0.855) / 0.135, 0, 1)  // un cubo trae la mano

    if (armed && p > HIT && p < 0.2) { hitAt = time; armed = false } else if (p < HIT - 0.03 || p > 0.3) armed = p < HIT
    const since = time - hitAt
    // sale en 70 ms, aguanta un instante y se recoge hasta donde vaya el scroll
    const strike = since > 1.1 ? 0 : ss(since, 0, 0.07) * (1 - ss(since, 0.16, 0.95))
    const jolt = since > 1.1 ? 0 : Math.exp(-since * 5.5) * (1 - ss(since, 0.8, 1.1))
    const holeR = Math.max(hole <= 0 ? 0 : 0.012 + Math.pow(hole, 2.4) * 2.9, strike * 0.30)
    energy = damp(energy, clamp(dive * 1.1, 0, 1), 4, dt)

    renderer.setRenderTarget(null)
    if (holeR < 2.4) {
      being.update(time, energy)
      const tall = Math.max(1, 0.98 / beingCam.aspect)        // en vertical se aleja para que quepa
      const dist = 5.6 * tall * Math.pow(0.34 / (5.6 * tall), dive)
      const lift = -0.3 * (1 - ss(dive, 0, 0.6)) * tall       // en reposo queda algo más arriba, sobre el nombre
      beingCam.position.set(soft.x * 0.35 * (1 - dive), lift + soft.y * 0.2 * (1 - dive), dist)
      beingCam.lookAt(0, lift, 0)
      beingCam.rotateZ(dive * 0.7)
      beingCam.updateMatrixWorld()
      center.set(0, 0, 0).project(beingCam)
      join.uniforms.uCenter.value.set(center.x * 0.5 * beingCam.aspect, center.y * 0.5)
      renderer.setRenderTarget(rtA)
      renderer.render(beingScene, beingCam)
    }
    let speed = 0, flat = 0, dirt = 0, busy = 0
    if (holeR > 0 && !(city && cityReady)) {
      renderer.setRenderTarget(rtB)
      renderer.clear()
    } else if (holeR > 0 && city) {
      const ready = video.videoWidth > 0
      if (video.paused && q > 0.7) video.play().catch(() => {})
      ;({ speed, flat, dirt, busy } = city.update(time, dt, q, come, ready ? video.videoWidth / video.videoHeight : 16 / 9, soft))
      renderer.setRenderTarget(rtB)
      renderer.render(city.scene, city.camera)
    } else if (!video.paused) video.pause()

    join.uniforms.uHole.value = holeR
    renderer.setRenderTarget(rtC)
    joinQuad.render(renderer)
    const inside = ss(holeR, 0.6, 1.6)             // 0 = el ser, 1 = el mundo de datos
    bloom.strength = lerp(lerp(lerp(0.2, 0.18, inside), 0.12, busy), 0, flat)
    bloom.threshold = lerp(lerp(0.62, 1.0, inside), lerp(0.4, 0.85, busy), ss(q, 0.28, 0.36))
    if (flat < 1) bloom.render(renderer, rtC, rtC, dt, false)
    const f = final.uniforms, wake = inside * (1 - ss(q, 0.2, 0.29))
    f.uBlur.value = Math.max(wake * 0.13, Math.min(0.2, Math.max(0, speed - 4) * 0.0036) * inside * (1 - come))
    f.uChroma.value = (0.016 * inside * (1 - 0.75 * ss(q, 0.8, 0.85)) + 0.02 * wake + 0.018 * dirt) * (1 - flat)
    f.uWarp.value = 0.30 * inside * (1 - ss(come, 0, 0.3))      // sin curvar el cubo: llega con los cantos rectos
    f.uSlip.value = (0.12 * busy + 0.3 * dirt) * (1 - flat)
    // la pantalla recibe el golpe: empujón hacia dentro y sacudida que se apaga
    const wob = (k: number, s: number) => Math.sin(since * k + s) * 0.62 + Math.sin(since * k * 1.73 + s * 2.1) * 0.38
    f.uShake.value.set(wob(61, 0.4) * 0.040 * jolt, wob(73, 1.9) * 0.048 * jolt, wob(47, 0.9) * 0.028 * jolt, 0.09 * jolt)
    f.uFlash.value = 0.7 * jolt
    f.uChroma.value += 0.03 * jolt
    f.uBlur.value = Math.max(f.uBlur.value, 0.10 * jolt)
    f.uCrush.value = lerp(0.085, 0.012, inside) * (1 - flat)
    final.uniforms.uTime.value = time
    final.uniforms.uClean.value = flat
    renderer.setRenderTarget(null)
    finalQuad.render(renderer)
    hooks.onFrame(p)
  }

  const frame = (now: number) => {
    raf = requestAnimationFrame(frame)
    const gap = now - last
    last = now
    // terminado el recorrido no se dibuja nada: la GPU queda para la mano
    if (!still && hooks.progress() > 1.2 && p > 1.15) { hooks.onFrame(2); if (!video.paused) video.pause(); return }
    draw(Math.min(gap / 1000, 0.05))
    // si el equipo no llega, baja la resolución en vez de ir a tirones
    if (gap < 250 && now > settled) { slow += gap; seen++ }
    if (seen === 50) {
      if (slow / seen > 23 && scale > 0.6) { scale = Math.max(0.6, scale * 0.85); resize() }
      slow = seen = 0
    }
  }
  if (still) draw(0.016)
  else raf = requestAnimationFrame(frame)

  const ro = new ResizeObserver(() => { resize(); if (still) draw(0.016) })
  ro.observe(host)

  return () => {
    gone = true
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('pointermove', onMove)
    video.pause()
    video.removeAttribute('src')
    video.load()
    being.dispose()
    city?.dispose()
    flat2d.dispose()
    ;[rtA, rtB, rtC, join, final, joinQuad, finalQuad, bloom, videoTex, atlas].forEach((x) => x.dispose())
    renderer.dispose()
    renderer.domElement.remove()
  }
}
