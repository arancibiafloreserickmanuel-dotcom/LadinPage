// Simula la foto origami arrugándose como papel y guarda los fotogramas.
//   node scripts/bake-paper.mjs [carpeta-para-vistas-previas]
//
// El papel no se curva: es un mosaico de caras planas que solo se doblan por sus
// aristas. Las aristas no se estiran, cada pliegue tiene su sentido (monte o valle)
// y se queda marcado, y las caras chocan entre sí. Se aprieta primero de lado,
// con poco fondo, para que la hoja haga acordeón en vez de enrollarse.
import fs from 'node:fs'
import path from 'node:path'
import sharp from 'sharp'

const QUICK = process.argv[3] === 'rapido' // sin sombras, para probar
const SPACING = 0.052      // tamaño medio de cada cara
const FRAMES = 40
const STEPS = 16
const ITER = 14
const END_RADIUS = 0.215

let seed = 5
const rand = () => ((seed = (seed * 16807) % 2147483647) / 2147483647)
const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t) }

const root = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/([A-Z]:)/i, '$1')), '..')
const IMG = 768
const img = await sharp(path.join(root, 'public/nosotros/origami.webp')).resize(IMG, IMG).ensureAlpha().raw().toBuffer()
const px = (u, v) => (Math.min(IMG - 1, Math.max(0, (v * IMG) | 0)) * IMG + Math.min(IMG - 1, Math.max(0, (u * IMG) | 0))) * 4
const opaque = (u, v) => u >= 0 && v >= 0 && u < 1 && v < 1 && img[px(u, v) + 3] > 127

// ── Puntos irregulares y triangulación de Delaunay ──
const uv = []
for (let tries = 0; tries < 60000; tries++) {
  const u = rand() * 1.1 - 0.05, v = rand() * 1.1 - 0.05
  if (uv.every(([a, b]) => (a - u) ** 2 + (b - v) ** 2 > (SPACING * 0.82) ** 2)) uv.push([u, v])
}
function delaunay(points) {
  const p = [...points, [-20, -20], [20, -20], [0, 30]]
  const n = points.length
  const circle = (a, b, c) => {
    const [ax, ay] = p[a], [bx, by] = p[b], [cx, cy] = p[c]
    const d = 2 * (ax * (by - cy) + bx * (cy - ay) + cx * (ay - by))
    const A = ax * ax + ay * ay, B = bx * bx + by * by, C = cx * cx + cy * cy
    const x = (A * (by - cy) + B * (cy - ay) + C * (ay - by)) / d
    const y = (A * (cx - bx) + B * (ax - cx) + C * (bx - ax)) / d
    return { t: [a, b, c], x, y, r: (ax - x) ** 2 + (ay - y) ** 2 }
  }
  let list = [circle(n, n + 1, n + 2)]
  for (let i = 0; i < n; i++) {
    const edges = new Map()
    list = list.filter((c) => {
      if ((p[i][0] - c.x) ** 2 + (p[i][1] - c.y) ** 2 >= c.r) return true
      for (let k = 0; k < 3; k++) {
        const a = c.t[k], b = c.t[(k + 1) % 3]
        const key = Math.min(a, b) * 65536 + Math.max(a, b)
        if (edges.has(key)) edges.set(key, null)
        else edges.set(key, [a, b])
      }
      return false
    })
    for (const e of edges.values()) if (e) list.push(circle(e[0], e[1], i))
  }
  return list.map((c) => c.t).filter((t) => t.every((i) => i < n))
}
let tris = delaunay(uv).filter(([a, b, c]) => {
  for (let i = 0; i <= 6; i++) for (let j = 0; j <= 6 - i; j++) {
    const s = i / 6, t = j / 6, w = 1 - s - t
    if (opaque(uv[a][0] * w + uv[b][0] * s + uv[c][0] * t, uv[a][1] * w + uv[b][1] * s + uv[c][1] * t)) return true
  }
  return false
})
{ // quitar puntos sueltos y dejar todas las caras mirando al frente
  const map = new Map()
  const kept = []
  tris = tris.map((t) => t.map((i) => { if (!map.has(i)) { map.set(i, kept.length); kept.push(uv[i]) } return map.get(i) }))
  uv.length = 0
  uv.push(...kept)
  tris = tris.map(([a, b, c]) => {
    const s = (uv[b][0] - uv[a][0]) * (uv[c][1] - uv[a][1]) - (uv[b][1] - uv[a][1]) * (uv[c][0] - uv[a][0])
    return s < 0 ? [a, b, c] : [a, c, b]
  })
}
const count = uv.length

// ── Estado ──
const P = new Float64Array(count * 3)
uv.forEach(([u, v], i) => { P[i * 3] = u - 0.5; P[i * 3 + 1] = 0.5 - v })
const Q = P.slice()
const gap = (a, b) => Math.hypot(P[a * 3] - P[b * 3], P[a * 3 + 1] - P[b * 3 + 1], P[a * 3 + 2] - P[b * 3 + 2])

// aristas (no se estiran) y bisagras (distancia entre las puntas opuestas)
const edgeMap = new Map()
tris.forEach((t, f) => t.forEach((a, k) => {
  const b = t[(k + 1) % 3]
  const key = Math.min(a, b) * 65536 + Math.max(a, b)
  if (!edgeMap.has(key)) edgeMap.set(key, { a: Math.min(a, b), b: Math.max(a, b), f: [], o: [] })
  const e = edgeMap.get(key)
  e.f.push(f)
  e.o.push(t[(k + 2) % 3])
}))
const edges = [...edgeMap.values()]
edges.forEach((e) => { e.rest = gap(e.a, e.b) })
// unas aristas ceden enseguida y otras aguantan: así salen paños grandes y pliegues largos
const field = Array.from({ length: 20 }, () => { const a = rand() * Math.PI; return { nx: Math.cos(a), ny: Math.sin(a), d: (rand() - 0.5) * 0.8 } })
const hinges = edges.filter((e) => e.o.length === 2).map((e) => {
  const mx = (uv[e.a][0] + uv[e.b][0]) / 2 - 0.5, my = (uv[e.a][1] + uv[e.b][1]) / 2 - 0.5
  const near = Math.min(...field.map((l) => Math.abs(l.nx * mx + l.ny * my - l.d)))
  return { a: e.o[0], b: e.o[1], rest: gap(e.o[0], e.o[1]), k: near < 0.016 ? 0.01 : 0.1 + 0.16 * rand() }
})

// ── Choque: esferas en vértices y centros de cara ──
const SKIN = SPACING * 0.5
const balls = [...Array.from({ length: count }, (_, i) => [i, i, i]), ...tris]
const centre = new Float64Array(balls.length * 3)
const touching = balls.map(() => new Set())
{
  const at = Array.from({ length: count }, () => [])
  balls.forEach((b, i) => new Set(b).forEach((v) => at[v].push(i)))
  const next = Array.from({ length: count }, (_, i) => new Set([i]))
  edges.forEach((e) => { next[e.a].add(e.b); next[e.b].add(e.a) })
  balls.forEach((b, i) => new Set(b).forEach((v) => next[v].forEach((w) => at[w].forEach((j) => touching[i].add(j)))))
}
function collide() {
  const grid = new Map()
  const cellOf = (x) => Math.floor(x / SKIN) + 512
  for (let i = 0; i < balls.length; i++) {
    const [a, b, c] = balls[i]
    for (let k = 0; k < 3; k++) centre[i * 3 + k] = (P[a * 3 + k] + P[b * 3 + k] + P[c * 3 + k]) / 3
    const key = cellOf(centre[i * 3]) * 1048576 + cellOf(centre[i * 3 + 1]) * 1024 + cellOf(centre[i * 3 + 2])
    const l = grid.get(key)
    if (l) l.push(i)
    else grid.set(key, [i])
  }
  for (let i = 0; i < balls.length; i++) {
    const x = cellOf(centre[i * 3]), y = cellOf(centre[i * 3 + 1]), z = cellOf(centre[i * 3 + 2])
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      const l = grid.get((x + dx) * 1048576 + (y + dy) * 1024 + z + dz)
      if (!l) continue
      for (const j of l) {
        if (j <= i || touching[i].has(j)) continue
        const ax = centre[j * 3] - centre[i * 3], ay = centre[j * 3 + 1] - centre[i * 3 + 1], az = centre[j * 3 + 2] - centre[i * 3 + 2]
        const d = Math.hypot(ax, ay, az)
        if (d >= SKIN || d < 1e-9) continue
        const s = ((SKIN - d) / d) * 0.25
        for (const v of balls[i]) { P[v * 3] -= ax * s / 3; P[v * 3 + 1] -= ay * s / 3; P[v * 3 + 2] -= az * s / 3 }
        for (const v of balls[j]) { P[v * 3] += ax * s / 3; P[v * 3 + 1] += ay * s / 3; P[v * 3 + 2] += az * s / 3 }
      }
    }
  }
}
const pull = (a, b, rest, k) => {
  const x = P[b * 3] - P[a * 3], y = P[b * 3 + 1] - P[a * 3 + 1], z = P[b * 3 + 2] - P[a * 3 + 2]
  const d = Math.hypot(x, y, z) || 1e-9
  const s = ((d - rest) / d) * 0.5 * k
  P[a * 3] += x * s; P[a * 3 + 1] += y * s; P[a * 3 + 2] += z * s
  P[b * 3] -= x * s; P[b * 3 + 1] -= y * s; P[b * 3 + 2] -= z * s
}

// Cada vértice sale hacia un lado: montes y valles alternados
const side = Array.from({ length: count }, () => (rand() < 0.5 ? -1 : 1) * (0.4 + 0.6 * rand()))
// Por dónde se aprieta más: huecos irregulares, como los dedos
const dents = Array.from({ length: 12 }, () => { const v = [rand() - 0.5, rand() - 0.5, rand() - 0.5]; const l = Math.hypot(...v); return v.map((x) => x / l) })

const CX = 0.0, CY = 0.03 // centro de la cara
const frames = [P.slice()]
const total = (FRAMES - 1) * STEPS
for (let f = 1, step = 0; f < FRAMES; f++) {
  for (let s = 0; s < STEPS; s++) {
    const t = ++step / total
    const R = 0.535 + (END_RADIUS - 0.535) * (0.55 * Math.min(1, t / 0.94) + 0.45 * smooth(0, 0.94, t))
    const depth = Math.min(R, 0.035 + 0.3 * smooth(0.05, 0.75, t)) // poco fondo al empezar
    const top = 0.1 * smooth(0, 0.3, t) * (1 - smooth(0.45, 0.8, t)) // la frente cede antes que la boca

    for (let i = 0; i < count; i++) {
      for (let k = 0; k < 3; k++) {
        const o = i * 3 + k
        const v = Math.max(-0.0015, Math.min(0.0015, (P[o] - Q[o]) * 0.4)) // el papel casi no tiene inercia
        Q[o] = P[o]
        P[o] += v
      }
      if (t < 0.15) P[i * 3 + 2] += side[i] * 0.00012
    }
    for (let it = 0; it < ITER; it++) {
      for (let i = 0; i < count; i++) {
        const o = i * 3
        const x = P[o] - CX, y = P[o + 1] - CY + top * 0.5, z = P[o + 2]
        const len = Math.hypot(x, y, z) || 1
        let r = 1
        for (const d of dents) r -= 0.12 * Math.max(0, ((x * d[0] + y * d[1] + z * d[2]) / len - 0.75) / 0.25) * smooth(0.2, 0.7, t)
        const ry = R * (y > 0 ? 1 - top : 1)
        // el fondo solo empuja en profundidad: si tirase también de lado, la hoja se tragaría sola
        if (Math.abs(z) > depth) P[o + 2] += (Math.sign(z) * depth - z) * 0.3
        const e = Math.hypot(x / R, y / ry, z / R) / r
        if (e <= 1) { // el papel arrugado hace muelle y llena el puño: la bola sale redonda
          const out = it % 3 ? 0 : 0.0035 * smooth(0.55, 0.9, t) * Math.max(0, 0.85 - e)
          const l = Math.max(len, 0.03)
          P[o] += (x / l) * out; P[o + 1] += (y / l) * out; P[o + 2] += (z / l) * out
          continue
        }
        const k = (1 / e - 1) * 0.3
        P[o] += x * k; P[o + 1] += y * k; P[o + 2] += z * k
      }
      for (const h of hinges) pull(h.a, h.b, h.rest, h.k)
      for (const e of edges) pull(e.a, e.b, e.rest, 1)
      if (it % 3 === 1) collide()
    }
    for (let it = 0; it < 10; it++) for (const e of it % 2 ? edges : edges.slice().reverse()) pull(e.a, e.b, e.rest, 1)
    // el pliegue se queda marcado y desde ahí ya cede sin esfuerzo
    for (const h of hinges) {
      const d = gap(h.a, h.b)
      if (d < h.rest * 0.94) { h.rest += (d - h.rest) * 0.12; h.k += (0.05 - h.k) * 0.04 }
    }
  }
  frames.push(P.slice())
}
const stretch = edges.map((e) => gap(e.a, e.b) / e.rest).sort((a, b) => a - b)
console.log(`estirado: p5 ${stretch[(stretch.length * 0.05) | 0].toFixed(2)}  p95 ${stretch[(stretch.length * 0.95) | 0].toFixed(2)}`)

// ── Por cara y fotograma: sombra del hueco. Por arista: cuánto se ha doblado ──
const normalOf = (F, [a, b, c]) => {
  const u = [0, 1, 2].map((k) => F[b * 3 + k] - F[a * 3 + k]), v = [0, 1, 2].map((k) => F[c * 3 + k] - F[a * 3 + k])
  const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]]
  const l = Math.hypot(...n) || 1
  return n.map((x) => x / l)
}
const DIRS = Array.from({ length: 40 }, (_, i) => {
  const z = 1 - (2 * i + 1) / 40, a = i * 2.39996
  return [Math.sqrt(1 - z * z) * Math.cos(a), Math.sqrt(1 - z * z) * Math.sin(a), z]
})
const worn = edges.map(() => 0)
const baked = frames.map((F) => {
  const normals = tris.map((t) => normalOf(F, t))
  const fold = edges.map((e, i) => {
    const bend = e.f.length < 2 ? 0 : 1 - normals[e.f[0]].reduce((s, x, k) => s + x * normals[e.f[1]][k], 0)
    return (worn[i] = Math.max(worn[i], Math.min(1, bend / 0.7)))
  })
  // luz que llega a cada vértice por delante y por detrás
  const sky = Array.from({ length: count }, (_, i) => {
    if (QUICK) return 1
    let open = 0, sum = 0
    for (const d of DIRS) {
      if (d[2] < -0.2) continue // la cámara y las luces están delante
      const w = 0.5 + 0.5 * Math.max(0, d[2])
      sum += w
      let hit = false
      for (const t of tris) {
        if (t[0] === i || t[1] === i || t[2] === i) continue
        const [a, b, c] = t
        const e1 = [0, 1, 2].map((k) => F[b * 3 + k] - F[a * 3 + k]), e2 = [0, 1, 2].map((k) => F[c * 3 + k] - F[a * 3 + k])
        const h = [d[1] * e2[2] - d[2] * e2[1], d[2] * e2[0] - d[0] * e2[2], d[0] * e2[1] - d[1] * e2[0]]
        const det = e1[0] * h[0] + e1[1] * h[1] + e1[2] * h[2]
        if (Math.abs(det) < 1e-12) continue
        const s = [0, 1, 2].map((k) => F[i * 3 + k] - F[a * 3 + k])
        const u = (s[0] * h[0] + s[1] * h[1] + s[2] * h[2]) / det
        if (u < 0 || u > 1) continue
        const q = [s[1] * e1[2] - s[2] * e1[1], s[2] * e1[0] - s[0] * e1[2], s[0] * e1[1] - s[1] * e1[0]]
        const v = (d[0] * q[0] + d[1] * q[1] + d[2] * q[2]) / det
        if (v < 0 || u + v > 1) continue
        const dist = (e2[0] * q[0] + e2[1] * q[1] + e2[2] * q[2]) / det
        if (dist > 0.004 && dist < 0.3) { hit = true; break }
      }
      if (!hit) open += w
    }
    return open / sum
  })
  return { sky, fold }
})

// ── Guardar: cada cara lleva sus tres vértices, para poder pintar sus aristas ──
const edgeId = new Map(edges.map((e, i) => [e.a * 65536 + e.b, i]))
const faceEdges = tris.map((t) => [0, 1, 2].map((k) => { // arista opuesta a cada vértice
  const a = t[(k + 1) % 3], b = t[(k + 2) % 3]
  return edgeId.get(Math.min(a, b) * 65536 + Math.max(a, b))
}))
const header = new Uint32Array([count, tris.length, FRAMES, edges.length])
const uvs = new Float32Array(uv.flat())
const index = new Uint16Array(tris.flat())
const sidesOut = new Uint16Array(faceEdges.flat())
const data = new Int16Array(FRAMES * count * 4)
const folds = new Uint8Array(FRAMES * edges.length)
frames.forEach((F, f) => {
  for (let i = 0; i < count; i++) {
    for (let k = 0; k < 3; k++) data[(f * count + i) * 4 + k] = Math.round(F[i * 3 + k] * 32000)
    data[(f * count + i) * 4 + 3] = Math.round(baked[f].sky[i] * 32000)
  }
  baked[f].fold.forEach((v, i) => { folds[f * edges.length + i] = Math.round(v * 255) })
})
const parts = [header, uvs, data, index, sidesOut, folds].map((a) => Buffer.from(a.buffer, a.byteOffset, a.byteLength))
fs.writeFileSync(path.join(root, 'public/nosotros/papel.bin'), Buffer.concat(parts))
console.log(`${count} vértices, ${tris.length} caras, ${(Buffer.concat(parts).length / 1024) | 0} KB`)

// ── Vistas previas, con la misma luz que la web ──
const out = process.argv[2]
if (out) {
  const S = 420
  const picks = [0, 8, 15, 22, 30, FRAMES - 1]
  const sheet = Buffer.alloc(S * 3 * S * 2 * 3, 10)
  picks.forEach((f, slot) => {
    const F = frames[f]
    const zbuf = new Float32Array(S * S).fill(-9)
    const ox = (slot % 3) * S, oy = Math.floor(slot / 3) * S
    tris.forEach((t, ti) => {
      const V = t.map((i) => [(F[i * 3] * 0.95 + 0.5) * S, (0.5 - F[i * 3 + 1] * 0.95) * S, F[i * 3 + 2]])
      let n = normalOf(F, t)
      const front = n[2] > 0
      if (!front) n = n.map((v) => -v)
      const light = 0.22 + 1.05 * Math.max(0, n[0] * -0.5 + n[1] * 0.62 + n[2] * 0.6)
      const area = (V[1][0] - V[0][0]) * (V[2][1] - V[0][1]) - (V[2][0] - V[0][0]) * (V[1][1] - V[0][1])
      if (Math.abs(area) < 1e-6) return
      const len = [0, 1, 2].map((k) => Math.hypot(V[(k + 1) % 3][0] - V[(k + 2) % 3][0], V[(k + 1) % 3][1] - V[(k + 2) % 3][1]) || 1)
      const xs = V.map((p) => p[0]), ys = V.map((p) => p[1])
      const flat = f === 0 ? 0 : 1
      for (let y = Math.max(0, Math.floor(Math.min(...ys))); y <= Math.min(S - 1, Math.max(...ys)); y++) for (let x = Math.max(0, Math.floor(Math.min(...xs))); x <= Math.min(S - 1, Math.max(...xs)); x++) {
        const w1 = ((x - V[0][0]) * (V[2][1] - V[0][1]) - (V[2][0] - V[0][0]) * (y - V[0][1])) / area
        const w2 = ((V[1][0] - V[0][0]) * (y - V[0][1]) - (x - V[0][0]) * (V[1][1] - V[0][1])) / area
        const w = [1 - w1 - w2, w1, w2]
        if (w.some((v) => v < 0)) continue
        const z = w[0] * V[0][2] + w[1] * V[1][2] + w[2] * V[2][2]
        if (z <= zbuf[y * S + x]) continue
        const o = px(...[0, 1].map((k) => w[0] * uv[t[0]][k] + w[1] * uv[t[1]][k] + w[2] * uv[t[2]][k]))
        if (img[o + 3] < 128) continue
        zbuf[y * S + x] = z
        const sky = w.reduce((s, v, k) => s + v * baked[f].sky[t[k]], 0)
        const lit = flat ? light * (0.25 + 0.75 * sky) * 1.25 : 1
        let line = 0
        for (let k = 0; k < 3; k++) line = Math.max(line, baked[f].fold[faceEdges[ti][k]] * Math.max(0, 1 - (w[k] * Math.abs(area)) / len[k] / 1.3))
        for (let k = 0; k < 3; k++) {
          const base = front ? img[o + k] : img[o + k] * 0.3 + [150, 140, 132][k] * 0.7
          sheet[((oy + y) * S * 3 + ox + x) * 3 + k] = Math.min(255, (base + (215 - base) * line * 0.55) * lit)
        }
      }
    })
  })
  await sharp(sheet, { raw: { width: S * 3, height: S * 2, channels: 3 } }).png().toFile(path.join(out, 'papel-preview.png'))
}
