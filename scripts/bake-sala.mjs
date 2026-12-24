// Segundo paso de la luz de la sala (el primero es scripts/bake-sala.py): pasa los PNG de Blender
// a WebP y prepara el reflejo del piso con las paredes y las portadas ya difuminadas.
// Uso: node scripts/bake-sala.mjs <carpeta con los PNG>
// Hay que repetirlo si cambian los proyectos de la sala o sus portadas (mural.webp).
import sharp from 'sharp'
import { mkdir, stat } from 'node:fs/promises'

const IN = process.argv[2]
const LEFT = 'batmon-crowd', RIGHT = 'micelio' // los dos primeros de content/projects.ts
const ROOMS = {
  pc:  { D: 165, W: 135, H: 100, pw: 76, ph: 62, at: 18.15, y: 12 },
  cel: { D: 84,  W: 54,  H: 80,  pw: 55, ph: 48, at: 8.4,   y: 11 },
}
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const noise = () => (Math.random() + Math.random() - 1) * 3 // rompe las bandas de los degradados

const raw = async (img, channels = 3) => {
  const { data, info } = await (channels === 3 ? img.removeAlpha() : img.ensureAlpha()).raw().toBuffer({ resolveWithObject: true })
  return { data, w: info.width, h: info.height }
}

for (const [kind, r] of Object.entries(ROOMS)) {
  const dir = `public/proyectos/sala/${kind}/`
  await mkdir(dir, { recursive: true })
  const png = (name) => sharp(`${IN}/${kind}_${name}.png`)
  const save = (data, w, h, channels, name, quality) =>
    sharp(data, { raw: { width: w, height: h, channels } }).webp({ quality, effort: 6, alphaQuality: 70 }).toFile(`${dir}${name}.webp`)

  for (const [name, quality] of [['izquierda', 90], ['derecha', 90], ['fondo', 90], ['techo', 84]]) {
    const { data, w, h } = await raw(name === 'techo' ? png(name).flip() : png(name))
    for (let i = 0; i < data.length; i += 3) { const n = noise(); for (let c = 0; c < 3; c++) data[i + c] = clamp(data[i + c] + n, 0, 255) }
    await save(data, w, h, 3, name, quality)
  }
  for (const name of ['banco_arriba', 'banco_frente', 'banco_lado']) await png(name).webp({ quality: 80, effort: 6 }).toFile(`${dir}${name}.webp`)

  // Paredes, techo y portadas en pequeño y con cuatro niveles de desenfoque, para el reflejo
  const S = 3 // px por svh
  const len = r.D * 1.5
  const soft = {}
  for (const [name, wide, tall, id] of [['izquierda', len, r.H, LEFT], ['derecha', len, r.H, RIGHT], ['fondo', r.W, r.H], ['techo', r.W, len]]) {
    let img = sharp(await (name === 'techo' ? png(name).flip() : png(name)).removeAlpha().toBuffer()).resize(Math.round(wide * S), Math.round(tall * S), { fit: 'fill' })
    if (id) {
      const cover = await sharp(`public/proyectos/${id}/mural.webp`).resize(Math.round(r.pw * S), Math.round(r.ph * S), { fit: 'cover' }).toBuffer()
      img = img.composite([{ input: cover, left: Math.round((name === 'izquierda' ? len - r.at - r.pw : r.at) * S), top: Math.round(r.y * S) }])
    }
    const base = await img.png().toBuffer()
    soft[name] = await Promise.all([0.8, 3, 7, 13].map((v) => raw(sharp(base).blur(v))))
  }
  const look = (name, x, y, level, c) => {
    const l = clamp(level) * 3, a = Math.min(2, l | 0), at = ({ data, w, h }) => {
      const u = clamp(x * S, 0, w - 1.01), v = clamp(y * S, 0, h - 1.01), i = u | 0, j = v | 0, p = u - i, q = v - j
      const d = (m, n) => data[((j + n) * w + i + m) * 3 + c]
      return (d(0, 0) * (1 - p) + d(1, 0) * p) * (1 - q) + (d(0, 1) * (1 - p) + d(1, 1) * p) * q
    }
    return at(soft[name][a]) * (1 - l + a) + at(soft[name][a + 1]) * (l - a)
  }

  // Piso pulido. La cámara gira pero casi no cambia de sitio, así que el reflejo es siempre el
  // mismo: se calcula aquí, rayo por rayo, y la página no necesita capas extra.
  {
    const { data, w, h } = await raw(png('piso'))
    const eye = r.H / 2
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
      const x = ((i + 0.5) / w - 0.5) * r.W, z = ((j + 0.5) / h) * len // z: distancia a la pared del fondo
      const at = (j * w + i) * 3, n = noise()
      const lum = (data[at] + data[at + 1] + data[at + 2]) / 765
      const dz = z - r.D, cos = eye / Math.hypot(x, eye, dz)
      // cuanto más de lado se mira, más refleja; detrás de la cámara ya no se ve
      const shine = (0.05 + 0.55 * (1 - cos) ** 2.2) * clamp(lum * 6, 0.25, 1) * clamp((r.D * 0.98 - z) / (r.D * 0.12))
      const toBack = dz < 0 ? z / -dz : Infinity, toSide = (r.W / 2 - Math.abs(x)) / Math.max(1e-4, Math.abs(x)), toTop = r.H / eye
      const t = Math.min(toBack, toSide, toTop), up = t * eye, level = 0.12 + (up / r.H) * 1.1
      for (let c = 0; c < 3; c++) {
        let v = 0
        if (shine > 0) {
          if (t === toBack) v = look('fondo', x * (1 + t) + r.W / 2, r.H - up, level, c)
          else if (t === toSide) { const zz = z + t * dz; v = x < 0 ? look('izquierda', len - zz, r.H - up, level, c) : look('derecha', zz, r.H - up, level, c) }
          else v = look('techo', x * (1 + t) + r.W / 2, z + t * dz, level, c)
        }
        data[at + c] = clamp(data[at + c] + v * shine * (1 - 0.35 * lum) + n, 0, 255)
      }
    }
    await save(data, w, h, 3, 'piso', 90)
  }

  let total = 0
  const names = ['izquierda', 'derecha', 'fondo', 'techo', 'piso', 'banco_arriba', 'banco_frente', 'banco_lado']
  for (const n of names) { const { size } = await stat(`${dir}${n}.webp`); total += size; console.log(kind, n, Math.round(size / 1024) + ' KB') }
  console.log(kind, 'TOTAL', Math.round(total / 1024) + ' KB')
}
