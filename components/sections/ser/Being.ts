import * as THREE from 'three'
import { COMMON } from './glsl'

/**
 * El ser del agente: núcleo, piel viva, neuronas, rayos y datos que viajan y se apagan.
 * Todo nace en el centro: cada latido sale del núcleo por las neuronas, golpea la piel en un punto
 * y desde ahí la recorre encendiendo sus facetas.
 */

const PULSE = /* glsl */ `
// latidos: x = frente que viaja del núcleo a la piel (r 0..1) · y = onda que corre por la piel
vec2 pulse(vec3 d, float r) {
  vec2 o = vec2(0.0);
  for (int i = 0; i < 2; i++) {
    float t = uTime / 3.4 + float(i) * 0.47, k = floor(t), f = fract(t);
    float a = 1.0 - dot(d, dirOf(k * 3.71 + float(i) * 41.0));       // 0 en el punto de impacto, 2 al otro lado
    float go = f / 0.26;
    o.x += exp(-pow((r - go) * 5.0, 2.0)) * smoothstep(0.5, 0.1, a);
    float run = (f - 0.24) / 0.76;
    float ring = exp(-pow((a - run * 2.3) * (4.2 - run * 2.0), 2.0)) * (1.0 - run);
    o.y += step(0.0, run) * (ring + 1.5 * exp(-a * 7.0) * exp(-run * 6.0));
  }
  return o;
}
`

export interface BeingUniforms {
  uTime: { value: number }
  uEnergy: { value: number }
  uRes: { value: THREE.Vector2 }
  uOne: { value: number }
}

const additive = {
  transparent: true,
  depthWrite: false,
  depthTest: false,
  blending: THREE.AdditiveBlending,
} as const

// Aleatorio con semilla: el ser nace igual en cada visita.
const rng = (seed: number) => () => {
  seed = (seed * 1664525 + 1013904223) >>> 0
  return seed / 4294967296
}

// ── Piel ────────────────────────────────────────────────────────────────────

/** Esfera hecha con las 6 caras de un cubo: vértices repartidos sin polos. */
function cubeSphere(n: number) {
  const pos: number[] = []
  const uv: number[] = []
  const idx: number[] = []
  const v = new THREE.Vector3()
  const axes: [number, number, number, number, number][] = [
    [0, 1, 2, 1, 1], [0, 1, 2, -1, -1], [1, 2, 0, 1, 1], [1, 2, 0, -1, -1], [2, 0, 1, 1, 1], [2, 0, 1, -1, -1],
  ]
  axes.forEach(([a, b, c, s, flip], face) => {
    const base = pos.length / 3
    for (let j = 0; j <= n; j++)
      for (let i = 0; i <= n; i++) {
        const x = Math.tan(((i / n) * 2 - 1) * (Math.PI / 4))
        const y = Math.tan(((j / n) * 2 - 1) * (Math.PI / 4))
        const p = [0, 0, 0]
        p[a] = x * flip
        p[b] = y
        p[c] = s
        v.set(p[0], p[1], p[2]).normalize()
        pos.push(v.x, v.y, v.z)
        uv.push(i / n + face * 3, j / n)
      }
    for (let j = 0; j < n; j++)
      for (let i = 0; i < n; i++) {
        const k = base + j * (n + 1) + i
        idx.push(k, k + 1, k + n + 1, k + 1, k + n + 2, k + n + 1)
      }
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2))
  g.setIndex(idx)
  return g
}

const SKIN_VERT = /* glsl */ `
uniform float uTime, uSeed, uRadius, uEnergy;
uniform int uOne;        // siempre 1: con él los bucles no se desenrollan y el shader se prepara mucho antes
varying vec3 vN, vV, vDir;
varying vec2 vUv;
varying vec4 vInfo; // borde de pétalo, zona activa, zona rayada, distancia
varying vec3 vSoft; // pliegues, agujeros, rayado
varying float vWave;
${COMMON}
${PULSE}
float skin(vec3 d, out vec2 c) {
  float t = uTime;
  vec3 w = gn3(d * 1.15 + uSeed + vec3(0.0, t * 0.11, 0.0));
  vec3 q = d + w * 0.30;
  float lobes = gn(q * 1.35 + uSeed * 2.0 + t * 0.13);
  c = cells(q * 2.05 + uSeed, t * 0.55);
  float petal = sqrt(max(0.0, 1.0 - c.x * c.x * 1.15)); // cada celda es una escama hinchada con canto vivo
  float pleat = 1.0 - abs(gn(q * 5.6 + t * 0.16));    // dobleces finos
  // respiración desigual: una onda recorre el cuerpo en vez de escalarlo entero
  float breath = sin(t * 1.25 - d.y * 2.2 + w.x * 3.0) * 0.035 + sin(t * 0.53 + d.x * 2.7) * 0.03;
  float push = pow(max(0.0, gn(d * 1.1 + vec3(t * 0.21, 0.0, uSeed))), 2.0) * (0.28 + uEnergy * 0.5);
  return uRadius * (0.76 + lobes * 0.17 + petal * 0.36 + pow(pleat, 7.0) * 0.055 + breath + push);
}
void main() {
  vec3 d = normalize(position);
  vec3 a = normalize(abs(d.y) < 0.9 ? cross(d, vec3(0, 1, 0)) : cross(d, vec3(1, 0, 0)));
  vec3 b = cross(d, a);
  const float E = 0.012;
  vec2 c, tmp;
  vWave = pulse(d, 1.0).y;
  vec3 p0, p1, p2;
  for (int i = 0; i < 3 * uOne; i++) {                 // el punto y dos vecinos, para saber hacia dónde mira
    vec3 e = i == 0 ? d : normalize(d + (i == 1 ? a : b) * E);
    vec3 p = e * (skin(e, tmp) + vWave * 0.035);
    if (i == 0) { p0 = p; c = tmp; } else if (i == 1) p1 = p; else p2 = p;
  }
  vec3 n = cross(p1 - p0, p2 - p0);
  n = dot(n, n) > 0.0 ? normalize(n) : d;
  vec4 mv = modelViewMatrix * vec4(p0, 1.0);
  vN = normalMatrix * n;
  vV = -mv.xyz;
  vDir = d;
  vUv = uv;
  float act = smoothstep(-0.12, 0.5, gn(d * 1.25 + vec3(uSeed, uTime * 0.27, uTime * 0.19)));
  float zone = smoothstep(0.02, 0.32, gn(d * 1.9 + vec3(uTime * 0.09, uSeed * 1.7, 0.0)));
  vInfo = vec4(c.y, act, zone, -mv.z);
  vSoft = vec3(gn(d * 6.4 + uSeed + uTime * 0.13), gn(d * 1.7 + vec3(uSeed, -uTime * 0.12, uTime * 0.08)) + 0.35 * gn(d * 7.0 + uTime * 0.2), gn(d * 9.0 + uTime * 0.6));
  gl_Position = projectionMatrix * mv;
}
`

const SKIN_FRAG = /* glsl */ `
uniform float uTime, uSeed, uGain, uPatch, uEnergy;
varying vec3 vN, vV, vDir;
varying vec2 vUv;
varying vec4 vInfo;
varying vec3 vSoft;
varying float vWave;
${COMMON}
void main() {
  float ndv = abs(dot(normalize(vN), normalize(vV)));
  float g1 = max(0.0, 1.0 - ndv);                      // pow de un negativo da un valor roto
  float rim = pow(g1, 3.6);
  float burn = pow(g1, 9.0);                           // canto quemado, como cristal a contraluz
  float glass = g1 * g1 * 0.006;
  float crease = 1.0 - smoothstep(0.0, 0.07, vInfo.x);
  float hair = 1.0 - smoothstep(0.0, 0.016, vInfo.x);
  float act = vInfo.y, zone = vInfo.z;
  // arrugas finas de celofán: líneas donde el ruido cruza cero
  float lw = fwidth(vSoft.x) + 1e-4;
  float fold = 1.0 - smoothstep(lw * 0.5, lw * 1.9, abs(vSoft.x));
  fold *= 1.0 - smoothstep(0.05, 0.16, lw);

  // rayado fino: líneas paralelas que recorren los pliegues
  float s = dot(vDir, normalize(vec3(0.9, 0.18, 0.35))) * 92.0 + vInfo.x * 5.0;
  float fw = fwidth(s);
  float hatch = (1.0 - smoothstep(0.08, 0.08 + fw * 1.5, abs(fract(s) - 0.5))) * (1.0 - smoothstep(0.3, 0.75, fw));
  hatch *= zone * (0.35 + 0.65 * vSoft.z);

  // datos: guiones diminutos que corren por la piel, se escriben y se borran
  vec2 g = vUv * vec2(46.0, 150.0);
  float row = floor(g.y);
  float run = (h11(row + uSeed * 13.0) - 0.5) * 7.0;
  g.x += uTime * run;
  vec2 cell = floor(g), f = fract(g);
  float life = h21(cell + uSeed);
  float blink = smoothstep(0.55, 1.0, sin(uTime * (1.0 + life * 2.5) + life * 40.0));
  float gfw = fwidth(vUv.y * 150.0);
  float data = step(0.80, life) * blink * step(0.18, f.y) * step(f.y, 0.62) * step(f.x, 0.25 + life * 0.6);
  data *= (1.0 - smoothstep(0.5, 1.6, gfw)) * act;

  // la onda de cada latido enciende las facetas por donde pasa
  float sweep = min(vWave, 1.6);

  float body = glass
    + rim * (0.07 + act * 0.42 + sweep * 0.55)
    + burn * (0.35 + act * 2.4 + sweep * 1.8)
    + crease * (0.006 + act * 0.10 + sweep * 0.10)
    + hair * (0.05 + act * 0.75 + sweep * 0.8)
    + fold * (0.015 + act * 0.22 + sweep * 0.35)
    + max(0.0, hatch) * (0.05 + act * 0.34 + sweep * 0.3)
    + data * (0.6 + sweep * 1.4);

  // la piel se deshace en datos y se vuelve a formar
  float hole = vSoft.y;
  body *= mix(1.0, smoothstep(0.02, 0.22, hole), uPatch);

  body *= smoothstep(0.12, 0.85, vInfo.w);            // no tapa la cámara al atravesarla
  gl_FragColor = vec4(vec3(0.93, 0.965, 1.0) * body * uGain * (1.0 + uEnergy * 0.35), 1.0);
}
`

// ── Cintas: neuronas y rayos ────────────────────────────────────────────────

const RIBBON_VERT = /* glsl */ `
uniform float uTime, uEnergy, uDark;
uniform int uOne;
uniform vec2 uRes;
attribute vec2 aT;      // recorrido 0..1, lado -1/1
attribute vec4 aSeed;   // semilla, semilla del padre (-1 = tronco), punto de salida, tipo (0 neurona, 1 rayo, 2 enlace)
varying float vT, vSide, vKind, vLight, vDepth;
${COMMON}
${PULSE}
float cyc, phase;
vec3 trunk(float s, float t, float kind) {
  vec3 d = dirOf(s);
  float len = kind > 0.5 ? 1.55 + h11(s + 3.1) * 1.35 : 0.72 + h11(s + 3.1) * 0.42;
  vec3 side = gn3(vec3(s * 3.7, t * 1.7, uTime * 0.16)) * 0.55 * t;
  vec3 fine = gn3(vec3(t * (kind > 0.5 ? 9.0 + uDark * 9.0 : 5.0), s * 1.9, uTime * (kind > 0.5 ? 0.9 : 0.25))) * (kind > 0.5 ? 0.13 + uDark * 0.05 : 0.06) * smoothstep(0.0, 0.25, t);
  return d * (0.05 + len * t) + side + fine;
}
vec3 path(float t) {
  float s = aSeed.x, kind = aSeed.w;
  if (kind > 1.5) {                              // enlace recto entre dos puntos de la nube
    vec3 a = dirOf(s + cyc * 3.0) * (1.15 + 0.5 * h11(s)), b = normalize(dirOf(s + cyc * 3.0) + dirOf(s + 5.0) * 0.8) * (1.2 + 0.7 * h11(s + 2.0));
    return mix(a, b, t);
  }
  float k = cyc * 17.0;
  bool root = aSeed.y < 0.0;
  float ps = root ? s + k : aSeed.y + k;
  vec3 o = trunk(ps, root ? t : aSeed.z, kind);
  if (root) return o;
  vec3 dir = normalize(dirOf(ps) + dirOf(s + k) * 0.95);
  float len = (kind > 0.5 ? 0.75 : 0.34) * (0.5 + h11(s + 9.0));
  vec3 wob = gn3(vec3(t * (kind > 0.5 ? 6.0 : 3.5), s, uTime * 0.3)) * 0.16 * t;
  return o + dir * len * t + wob;
}
void main() {
  float s = aSeed.x, kind = aSeed.w, own = aSeed.y < 0.0 ? s : aSeed.y;
  float period = kind > 1.5 ? 2.6 + h11(s) * 3.0 : 2.0 + h11(own + 1.0) * 2.6;
  float clock = uTime / period + h11(own + 4.0) * 9.0;
  cyc = kind > 0.5 ? floor(clock) : 0.0;
  phase = fract(clock);
  float t = aT.x;
  vec3 p, q;
  for (int i = 0; i < 2 * uOne; i++) { vec3 v = path(t + float(i) * 0.02); if (i == 0) p = v; else q = v; }
  vec4 mv = modelViewMatrix * vec4(p, 1.0), mq = modelViewMatrix * vec4(q, 1.0);
  float depth = max(0.05, -mv.z);
  vec4 cp = projectionMatrix * mv, cq = projectionMatrix * mq;
  vec2 dir = (cq.xy / max(0.02, cq.w) - cp.xy / max(0.02, cp.w)) * uRes;
  vec2 nrm = normalize(vec2(-dir.y, dir.x) + 1e-5);
  bool child = aSeed.y >= 0.0;

  float light, w;
  if (kind > 1.5) {
    light = sin(phase * 3.14159) * 0.10 * step(0.45, h11(s + cyc));
    w = 0.002;
  } else if (kind > 0.5) {
    // rayo: sale del núcleo, corre hasta la punta y se desvanece
    float at = child ? aSeed.z + t * 0.45 : t;
    float head = phase * 2.3;
    float on = step(0.52 - uEnergy * 0.4 - uDark * 0.3, h11(own + cyc * 5.3));
    float front = smoothstep(at, at + 0.05, head);
    float tail = exp(-max(0.0, head - at) * 2.1);
    float tip = exp(-abs(head - at) * 16.0) * 2.4;
    light = on * front * (tail * 0.95 + tip) * (1.0 - smoothstep(0.7, 1.0, phase)) * (1.0 - 0.75 * t) * (child ? 0.7 : 1.0);
    light *= 0.75 + 0.25 * sin(uTime * 41.0 + own * 9.0);
    w = mix(0.017 - uDark * 0.006, 0.004 - uDark * 0.0005, t) * (child ? 0.6 : 1.0);
  } else {
    // neurona: hilo casi apagado; lo que se ve son los paquetes de datos que pasan
    float at = child ? aSeed.z + t * 0.4 : t;
    float x = fract(at * 0.8 - uTime * (0.22 + 0.3 * h11(own + 2.0)) + h11(own));
    float pack = exp(-(1.0 - x) * 11.0) * 1.5;
    float x2 = fract(at * 2.1 + uTime * 0.31 + h11(own + 6.0));
    pack += exp(-(1.0 - x2) * 26.0) * step(0.6, h11(own + 8.0));
    light = (0.022 + pack * 0.62) * (1.0 - smoothstep(0.55, 1.0, t)) * mix(1.0, 0.55, float(child));
    light *= 0.25 + 0.75 * smoothstep(0.02, 0.3, t);
    light *= 0.25 + 0.75 * smoothstep(-0.2, 0.45, gn(dirOf(own) * 1.5 + uTime * 0.35));
    light += pulse(dirOf(own), at).x * 1.1 * (1.0 - 0.5 * t);   // el latido baja por las neuronas hasta la piel
    w = mix(0.006, 0.0026, t);
  }
  // nunca más fina que ~1.4 px: si lo es, se atenúa en vez de parpadear
  float px = w * projectionMatrix[1][1] / depth * uRes.y * 0.5;
  if (uDark > 0.5) px = min(px, uRes.y * 0.0062 * (1.0 - 0.6 * t));   // los negros nunca engordan al acercarse
  float wide = max(px, 1.4);
  light *= min(1.0, px / 1.4) * 0.35 + 0.65;
  light *= smoothstep(0.1, 0.6, depth);
  cp.xy += nrm * aT.y * wide / uRes * 2.0 * cp.w * 0.9;
  vT = t; vSide = aT.y; vKind = kind; vLight = light; vDepth = depth;
  gl_Position = cp;
}
`

/**
 * Neuronas y rayos (suman luz) y rayos negros (tapan la que tienen detrás; solo se les ve el filo).
 * Un solo programa para los dos: prepararlo dos veces duplicaba la espera.
 */
const RIBBON_FRAG = /* glsl */ `
uniform float uDark;
varying float vT, vSide, vKind, vLight, vDepth;
void main() {
  float e = 1.0 - abs(vSide), on = clamp(vLight * 3.2, 0.0, 1.0);
  float body = smoothstep(0.05, 0.42, e);
  float rim = smoothstep(0.0, 0.16, e) * (1.0 - smoothstep(0.2, 0.46, e));
  vec3 tint = vec3(0.93, 0.965, 1.0);
  gl_FragColor = uDark > 0.5
    ? vec4(tint * rim * on * (0.16 + 0.8 * vLight), body * on)
    : vec4(tint * vLight * smoothstep(0.0, 0.75, e), 1.0);
}
`

function ribbons(low: boolean, dark = false) {
  const r = rng(dark ? 23 : 11)
  const seeds: [number, number, number, number, number][] = [] // semilla, padre, salida, tipo, tramos
  const tree = (count: number, kids: number, kind: number, seg: number) => {
    for (let i = 0; i < count; i++) {
      const s = 1 + r() * 90
      seeds.push([s, -1, 0, kind, seg])
      for (let k = 0; k < kids; k++) seeds.push([100 + r() * 90, s, 0.28 + r() * 0.55, kind, Math.ceil(seg * 0.6)])
    }
  }
  if (dark) tree(low ? 7 : 11, 4, 1, 40)
  else {
    tree(low ? 130 : 260, 2, 0, 20)
    tree(low ? 16 : 26, 5, 1, 40)
    for (let i = 0; i < (low ? 40 : 90); i++) seeds.push([200 + r() * 90, -1, 0, 2, 1])
  }

  const t: number[] = []
  const s: number[] = []
  const idx: number[] = []
  for (const [a, b, c, k, seg] of seeds) {
    const base = t.length / 2
    for (let i = 0; i <= seg; i++) {
      t.push(i / seg, -1, i / seg, 1)
      s.push(a, b, c, k, a, b, c, k)
      if (i < seg) idx.push(base + i * 2, base + i * 2 + 1, base + i * 2 + 2, base + i * 2 + 1, base + i * 2 + 3, base + i * 2 + 2)
    }
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(new Float32Array((t.length / 2) * 3), 3))
  g.setAttribute('aT', new THREE.Float32BufferAttribute(t, 2))
  g.setAttribute('aSeed', new THREE.Float32BufferAttribute(s, 4))
  g.setIndex(idx)
  return g
}

// ── Enjambre de datos ───────────────────────────────────────────────────────

const DATA_VERT = /* glsl */ `
uniform float uTime, uEnergy;
uniform int uOne;
uniform vec2 uRes;
attribute vec4 aData;  // corriente, fase, desvío, azar
varying vec2 vQ;
varying float vLight;
${COMMON}
vec3 flow(float u) {
  float s = floor(aData.x);
  float spread = 0.16 + 0.42 * h11(s + 4.0);
  vec3 off = (dirOf(aData.z * 97.0) * pow(aData.w, 0.6)) * spread;
  if (h11(s + 0.5) < 0.62) {                       // corriente que rodea al ser
    vec3 ax = dirOf(s * 1.7), x = normalize(cross(ax, vec3(0.31, 0.9, 0.2))), y = cross(ax, x);
    float a = h11(s + 2.0) * 6.283 + u * (1.3 + 1.9 * h11(s + 3.0)) + uTime * 0.06;
    float r = 1.28 + 0.42 * h11(s + 5.0) + 0.1 * sin(a * 3.0 + uTime * 0.4);
    vec3 p = (x * cos(a) + y * sin(a)) * r + ax * (h11(s + 6.0) - 0.5) * 0.9 + off;
    return p + gn3(p * 1.4 + uTime * 0.12) * 0.22;
  }
  // corriente que sale (o entra) en línea: se envía y desaparece
  float io = h11(s + 7.0) < 0.35 ? 1.0 - u : u;
  vec3 d = dirOf(s * 2.3 + 1.0);
  d = normalize(d * vec3(1.5, 0.75, 1.0));
  vec3 p = d * (0.95 + io * (1.3 + h11(s + 8.0))) + off * (0.4 + io);
  p += gn3(vec3(s, io * 1.9, uTime * 0.15)) * 0.75 * io;
  return p + gn3(p * 1.8 + uTime * 0.1) * 0.28 * io;
}
void main() {
  float sp = 0.045 + 0.07 * h11(floor(aData.x) + 1.0);
  float u = fract(aData.y + uTime * sp * (1.0 + uEnergy));
  vec3 p, q;
  for (int i = 0; i < 2 * uOne; i++) { vec3 v = flow(u + float(i) * 0.012); if (i == 0) p = v; else q = v; }
  vec4 mv = modelViewMatrix * vec4(p, 1.0), mq = modelViewMatrix * vec4(q, 1.0);
  float depth = max(0.05, -mv.z);
  vec4 cp = projectionMatrix * mv, cq = projectionMatrix * mq;
  vec2 dir = normalize((cq.xy / max(0.02, cq.w) - cp.xy / max(0.02, cp.w)) * uRes + 1e-5);
  vec2 nrm = vec2(-dir.y, dir.x);
  float k = projectionMatrix[1][1] / depth * uRes.y * 0.5;
  float w = max((0.0024 + 0.0022 * step(0.9, aData.z)) * k, 0.75), l = max((0.005 + 0.042 * pow(aData.w, 3.0)) * k, 1.0);
  cp.xy += (dir * position.x * l + nrm * position.y * w) / uRes * 2.0 * cp.w;
  float s = floor(aData.x);
  float env = min(1.0, 0.0026 * k / 0.75 + 0.35) * smoothstep(0.0, 0.12, u) * (1.0 - smoothstep(0.55, 1.0, u));
  float tw = 0.35 + 0.65 * smoothstep(0.2, 1.0, sin(uTime * (1.5 + aData.w * 5.0) + aData.z * 50.0));
  float burst = 0.04 + 2.3 * smoothstep(0.02, 0.45, gn(p * 1.9 + vec3(s, uTime * 0.25, 0.0)));
  vLight = env * tw * burst * (0.35 + 0.9 * aData.z) * smoothstep(0.15, 0.7, depth);
  vQ = position.xy;
  gl_Position = cp;
}
`
const DATA_FRAG = /* glsl */ `
varying vec2 vQ;
varying float vLight;
void main() {
  float a = smoothstep(1.0, 0.55, abs(vQ.y)) * smoothstep(1.0, 0.7, abs(vQ.x));
  gl_FragColor = vec4(vec3(0.93, 0.965, 1.0) * vLight * a * 0.95, 1.0);
}
`

function swarm(low: boolean) {
  const r = rng(5)
  const n = low ? 4500 : 13000
  const streams = 34
  const d = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    // unas corrientes llevan mucho más que otras: así hay nubes densas y huecos
    d[i * 4] = Math.floor(Math.pow(r(), 1.7) * streams) + 0.5
    d[i * 4 + 1] = r()
    d[i * 4 + 2] = r()
    d[i * 4 + 3] = r()
  }
  const g = new THREE.InstancedBufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3))
  g.setIndex([0, 1, 2, 0, 2, 3])
  g.setAttribute('aData', new THREE.InstancedBufferAttribute(d, 4))
  g.instanceCount = n
  return g
}

// ── Núcleo ──────────────────────────────────────────────────────────────────

const CORE_VERT = /* glsl */ `
varying vec2 vQ;
void main() {
  vQ = position.xy;
  vec4 mv = modelViewMatrix * vec4(0.0, 0.0, 0.0, 1.0);
  mv.xy += position.xy * 0.95;
  gl_Position = projectionMatrix * mv;
}
`
const CORE_FRAG = /* glsl */ `
uniform float uTime, uEnergy;
varying vec2 vQ;
${COMMON}
void main() {
  float r = length(vQ);
  float a = atan(vQ.y, vQ.x);
  vec2 c = vec2(cos(a), sin(a));
  float kick = exp(-fract(uTime / 3.4) * 9.0) + exp(-fract(uTime / 3.4 + 0.47) * 9.0); // cada latido nace aquí
  float beat = 0.82 + 0.12 * sin(uTime * 2.1) + 0.55 * kick + uEnergy * 0.3;
  float spikes = pow(max(0.0, gn(vec3(c * 9.0, uTime * 0.5)) + 0.30), 2.0) + 0.6 * pow(max(0.0, gn(vec3(c * 23.0, 4.0 - uTime * 0.7)) + 0.25), 2.0);
  // nube de luz partida en grumos, no un disco liso
  vec2 w = vQ + 0.05 * vec2(gn(vec3(vQ * 9.0, uTime * 0.4)), gn(vec3(vQ * 9.0 + 7.0, uTime * 0.4)));
  float cloud = smoothstep(-0.05, 0.55, gn(vec3(w * 8.5 + vec2(0.0, 1.3), uTime * 0.3)) + 0.42 - r * 2.0);
  float l = 0.0034 / (r * r + 0.0007);
  l += cloud * exp(-r * 6.0) * 1.15;
  l += spikes * exp(-r * 7.5) * 0.95;
  // destello: chispa que titila, con brazos largos y finos
  float tw = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(uTime * 3.3 + sin(uTime * 1.7) * 2.0), 3.0) + kick;
  float ca = cos(0.32 + uTime * 0.05), sa = sin(0.32 + uTime * 0.05);
  vec2 k = abs(mat2(ca, -sa, sa, ca) * vQ);
  l += tw * (0.0016 / (k.y + 0.0016) * exp(-k.x * 5.5) + 0.0012 / (k.x + 0.0012) * exp(-k.y * 8.0));
  l *= beat * smoothstep(1.0, 0.45, r);
  gl_FragColor = vec4(vec3(0.95, 0.975, 1.0) * l, 1.0);
}
`

export function createBeing(low: boolean) {
  const shared: BeingUniforms = {
    uTime: { value: 0 },
    uEnergy: { value: 0 },
    uRes: { value: new THREE.Vector2(1, 1) },
    uOne: { value: 1 },
  }
  const group = new THREE.Group()
  const junk: { dispose(): void }[] = []
  const add = (g: THREE.BufferGeometry, vertexShader: string, fragmentShader: string, extra: Record<string, { value: unknown }> = {}, over: THREE.ShaderMaterialParameters = {}) => {
    const m = new THREE.ShaderMaterial({
      ...additive, vertexShader, fragmentShader, side: THREE.DoubleSide,
      uniforms: { ...shared, ...extra } as Record<string, THREE.IUniform>, ...over,
    })
    const mesh = new THREE.Mesh(g, m)
    mesh.frustumCulled = false
    group.add(mesh)
    junk.push(g, m)
    return mesh
  }

  const sphere = cubeSphere(low ? 56 : 100)
  const thin = cubeSphere(low ? 36 : 56)
  const shell = (geo: THREE.BufferGeometry, radius: number, seed: number, gain: number, patch: number) =>
    add(geo, SKIN_VERT, SKIN_FRAG, {
      uRadius: { value: radius }, uSeed: { value: seed }, uGain: { value: gain }, uPatch: { value: patch },
    })
  const skins = [
    shell(sphere, 1.06, 3.1, 1.3, 0.12),    // cuerpo
    shell(thin, 0.7, 8.6, 0.34, 1.0),    // piel interior, a trozos
    shell(thin, 1.3, 14.2, 0.42, 1.0),  // velo exterior roto que se forma y se deshace
  ]
  add(ribbons(low), RIBBON_VERT, RIBBON_FRAG, { uDark: { value: 0 } })
  add(swarm(low), DATA_VERT, DATA_FRAG)
  add(new THREE.PlaneGeometry(2, 2), CORE_VERT, CORE_FRAG)
  add(ribbons(low, true), RIBBON_VERT, RIBBON_FRAG, { uDark: { value: 1 } }, {
    blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
  }).renderOrder = 9

  return {
    group,
    uniforms: shared,
    update(time: number, energy: number) {
      shared.uTime.value = time
      shared.uEnergy.value = energy
      group.rotation.y = Math.sin(time * 0.11) * 0.5
      group.rotation.x = Math.sin(time * 0.083 + 1) * 0.16
      skins[2].rotation.y = time * 0.05
      skins[1].rotation.y = -time * 0.07
    },
    dispose: () => junk.forEach((j) => j.dispose()),
  }
}
