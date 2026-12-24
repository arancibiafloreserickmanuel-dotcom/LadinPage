import * as THREE from 'three'
import { LightProbeGenerator } from 'three/examples/jsm/lights/LightProbeGenerator.js'
import Arm from './Arm'
import BackgroundPlane from './BackgroundPlane'
import BeamCompositor from './BeamCompositor'
import LightGradient from './LightGradient'
import { createPaperFace, PAPER_IN_PORTRAIT } from './PaperFace'
import { stage } from '../ser/stage'

const PORTRAIT = { w: 530, h: 570 }
const step = (a, b, v) => THREE.MathUtils.smoothstep(v, a, b)

/** Monta la escena dentro de `host` y devuelve la función que la desmonta. */
export async function createHandScene(host, ui) {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const size = () => ({ width: host.clientWidth || 1, height: host.clientHeight || 1 })
  let { width, height } = size()
  const pixelRatio = () => Math.min(window.devicePixelRatio, 1.5)

  const renderer = new THREE.WebGLRenderer({ antialias: false })
  renderer.setPixelRatio(pixelRatio())
  renderer.setSize(width, height)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping

  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x010204)

  const distanceScale = () => THREE.MathUtils.clamp(1.7 / (width / height), 1, 1.5)
  const camera = new THREE.PerspectiveCamera(45, width / height, 0.1, 100)
  camera.position.set(0, 0, 8 * distanceScale())
  const target = new THREE.Vector3(-0.5, 0, -1)
  camera.lookAt(target)

  const spot = new THREE.SpotLight(0xfff2dd, 190)
  spot.position.set(-10, -3.5, -1)
  spot.target.position.set(9, 2.5, -1)
  spot.angle = 0.225
  spot.penumbra = 0.35
  spot.decay = 2.6
  spot.distance = 40
  spot.castShadow = true
  spot.shadow.mapSize.set(1024, 1024)
  spot.shadow.camera.near = 1
  spot.shadow.camera.far = 40
  spot.shadow.bias = -0.002
  scene.add(spot, spot.target)

  const arm = await Arm.load('/mano/arm_bones.glb', '/mano/puno.bin')
  // Mano abierta hacia arriba, como un cuenco bajo la cara (pose calculada desde los huesos)
  // En móvil la mano va centrada justo debajo de la cabeza
  arm.position.set(width < height ? 2.1 : 1.4, width < height ? -2.2 : -2.54, -0.82)
  arm.rotation.set(-1.282, -0.178, 1.363)
  arm.scale.setScalar(width < height ? 2.8 : 3.1)
  arm.dropForearm(0.23) // el antebrazo entra desde abajo; la mano no se mueve
  arm.shapeFist()
  scene.add(arm)

  const background = new BackgroundPlane()
  background.update(camera)
  scene.add(background.mesh)

  // Luz tenue y cálida sobre la mano
  const glow = new THREE.PointLight(0xffd9b0, 0.9, 7, 2)
  const glowX = width < height ? 0.1 : -0.35
  glow.position.set(glowX, -1.3, 0.5)
  scene.add(glow)
  // Contraluz frío para dibujar el contorno de la mano
  const rim = new THREE.DirectionalLight(0x9fc4ff, 0.45)
  rim.position.set(2, 3, 1)
  scene.add(rim)

  const compositor = new BeamCompositor(
    spot,
    new THREE.Box3(new THREE.Vector3(-8, -6, -4.5), new THREE.Vector3(8, 6, 2)),
    { width, height, pixelRatio: pixelRatio() },
  )
  compositor.screenMaterial.uniforms.uBloomStrength.value = 1.1
  compositor.beam.material.uniforms.uIntensity.value = 0.34
  compositor.addOccluder(arm)
  compositor.addOccluder(background.mesh)
  scene.add(compositor.particlesFine.points, compositor.particlesMedium.points)

  const gradient = new LightGradient(spot, compositor.beam.material.uniforms, { blueSpread: 3 })

  const probe = new THREE.LightProbe()
  scene.add(probe)
  const probeTarget = new THREE.WebGLCubeRenderTarget(64)
  const probeCamera = new THREE.CubeCamera(0.1, 50, probeTarget)
  probeCamera.position.copy(arm.position)

  // El papel entra ya en la escena para que sus shaders se preparen con el resto
  const paper = await createPaperFace('/nosotros/origami.webp', '/nosotros/papel.bin')
  paper.mesh.visible = false
  scene.add(paper.mesh)
  await compositor.prepare(renderer, scene, camera)
  for (const key of ['uMap', 'uFrames', 'uFolds']) renderer.initTexture(paper.uniforms[key].value)

  // Luz rebotada: se captura una vez, con la escena ya dibujada.
  compositor.update(0)
  compositor.render(renderer, scene, camera)
  compositor.captureProbe(renderer, scene, probeCamera, [arm])
  LightProbeGenerator.fromCubeRenderTarget(renderer, probeTarget).then((p) => {
    probe.sh.copy(p.sh)
    probe.intensity = 3
  }).catch(() => {}) // falla si la escena se desmontó antes de leer los píxeles

  host.appendChild(renderer.domElement)

  // ── Al bajar: arena → foto origami → papel arrugado dentro del puño ──
  const faceAt = new THREE.Vector3()
  const ray = new THREE.Raycaster()
  const ndc = new THREE.Vector2()
  const paperPlane = new THREE.Plane(new THREE.Vector3(0, 0, 1), 0.2) // z = -0.2
  const corner = new THREE.Vector3()
  let progress = 0

  const scrollProgress = () => {
    const rect = ui.track.getBoundingClientRect()
    return THREE.MathUtils.clamp(-rect.top / Math.max(1, rect.height - window.innerHeight), 0, 1)
  }

  /** Punto de la escena que se ve en el píxel (x, y) del lienzo. */
  const toScene = (x, y, target) => {
    ray.setFromCamera(ndc.set((x / width) * 2 - 1, 1 - (y / height) * 2), camera)
    ray.ray.intersectPlane(paperPlane, target)
    return target
  }

  /** Coloca la foto plana justo encima del retrato de arena. */
  const placeOverPortrait = () => {
    const card = ui.card.getBoundingClientRect()
    const view = host.getBoundingClientRect()
    // misma cámara que el retrato (ParticlePortrait3D)
    const tan = Math.tan((28 * Math.PI) / 360)
    const dist = Math.max((PORTRAIT.h * 0.4) / tan, (PORTRAIT.w * 0.82) / (2 * tan * (card.width / card.height)))
    const k = (card.height / (2 * dist * tan)) * (dist / (dist - 50))
    const { x, y, size } = PAPER_IN_PORTRAIT
    const cx = card.left - view.left + card.width / 2 + (x + size / 2 - PORTRAIT.w / 2) * k
    const cy = card.top - view.top + card.height / 2 - (PORTRAIT.h / 2 - (y + size / 2) - PORTRAIT.h * 0.11) * k
    toScene(cx, cy, faceAt)
    const side = toScene(cx + (size * k) / 2, cy, corner).distanceTo(faceAt) * 2
    paper.uniforms.uSide.value = side
    paper.uniforms.uAt.value.copy(faceAt)
  }

  const applyScroll = () => {
    const p = progress
    // se van las letras; en celular se quedan más rato, que ahí se leen aparte de la cara
    const leave = window.innerWidth < 768 ? step(0.26, 0.4, p) : step(0.02, 0.16, p)
    const turn = step(0.12, 0.34, p)           // arena → foto
    // se arruga mientras el puño se cierra (el apretón final va en la simulación)
    const crumple = THREE.MathUtils.clamp((p - 0.5) / 0.36, 0, 1)

    ui.overlay.style.opacity = String(1 - leave)
    ui.card.style.transform = `translateY(${-step(0.04, 0.3, p) * height * 0.05}px)`
    ui.shade.style.opacity = String(1 - turn)

    const line = turn <= 0 ? -100 : THREE.MathUtils.lerp(0, 450, turn)
    ui.cutRef.current = line
    ui.card.style.visibility = turn >= 1 ? 'hidden' : 'visible'

    const u = paper.uniforms
    paper.mesh.visible = turn > 0
    u.uCut.value = turn >= 1 ? 2 : (line - PAPER_IN_PORTRAIT.y) / PAPER_IN_PORTRAIT.size
    u.uFrame.value = crumple * paper.lastFrame
    placeOverPortrait()
  }


  const pointer = { x: 0, y: 0 }
  const onMove = (e) => {
    pointer.x = (e.clientX / window.innerWidth) * 2 - 1
    pointer.y = -(e.clientY / window.innerHeight) * 2 + 1
  }
  window.addEventListener('pointermove', onMove)

  const clock = new THREE.Clock()
  let elapsed = 0
  let raf = 0
  const frame = () => {
    raf = requestAnimationFrame(frame)
    if (stage.covered) return // la entrada todavía la tapa
    const delta = Math.min(clock.getDelta(), 0.05)
    elapsed += reduced ? 0 : delta

    // Paralaje muy suave y sin zoom: así la cara no se deforma.
    const d = THREE.MathUtils.damp
    camera.position.x = d(camera.position.x, pointer.x * 0.25, 1.5, delta)
    camera.position.y = d(camera.position.y, pointer.y * 0.15, 1.5, delta)
    camera.position.z = 8 * distanceScale()
    camera.lookAt(target)

    progress = d(progress, scrollProgress(), 9, delta)
    const fist = step(0.44, 0.82, progress)
    // al cerrarse sube hacia la luz para que se lean los dedos
    glow.intensity = 0.9 + 2.2 * fist
    glow.position.set(glowX - 0.35 * fist, -1.3 - 0.1 * fist, 0.5 + 1.7 * fist)
    arm.update(elapsed * 0.45, fist)
    background.update(camera)
    compositor.update(elapsed)
    applyScroll()
    compositor.render(renderer, scene, camera)
  }

  // Solo se dibuja mientras la sección está en pantalla.
  const io = new IntersectionObserver(([entry]) => {
    cancelAnimationFrame(raf)
    if (entry.isIntersecting) {
      clock.getDelta()
      frame()
    }
  })
  io.observe(host)

  const ro = new ResizeObserver(() => {
    ;({ width, height } = size())
    renderer.setPixelRatio(pixelRatio())
    renderer.setSize(width, height)
    camera.aspect = width / height
    camera.updateProjectionMatrix()
    compositor.setSize(width, height, pixelRatio())
  })
  ro.observe(host)

  return () => {
    cancelAnimationFrame(raf)
    io.disconnect()
    ro.disconnect()
    window.removeEventListener('pointermove', onMove)
    scene.traverse((o) => {
      o.geometry?.dispose()
      o.material?.dispose?.()
    })
    paper.dispose()
    gradient.texture.dispose()
    probeTarget.dispose()
    compositor.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
}
