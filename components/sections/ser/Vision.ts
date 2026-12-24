import * as THREE from 'three'
import { COMMON } from './glsl'

/**
 * Lo primero que ve el ser: su taller. La imagen no es plana: está hecha de miles de cubos puestos a
 * la profundidad real de cada punto. Desde el sitio de partida encajan y se ve una foto; al avanzar
 * se separan, y la cámara pasa entre ellos hasta el mundo de datos.
 */

const COLS = 96, ROWS = 54          // casillas de taller.bin
const RANGE = 18                    // metros que cubre la profundidad guardada
const GROW = 1.12                   // el taller se agranda un poco para cruzarlo con aire
export const VISION_FOV = 50

const VERT = /* glsl */ `
uniform float uTime, uBreak, uCover, uStretch, uStart;
attribute vec3 iCell;     // casilla 0..1 y profundidad en metros
attribute vec4 iRnd;
varying vec2 vUv, vMid, vQ;
varying vec3 vN;
varying vec4 vR;
varying float vDepth, vK;
${COMMON}
void main() {
  float z = iCell.z * ${GROW.toFixed(2)};
  float tall = 2.0 * ${Math.tan((VISION_FOV * Math.PI) / 360).toFixed(5)} * z * uCover;
  vec2 size = tall * vec2(${(16 / 9 / COLS).toFixed(6)}, ${(1 / ROWS).toFixed(6)});
  vec3 c = vec3((iCell.xy - 0.5) * tall * vec2(${(16 / 9).toFixed(5)}, 1.0), uStart - z);
  // los más cercanos se sueltan primero
  float wait = iRnd.x * 0.45 + clamp(iCell.z / ${RANGE.toFixed(1)}, 0.0, 1.0) * 0.35;
  float k = smoothstep(wait, wait + 0.3, uBreak);
  vec3 way = iRnd.y < 0.4 ? vec3(sign(iRnd.z - 0.5), 0.0, 0.0) : iRnd.y < 0.75 ? vec3(0.0, sign(iRnd.z - 0.5), 0.0) : vec3(0.0, 0.0, 1.0);
  c += way * k * (0.5 + iRnd.w * 2.6);
  c.xy += normalize(c.xy + 1e-4) * k * k * 1.6;          // se abren y dejan paso
  // unas pocas casillas laten: salen y vuelven, como datos que se están leyendo
  float beat = step(0.93, iRnd.w) * smoothstep(0.5, 1.0, sin(uTime * (0.7 + iRnd.z) + iRnd.x * 40.0));
  c.z += beat * size.x * 1.6;
  float s = mix(1.03, 0.30 + iRnd.z * 0.5, k);
  vec3 p = position * vec3(size, size.x) * s;
  vec4 w = vec4(c + p - vec3(0.0, 0.0, size.x * 0.5), 1.0);
  w.z += sign(position.z) * uStretch * k * 0.7;
  vUv = iCell.xy + position.xy * vec2(${(1 / COLS).toFixed(6)}, ${(1 / ROWS).toFixed(6)}) * 1.03;
  vMid = iCell.xy; vQ = position.xy; vN = normal; vR = iRnd; vK = k;
  vec4 mv = viewMatrix * w;
  vDepth = -mv.z;
  gl_Position = projectionMatrix * mv;
}
`
const FRAG = /* glsl */ `
uniform sampler2D uMap;
uniform float uTime, uShow, uGain;
varying vec2 vUv, vMid, vQ;
varying vec3 vN;
varying vec4 vR;
varying float vDepth, vK;
${COMMON}
void main() {
  bool front = vN.z > 0.5;
  float l = pow(texture2D(uMap, front ? vUv : vMid).r, 2.2);
  // se forma del centro hacia fuera, por casillas, y cada una llega quemada y se asienta
  float order = length((vMid - 0.5) * vec2(1.3, 1.0)) * 0.9 + vR.x * 0.35;
  float on = smoothstep(order, order + 0.16, uShow * 1.35);
  float flash = on * (1.0 - smoothstep(order + 0.1, order + 0.5, uShow * 1.35));
  vec3 col = vec3(l) * (front ? 1.0 : 0.4) * uGain;
  col += flash * (0.05 + l * 2.2);
  // al soltarse, cada cubo conserva su trozo de imagen y se le enciende el canto
  float e = max(abs(vQ.x), abs(vQ.y));
  float px = fwidth(e);
  col += vK * smoothstep(0.5 - px * 2.0 - 0.03, 0.5, e) * (0.08 + 0.5 * vR.w * vR.w);
  col *= mix(1.0, 0.28 + vR.z * 0.5, vK);
  col *= vec3(0.90, 0.965, 1.0) * on * smoothstep(0.4, 3.0, vDepth);
  if (on < 0.01) discard;
  gl_FragColor = vec4(col, 1.0);
}
`

export function createVision(start: number, warm: (t: THREE.Texture) => void) {
  const map = new THREE.TextureLoader().load('/ser/taller.webp', warm)
  map.colorSpace = THREE.NoColorSpace
  map.anisotropy = 4
  const uniforms = {
    uTime: { value: 0 }, uBreak: { value: 0 }, uCover: { value: 1 }, uStretch: { value: 0 }, uStart: { value: start },
    uShow: { value: 0 }, uGain: { value: 0.95 }, uMap: { value: map },
  }
  const mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms })
  const g = new THREE.InstancedBufferGeometry()
  const box = new THREE.BoxGeometry(1, 1, 1)
  g.setIndex(box.index)
  g.setAttribute('position', box.attributes.position)
  g.setAttribute('normal', box.attributes.normal)
  const mesh = new THREE.Mesh(g, mat)
  mesh.frustumCulled = false
  mesh.visible = false
  let ready = false
  fetch('/ser/taller.bin').then((r) => { if (!r.ok) throw new Error(`taller.bin ${r.status}`); return r.arrayBuffer() }).then((b) => {
    const d = new Uint8Array(b), cell = new Float32Array(COLS * ROWS * 3), rnd = new Float32Array(COLS * ROWS * 4)
    let seed = 91
    for (let i = 0; i < COLS * ROWS; i++) {
      cell.set([((i % COLS) + 0.5) / COLS, 1 - (Math.floor(i / COLS) + 0.5) / ROWS, (d[i] / 255) * RANGE], i * 3)
      for (let k = 0; k < 4; k++) { seed = (seed * 1664525 + 1013904223) >>> 0; rnd[i * 4 + k] = seed / 4294967296 }
    }
    g.setAttribute('iCell', new THREE.InstancedBufferAttribute(cell, 3))
    g.setAttribute('iRnd', new THREE.InstancedBufferAttribute(rnd, 4))
    g.instanceCount = COLS * ROWS
    ready = true
  }).catch((e) => console.error('Vision:', e))

  return {
    mesh,
    uniforms,
    update(time: number, aspect: number, show: number, open: number, stretch: number) {
      mesh.visible = ready && show > 0 && open < 1
      uniforms.uTime.value = time
      uniforms.uShow.value = show
      uniforms.uBreak.value = open
      uniforms.uStretch.value = stretch
      uniforms.uCover.value = Math.max(1, aspect / (16 / 9)) * 1.04
    },
    dispose() { g.dispose(); box.dispose(); mat.dispose(); map.dispose() },
  }
}
