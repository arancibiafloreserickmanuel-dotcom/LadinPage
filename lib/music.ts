// Música de fondo (método Lusion, ver SONIDOS.md §9).
// - Pistas cortas en loop sin cortes, todas dentro de un volumen maestro con
//   fade de 1.5 s (el botón de sonido de la barra).
// - Escena del mundo (hero): dos capas, `void` (oscura) y `glow` (luminosa),
//   mezcladas por el progreso del scroll; el filtro pasa-bajos de `glow`
//   se abre de 300 Hz a 22 kHz y el amanecer (`sunrise`) suena una vez.
import { getAudioContext } from './sfx'

type Track = 'home' | 'brief' | 'void' | 'glow'
const FILES: Record<Track, string> = {
  home: '/music/bg-home.mp3',
  brief: '/music/bg-brief.mp3',
  void: '/music/bg-space-void.mp3',
  glow: '/music/bg-space-glow.mp3',
}
// Volumen de cada pista (1 = nivel del archivo, -34 dB RMS). Home más bajo: es el fondo de todo el sitio.
const VOL: Record<Track, number> = { home: 0.4, brief: 1, void: 1, glow: 1 }
const SUNRISE = '/sfx/sunrise.mp3'
const FADE = 1.5
const LP_MIN = 300
const LP_MAX = 22050

type Loaded = { buffer: AudioBuffer; start: number; end: number }
type Node = { gain: GainNode; src: AudioBufferSourceNode; filter?: BiquadFilterNode }

let on = false
let base: 'home' | 'brief' = 'home'
let space = { active: false, p: 0 }
let master: GainNode | null = null
let sunriseBuf: AudioBuffer | null = null
let sunriseArmed = true
const buffers = new Map<Track, Promise<Loaded | null>>()
const nodes = new Map<Track, Node>()

// El mp3 trae un pequeño silencio de codificador: se recorta del loop.
function bounds(b: AudioBuffer) {
  const d = b.getChannelData(0)
  const th = 0.0005
  let s = 0
  while (s < d.length && Math.abs(d[s]) < th) s++
  let e = d.length - 1
  while (e > s && Math.abs(d[e]) < th) e--
  return { start: s / b.sampleRate, end: (e + 1) / b.sampleRate }
}

function fetchBuf(url: string) {
  const ctx = getAudioContext()
  if (!ctx) return Promise.resolve(null)
  return fetch(url).then((r) => r.arrayBuffer()).then((ab) => ctx.decodeAudioData(ab)).catch(() => null)
}

function loadTrack(t: Track) {
  let p = buffers.get(t)
  if (!p) {
    p = fetchBuf(FILES[t]).then((b) => (b ? { buffer: b, ...bounds(b) } : null))
    buffers.set(t, p)
  }
  return p
}

function ensureMaster() {
  const ctx = getAudioContext()
  if (!ctx) return null
  if (!master) {
    master = ctx.createGain()
    master.gain.value = 0
    master.connect(ctx.destination)
  }
  return master
}

async function ensureNode(t: Track) {
  const ctx = getAudioContext()
  const m = ensureMaster()
  if (!ctx || !m) return null
  const have = nodes.get(t)
  if (have) return have
  const l = await loadTrack(t)
  if (!l) return null
  if (nodes.has(t)) return nodes.get(t)!
  const gain = ctx.createGain()
  gain.gain.value = 0
  const src = ctx.createBufferSource()
  src.buffer = l.buffer
  src.loop = true
  src.loopStart = l.start
  src.loopEnd = l.end
  let filter: BiquadFilterNode | undefined
  if (t === 'glow') {
    filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = LP_MIN
    src.connect(filter).connect(gain)
  } else src.connect(gain)
  gain.connect(m)
  src.start(ctx.currentTime, l.start)
  const n = { gain, src, filter }
  nodes.set(t, n)
  return n
}

const smooth = (a: number, b: number, x: number) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)))
  return t * t * (3 - 2 * t)
}

function targets(): Record<Track, number> {
  const z: Record<Track, number> = { home: 0, brief: 0, void: 0, glow: 0 }
  if (base === 'brief') { z.brief = 1; return z }
  if (!space.active) { z.home = 1; return z }
  const p = space.p
  z.void = 1 - smooth(0.3, 0.6, p)
  z.glow = smooth(0.3, 0.55, p) * (1 - 0.35 * smooth(0.85, 1, p))
  return z
}

async function apply(tau = 0.6) {
  const ctx = getAudioContext()
  if (!ctx || !on) return
  const tg = targets()
  for (const t of Object.keys(tg) as Track[]) {
    if (tg[t] <= 0.001 && !nodes.has(t)) continue
    const n = await ensureNode(t)
    if (!n) continue
    n.gain.gain.setTargetAtTime(tg[t] * VOL[t], ctx.currentTime, tau)
    if (t === 'glow' && n.filter) {
      const k = smooth(0.3, 0.8, space.active ? space.p : 0)
      n.filter.frequency.setTargetAtTime(LP_MIN * Math.pow(LP_MAX / LP_MIN, k), ctx.currentTime, 0.25)
    }
  }
}

export function setMusicEnabled(next: boolean) {
  on = next
  const ctx = getAudioContext()
  const m = ensureMaster()
  if (!ctx || !m) return
  m.gain.cancelScheduledValues(ctx.currentTime)
  m.gain.setValueAtTime(m.gain.value, ctx.currentTime)
  m.gain.linearRampToValueAtTime(on ? 1 : 0, ctx.currentTime + FADE)
  if (on) void apply(0.3)
}

/** Música base: `home` (todo el sitio) o `brief` (formulario abierto). */
export function setMusicTrack(track: 'home' | 'brief') {
  base = track
  void apply(0.6)
}

/** Entra o sale de la escena del mundo (hero). */
export function setSpaceScene(active: boolean) {
  if (space.active === active) return
  space = { active, p: space.p }
  void apply(0.8)
}

/** Progreso del scroll del hero (0–1): mezcla las capas y abre el filtro. */
export function setSpaceProgress(p: number) {
  const prev = space.p
  space.p = p
  if (space.active) void apply(0.25)
  // El amanecer: suena al CRUZAR ~40 % hacia adelante (no al entrar ya avanzado); se rearma al volver al inicio
  if (p < 0.28) sunriseArmed = true
  else if (prev < 0.4 && p >= 0.4 && p - prev < 0.15 && sunriseArmed && space.active) { sunriseArmed = false; void playSunrise() }
}

async function playSunrise() {
  const ctx = getAudioContext()
  const m = ensureMaster()
  if (!on || !ctx || !m) return
  sunriseBuf = sunriseBuf ?? (await fetchBuf(SUNRISE))
  if (!sunriseBuf || !on) return
  const src = ctx.createBufferSource()
  src.buffer = sunriseBuf
  src.connect(m)
  src.start()
}
