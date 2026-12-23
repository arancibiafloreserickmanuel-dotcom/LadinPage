// Capas del efecto 3D de cada área (fondo, objeto y relieve) a partir de su portada.
// El objeto más representativo se recorta con el contorno de abajo, en px de la portada (1254 × 1254).
// Uso: node scripts/bake-areas.mjs
import sharp from 'sharp'
import { writeFileSync } from 'node:fs'

const S = 1254
const at = (scale, list) => list.map(([x, y]) => [x / scale, y / scale])
// los contornos se trazaron sobre la portada al 75 %
const AREAS = {
  // frasco de perfume
  'belleza-estilo': [
    at(0.75, [[215, 95], [262, 78], [350, 85], [388, 118], [388, 170], [335, 212], [262, 212], [215, 175], [200, 140], [200, 115]]),
    at(0.75, [[240, 200], [262, 210], [336, 210], [350, 204], [353, 236], [322, 260], [264, 258], [242, 234]]),
    at(0.75, [[150, 215], [160, 205], [240, 190], [245, 232], [265, 255], [320, 257], [350, 228], [352, 205], [385, 180], [440, 270], [452, 285], [454, 455], [445, 465], [215, 500], [200, 490], [180, 440], [153, 232]]),
  ],
  // martillo
  'construccion-industria-hogar': [
    at(0.75, [[356, 252], [390, 248], [405, 258], [425, 246], [478, 258], [522, 284], [550, 322], [550, 350], [525, 336], [500, 314], [462, 308], [447, 320], [432, 300], [408, 298], [400, 274], [357, 272]]),
    at(0.75, [[406, 296], [446, 308], [424, 345], [402, 440], [405, 466], [322, 690], [312, 707], [262, 692], [255, 672], [345, 450], [362, 438], [392, 340]]),
  ],
  // tableta
  'educacion-formacion': [at(0.75, [[0, 273], [372, 189], [392, 187], [410, 195], [590, 552], [590, 568], [578, 578], [122, 700], [104, 698], [96, 686], [0, 402]])],
  // taza de café
  'gastronomia-retail': [at(0.75, [[257, 420], [263, 370], [298, 327], [348, 306], [398, 300], [455, 310], [505, 340], [535, 388], [545, 405], [578, 402], [601, 420], [604, 452], [592, 478], [553, 490], [532, 495], [512, 540], [472, 575], [422, 589], [370, 581], [312, 550], [276, 505], [260, 462]])],
  // tensiómetro
  'salud-bienestar': [at(0.75, [[548, 278], [572, 258], [608, 254], [776, 326], [806, 355], [809, 392], [662, 698], [640, 725], [602, 742], [570, 737], [402, 642], [386, 615], [389, 578]])],
  // libreta con la pluma
  'servicios-profesionales': [at(0.75, [[0, 497], [100, 484], [115, 486], [126, 470], [200, 436], [368, 408], [398, 411], [420, 440], [558, 822], [556, 842], [540, 854], [290, 940], [0, 940]])],
  // placa con el chip
  'tecnologia-ingenieria': [at(0.75, [[0, 80], [62, 95], [630, 340], [648, 362], [648, 402], [632, 440], [250, 682], [132, 726], [0, 700]])],
}

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const gray = (buf, sigma) => sharp(buf, { raw: { width: S, height: S, channels: 1 } }).blur(sigma).toColourspace('b-w').raw().toBuffer()

/** Distancia (px) de cada punto de la forma a su borde. */
function inside(mask) {
  const d = new Float32Array(S * S)
  for (let i = 0; i < d.length; i++) d[i] = mask[i] ? 1e6 : 0
  const go = (i, j, c) => { if (d[j] + c < d[i]) d[i] = d[j] + c }
  for (let y = 1; y < S - 1; y++) for (let x = 1; x < S - 1; x++) { const i = y * S + x; go(i, i - 1, 1); go(i, i - S, 1); go(i, i - S - 1, 1.414); go(i, i - S + 1, 1.414) }
  for (let y = S - 2; y > 0; y--) for (let x = S - 2; x > 0; x--) { const i = y * S + x; go(i, i + 1, 1); go(i, i + S, 1); go(i, i + S + 1, 1.414); go(i, i + S - 1, 1.414) }
  return d
}

/** Rellena el hueco del objeto con los colores de alrededor (promedios cada vez más amplios). */
function fill(rgb, known, w, h) {
  if (w < 2 || h < 2) return rgb
  const W = Math.ceil(w / 2), H = Math.ceil(h / 2)
  const small = new Float32Array(W * H * 3), has = new Uint8Array(W * H)
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let n = 0
    for (let j = 0; j < 2; j++) for (let i = 0; i < 2; i++) {
      const p = Math.min(h - 1, y * 2 + j) * w + Math.min(w - 1, x * 2 + i)
      if (!known[p]) continue
      n++
      for (let c = 0; c < 3; c++) small[(y * W + x) * 3 + c] += rgb[p * 3 + c]
    }
    if (n) { has[y * W + x] = 1; for (let c = 0; c < 3; c++) small[(y * W + x) * 3 + c] /= n }
  }
  if (has.includes(0)) fill(small, has, W, H)
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const p = y * w + x
    if (known[p]) continue
    const u = clamp((x - 0.5) / 2, 0, W - 1), v = clamp((y - 0.5) / 2, 0, H - 1)
    const x0 = u | 0, y0 = v | 0, x1 = Math.min(W - 1, x0 + 1), y1 = Math.min(H - 1, y0 + 1), fx = u - x0, fy = v - y0
    for (let c = 0; c < 3; c++) {
      const s = (i, j) => small[(j * W + i) * 3 + c]
      rgb[p * 3 + c] = (s(x0, y0) * (1 - fx) + s(x1, y0) * fx) * (1 - fy) + (s(x0, y1) * (1 - fx) + s(x1, y1) * fx) * fy
    }
  }
  return rgb
}

const meta = {}
for (const [id, shapes] of Object.entries(AREAS)) {
  const dir = `public/imagenes/${id}/`
  const src = await sharp(`${dir}${id}.webp`).resize(S, S).removeAlpha().raw().toBuffer()
  const svg = `<svg width="${S}" height="${S}">${shapes.map((p) => `<polygon points="${p.join(' ')}" fill="#fff"/>`).join('')}</svg>`
  const drawn = await sharp(Buffer.from(svg)).flatten({ background: '#000' }).extractChannel(0).raw().toBuffer()
  const mask = Uint8Array.from(drawn, (v) => (v > 127 ? 1 : 0))
  const alpha = await gray(drawn, 1.3)
  const near = await gray(drawn, 4)
  const back = fill(Float32Array.from(src), Uint8Array.from(near, (v) => (v < 6 ? 1 : 0)), S, S)
  const d = inside(mask)
  const relief = Buffer.alloc(S * S)
  for (let i = 0; i < d.length; i++) relief[i] = 255 * (mask[i] ? 0.35 + 0.65 * Math.sqrt(clamp(d[i] / 110)) : 0.35)
  const front = Buffer.alloc(S * S * 4)
  for (let i = 0; i < S * S; i++) { front.set(src.subarray(i * 3, i * 3 + 3), i * 4); front[i * 4 + 3] = alpha[i] }

  const raw = (data, channels) => sharp(data, { raw: { width: S, height: S, channels } })
  await raw(Buffer.from(Uint8ClampedArray.from(back).buffer), 3).webp({ quality: 72 }).toFile(dir + 'fondo.webp')
  await raw(front, 4).webp({ quality: 82 }).toFile(dir + 'frente.webp')
  await raw(await gray(relief, 6), 1).resize(627).webp({ quality: 90 }).toFile(dir + 'relieve.webp')

  const xs = shapes.flat().map((p) => p[0] / S - 0.5), ys = shapes.flat().map((p) => p[1] / S - 0.5)
  const [a, b, c, e] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)]
  const round = (v) => Math.round(v * 1000) / 1000
  meta[id] = { focus: [round((a + b) / 2), round((c + e) / 2)], sharp: round(Math.min(0.34, Math.hypot(b - a, e - c) * 0.42)) }
}
writeFileSync('content/area-layers.json', JSON.stringify(meta, null, 2) + '\n')
