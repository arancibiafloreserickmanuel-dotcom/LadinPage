'use client'

import { useEffect, useRef } from 'react'
import HeroSection from '@/components/sections/HeroSection'
import { heroMedia } from '@/content/media'
import { heroCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import { setSpaceProgress, setSpaceScene } from '@/lib/music'

// Celular 3D (proporciones del iPhone del video de Batmon, ver docs/celular) acostado:
//  1) al hacer scroll gira de lado hasta quedar de frente,
//  2) se acerca hasta que la pantalla llena todo el viewport (el marco desaparece),
//  3) los frames del mundo avanzan lentamente con el scroll y la última imagen se queda.
const SW = 2.4   // largo del celular (acostado)

const P_ROT = 0.14      // fin del giro
const P_ZOOM = 0.26     // fin del acercamiento
const BEATS = [[0.0, 0.1, 0.28, 0.38], [0.33, 0.44, 0.57, 0.67], [0.62, 0.73, 0.82, 0.89]]
const ease = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2)
const clamp01 = (v: number) => Math.max(0, Math.min(1, v))

function beatOpacity(q: number, w: number[]) {
  if (q < w[0] || q > w[3]) return 0
  if (q < w[1]) return (q - w[0]) / (w[1] - w[0])
  if (q > w[2]) return 1 - (q - w[2]) / (w[3] - w[2])
  return 1
}

export default function PhoneWorldSection() {
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  if (reduceMotion || lowPerformance) return <HeroSection />
  return <PhoneWorld3D />
}

function PhoneWorld3D() {
  const boxRef = useRef<HTMLDivElement>(null)
  const mountRef = useRef<HTMLDivElement>(null)
  const beatRefs = useRef<(HTMLParagraphElement | null)[]>([])
  const hintRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = boxRef.current
    const mount = mountRef.current
    if (!box || !mount) return
    let disposed = false
    let cleanup = () => {}

    const start = async () => {
      const THREE = await import('three')
      const { RoomEnvironment } = await import('three/examples/jsm/environments/RoomEnvironment.js')
      if (disposed) return

      let renderer: import('three').WebGLRenderer
      try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }) } catch { return }
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2))
      renderer.setClearColor(0xf0f1fa, 1)
      renderer.outputColorSpace = THREE.SRGBColorSpace
      mount.appendChild(renderer.domElement)
      renderer.domElement.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block'

      const scene = new THREE.Scene()
      const pm = new THREE.PMREMGenerator(renderer)
      scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture
      const key = new THREE.DirectionalLight(0xffffff, 1.4); key.position.set(2, 3, 4); scene.add(key)
      const FOV = 30
      const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100)

      // ── Celular: iPhone 15 Pro Max real (Sketcher, CC BY 4.0), acostado ──
      const { GLTFLoader } = await import('three/examples/jsm/loaders/GLTFLoader.js')
      let gltf
      try { gltf = await new GLTFLoader().loadAsync('/modelos/iphone-15-pro-max.glb') } catch { renderer.dispose(); renderer.domElement.remove(); return }
      if (disposed) { renderer.dispose(); return }
      const phone = new THREE.Group()          // recibe la animación (giro)
      const orient = new THREE.Group()         // lo deja acostado
      const model = gltf.scene
      model.rotation.set(0, Math.PI, 0)        // alto en Y y pantalla hacia +Z
      orient.rotation.z = Math.PI / 2
      scene.add(phone); phone.add(orient); orient.add(model)
      model.updateMatrixWorld(true)
      const bb = new THREE.Box3().setFromObject(model)
      const sz = bb.getSize(new THREE.Vector3()), ctr = bb.getCenter(new THREE.Vector3())
      const k = SW / sz.y
      model.scale.setScalar(k); model.position.sub(ctr.multiplyScalar(k))
      model.updateMatrixWorld(true)

      // Pantalla: material emisivo con el lienzo 2D (frames del mundo)
      let screenMat: import('three').MeshStandardMaterial | null = null
      const screenBox = new THREE.Box3()
      const SCREEN_MAT = 'pIJKfZsazmcpEiU'
      const glass: { m: import('three').Material; o: number }[] = []   // cristales delante de la pantalla
      model.traverse((o) => {
        const m = o as import('three').Mesh
        if (!m.isMesh) return
        const mats = Array.isArray(m.material) ? m.material : [m.material]
        mats.forEach((mt) => {
          if (mt.transparent && !('map' in mt && mt.map) && mt.name !== SCREEN_MAT) glass.push({ m: mt, o: mt.opacity })
          if (mt.name === SCREEN_MAT) { screenMat = mt as import('three').MeshStandardMaterial; screenBox.expandByObject(m) }
        })
      })
      const ss = screenBox.getSize(new THREE.Vector3())
      const screenLong = Math.max(ss.x, ss.y), screenShort = Math.min(ss.x, ss.y)
      const PW = 1080, PH = Math.round(PW * (screenLong / screenShort))
      const tc = document.createElement('canvas'); tc.width = PW; tc.height = PH
      const tctx = tc.getContext('2d')!
      tctx.fillStyle = '#000'; tctx.fillRect(0, 0, PW, PH)
      const tex = new THREE.CanvasTexture(tc); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 8
      if (screenMat) {
        const sm = screenMat as import('three').MeshStandardMaterial
        const o = sm.emissiveMap || sm.map
        sm.emissive = new THREE.Color(0xffffff); sm.emissiveIntensity = 1; sm.toneMapped = false
        sm.metalness = 0; sm.roughness = 1; sm.envMapIntensity = 0; sm.color = new THREE.Color(0x000000); sm.map = null
        if (o) { tex.flipY = o.flipY; tex.wrapS = o.wrapS; tex.wrapT = o.wrapT; tex.center.copy(o.center); tex.offset.copy(o.offset); tex.repeat.copy(o.repeat); tex.rotation = o.rotation }
        else { tex.flipY = false; tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping }
        tex.center.set(0.5, 0.5); tex.rotation += Math.PI; tex.repeat.x = -Math.abs(tex.repeat.x || 1)
        sm.emissiveMap = tex; sm.needsUpdate = true
      }

      // ── Frames ──
      const dirOf = () => (window.innerWidth < 768 ? heroMedia.mobile.dir : heroMedia.desktop.dir)
      const total = heroMedia.desktop.totalFrames
      const cache = new Map<number, HTMLImageElement>()
      const need = (i: number) => {
        if (cache.has(i)) return
        const im = new Image(); im.src = `${dirOf()}/f_${String(i).padStart(4, '0')}.webp`; cache.set(i, im)
      }
      for (let i = 1; i <= 24; i++) need(i)
      const cover = (img: HTMLImageElement, x: number, y: number, w: number, h: number) => {
        const s = Math.max(w / img.naturalWidth, h / img.naturalHeight)
        const dw = img.naturalWidth * s, dh = img.naturalHeight * s
        tctx.drawImage(img, x + (w - dw) / 2, y + (h - dh) / 2, dw, dh)
      }
      let lastKey = ''
      let lastImg: HTMLImageElement | null = null
      const drawScreen = (idx: number, zoomT: number, vpAspect: number) => {
        let img = cache.get(idx)
        if (!img || !img.complete || !img.naturalWidth) img = lastImg ?? undefined
        if (!img || !img.complete || !img.naturalWidth) return
        const k = `${idx}|${zoomT.toFixed(3)}|${vpAspect.toFixed(2)}|${img === lastImg}`
        if (k === lastKey) return
        lastKey = k; lastImg = img
        // el lienzo del modelo es vertical: se dibuja el cuadro girado 90° para que se lea acostado
        tctx.save(); tctx.translate(PW / 2, PH / 2); tctx.rotate(Math.PI / 2)
        const LW = PH, LH = PW
        cover(img, -LW / 2, -LH / 2, LW, LH)
        if (zoomT > 0) {
          // al acercarse, el cuadro pasa a llenar exactamente lo que se ve
          const rw = LW + (Math.min(LW, LH * vpAspect * 1.06) - LW) * zoomT
          tctx.beginPath(); tctx.rect(-rw / 2, -LH / 2, rw, LH); tctx.clip()
          cover(img, -rw / 2, -LH / 2, rw, LH)
        }
        tctx.restore()
        tex.needsUpdate = true
      }

      // ── Tamaño y cámara ──
      let vpAspect = 1.78
      const size = () => {
        const w = mount.clientWidth, h = mount.clientHeight
        renderer.setSize(w, h, false); vpAspect = w / h
        camera.aspect = vpAspect; camera.updateProjectionMatrix()
      }
      size()
      window.addEventListener('resize', size)
      const tanH = Math.tan((FOV * Math.PI) / 360)

      let raf = 0, visible = true
      let shown = '' // lo último dibujado: si nada cambió no se vuelve a dibujar
      let lastQ = -1
      let smooth = -1
      let lastT = performance.now()
      const loop = () => {
        raf = requestAnimationFrame(loop)
        if (!visible) return
        const rect = box.getBoundingClientRect()
        const scrollable = box.offsetHeight - window.innerHeight
        const target = clamp01(-rect.top / Math.max(1, scrollable))
        // Inercia: el avance se suaviza y tiene velocidad máxima, así que por mucho que hagas scroll
        // todo (y sobre todo los frames) avanza lento y suave. Los frames van a ~12 fps como el video.
        const now = performance.now()
        const dt = Math.min(0.1, (now - lastT) / 1000); lastT = now
        if (smooth < 0) smooth = target
        // sigue siempre al scroll (sin tope de velocidad, así llega al final a la vez que la sección)
        smooth += (target - smooth) * (1 - Math.exp(-dt * 5))
        const p = smooth
        const r = ease(clamp01(p / P_ROT))
        const z = ease(clamp01((p - P_ROT) / (P_ZOOM - P_ROT)))
        const q = clamp01((p - P_ZOOM) / (1 - P_ZOOM))

        // Sonido (ver SONIDOS.md §9.4b): suena el espacio mientras la escena está fija en pantalla;
        // el avance de los frames (q) mezcla las capas, abre el filtro y dispara el amanecer.
        setSpaceScene(rect.top <= 0 && rect.bottom > window.innerHeight * 0.35)
        if (Math.abs(q - lastQ) > 0.004) { lastQ = q; setSpaceProgress(q) }

        // giro de lado → de frente
        phone.rotation.y = -1.2 * (1 - r)
        phone.rotation.x = 0.18 * (1 - r)
        phone.rotation.z = -0.1 * (1 - r)
        phone.position.y = 0.12 * (1 - r)
        // distancia: celular completo → pantalla llena el viewport (con un poco de sobreescala)
        const dFar = Math.max((SW * 1.95) / (2 * tanH * vpAspect), 3.2)
        const dNear = (screenShort * 0.97) / (2 * tanH)
        const dist = dFar + (dNear - dFar) * z
        camera.position.set(0, 0, dist); camera.lookAt(0, 0, 0)

        glass.forEach((g) => { g.m.opacity = g.o * (1 - z) })   // al acercarse, el cristal desaparece para ver la pantalla limpia
        const idx = Math.max(1, Math.min(total, Math.round(q * (total - 1)) + 1))
        for (let j = idx; j <= Math.min(total, idx + 8); j++) need(j)
        drawScreen(idx, z, vpAspect)

        beatRefs.current.forEach((el, i) => { if (el) el.style.opacity = String(p > P_ZOOM ? beatOpacity(q, BEATS[i]) : 0) })
        if (hintRef.current) hintRef.current.style.opacity = String(1 - clamp01(p / 0.05))
        const next = `${p.toFixed(5)}|${lastKey}|${mount.clientWidth}x${mount.clientHeight}`
        if (next === shown) return
        shown = next
        renderer.render(scene, camera)
      }
      loop()

      const io = new IntersectionObserver(([en]) => { visible = en.isIntersecting; if (!visible) setSpaceScene(false); if (visible) { shown = ''; lastKey = ''; smooth = -1; lastT = performance.now() } }, { rootMargin: '200px' })
      io.observe(box)

      cleanup = () => {
        cancelAnimationFrame(raf); io.disconnect(); setSpaceScene(false)
        window.removeEventListener('resize', size)
        tex.dispose(); pm.dispose(); renderer.dispose()
        renderer.domElement.remove()
      }
    }
    // el celular 3D pesa 12 MB: se descarga al acercarse, no al abrir la página
    const near = new IntersectionObserver(([en]) => {
      if (!en.isIntersecting) return
      near.disconnect()
      start()
    }, { rootMargin: '400%' })
    near.observe(box)

    return () => { disposed = true; near.disconnect(); cleanup() }
  }, [])

  return (
    <section aria-label="Hero">
      <div ref={boxRef} style={{ height: '1800vh', position: 'relative' }}>
        <div style={{ position: 'sticky', top: 0, height: '100vh', overflow: 'hidden', background: '#f0f1fa' }}>
          <div ref={mountRef} style={{ position: 'absolute', inset: 0 }} />
          {heroCopy.beats.slice(0, 3).map((b, i) => (
            <div key={i} aria-hidden="true" style={{ position: 'absolute', inset: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '0 32px', pointerEvents: 'none' }}>
              <p ref={(el) => { beatRefs.current[i] = el }} className="font-display" style={{ opacity: 0, margin: 0, textAlign: 'center', maxWidth: '48rem', fontWeight: 400, fontSize: 'clamp(2.5rem, 6vw, 7rem)', color: '#fff', lineHeight: 0.95, letterSpacing: '-0.04em' }}>{b}</p>
            </div>
          ))}
          <div ref={hintRef} aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 'clamp(20px, 4vh, 40px)', textAlign: 'center', fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '-0.02em', color: '#14141c' }}>
            + Scroll para explorar +
          </div>
        </div>
        {/* Degradado final: la imagen se funde progresivamente con el color de la página (sin línea de corte) */}
        <div aria-hidden="true" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: '60vh', pointerEvents: 'none',
          background: 'linear-gradient(to bottom, rgba(240,241,250,0) 0%, rgba(240,241,250,0.04) 15%, rgba(240,241,250,0.14) 30%, rgba(240,241,250,0.32) 45%, rgba(240,241,250,0.55) 60%, rgba(240,241,250,0.78) 75%, rgba(240,241,250,0.93) 88%, #f0f1fa 100%)' }} />
      </div>
    </section>
  )
}
