import * as THREE from 'three'

// La cara como hoja de papel: plana es la foto origami; al avanzar se dobla por
// sus pliegues siguiendo una simulación ya calculada (scripts/bake-paper.mjs → papel.bin).

/** Dónde cae la foto origami sobre el retrato de arena (en píxeles del retrato, 530×570). */
export const PAPER_IN_PORTRAIT = { x: 60.1, y: 20.6, size: 381.6 }

const VERT = /* glsl */ `
precision highp sampler2D;
attribute float aIndex;
attribute vec3  aCorner;    // baricéntricas: cada componente es la distancia a una arista
attribute vec3  aEdges;     // las tres aristas de la cara
uniform sampler2D uFrames;  // fila = fotograma, columna = vértice; xyz y luz que le llega
uniform sampler2D uFolds;   // fila = fotograma, columna = arista; cuánto se ha doblado
uniform float uFrame;
uniform float uSide;        // lado de la foto en la escena
uniform vec3  uAt;
varying vec2  vUv;
varying vec3  vWorld;
varying vec3  vCorner;
flat varying vec3 vFold;
varying float vSky;
varying float vRow;

float fold(float edge, int a, int b, float t) {
  int e = int(edge + 0.5);
  return mix(texelFetch(uFolds, ivec2(e, a), 0).r, texelFetch(uFolds, ivec2(e, b), 0).r, t);
}

void main() {
  int i = int(aIndex + 0.5);
  int a = int(floor(uFrame));
  int b = int(ceil(uFrame));
  float t = fract(uFrame);
  vec4 p = mix(texelFetch(uFrames, ivec2(i, a), 0), texelFetch(uFrames, ivec2(i, b), 0), t);

  vUv = uv;
  vRow = 1.0 - uv.y;
  vSky = p.w;
  vCorner = aCorner;
  vFold = vec3(fold(aEdges.x, a, b, t), fold(aEdges.y, a, b, t), fold(aEdges.z, a, b, t));
  vec4 world = modelMatrix * vec4(uAt + p.xyz * uSide, 1.0);
  vWorld = world.xyz;
  gl_Position = projectionMatrix * viewMatrix * world;
}
`

const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uFrame;
uniform float uCut;       // la foto se ve desde arriba hasta esta altura
varying vec2  vUv;
varying vec3  vWorld;
varying vec3  vCorner;
flat varying vec3 vFold;
varying float vSky;
varying float vRow;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  f = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y);
}
// arruguitas finas que quedan dentro de cada cara
float crinkle(vec2 p) { return abs(noise(p * 26.0) - 0.5) + 0.5 * abs(noise(p * 61.0 + 7.0) - 0.5); }

void main() {
  if (vRow > uCut) discard;
  vec4 tex = texture2D(uMap, vUv);
  if (tex.a < 0.5) discard;

  float folded = smoothstep(0.0, 5.0, uFrame);
  float ball = smoothstep(12.0, 36.0, uFrame);
  vec3 n = normalize(cross(dFdx(vWorld), dFdy(vWorld)));
  float c = crinkle(vUv);
  vec2 bump = vec2(crinkle(vUv + vec2(0.004, 0.0)) - c, crinkle(vUv + vec2(0.0, 0.004)) - c);
  n = normalize(n + vec3(bump, 0.0) * 1.6 * folded);

  // reverso: papel sin imprimir
  vec3 col = gl_FrontFacing ? tex.rgb : mix(vec3(0.5, 0.42, 0.35), tex.rgb, 0.2);

  // tinta mate sobre papel: el negro nunca es negro del todo y se leen las caras
  col = mix(col, col * 0.95 + vec3(0.13, 0.088, 0.062) * mix(0.18, 1.0, ball), folded);

  // la tinta se salta en los pliegues y asoma el papel blanco
  vec3 px = vCorner / max(fwidth(vCorner), vec3(1e-5));
  vec3 lines = vFold * (1.0 - smoothstep(vec3(0.5), vec3(1.7), px));
  float wear = max(lines.x, max(lines.y, lines.z)) * (0.35 + 0.65 * noise(vUv * 90.0));
  col = mix(col, col * 1.2 + vec3(0.06, 0.054, 0.048), wear * 0.5);

  // luz principal por el lado del haz y un relleno frío muy suave
  float key = max(dot(n, normalize(vec3(-0.6, 0.58, 0.55))), 0.0);
  float fill = max(dot(n, normalize(vec3(0.75, -0.1, 0.65))), 0.0);
  vec3 light = vec3(1.0, 0.95, 0.88) * key * key * mix(1.45, 2.7, ball) + vec3(0.7, 0.85, 1.0) * fill * 0.32 + 0.12;
  col *= mix(vec3(1.0), light * mix(0.22, 1.0, vSky), folded);

  // el color de la escena: más apagado, oscuro y azulado
  float grey = dot(col, vec3(0.2126, 0.7152, 0.0722));
  col = mix(vec3(grey), col, mix(0.68, 1.0, ball)) * vec3(0.44, 0.52, 0.68) + vec3(0.0012, 0.0025, 0.006);
  col *= mix(1.12, 0.8, smoothstep(0.15, 0.85, vUv.x) * (1.0 - folded));

  // filo de luz donde la arena se vuelve foto
  if (uCut < 1.0) col += vec3(0.18, 0.32, 0.6) * (1.0 - smoothstep(0.0, 0.022, uCut - vRow));

  // en lineal: el compositor le aplica el mismo tono, contraste y grano que al resto
  gl_FragColor = vec4(col, 1.0);
}
`

export async function createPaperFace(imageUrl, simUrl) {
  const [image, buffer] = await Promise.all([
    new Promise((res, rej) => {
      const im = new Image()
      im.onload = () => res(im)
      im.onerror = rej
      im.src = imageUrl
    }),
    fetch(simUrl).then((r) => {
      if (!r.ok) throw new Error(`${simUrl}: ${r.status}`)
      return r.arrayBuffer()
    }),
  ])

  // cabecera, uv, fotogramas, triángulos, aristas de cada cara y pliegues
  const [count, faces, frames, edges] = new Uint32Array(buffer, 0, 4)
  let at = 16
  const read = (Type, length) => {
    const view = new Type(buffer, at, length)
    at += view.byteLength
    return view
  }
  const uvIn = read(Float32Array, count * 2)
  const data = read(Int16Array, frames * count * 4)
  const index = read(Uint16Array, faces * 3)
  const sides = read(Uint16Array, faces * 3)
  const foldsIn = read(Uint8Array, frames * edges)

  // cada cara con sus propios vértices: así queda plana y puede pintar sus aristas
  const corners = faces * 3
  const uv = new Float32Array(corners * 2)
  const ids = new Float32Array(corners)
  const corner = new Float32Array(corners * 3)
  const faceEdges = new Float32Array(corners * 3)
  for (let i = 0; i < corners; i++) {
    const v = index[i]
    const face = i - (i % 3)
    ids[i] = v
    uv[i * 2] = uvIn[v * 2]
    uv[i * 2 + 1] = 1 - uvIn[v * 2 + 1]
    corner[i * 3 + (i % 3)] = 1
    for (let k = 0; k < 3; k++) faceEdges[i * 3 + k] = sides[face + k]
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.BufferAttribute(new Float32Array(corners * 3), 3))
  geometry.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  geometry.setAttribute('aIndex', new THREE.BufferAttribute(ids, 1))
  geometry.setAttribute('aCorner', new THREE.BufferAttribute(corner, 3))
  geometry.setAttribute('aEdges', new THREE.BufferAttribute(faceEdges, 3))

  const sim = new THREE.DataTexture(Float32Array.from(data, (v) => v / 32000), count, frames, THREE.RGBAFormat, THREE.FloatType)
  sim.needsUpdate = true
  const folds = new THREE.DataTexture(foldsIn.slice(), edges, frames, THREE.RedFormat, THREE.UnsignedByteType)
  folds.unpackAlignment = 1
  folds.needsUpdate = true

  const texture = new THREE.Texture(image)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.anisotropy = 4
  texture.needsUpdate = true

  const uniforms = {
    uMap: { value: texture },
    uFrames: { value: sim },
    uFolds: { value: folds },
    uFrame: { value: 0 },
    uCut: { value: 0 },
    uSide: { value: 1 },
    uAt: { value: new THREE.Vector3() },
  }
  const material = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms, side: THREE.DoubleSide })
  const mesh = new THREE.Mesh(geometry, material)
  mesh.frustumCulled = false

  return {
    mesh,
    uniforms,
    lastFrame: frames - 1,
    dispose() {
      geometry.dispose()
      material.dispose()
      texture.dispose()
      sim.dispose()
      folds.dispose()
    },
  }
}
