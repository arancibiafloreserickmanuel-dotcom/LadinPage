// Separa la portada de cada proyecto en capas para el efecto 3D de la sala:
//   fondo.webp  la portada sin el objeto
//   frente.webp el objeto recortado
//   relieve.webp cuánto sobresale cada punto (blanco = más cerca)
//   mural.webp  las dos capas juntas: lo que se ve colgado en la pared
// Uso: node scripts/bake-mural.mjs
import sharp from 'sharp'

const S = 1600 // lado de cada capa; el centro es el centro del logo
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t) }

async function read(file) {
  const { data, info } = await sharp(file).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}
const blur = async (gray, w, h, sigma) =>
  sharp(Buffer.from(gray), { raw: { width: w, height: h, channels: 1 } }).blur(sigma).toColourspace('b-w').raw().toBuffer()
function sample({ data, w, h }, x, y, out) {
  x = clamp(x, 0, w - 1.001); y = clamp(y, 0, h - 1.001)
  const x0 = x | 0, y0 = y | 0, fx = x - x0, fy = y - y0
  for (let c = 0; c < 3; c++) {
    const at = (i, j) => data[((y0 + j) * w + x0 + i) * 3 + c]
    out[c] = (at(0, 0) * (1 - fx) + at(1, 0) * fx) * (1 - fy) + (at(0, 1) * (1 - fx) + at(1, 1) * fx) * fy
  }
}
const pick = (map, w, h, x, y, none = 0) => (x < 0 || y < 0 || x >= w || y >= h ? none : map[(y | 0) * w + (x | 0)])

/** Distancia (px) de cada punto de la forma a su borde. */
function inside(mask, w, h) {
  const d = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 1e6 : 0
  const go = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c }
  for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; go(i, i - 1, 1); go(i, i - w, 1); go(i, i - w - 1, 1.414); go(i, i - w + 1, 1.414) }
  for (let y = h - 2; y > 0; y--) for (let x = w - 2; x > 0; x--) { const i = y * w + x; go(i, i + 1, 1); go(i, i + w, 1); go(i, i + w + 1, 1.414); go(i, i + w - 1, 1.414) }
  return d
}

async function save(id, scale, cx, cy, back, alpha, relief, src) {
  const bg = Buffer.alloc(S * S * 3), fg = Buffer.alloc(S * S * 4), dep = Buffer.alloc(S * S), all = Buffer.alloc(S * S * 3)
  const a = [0, 0, 0], b = [0, 0, 0]
  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    const sx = (x - S / 2) / scale + cx, sy = (y - S / 2) / scale + cy, i = y * S + x
    back(sx, sy, b); sample(src, sx, sy, a)
    const m = pick(alpha, src.w, src.h, sx, sy) / 255
    for (let c = 0; c < 3; c++) { bg[i * 3 + c] = b[c]; fg[i * 4 + c] = a[c]; all[i * 3 + c] = b[c] * (1 - m) + a[c] * m }
    fg[i * 4 + 3] = m * 255
    dep[i] = clamp(pick(relief, src.w, src.h, sx, sy, relief[0]), 0, 1) * 255
  }
  const dir = `public/proyectos/${id}/`
  const soft = await blur(dep, S, S, 5)
  await sharp(bg, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 72 }).toFile(dir + 'fondo.webp')
  await sharp(fg, { raw: { width: S, height: S, channels: 4 } }).webp({ quality: 84 }).toFile(dir + 'frente.webp')
  await sharp(soft, { raw: { width: S, height: S, channels: 1 } }).resize(800).webp({ quality: 90 }).toFile(dir + 'relieve.webp')
  await sharp(all, { raw: { width: S, height: S, channels: 3 } }).webp({ quality: 82 }).toFile(dir + 'mural.webp')
}

async function batmon() {
  const src = await read('public/proyectos/batmon-crowd/cover.webp')
  const { w, h, data } = src
  const gray = new Uint8Array(w * h)
  for (let i = 0; i < gray.length; i++) gray[i] = data[i * 3]
  // el murciélago es lo único grande y oscuro: al desenfocar, las rayitas del fondo se borran
  const g = await blur(gray, w, h, 7)
  const dark = new Uint8Array(w * h)
  for (let y = 560; y < 1500; y++) for (let x = 80; x < 985; x++) if (g[y * w + x] < 175) dark[y * w + x] = 1
  // solo la pieza más grande y lo que tiene muy cerca
  const seen = new Int32Array(w * h), sizes = [0]
  for (let i = 0; i < dark.length; i++) {
    if (!dark[i] || seen[i]) continue
    const id = sizes.push(0) - 1, stack = [i]; seen[i] = id
    while (stack.length) { const j = stack.pop(); sizes[id]++; for (const k of [j - 1, j + 1, j - w, j + w]) if (dark[k] && !seen[k]) { seen[k] = id; stack.push(k) } }
  }
  for (let i = 0; i < dark.length; i++) dark[i] = seen[i] && sizes[seen[i]] > 1500 ? 1 : 0
  // une los brillos blancos de las alas: cierra huecos de hasta ~36 px
  const flip = dark.map((v) => 1 - v), out = inside(flip, w, h), wide = dark.map((_, i) => (out[i] < 36 ? 1 : 0))
  const back = inside(wide, w, h), body = dark.map((_, i) => (back[i] > 34 ? 1 : 0))
  // se recorta solo la tinta: los blancos de las alas y el borde claro quedan como fondo
  const fine = await blur(gray, w, h, 1)
  const ink = body.map((v, i) => (v && fine[i] < 150 ? 1 : 0))
  // fuera las motas sueltas
  const mark = new Uint8Array(w * h)
  for (let i = 0; i < ink.length; i++) {
    if (!ink[i] || mark[i]) continue
    const piece = [i]; mark[i] = 1
    for (let n = 0; n < piece.length; n++) { const j = piece[n]; for (const k of [j - 1, j + 1, j - w, j + w]) if (ink[k] && !mark[k]) { mark[k] = 1; piece.push(k) } }
    if (piece.length < 80) for (const j of piece) ink[j] = 0
  }
  const alpha = await blur(ink.map((v) => v * 255), w, h, 0.8)
  const d = inside(body, w, h), relief = new Float32Array(w * h)
  for (let i = 0; i < d.length; i++) relief[i] = body[i] ? 0.35 + 0.65 * Math.sqrt(clamp(d[i] / 110)) : 0.35
  const near = await blur(body.map((v) => v * 255), w, h, 9)
  // el fondo son círculos: lo que falta se copia del mismo círculo en otro ángulo
  const ox = 535, oy = 985
  const plate = (x, y, o) => {
    let r = Math.hypot(x - ox, y - oy); const t = Math.atan2(y - oy, x - ox)
    if (r > 920) r = 1840 - r
    for (const turn of [0, Math.PI / 2, -Math.PI / 2, Math.PI, 1, -1, 2, -2, 0.5, -0.5, 2.6, -2.6]) {
      const u = ox + r * Math.cos(t + turn), v = oy + r * Math.sin(t + turn)
      if (u > 2 && v > 2 && u < w - 3 && v < h - 3 && pick(near, w, h, u, v) < 4) return sample(src, u, v, o)
    }
    o[0] = o[1] = o[2] = 250
  }
  await save('batmon-crowd', 0.95, 533, 1030, plate, alpha, relief, src)
}

async function micelio() {
  const src = await read('public/proyectos/micelio/cover.webp')
  const { w, h, data } = src
  const mask = new Uint8Array(w * h), relief = new Float32Array(w * h)
  const box = (x, y, x0, y0, x1, y1, r) => {
    const dx = Math.max(x0 + r - x, 0, x - (x1 - r)), dy = Math.max(y0 + r - y, 0, y - (y1 - r))
    return r - Math.hypot(dx, dy) + (dx || dy ? 0 : Math.min(x - x0 - r, x1 - r - x, y - y0 - r, y1 - r - y))
  }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const i = y * w + x
    const cover = box(x, y, 232, 44, 1041, 1176, 34)
    const lum = (data[i * 3] + data[i * 3 + 1] + data[i * 3 + 2]) / 3
    // anillas: diez tubos claros que asoman a la izquierda de la tapa
    const ring = x > 166 && x < 240 && Math.abs(((y - 145 + 42.6) % 85.3 + 85.3) % 85.3 - 42.6) < 31 && y > 110 && y < 1030
    mask[i] = cover > 0 || ring ? 255 : 0
    const logo = 1 - smooth(215, 345, Math.hypot(x - 637, y - 612))
    relief[i] = 0.4 + 0.12 * smooth(0, 40, cover) + 0.42 * logo + (cover > 40 ? ((lum - 45) / 255) * 0.1 : 0)
  }
  const alpha = await blur(mask, w, h, 1.2)
  // la madera corre de lado a lado: se completa reflejando la franja libre de la derecha
  const plate = (x, y, o) => {
    y = Math.abs(y); if (y > h - 1) y = 2 * (h - 1) - y
    const L = 150, m = Math.abs(x - (w - 1)) % (2 * L)
    sample(src, w - 1 - (m < L ? m : 2 * L - m), y, o)
    if (x > 160) return
    // a la izquierda, la madera original, fundida con la completada para que no haya costura
    const left = [0, 0, 0], k = 1 - smooth(20, 160, x)
    sample(src, Math.abs(x), y, left)
    for (let c = 0; c < 3; c++) o[c] = o[c] * (1 - k) + left[c] * k
  }
  await save('micelio', 1, 637, 611, plate, alpha, relief, src)
}

await Promise.all([batmon(), micelio()])
