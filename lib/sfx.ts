// Sonidos de interfaz (Web Audio). Ver SONIDOS.md.
// - Apagado por defecto; se enciende con el botón de sonido de la barra
//   (evento `ladin:sound`).
// - Recorta automáticamente el silencio inicial/final de cada archivo
//   (ElevenLabs a veces entrega archivos largos con el sonido solo al inicio).

type Def = { src: string; max: number; vol: number }

const SOUNDS = {
  'btn-hover': { src: '/sfx/btn-hover.mp3', max: 0.19, vol: 0.22 },
  'btn-press': { src: '/sfx/btn-press.mp3', max: 0.14, vol: 0.12 },
  'btn-click': { src: '/sfx/btn-click.mp3', max: 0.17, vol: 0.15 },
  'btn-cta':   { src: '/sfx/btn-cta.mp3',   max: 0.16, vol: 0.3 },
  'btn-goey':  { src: '/sfx/btn-goey.mp3',  max: 0.4,  vol: 0.15 },
  // Abrir / cerrar un proyecto (tarjeta → página y vuelta). Pico final ≈ 0.05–0.06.
  'project-open':  { src: '/sfx/project-open.mp3',  max: 0.5, vol: 0.2 },
  'project-close': { src: '/sfx/project-close.mp3', max: 0.4, vol: 0.45 },
  // Retrato de partículas: dispersar (cursor entra) y juntar (cursor sale / la cara se forma)
  'face-scatter': { src: '/sfx/face-scatter.mp3', max: 0.5, vol: 0.55 },
  'face-gather':  { src: '/sfx/face-gather.mp3',  max: 0.5, vol: 2 },
  // Cubo Rubik: el archivo trae 2–3 giros seguidos; se usan por tramos (ver CUBE_TURNS)
  'cube-turn':    { src: '/sfx/cube-turn.mp3',    max: 1,   vol: 0.25 },
} satisfies Record<string, Def>

/** Giros sueltos dentro de cube-turn.mp3: [inicio, duración] en segundos. El "clac" cae ~0.09 s después del inicio. */
export const CUBE_TURNS: [number, number][] = [[0.095, 0.205], [0.355, 0.205]]

export type SfxName = keyof typeof SOUNDS

type Buf = { buffer: AudioBuffer; start: number; dur: number }

let ctx: AudioContext | null = null
let master: GainNode | null = null
let enabled = false
const bufs = new Map<string, Buf>()
const loading = new Map<string, Promise<void>>()
const lastPlay = new Map<string, number>()

function getCtx() {
  if (ctx) return ctx
  const C = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!C) return null
  ctx = new C()
  master = ctx.createGain()
  master.gain.value = 1
  master.connect(ctx.destination)
  return ctx
}

// Recorta al tramo fuerte: arranca donde el sonido llega al 8 % de su pico
// (ignora silencios y subidas lentas) y dura como máximo `max` segundos.
function trim(buffer: AudioBuffer, max: number): { start: number; dur: number } {
  const d = buffer.getChannelData(0)
  let peak = 0
  for (let i = 0; i < d.length; i++) peak = Math.max(peak, Math.abs(d[i]))
  const th = peak * 0.08
  let first = 0
  while (first < d.length && Math.abs(d[first]) < th) first++
  const start = Math.max(0, first / buffer.sampleRate - 0.015)
  return { start, dur: max }
}

function load(name: SfxName) {
  if (loading.has(name)) return loading.get(name)!
  const c = getCtx()
  const def: Def = SOUNDS[name]
  const p = c
    ? fetch(def.src)
        .then((r) => r.arrayBuffer())
        .then((ab) => c.decodeAudioData(ab))
        .then((buffer) => { bufs.set(name, { buffer, ...trim(buffer, def.max) }) })
        .catch(() => { /* archivo ausente: silencio */ })
    : Promise.resolve()
  loading.set(name, p)
  return p
}

export function getAudioContext() { return getCtx() }

let suspendTimer: ReturnType<typeof setTimeout> | undefined

export function setSfxEnabled(on: boolean) {
  enabled = on
  clearTimeout(suspendTimer)
  if (on) {
    const c = getCtx()
    void c?.resume()
    for (const n of Object.keys(SOUNDS) as SfxName[]) void load(n)
  } else {
    // espera a que termine el fade-out de la música (1 s) antes de suspender
    stopSand()
    suspendTimer = setTimeout(() => { if (!enabled) void ctx?.suspend() }, 1500)
  }
}

// ── Arena del retrato: bucle continuo cuyo volumen sigue a la velocidad del cursor ──
// El archivo trae el bucle repetido 3 veces (0.7 s cada una); se cicla la repetición del medio.
const SAND = { src: '/sfx/face-sand.mp3', from: 0.7, to: 1.4, max: 0.6 }
let sandBuf: AudioBuffer | null = null
let sandLoading = false
let sandSrc: AudioBufferSourceNode | null = null
let sandGain: GainNode | null = null

/** level 0–1 (velocidad del cursor). 0 = silencio. */
export function setSandLevel(level: number) {
  if (!enabled || !ctx || !master) return
  if (!sandBuf) {
    if (!sandLoading) {
      sandLoading = true
      fetch(SAND.src).then((r) => r.arrayBuffer()).then((ab) => ctx!.decodeAudioData(ab))
        .then((b) => { sandBuf = b }).catch(() => { sandLoading = false })
    }
    return
  }
  if (!sandSrc) {
    sandSrc = ctx.createBufferSource()
    sandSrc.buffer = sandBuf
    sandSrc.loop = true
    sandSrc.loopStart = SAND.from
    sandSrc.loopEnd = SAND.to
    sandGain = ctx.createGain()
    sandGain.gain.value = 0
    sandSrc.connect(sandGain).connect(master)
    sandSrc.start(0, SAND.from)
  }
  if (ctx.state === 'suspended') void ctx.resume()
  sandGain!.gain.setTargetAtTime(Math.max(0, Math.min(1, level)) * SAND.max, ctx.currentTime, level > 0 ? 0.08 : 0.25)
}

export function stopSand() {
  try { sandSrc?.stop() } catch { /* ya parado */ }
  sandSrc?.disconnect(); sandGain?.disconnect()
  sandSrc = null; sandGain = null
}

/** Reproduce un tramo del archivo (from/dur en s), programado `delay` s en el futuro. */
export function playSfxSlice(name: SfxName, from: number, dur: number, opts: { vol?: number; rate?: number; delay?: number; pan?: number } = {}) {
  if (!enabled || !ctx || !master) return
  if (ctx.state === 'suspended') void ctx.resume()
  const b = bufs.get(name)
  if (!b) { void load(name); return }
  const src = ctx.createBufferSource()
  src.buffer = b.buffer
  src.playbackRate.value = (opts.rate ?? 1) * (0.95 + Math.random() * 0.1)
  const g = ctx.createGain()
  const t = ctx.currentTime + (opts.delay ?? 0)
  const v = (opts.vol ?? 1) * SOUNDS[name].vol * (0.9 + Math.random() * 0.2)
  g.gain.setValueAtTime(0, t)
  g.gain.linearRampToValueAtTime(v, t + 0.006)
  g.gain.setTargetAtTime(0, t + Math.max(0.01, dur - 0.05), 0.015)
  if (opts.pan) {
    const p = ctx.createStereoPanner()
    p.pan.value = Math.max(-1, Math.min(1, opts.pan))
    src.connect(g).connect(p).connect(master)
  } else src.connect(g).connect(master)
  src.start(t, from, dur)
}

export function playSfx(name: SfxName, opts: { vol?: number; rate?: number; gap?: number } = {}) {
  if (!enabled || !ctx || !master) return
  if (ctx.state === 'suspended') void ctx.resume()
  const b = bufs.get(name)
  if (!b) { void load(name); return }
  const now = performance.now()
  if (now - (lastPlay.get(name) ?? 0) < (opts.gap ?? 80)) return
  lastPlay.set(name, now)

  const def: Def = SOUNDS[name]
  const src = ctx.createBufferSource()
  src.buffer = b.buffer
  // ±8 % de tono (simula las variantes de Lusion) para que no suene idéntico cada vez
  src.playbackRate.value = (opts.rate ?? 1) * (0.92 + Math.random() * 0.16)
  const g = ctx.createGain()
  const t = ctx.currentTime
  const v = (opts.vol ?? 1) * def.vol * (0.92 + Math.random() * 0.16)
  g.gain.setValueAtTime(v, t)
  g.gain.setTargetAtTime(0, t + Math.max(0.02, b.dur - 0.06), 0.02)
  src.connect(g).connect(master)
  src.start(t, b.start, b.dur)
}
