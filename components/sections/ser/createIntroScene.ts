import * as THREE from 'three'
import { FullScreenQuad } from 'three/examples/jsm/postprocessing/Pass.js'
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js'
import { createBeing } from './Being'
import { createCity } from './City'

const { clamp, damp, lerp, smoothstep: ss } = THREE.MathUtils

const VERT = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }'

/** Junta el ser y la ciudad: la ciudad se ve por el hueco negro que se abre en el núcleo. */
const JOIN = /* glsl */ `
uniform sampler2D uA, uB;
uniform float uHole, uAspect;
uniform vec2 uCenter;
varying vec2 vUv;
void main() {
  vec2 q = (vUv - 0.5) * vec2(uAspect, 1.0) - uCenter;
  float r = length(q);
  float in_ = uHole <= 0.0 ? 0.0 : 1.0 - smoothstep(uHole * 0.72, uHole, r);
  vec3 a = uHole > 2.4 ? vec3(0.0) : texture2D(uA, vUv).rgb;
  vec3 b = uHole <= 0.0 ? vec3(0.0) : texture2D(uB, vUv).rgb;
  gl_FragColor = vec4(a * (1.0 - in_) + b * in_, 1.0);
}
`
/** Revelado final: estela radial con la velocidad, tono y grano. */
const FINAL = /* glsl */ `
uniform sampler2D uT;
uniform float uBlur, uTime, uClean, uHole, uAspect;
uniform vec2 uCenter;
varying vec2 vUv;
float h(vec2 p) { p = fract(p * vec2(123.34, 456.21)); p += dot(p, p + 45.32); return fract(p.x * p.y); }
void main() {
  vec2 d = vUv - 0.5;
  float n = h(gl_FragCoord.xy + fract(uTime) * 61.0);
  vec3 c = vec3(0.0);
  if (uBlur > 0.002) {
    for (int i = 0; i < 12; i++) c += texture2D(uT, 0.5 + d * (1.0 - uBlur * (float(i) + n) / 12.0)).rgb;
    c /= 12.0;
  } else c = texture2D(uT, vUv).rgb;
  c *= mix(1.0 - 0.55 * dot(d, d) * 2.0, 1.0, uClean);
  // el resplandor del núcleo no debe aclarar el hueco: tiene que verse negro
  if (uHole > 0.0 && uHole < 1.4) {
    float in_ = 1.0 - smoothstep(uHole * 0.7, uHole * 1.02, length(d * vec2(uAspect, 1.0) - uCenter));
    c = mix(c, max(vec3(0.0), c - 0.10) * smoothstep(0.1, 1.0, uHole), in_ * (1.0 - smoothstep(0.6, 1.4, uHole)));
  }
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
}

export async function createIntroScene(host: HTMLElement, hooks: IntroHooks, opts: { low: boolean; still: boolean }) {
  const { low, still } = opts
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
  const atlas = new THREE.TextureLoader().load('/ser/atlas.webp')
  atlas.colorSpace = THREE.NoColorSpace
  atlas.anisotropy = 4
  const city = createCity(atlas, videoTex, low)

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
    uniforms: { uT: { value: rtC.texture }, uBlur: { value: 0 }, uTime: { value: 0 }, uClean: { value: 0 }, uHole: join.uniforms.uHole, uAspect: join.uniforms.uAspect, uCenter: join.uniforms.uCenter },
  })
  const joinQuad = new FullScreenQuad(join), finalQuad = new FullScreenQuad(final)

  let width = 1, height = 1
  const resize = () => {
    width = host.clientWidth || 1
    height = host.clientHeight || 1
    renderer.setPixelRatio(scale)
    renderer.setSize(width, height)
    const w = Math.round(width * scale), h = Math.round(height * scale)
    ;[rtA, rtB, rtC].forEach((t) => t.setSize(w, h))
    bloom.setSize(w, h)
    beingCam.aspect = city.camera.aspect = width / height
    beingCam.updateProjectionMatrix()
    city.camera.updateProjectionMatrix()
    being.uniforms.uRes.value.set(w, h)
    join.uniforms.uAspect.value = width / height
  }
  resize()
  host.appendChild(renderer.domElement)

  const pointer = { x: 0, y: 0 }, soft = { x: 0, y: 0 }
  const onMove = (e: PointerEvent) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = 1 - (e.clientY / window.innerHeight) * 2
  }
  window.addEventListener('pointermove', onMove, { passive: true })

  const center = new THREE.Vector3()
  let time = 12, p = hooks.progress(), last = performance.now(), raf = 0, slow = 0, seen = 0, energy = 0
  const start = performance.now()

  const draw = (dt: number) => {
    time += still ? 0 : dt
    const goal = hooks.progress()
    p = still ? 0 : damp(p, goal, 8, dt)
    if (Math.abs(goal - p) > 0.4) p = goal                    // al recargar a mitad de página no recorre todo
    const q = clamp(p, 0, 1)
    soft.x = damp(soft.x, pointer.x, 2, dt)
    soft.y = damp(soft.y, pointer.y, 2, dt)

    // ── Reparto del recorrido ──
    const dive = ss(q, 0.02, 0.3)               // la cámara entra en el ser
    const hole = ss(q, 0.15, 0.31)              // el núcleo se abre en negro
    const trip = clamp((q - 0.17) / 0.61, 0, 1) // vuelo entre los bloques
    const come = clamp((q - 0.77) / 0.21, 0, 1) // el cubo trae la mano

    const holeR = hole <= 0 ? 0 : 0.02 + Math.pow(hole, 2.2) * 2.5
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
    let speed = 0, flat = 0
    if (holeR > 0) {
      const ready = video.videoWidth > 0
      if (video.paused && q > 0.3) video.play().catch(() => {})
      ;({ speed, flat } = city.update(time, dt, trip, come, ready ? video.videoWidth / video.videoHeight : 16 / 9, soft))
      renderer.setRenderTarget(rtB)
      renderer.render(city.scene, city.camera)
    } else if (!video.paused) video.pause()

    join.uniforms.uHole.value = holeR
    renderer.setRenderTarget(rtC)
    joinQuad.render(renderer)
    bloom.strength = lerp(lerp(0.2, 0.3, ss(q, 0.25, 0.4)), 0, flat)
    if (flat < 1) bloom.render(renderer, rtC, rtC, dt, false)
    final.uniforms.uBlur.value = Math.min(0.2, Math.max(0, speed - 4) * 0.0036) * (1 - come)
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
    if (gap < 250 && now > start + 2500) { slow += gap; seen++ }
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
    cancelAnimationFrame(raf)
    ro.disconnect()
    window.removeEventListener('pointermove', onMove)
    video.pause()
    video.removeAttribute('src')
    video.load()
    being.dispose()
    city.dispose()
    ;[rtA, rtB, rtC, join, final, joinQuad, finalQuad, bloom, videoTex, atlas].forEach((x) => x.dispose())
    renderer.dispose()
    renderer.domElement.remove()
  }
}
