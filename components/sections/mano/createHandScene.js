import * as THREE from 'three'
import { LightProbeGenerator } from 'three/examples/jsm/lights/LightProbeGenerator.js'
import Arm from './Arm'
import BackgroundPlane from './BackgroundPlane'
import BeamCompositor from './BeamCompositor'
import LightGradient from './LightGradient'

/** Monta la escena dentro de `host` y devuelve la función que la desmonta. */
export async function createHandScene(host) {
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

  const arm = await Arm.load('/mano/arm_bones.glb')
  // Mano abierta hacia arriba, como un cuenco bajo la cara (pose calculada desde los huesos)
  // En móvil la mano va centrada justo debajo de la cabeza
  arm.position.set(width < height ? 2.1 : 1.4, width < height ? -2.2 : -2.54, -0.82)
  arm.rotation.set(-1.282, -0.178, 1.363)
  arm.scale.setScalar(width < height ? 2.8 : 3.1)
  arm.dropForearm(0.23) // el antebrazo entra desde abajo; la mano no se mueve
  scene.add(arm)

  const background = new BackgroundPlane()
  background.update(camera)
  scene.add(background.mesh)

  // Luz tenue y cálida sobre la mano
  const glow = new THREE.PointLight(0xffd9b0, 0.9, 7, 2)
  glow.position.set(width < height ? 0.1 : -0.35, -1.3, 0.5)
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

  // Luz rebotada: se captura una vez, con la escena ya dibujada.
  compositor.update(0)
  compositor.render(renderer, scene, camera)
  compositor.captureProbe(renderer, scene, probeCamera, [arm])
  LightProbeGenerator.fromCubeRenderTarget(renderer, probeTarget).then((p) => {
    probe.sh.copy(p.sh)
    probe.intensity = 3
  }).catch(() => {}) // falla si la escena se desmontó antes de leer los píxeles

  host.appendChild(renderer.domElement)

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
    const delta = Math.min(clock.getDelta(), 0.05)
    elapsed += reduced ? 0 : delta

    // Paralaje muy suave y sin zoom: así la cara no se deforma.
    const d = THREE.MathUtils.damp
    camera.position.x = d(camera.position.x, pointer.x * 0.25, 1.5, delta)
    camera.position.y = d(camera.position.y, pointer.y * 0.15, 1.5, delta)
    camera.position.z = 8 * distanceScale()
    camera.lookAt(target)

    arm.update(elapsed * 0.45)
    background.update(camera)
    compositor.update(elapsed)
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
    gradient.texture.dispose()
    probeTarget.dispose()
    compositor.dispose()
    renderer.dispose()
    renderer.domElement.remove()
  }
}
