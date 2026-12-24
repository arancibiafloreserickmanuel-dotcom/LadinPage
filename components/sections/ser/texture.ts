import * as THREE from 'three'

// Safari no siempre respeta la orientación al descomprimir: ahí se usa el camino de siempre
const direct = () => typeof createImageBitmap === 'undefined' || /^((?!chrome|android).)*safari/i.test(navigator.userAgent)

/** Carga una imagen y la descomprime fuera del hilo principal. `then` recibe la textura ya lista para subir. */
export function loadTexture(url: string, then: (t: THREE.Texture) => void) {
  let t: THREE.Texture
  if (direct()) t = new THREE.TextureLoader().load(url, then)
  else {
    t = new THREE.Texture()
    t.flipY = false                        // ya viene girada
    fetch(url)
      .then((r) => { if (!r.ok) throw new Error(`${url} ${r.status}`); return r.blob() })
      .then((b) => createImageBitmap(b, { imageOrientation: 'flipY', premultiplyAlpha: 'none', colorSpaceConversion: 'none' }))
      .then((image) => { t.image = image; t.needsUpdate = true; then(t) })
      .catch((e) => console.error('textura:', e))
  }
  t.colorSpace = THREE.NoColorSpace
  t.anisotropy = 4
  return t
}
