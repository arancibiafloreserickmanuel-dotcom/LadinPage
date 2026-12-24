'use client'

// Fondo "líquido viscoso" (adaptación del efecto de cursor Viscous Liquid): simulación de fluido en WebGL
// que arrastra y refracta una imagen al pasar el cursor. Se prepara al acercarse, se dibuja solo a la vista
// y se detiene cuando el líquido se calma: sin cursor no gasta nada.
import { useEffect, useRef } from 'react'

const PARAMS = {
  radius: 0.056,
  force: 1.25,
  followSpeed: 25,
  imageDrag: 1.0,
  imageReturn: 1.1,
  liquidFade: 0.9,
  velocityFade: 1.2,
  curl: 11,
  pressure: 0.8,
  refraction: 2.62,
  chromatic: 0.7,
  specular: 1.5,
  shininess: 120,
  surface: 1.0,
  ripple: 2.67,
  lightAngle: 125,
  shading: 0.15,
  simResolution: 192,
  pressureIterations: 16,
}
const CALM = 6000 // ms sin cursor hasta que el líquido queda quieto

const baseVert = /* glsl */ `
uniform vec2 texelSize; varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
void main() { vUv = position.xy * 0.5 + 0.5; vL = vUv - vec2(texelSize.x, 0.0); vR = vUv + vec2(texelSize.x, 0.0);
vT = vUv + vec2(0.0, texelSize.y); vB = vUv - vec2(0.0, texelSize.y); gl_Position = vec4(position.xy, 0.0, 1.0); }`

const capsuleChunk = /* glsl */ `
uniform float aspectRatio; uniform vec2 pointA; uniform vec2 pointB; uniform float radius;
float capsuleFalloff(vec2 uv) { vec2 p = uv, a = pointA, b = pointB; p.x *= aspectRatio; a.x *= aspectRatio; b.x *= aspectRatio;
vec2 pa = p - a, ba = b - a; float h = clamp(dot(pa, ba) / max(dot(ba, ba), 1e-8), 0.0, 1.0); float d = length(pa - ba * h);
return exp(-d * d / (radius * radius)); }`

const velocitySplatFrag = /* glsl */ `
precision highp float; uniform sampler2D uTarget; uniform vec2 color; uniform float amount; varying vec2 vUv;
${capsuleChunk}
void main() { float f = capsuleFalloff(vUv); vec2 base = texture2D(uTarget, vUv).xy; gl_FragColor = vec4(base + color * f * amount, 0.0, 1.0); }`

const dyeSplatFrag = /* glsl */ `
precision highp float; uniform sampler2D uTarget; uniform float amount; varying vec2 vUv;
${capsuleChunk}
void main() { float f = capsuleFalloff(vUv); float base = texture2D(uTarget, vUv).x; gl_FragColor = vec4(min(base + f * amount, 1.0), 0.0, 0.0, 1.0); }`

const advectionFrag = /* glsl */ `
precision highp float; uniform sampler2D uVelocity; uniform sampler2D uSource; uniform vec2 texelSize; uniform float dt; uniform float dissipation; uniform float velocityScale; varying vec2 vUv;
void main() { vec2 coord = vUv - dt * velocityScale * texture2D(uVelocity, vUv).xy * texelSize; gl_FragColor = texture2D(uSource, coord) / (1.0 + dissipation * dt); }`

const displacementFrag = /* glsl */ `
precision highp float; uniform sampler2D uVelocity; uniform sampler2D uDisplacement; uniform vec2 texelSize; uniform float dt; uniform sampler2D uDye; uniform float decay; uniform float drag; varying vec2 vUv;
void main() { float wet = smoothstep(0.0, 0.2, texture2D(uDye, vUv).x);
vec2 step = dt * drag * wet * texture2D(uVelocity, vUv).xy * texelSize;
vec2 d = texture2D(uDisplacement, vUv - step).xy - step; d *= mix(decay * decay * decay, decay, wet); gl_FragColor = vec4(d, 0.0, 1.0); }`

const divergenceFrag = /* glsl */ `
precision highp float; uniform sampler2D uVelocity; varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
void main() { float L = texture2D(uVelocity, vL).x; float R = texture2D(uVelocity, vR).x; float T = texture2D(uVelocity, vT).y; float B = texture2D(uVelocity, vB).y;
vec2 C = texture2D(uVelocity, vUv).xy; if (vL.x < 0.0) L = -C.x; if (vR.x > 1.0) R = -C.x; if (vT.y > 1.0) T = -C.y; if (vB.y < 0.0) B = -C.y;
gl_FragColor = vec4(0.5 * (R - L + T - B), 0.0, 0.0, 1.0); }`

const curlFrag = /* glsl */ `
precision highp float; uniform sampler2D uVelocity; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
void main() { float L = texture2D(uVelocity, vL).y; float R = texture2D(uVelocity, vR).y; float T = texture2D(uVelocity, vT).x; float B = texture2D(uVelocity, vB).x;
gl_FragColor = vec4(0.5 * (R - L - T + B), 0.0, 0.0, 1.0); }`

const vorticityFrag = /* glsl */ `
precision highp float; uniform sampler2D uVelocity; uniform sampler2D uCurl; uniform float curl; uniform float dt; varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
void main() { float L = texture2D(uCurl, vL).x; float R = texture2D(uCurl, vR).x; float T = texture2D(uCurl, vT).x; float B = texture2D(uCurl, vB).x; float C = texture2D(uCurl, vUv).x;
vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L)); force /= length(force) + 0.0001; force *= curl * C; force.y *= -1.0;
vec2 vel = texture2D(uVelocity, vUv).xy + force * dt; gl_FragColor = vec4(clamp(vel, -1000.0, 1000.0), 0.0, 1.0); }`

const clearFrag = /* glsl */ `
precision highp float; uniform sampler2D uTexture; uniform float value; varying vec2 vUv;
void main() { gl_FragColor = value * texture2D(uTexture, vUv); }`

const pressureFrag = /* glsl */ `
precision highp float; uniform sampler2D uPressure; uniform sampler2D uDivergence; varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
void main() { float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x; float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
float div = texture2D(uDivergence, vUv).x; gl_FragColor = vec4((L + R + B + T - div) * 0.25, 0.0, 0.0, 1.0); }`

const gradientSubtractFrag = /* glsl */ `
precision highp float; uniform sampler2D uPressure; uniform sampler2D uVelocity; varying vec2 vUv; varying vec2 vL; varying vec2 vR; varying vec2 vT; varying vec2 vB;
void main() { float L = texture2D(uPressure, vL).x; float R = texture2D(uPressure, vR).x; float T = texture2D(uPressure, vT).x; float B = texture2D(uPressure, vB).x;
vec2 vel = texture2D(uVelocity, vUv).xy - vec2(R - L, T - B); gl_FragColor = vec4(vel, 0.0, 1.0); }`

const displayFrag = /* glsl */ `
precision highp float;
uniform sampler2D uMedia; uniform sampler2D uDisplacement; uniform sampler2D uDye;
uniform float uScreenAspect; uniform float uMediaAspect; uniform float uRefraction; uniform float uChromatic;
uniform float uSpecular; uniform float uShininess; uniform float uShading; uniform float uSurface; uniform float uRipple;
uniform vec2 uSimTexel; uniform sampler2D uVelocity; uniform vec3 uHighlight; uniform vec3 uLightDir;
varying vec2 vUv;
vec2 coverUv(vec2 uv) { vec2 s = vec2(1.0); float r = uScreenAspect / uMediaAspect; if (r > 1.0) s.y = 1.0 / r; else s.x = r; return (uv - 0.5) * s + 0.5; }
float surfaceHeight(vec2 uv) { float dye = texture2D(uDye, uv).x; float speed = length(texture2D(uVelocity, uv).xy);
return dye * 0.6 + speed * uRipple * 0.004 * smoothstep(0.0, 0.3, dye); }
vec3 spectralWeight(float t) { return max(1.0 - abs(t * 2.0 - vec3(0.0, 1.0, 2.0)), 0.0); }
void main() {
  vec2 tx = vec2(uSimTexel.x, 0.0); vec2 ty = vec2(0.0, uSimTexel.y);
  vec2 grad = vec2(surfaceHeight(vUv + tx) - surfaceHeight(vUv - tx), surfaceHeight(vUv + ty) - surfaceHeight(vUv - ty)) * 0.5;
  vec3 n = normalize(vec3(-grad * uSurface * 6.0, 1.0));
  vec2 disp = texture2D(uDisplacement, vUv).xy;
  float dye = texture2D(uDye, vUv).x;
  float mask = smoothstep(0.0, 0.35, dye);
  vec2 baseUv = vUv + disp - n.xy * uRefraction * 0.05;
  vec2 spread = (n.xy * 0.035 + disp * 0.04) * uChromatic;
  vec3 col = vec3(0.0); vec3 wsum = vec3(0.0);
  for (int i = 0; i < 6; i++) { float t = float(i) / 5.0; vec2 uv = baseUv + spread * (t - 0.5); vec3 w = spectralWeight(t);
    col += texture2D(uMedia, coverUv(uv)).rgb * w; wsum += w; }
  col /= wsum;
  vec3 L = normalize(uLightDir); vec3 H = normalize(L + vec3(0.0, 0.0, 1.0));
  col *= max(1.0 + dot(n.xy, normalize(L.xy)) * uShading * mask, 0.0);
  float spec = pow(max(dot(n, H), 0.0), uShininess);
  col += uHighlight * spec * uSpecular;
  gl_FragColor = vec4(col, 1.0);
}`

export default function LiquidBackground({ src = '/fondos/pines.webp' }: { src?: string }) {
  const hostRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const host = hostRef.current
    if (!host) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let disposed = false
    let cleanup = () => {}

    const start = async () => {
      const THREE = await import('three')
      if (disposed) return
      let renderer: InstanceType<typeof THREE.WebGLRenderer>
      try {
        renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' })
      } catch { return }
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5)
      renderer.setPixelRatio(dpr)
      renderer.setSize(host.clientWidth, host.clientHeight)
      renderer.autoClear = false
      const canvas = renderer.domElement
      canvas.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block;opacity:0;transition:opacity 600ms ease'
      host.appendChild(canvas)

      const quadScene = new THREE.Scene()
      const quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1)
      const tri = new THREE.BufferGeometry()
      tri.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 3, -1, 0, -1, 3, 0], 3))
      const quad = new THREE.Mesh(tri)
      quad.frustumCulled = false
      quadScene.add(quad)
      const blit = (material: InstanceType<typeof THREE.ShaderMaterial>, target: Parameters<typeof renderer.setRenderTarget>[0]) => {
        quad.material = material
        renderer.setRenderTarget(target)
        renderer.render(quadScene, quadCamera)
      }

      const simTexel = new THREE.Vector2(1 / 256, 1 / 256)
      const simSize = new THREE.Vector2(256, 256)
      type U = Record<string, { value: unknown }>
      const mk = (fragmentShader: string, uniforms: U) =>
        new THREE.ShaderMaterial({ vertexShader: baseVert, fragmentShader, uniforms: Object.assign({ texelSize: { value: simTexel } }, uniforms), depthTest: false, depthWrite: false })
      const capsule = (): U => ({
        uTarget: { value: null }, aspectRatio: { value: 1 }, pointA: { value: new THREE.Vector2() }, pointB: { value: new THREE.Vector2() }, radius: { value: PARAMS.radius },
      })
      const velocitySplatMat = mk(velocitySplatFrag, Object.assign(capsule(), { color: { value: new THREE.Vector2() }, amount: { value: 1 } }))
      const dyeSplatMat = mk(dyeSplatFrag, Object.assign(capsule(), { amount: { value: 1 } }))
      const advectionMat = mk(advectionFrag, { uVelocity: { value: null }, uSource: { value: null }, dt: { value: 0 }, dissipation: { value: 0 }, velocityScale: { value: 1 } })
      const displacementMat = mk(displacementFrag, { uVelocity: { value: null }, uDisplacement: { value: null }, uDye: { value: null }, dt: { value: 0 }, decay: { value: 1 }, drag: { value: PARAMS.imageDrag } })
      const divergenceMat = mk(divergenceFrag, { uVelocity: { value: null } })
      const curlMat = mk(curlFrag, { uVelocity: { value: null } })
      const vorticityMat = mk(vorticityFrag, { uVelocity: { value: null }, uCurl: { value: null }, curl: { value: PARAMS.curl }, dt: { value: 0 } })
      const clearMat = mk(clearFrag, { uTexture: { value: null }, value: { value: PARAMS.pressure } })
      const pressureMat = mk(pressureFrag, { uPressure: { value: null }, uDivergence: { value: null } })
      const gradientMat = mk(gradientSubtractFrag, { uPressure: { value: null }, uVelocity: { value: null } })
      const lightDir = new THREE.Vector3()
      const a = THREE.MathUtils.degToRad(PARAMS.lightAngle)
      lightDir.set(Math.cos(a), Math.sin(a), 1.2).normalize()
      const displayMat = mk(displayFrag, {
        uMedia: { value: null }, uDisplacement: { value: null }, uDye: { value: null },
        uScreenAspect: { value: host.clientWidth / Math.max(1, host.clientHeight) }, uMediaAspect: { value: 16 / 9 },
        uRefraction: { value: PARAMS.refraction }, uChromatic: { value: PARAMS.chromatic }, uSpecular: { value: PARAMS.specular },
        uShininess: { value: PARAMS.shininess }, uShading: { value: PARAMS.shading }, uSurface: { value: PARAMS.surface }, uRipple: { value: PARAMS.ripple },
        uSimTexel: { value: simTexel }, uVelocity: { value: null }, uHighlight: { value: new THREE.Color(0xffffff) }, uLightDir: { value: lightDir },
      })

      const target = (w: number, h: number, filter: number) =>
        new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType, format: THREE.RGBAFormat, minFilter: filter as never, magFilter: filter as never,
          wrapS: THREE.ClampToEdgeWrapping, wrapT: THREE.ClampToEdgeWrapping, depthBuffer: false, stencilBuffer: false, generateMipmaps: false,
        })
      const dbl = (w: number, h: number, filter: number) => ({
        read: target(w, h, filter), write: target(w, h, filter),
        swap() { const t = this.read; this.read = this.write; this.write = t },
        dispose() { this.read.dispose(); this.write.dispose() },
      })
      type Dbl = ReturnType<typeof dbl>
      const sim: { velocity: Dbl; dye: Dbl; displacement: Dbl; pressure: Dbl; divergence: InstanceType<typeof THREE.WebGLRenderTarget>; curl: InstanceType<typeof THREE.WebGLRenderTarget> } = {} as never

      const simRes = () => {
        let aspect = canvas.width / canvas.height
        if (aspect < 1) aspect = 1 / aspect
        const min = Math.round(PARAMS.simResolution), max = Math.round(PARAMS.simResolution * aspect)
        return canvas.width > canvas.height ? { w: max, h: min } : { w: min, h: max }
      }
      const disposeSim = () => {
        if (!sim.velocity) return
        sim.velocity.dispose(); sim.dye.dispose(); sim.displacement.dispose(); sim.pressure.dispose(); sim.divergence.dispose(); sim.curl.dispose()
      }
      const clearFluid = () => {
        renderer.setClearColor(0x000000, 0)
        for (const key of ['velocity', 'dye', 'displacement', 'pressure'] as const) {
          for (const t of [sim[key].read, sim[key].write]) { renderer.setRenderTarget(t); renderer.clear(true, false, false) }
        }
        renderer.setRenderTarget(null)
      }
      const buildSim = () => {
        const { w, h } = simRes()
        if (sim.velocity && simSize.x === w && simSize.y === h) return
        disposeSim()
        simSize.set(w, h); simTexel.set(1 / w, 1 / h)
        sim.velocity = dbl(w, h, THREE.LinearFilter)
        sim.dye = dbl(w, h, THREE.LinearFilter)
        sim.displacement = dbl(w, h, THREE.LinearFilter)
        sim.pressure = dbl(w, h, THREE.NearestFilter)
        sim.divergence = target(w, h, THREE.NearestFilter)
        sim.curl = target(w, h, THREE.NearestFilter)
        clearFluid()
      }
      buildSim()

      const setCapsule = (mat: InstanceType<typeof THREE.ShaderMaterial>, ax: number, ay: number, bx: number, by: number) => {
        const u = mat.uniforms
        u.aspectRatio.value = canvas.width / canvas.height
        u.pointA.value.set(ax, ay); u.pointB.value.set(bx, by); u.radius.value = PARAMS.radius
      }
      const splat = (ax: number, ay: number, bx: number, by: number, vx: number, vy: number) => {
        const aspect = canvas.width / canvas.height
        const segment = Math.hypot((bx - ax) * aspect, by - ay)
        const amount = Math.min(segment / (PARAMS.radius * 1.8), 1.0)
        setCapsule(velocitySplatMat, ax, ay, bx, by)
        velocitySplatMat.uniforms.uTarget.value = sim.velocity.read.texture
        velocitySplatMat.uniforms.color.value.set(vx, vy)
        velocitySplatMat.uniforms.amount.value = amount
        blit(velocitySplatMat, sim.velocity.write); sim.velocity.swap()
        setCapsule(dyeSplatMat, ax, ay, bx, by)
        dyeSplatMat.uniforms.uTarget.value = sim.dye.read.texture
        dyeSplatMat.uniforms.amount.value = amount
        blit(dyeSplatMat, sim.dye.write); sim.dye.swap()
      }
      const stepFluid = (dt: number) => {
        curlMat.uniforms.uVelocity.value = sim.velocity.read.texture
        blit(curlMat, sim.curl as never)
        vorticityMat.uniforms.uVelocity.value = sim.velocity.read.texture
        vorticityMat.uniforms.uCurl.value = sim.curl.texture
        vorticityMat.uniforms.dt.value = dt
        blit(vorticityMat, sim.velocity.write); sim.velocity.swap()
        divergenceMat.uniforms.uVelocity.value = sim.velocity.read.texture
        blit(divergenceMat, sim.divergence as never)
        clearMat.uniforms.uTexture.value = sim.pressure.read.texture
        blit(clearMat, sim.pressure.write); sim.pressure.swap()
        pressureMat.uniforms.uDivergence.value = sim.divergence.texture
        for (let i = 0; i < PARAMS.pressureIterations; i++) {
          pressureMat.uniforms.uPressure.value = sim.pressure.read.texture
          blit(pressureMat, sim.pressure.write); sim.pressure.swap()
        }
        gradientMat.uniforms.uPressure.value = sim.pressure.read.texture
        gradientMat.uniforms.uVelocity.value = sim.velocity.read.texture
        blit(gradientMat, sim.velocity.write); sim.velocity.swap()
        displacementMat.uniforms.uVelocity.value = sim.velocity.read.texture
        displacementMat.uniforms.uDisplacement.value = sim.displacement.read.texture
        displacementMat.uniforms.uDye.value = sim.dye.read.texture
        displacementMat.uniforms.dt.value = dt
        displacementMat.uniforms.decay.value = Math.exp(-PARAMS.imageReturn * dt)
        blit(displacementMat, sim.displacement.write); sim.displacement.swap()
        advectionMat.uniforms.uVelocity.value = sim.velocity.read.texture
        advectionMat.uniforms.uSource.value = sim.dye.read.texture
        advectionMat.uniforms.dt.value = dt
        advectionMat.uniforms.dissipation.value = PARAMS.liquidFade
        advectionMat.uniforms.velocityScale.value = 0.35
        blit(advectionMat, sim.dye.write); sim.dye.swap()
        advectionMat.uniforms.uSource.value = sim.velocity.read.texture
        advectionMat.uniforms.dissipation.value = PARAMS.velocityFade
        advectionMat.uniforms.velocityScale.value = 1.0
        blit(advectionMat, sim.velocity.write); sim.velocity.swap()
      }

      // cursor (suavizado). Se escucha en el contenedor padre para que el texto encima no lo bloquee.
      const parent = host.parentElement ?? host
      const pointer = { tx: 0.5, ty: 0.5, x: 0.5, y: 0.5, px: 0.5, py: 0.5, inside: false, ready: false }
      let wake = () => {} // se completa cuando ya hay imagen que dibujar
      const setTarget = (e: PointerEvent) => {
        const r = canvas.getBoundingClientRect()
        pointer.tx = (e.clientX - r.left) / r.width
        pointer.ty = 1 - (e.clientY - r.top) / r.height
      }
      const onMove = (e: PointerEvent) => {
        setTarget(e); pointer.inside = true
        wake()
        if (!pointer.ready) { pointer.x = pointer.px = pointer.tx; pointer.y = pointer.py = pointer.ty; pointer.ready = true }
      }
      const onLeave = () => { pointer.inside = false; pointer.ready = false }
      parent.addEventListener('pointermove', onMove)
      parent.addEventListener('pointerleave', onLeave)

      // imagen de fondo
      const tex = await new Promise<InstanceType<typeof THREE.Texture> | null>((resolve) => {
        new THREE.TextureLoader().load(src, resolve, undefined, () => resolve(null))
      })
      if (disposed || !tex) { cleanup = () => {}; renderer.dispose(); canvas.remove(); parent.removeEventListener('pointermove', onMove); parent.removeEventListener('pointerleave', onLeave); return }
      tex.colorSpace = THREE.NoColorSpace
      tex.wrapS = THREE.MirroredRepeatWrapping; tex.wrapT = THREE.MirroredRepeatWrapping
      tex.minFilter = THREE.LinearFilter; tex.magFilter = THREE.LinearFilter; tex.generateMipmaps = false
      tex.needsUpdate = true
      displayMat.uniforms.uMedia.value = tex
      displayMat.uniforms.uMediaAspect.value = (tex.image as { width: number; height: number }).width / (tex.image as { width: number; height: number }).height

      let raf = 0, visible = false, last = 0, until = performance.now() + 500
      wake = () => {
        until = performance.now() + CALM
        if (!raf && visible) { last = performance.now(); raf = requestAnimationFrame(frame) }
      }
      const frame = (now: number) => {
        raf = visible && now < until ? requestAnimationFrame(frame) : 0
        const dt = Math.min(Math.max((now - last) / 1000, 1 / 240), 1 / 30)
        last = now
        pointer.px = pointer.x; pointer.py = pointer.y
        const k = 1 - Math.exp(-dt * PARAMS.followSpeed)
        pointer.x += (pointer.tx - pointer.x) * k
        pointer.y += (pointer.ty - pointer.y) * k
        if (pointer.inside && pointer.ready) {
          const dx = pointer.x - pointer.px, dy = pointer.y - pointer.py
          if (dx * dx + dy * dy >= 1e-10) {
            const f = PARAMS.force / dt
            splat(pointer.px, pointer.py, pointer.x, pointer.y, dx * simSize.x * f, dy * simSize.y * f)
          }
        }
        stepFluid(dt)
        displayMat.uniforms.uDisplacement.value = sim.displacement.read.texture
        displayMat.uniforms.uDye.value = sim.dye.read.texture
        displayMat.uniforms.uVelocity.value = sim.velocity.read.texture
        blit(displayMat, null)
      }
      frame(performance.now())
      requestAnimationFrame(() => { canvas.style.opacity = '1' })

      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (visible) wake() }, { rootMargin: '100px' })
      io.observe(host)
      const onResize = () => {
        renderer.setSize(host.clientWidth, host.clientHeight)
        displayMat.uniforms.uScreenAspect.value = host.clientWidth / Math.max(1, host.clientHeight)
        buildSim()
        wake()
      }
      const ro = new ResizeObserver(onResize)
      ro.observe(host)

      cleanup = () => {
        cancelAnimationFrame(raf)
        io.disconnect(); ro.disconnect()
        parent.removeEventListener('pointermove', onMove)
        parent.removeEventListener('pointerleave', onLeave)
        disposeSim()
        tex.dispose()
        ;[velocitySplatMat, dyeSplatMat, advectionMat, displacementMat, divergenceMat, curlMat, vorticityMat, clearMat, pressureMat, gradientMat, displayMat].forEach((m) => m.dispose())
        tri.dispose()
        renderer.dispose()
        renderer.forceContextLoss()
        canvas.remove()
      }
    }
    // Three.js, la simulación y la imagen solo se cargan cuando falta poco para verlo
    const near = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return
      near.disconnect()
      start()
    }, { rootMargin: '100px' })
    near.observe(host)

    return () => { disposed = true; near.disconnect(); cleanup() }
  }, [src])

  return (
    <div
      ref={hostRef}
      aria-hidden="true"
      style={{ position: 'absolute', inset: 0, backgroundImage: `url(${src})`, backgroundSize: 'cover', backgroundPosition: 'center', backgroundColor: '#000', overflow: 'hidden' }}
    />
  )
}
