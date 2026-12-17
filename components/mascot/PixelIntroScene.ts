// Escena pixel 2D interactiva de la mascota (intro de la landing).
// Todo se dibuja en un canvas de baja resolución (píxeles reales) escalado con `image-rendering: pixelated`.
// Guion: charco → despierta → saluda → sube a pedir el sonido → baja y tira la PC → la esconde en una caja →
// los libros-bloque la atacan con el cursor, ella se defiende con poderes → "baja" → interactiva (se tambalea y cae).

import { drawText, textWidth, FONT_H } from './pixelFont'

// ── Paleta (marca + llama cálida temporal) ───────────────────────────────────
const INK = '#0a0a0c', DARK = '#1b1b20', GRAPH = '#3a3a42', MID = '#6b6a70'
const LIGHT = '#e4e6ef', WHITE = '#ffffff', LAV = '#f0f1fa', LINE = '#cfd1de'
const FIRE = ['#fff2c4', '#ffb547', '#ff7a2f']

type Wait = number | (() => boolean)
const sleep = (s: number): Wait => s
const rnd = (a: number, b: number) => a + Math.random() * (b - a)
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const lerp = (a: number, b: number, t: number) => a + (b - a) * t
const easeOut = (t: number) => 1 - Math.pow(1 - t, 3)
const easeInOut = (t: number) => (t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2)

interface PartMeta { x: number; y: number; w: number; h: number }
interface Meta { [k: string]: PartMeta }

type Kind = 'tome' | 'tall' | 'flat' | 'crate'
interface Blk {
  id: number; kind: Kind; x: number; y: number; w: number; h: number // (x,y) = centro-base
  vx: number; vy: number; live: boolean; grounded: boolean; shade: number
  dying: null | { type: Power; t: number; dur: number; fx: boolean }
  lid: number // 0 abierta .. 1 cerrada (solo caja)
  hasPc: boolean; scale: number; hit: number
}
type Power = 'goo' | 'fire' | 'lash' | 'calc'
const POWERS: Power[] = ['goo', 'fire', 'lash', 'calc']

interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; c: string; s: number; g: number }

export interface SceneOptions {
  canvas: HTMLCanvasElement
  reduced: boolean
  startDone: boolean
  onCaption: (text: string) => void
  onDone: () => void
}

export function createScene(opts: SceneOptions) {
  const { canvas } = opts
  const ctx = canvas.getContext('2d', { alpha: false })!
  ctx.imageSmoothingEnabled = false

  // ── Estado ─────────────────────────────────────────────────────────────────
  let W = 320, H = 200, SC = 3, cx = 160, floor = 160
  let bg: HTMLCanvasElement | null = null
  let imgs: Record<string, HTMLImageElement> = {}
  let meta: Meta = {}
  let ready = false, running = false, destroyed = false, visible = true
  let raf = 0, last = 0, time = 0

  const m = {
    x: 0, y: 0, dir: 1, visible: false, rise: 1, bob: 0, sx: 1, sy: 1, lean: 0, leanV: 0,
    headRot: 0, aA: 0, aB: 0, armL: 0, armR: 0, legL: 0, legR: 0, blink: 0, spark: 0,
    walking: false, walkPhase: 0, target: null as null | number, speed: 70,
    hop: null as null | { x0: number; y0: number; x1: number; y1: number; h: number; t: number; dur: number },
    defend: null as null | { power: Power; t: number; dur: number; side: number; tx: number; ty: number; thrown: boolean },
    fall: 0 as 0 | 1 | 2, fallT: 0, cooldown: 0, blinkT: 2, flinch: 0,
  }
  const puddle = { x: 0, k: 1, ripple: 0, on: true }
  const pc = { x: 0, y: 0, vx: 0, vy: 0, w: 26, h: 24, state: 'desk' as 'desk' | 'fall' | 'floor' | 'box' | 'absorb', glitch: 0, scale: 1, ax: 0, ay: 0, t: 0, c0: { x: 0, y: 0 } }
  let blocks: Blk[] = []
  let parts: Particle[] = []
  const ptr = { x: -999, y: -999, vx: 0, vy: 0, lx: -999, ly: -999, lt: 0, inside: false }
  const say = { text: '', t: 0, ttl: 0 }
  const tweens: { o: any; k: string; a: number; b: number; t: number; dur: number; ease: (t: number) => number }[] = []
  let phase: 'intro' | 'play' | 'done' = 'intro'
  let playTime = 0, attackT = 2, gotSound = false, powerIdx = 0, soundOn = false, cue = 0, bid = 1
  let pointTarget = { x: 0, y: 0 }
  let gen: Generator<Wait> | null = null
  let wait: Wait = 0
  let audio: AudioContext | null = null
  let lastCaption = ''

  // ── Sonido 8-bit (solo si el usuario activó el sonido) ─────────────────────
  function beep(f: number, d = 0.08, type: OscillatorType = 'square', vol = 0.05, to?: number) {
    if (!soundOn || !audio) return
    try {
      const o = audio.createOscillator(), g = audio.createGain()
      o.type = type; o.frequency.value = f
      if (to) o.frequency.exponentialRampToValueAtTime(to, audio.currentTime + d)
      g.gain.setValueAtTime(vol, audio.currentTime); g.gain.exponentialRampToValueAtTime(0.0001, audio.currentTime + d)
      o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + d)
    } catch { /* sin audio */ }
  }
  const sfx = {
    hop: () => beep(330, 0.09, 'square', 0.04, 520), land: () => beep(140, 0.07, 'square', 0.05, 90),
    hit: () => beep(200, 0.1, 'sawtooth', 0.05, 70), goo: () => beep(300, 0.25, 'sine', 0.06, 80),
    fire: () => beep(120, 0.3, 'sawtooth', 0.04, 360), lash: () => beep(700, 0.1, 'square', 0.04, 200),
    calc: () => beep(880, 0.08, 'square', 0.04), wake: () => { beep(262, 0.1); setTimeout(() => beep(392, 0.14), 110) },
    thanks: () => { beep(523, 0.08); setTimeout(() => beep(659, 0.08), 90); setTimeout(() => beep(784, 0.16), 180) },
    fall: () => beep(260, 0.3, 'triangle', 0.06, 60), pc: () => beep(100, 0.16, 'square', 0.06, 50),
  }

  // ── Utilidades de animación ────────────────────────────────────────────────
  function go(o: any, to: Record<string, number>, dur: number, ease: (t: number) => number = easeInOut): () => boolean {
    const list: typeof tweens = []
    for (const k of Object.keys(to)) {
      // reemplaza tween previo de la misma propiedad
      for (let i = tweens.length - 1; i >= 0; i--) if (tweens[i].o === o && tweens[i].k === k) tweens.splice(i, 1)
      const tw = { o, k, a: o[k], b: to[k], t: 0, dur: Math.max(0.0001, dur), ease }
      tweens.push(tw); list.push(tw)
    }
    return () => list.every((t) => t.t >= 1)
  }
  function hop(x: number, y: number, h: number, dur: number): () => boolean {
    m.hop = { x0: m.x, y0: m.y, x1: x, y1: y, h, t: 0, dur }
    sfx.hop()
    return () => m.hop === null
  }
  function walkTo(x: number, speed = 70): () => boolean {
    m.target = x; m.speed = speed; m.walking = true
    return () => m.target === null
  }
  function talk(text: string, ttl: number) { say.text = text; say.t = 0; say.ttl = ttl; announce(text) }
  function announce(text: string) { if (text !== lastCaption) { lastCaption = text; opts.onCaption(text) } }
  function* blinkTwice(): Generator<Wait> {
    for (let i = 0; i < 2; i++) { yield go(m, { blink: 1 }, 0.07); yield go(m, { blink: 0 }, 0.09); yield sleep(0.08) }
  }
  function* nod(): Generator<Wait> {
    yield go(m, { headRot: 0.16 }, 0.13); yield go(m, { headRot: -0.05 }, 0.13); yield go(m, { headRot: 0 }, 0.12)
  }
  function spawn(x: number, y: number, n: number, c: string[] | string, spd: number, life = 0.7, s = 1, g = 260) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = rnd(0.3, 1) * spd
      parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - spd * 0.3, life: 0, max: rnd(0.5, 1) * life, c: Array.isArray(c) ? c[(Math.random() * c.length) | 0] : c, s, g })
    }
  }

  // ── Layout ─────────────────────────────────────────────────────────────────
  function layout(first: boolean) {
    const vw = canvas.clientWidth || 800, vh = canvas.clientHeight || 600
    SC = Math.max(1, Math.min(Math.round(vh / 280), Math.floor(vw / 230)))
    W = Math.max(120, Math.ceil(vw / SC)); H = Math.max(120, Math.ceil(vh / SC))
    canvas.width = W; canvas.height = H
    ctx.imageSmoothingEnabled = false
    const ncx = Math.round(W / 2), nfloor = Math.round(H * 0.8)
    if (first) { cx = ncx; floor = nfloor; buildScene() } else {
      const dx = ncx - cx, dy = nfloor - floor
      m.x += dx; m.y += dy; puddle.x += dx; pc.x += dx; pc.y += dy
      for (const b of blocks) { b.x += dx; b.y += dy }
      cx = ncx; floor = nfloor
    }
    // fondo pre-renderizado
    bg = document.createElement('canvas'); bg.width = W; bg.height = H
    const g = bg.getContext('2d')!
    g.fillStyle = LAV; g.fillRect(0, 0, W, H)
    g.fillStyle = '#ebecf7'
    for (let x = 0; x < W; x += 24) g.fillRect(x, 0, 1, floor)
    for (let y = 12; y < floor; y += 24) for (let x = 0; x < W; x += 24) g.fillRect(x - 1, y, 3, 1)
    g.fillStyle = LIGHT; g.fillRect(0, floor, W, H - floor)
    g.fillStyle = LINE; g.fillRect(0, floor, W, 2)
    g.fillStyle = '#dcdeea'
    for (let x = 0; x < W; x += 48) g.fillRect(x, floor + 2, 1, H - floor)
    for (let y = floor + 14; y < H; y += 14) g.fillRect(0, y, W, 1)
  }

  function mkBlock(kind: Kind, x: number, w: number, h: number, shade = 0): Blk {
    return { id: bid++, kind, x, y: floor, w, h, vx: 0, vy: 0, live: false, grounded: true, shade, dying: null, lid: 0, hasPc: false, scale: 1, hit: 0 }
  }
  let stairs: Blk[] = [], desk: Blk, crate: Blk

  function buildScene() {
    blocks = []; parts = []
    const sp = Math.min(34, (W / 2 - 26) / 4.1)
    const stepH = clamp(Math.round((floor - 100) / 3.2), 16, 26)
    stairs = [1, 2, 3].map((i) => mkBlock('tome', Math.round(cx + sp * (i + 0.95)), Math.round(sp), stepH * i, i - 1))
    const L1 = Math.min(72, cx * 0.45), L2 = Math.min(150, cx * 0.86)
    desk = mkBlock('tome', Math.round(cx - L1), 30, 26, 1)
    crate = mkBlock('crate', Math.round(cx - L2), 32, 28)
    crate.lid = 0
    blocks.push(...stairs, desk, crate)
    const extra: [Kind, number, number, number, number][] = [
      ['tall', cx - Math.min(168, cx - 16), 16, 34, 2], ['tall', cx - Math.min(186, cx - 6), 14, 28, 0],
      ['flat', cx + Math.min(186, cx - 22), 36, 14, 1], ['flat', cx - Math.min(150, cx - 30), 34, 12, 2],
    ]
    for (const [k, x, w, h, s] of extra) if (x > w / 2 + 3 && x < W - w / 2 - 3 && Math.abs(x - cx) > 40) blocks.push(mkBlock(k, Math.round(x), w, h, s))
    // PC sobre el escritorio
    pc.state = 'desk'; pc.x = desk.x; pc.y = desk.y - desk.h; pc.vx = pc.vy = 0; pc.glitch = 0; pc.scale = 1
    puddle.x = cx; puddle.k = 1; puddle.on = true
    m.x = cx; m.y = floor; m.visible = false; m.rise = 0; m.dir = 1
    Object.assign(m, { bob: 0, sx: 1, sy: 1, lean: 0, leanV: 0, headRot: 0, aA: 0, aB: 0, armL: 0, armR: 0, legL: 0, legR: 0, blink: 0, spark: 0, walking: false, target: null, hop: null, defend: null, fall: 0, cooldown: 0 })
    phase = 'intro'; playTime = 0; attackT = 2; gotSound = false; cue = 0
    say.text = ''; say.ttl = 0
  }

  // ── Guion ──────────────────────────────────────────────────────────────────
  function soundButtonTarget() {
    const btn = document.querySelector<HTMLElement>('button[aria-label$="sonido"]')
    if (btn) { const r = btn.getBoundingClientRect(), c = canvas.getBoundingClientRect(); return { x: (r.left + r.width / 2 - c.left) / SC, y: (r.top + r.height / 2 - c.top) / SC } }
    return { x: W - 60, y: 14 }
  }
  function armTo(side: number, tx: number, ty: number, dur = 0.2) {
    const sx = m.x + (side < 0 ? -12 : 11), sy = m.y - 26
    const dx = tx - sx, dy = ty - sy, l = Math.hypot(dx, dy) || 1
    const th = Math.atan2(-dx / l, dy / l)
    return go(m, side < 0 ? { armL: th } : { armR: th }, dur, easeOut)
  }

  function* director(): Generator<Wait> {
    yield sleep(0.7)
    // 1) despierta del charco
    m.visible = true; m.rise = 0; sfx.wake(); puddle.ripple = 1
    yield go(m, { rise: 1 }, 0.9, easeOut)
    yield go(puddle, { k: 0 }, 0.4)
    yield sleep(0.15)
    // 2) te mira y saluda
    yield* blinkTwice()
    talk('¡HOLA!', 1.5)
    go(m, { aA: -0.35, aB: -0.4 }, 0.2)
    yield* nod()
    go(m, { aA: 0, aB: 0 }, 0.3)
    yield sleep(0.8)
    // 3) sube por los bloques hasta arriba
    for (const b of stairs) { m.dir = 1; yield hop(b.x, b.y - b.h, 16, 0.36); m.sy = 0.85; yield go(m, { sy: 1 }, 0.1); yield sleep(0.06) }
    pointTarget = soundButtonTarget()
    const top = stairs[stairs.length - 1]
    m.dir = 1
    yield armTo(1, pointTarget.x, pointTarget.y, 0.25)
    go(m, { headRot: -0.12 }, 0.2)
    talk('¡ACTIVA EL SONIDO!', 99)
    let waited = 0
    yield () => { waited += 1 / 60; return gotSound || waited > 5.2 }
    if (gotSound) { talk('¡GRACIAS!', 1.2); sfx.thanks(); spawn(m.x, m.y - 60, 12, [WHITE, LIGHT, MID], 70, 0.8, 1, 60); yield hop(m.x, m.y, 12, 0.3); yield sleep(0.5) }
    else { talk('', 0); yield sleep(0.1) }
    talk('', 0)
    go(m, { armR: 0, headRot: 0 }, 0.2)
    yield sleep(0.2)
    // 4) baja… y por accidente tumba la PC
    for (let i = stairs.length - 2; i >= -1; i--) {
      m.dir = -1
      const b = i >= 0 ? stairs[i] : null
      yield hop(b ? b.x : stairs[0].x - 34, b ? b.y - b.h : floor, 14, 0.34)
      yield sleep(0.04)
    }
    yield walkTo(desk.x + 36, 96)
    m.dir = -1
    yield hop(desk.x + 18, floor, 10, 0.26)           // tropieza con el escritorio
    pc.state = 'fall'; pc.vx = -clamp((desk.x - crate.x) * 0.95, 45, 110); pc.vy = -150; sfx.pc()
    m.spark = 1; go(m, { lean: 0.22, headRot: 0.1 }, 0.1); talk('¡UPS!', 1.4)
    yield () => pc.state === 'floor'
    yield go(m, { lean: 0 }, 0.25)
    m.dir = 1; yield* blinkTwice(); go(m, { headRot: 0.15 }, 0.2)   // te mira, culpable
    m.spark = 0
    yield sleep(0.5)
    // 5) esconde la PC en la caja
    talk('SHHH…', 1.2)
    m.dir = -1; go(m, { headRot: 0 }, 0.15)
    yield walkTo(pc.x + 24, 90)
    crate.lid = 0
    const stopY = pc.x
    m.target = crate.x + 26; m.speed = 70; m.walking = true; m.dir = -1
    yield () => { pc.x = m.x - 24; return m.target === null }
    pc.state = 'desk'; pc.t = 0; pc.c0 = { x: pc.x, y: pc.y }; pc.ax = crate.x; pc.ay = crate.y - crate.h - 4
    pc.vx = pc.vy = 0
    yield () => { pc.t += 1 / 60 * 3; const t = clamp(pc.t, 0, 1); pc.x = lerp(pc.c0.x, pc.ax, t); pc.y = lerp(pc.c0.y, pc.ay, t) - 20 * Math.sin(t * Math.PI); pc.scale = 1 - 0.1 * t; return pc.t >= 1 }
    pc.state = 'box'; crate.hasPc = true; sfx.land()
    yield go(crate, { lid: 1 }, 0.25, easeOut); sfx.land()
    void stopY
    m.dir = 1; yield walkTo(cx, 90); m.dir = 1
    yield* blinkTwice()
    yield sleep(0.2)
    // 6) los bloques cobran vida: juega con el cursor
    phase = 'play'
    for (const b of blocks) b.live = true
    talk('¡MUEVE EL CURSOR!', 3.2)
    yield () => blocks.length === 0
    // 7) la PC (lo digital) es absorbida
    go(m, { armR: 0, armL: 0, aB: 0 }, 0.2)
    yield () => (pc.state as string) === 'floor'
    pc.state = 'absorb'; pc.t = 0; pc.c0 = { x: pc.x, y: pc.y }; sfx.goo()
    yield () => { pc.t += 1 / 60 * 1.6; const t = clamp(pc.t, 0, 1); pc.x = lerp(pc.c0.x, m.x, easeInOut(t)); pc.y = lerp(pc.c0.y, m.y - 40, easeInOut(t)); pc.scale = 1 - t; return t >= 1 }
    pc.scale = 0; pc.state = 'box'
    spawn(m.x, m.y - 40, 16, [WHITE, LIGHT, MID, INK], 90, 0.8, 1, 120)
    yield* finale()
  }

  function* finale(): Generator<Wait> {
    phase = 'done'
    opts.onDone()
    m.dir = 1
    talk('¡ADIÓS, PAPEL!', 2.2)
    yield hop(m.x, m.y, 14, 0.3); yield hop(m.x, m.y, 14, 0.3)
    yield sleep(1.2)
    talk('BAJA PARA ELEGIR TU ÁREA', 0)
    cue = 1
    go(m, { armR: -0.7, headRot: 0.1 }, 0.3)
    yield () => false
  }

  function jumpToDone() {
    tweens.length = 0; blocks = []; parts = []
    pc.state = 'box'; pc.scale = 0
    puddle.k = 0; puddle.on = false
    Object.assign(m, { visible: true, rise: 1, x: cx, y: floor, dir: 1, lean: 0, leanV: 0, hop: null, defend: null, walking: false, target: null, headRot: 0.1, armR: -0.7, armL: 0, aA: 0, aB: 0, sx: 1, sy: 1, fall: 0, spark: 0 })
    phase = 'done'; cue = 1
    talk('BAJA PARA ELEGIR TU ÁREA', 0)
    gen = null
    opts.onDone()
  }

  // ── Física y lógica ────────────────────────────────────────────────────────
  function groundFor(b: Blk): number {
    let g = floor
    for (const o of blocks) {
      if (o === b || o.dying) continue
      if (Math.abs(o.x - b.x) < (o.w + b.w) / 2 - 4 && b.y <= o.y - o.h + 3) g = Math.min(g, o.y - o.h)
    }
    return g
  }

  function updateBlocks(dt: number) {
    for (const b of blocks) {
      if (b.hit > 0) b.hit -= dt
      if (b.dying) {
        b.dying.t += dt
        if (b.dying.type === 'goo') { const t = b.dying.t / b.dying.dur; b.scale = 1 - easeInOut(clamp(t, 0, 1)); b.x = lerp(b.x, m.x + (b.x < m.x ? -10 : 10), 0.18); b.y = lerp(b.y, m.y - 28, 0.12) }
        if (b.dying.type === 'fire') { b.scale = 1 - 0.55 * clamp(b.dying.t / b.dying.dur, 0, 1); if (Math.random() < 0.5) spawn(b.x + rnd(-b.w / 2, b.w / 2), b.y - rnd(0, b.h), 1, FIRE, 40, 0.4, 2, -60) }
        if (b.dying.type === 'lash' && !b.dying.fx && b.dying.t > 0.18) {
          b.dying.fx = true; sfx.hit()
          spawn(b.x, b.y - b.h / 2, 22, [INK, DARK, WHITE, LIGHT, MID], 150, 0.9, 2, 360); b.scale = 0
        }
        if (b.dying.type === 'calc') { if (b.dying.t > 0.3 && !b.dying.fx) { b.dying.fx = true; sfx.hit(); spawn(b.x, b.y - b.h / 2, 20, [WHITE, LIGHT, MID, INK], 130, 0.8, 2, 340); b.scale = 0 } }
        if (b.dying.t >= b.dying.dur) {
          if (b.dying.type === 'fire') spawn(b.x, b.y - 4, 14, [MID, GRAPH, LINE, DARK], 60, 1, 2, 200)
          if (b.dying.type === 'goo') spawn(m.x, m.y - 30, 8, [INK, GRAPH], 50, 0.6, 2, 200)
          if (b.hasPc) { pc.state = 'fall'; pc.x = b.x; pc.y = b.y - b.h; pc.vx = rnd(-30, 30); pc.vy = -90; pc.scale = 1; pc.glitch = 1 }
          blocks = blocks.filter((o) => o !== b)
        }
        continue
      }
      if (!b.live) continue
      b.vy += 760 * dt
      b.x += b.vx * dt; b.y += b.vy * dt
      const g = groundFor(b)
      if (b.y >= g) {
        b.y = g
        if (b.vy > 90) { b.vy = -b.vy * 0.25 } else b.vy = 0
        b.grounded = b.vy === 0
        b.vx *= Math.pow(0.0006, dt)
      } else b.grounded = false
      const hw = b.w / 2 + 2
      if (b.x < hw) { b.x = hw; b.vx = Math.abs(b.vx) * 0.5 }
      if (b.x > W - hw) { b.x = W - hw; b.vx = -Math.abs(b.vx) * 0.5 }
    }
    // PC
    if (pc.state === 'fall') {
      pc.vy += 760 * dt; pc.x += pc.vx * dt; pc.y += pc.vy * dt
      const g = (() => { let gg = floor; for (const o of blocks) if (!o.dying && Math.abs(o.x - pc.x) < (o.w + pc.w) / 2 - 4 && pc.y <= o.y - o.h + 4) gg = Math.min(gg, o.y - o.h); return gg })()
      if (pc.y >= g) {
        pc.y = g
        if (pc.vy > 100) { pc.vy = -pc.vy * 0.35; pc.vx *= 0.6; sfx.pc(); spawn(pc.x, pc.y, 6, [WHITE, LIGHT], 50, 0.4, 1, 200) }
        else { pc.vy = 0; pc.vx = 0; pc.state = 'floor'; pc.glitch = 1 }
      }
    }
    if (pc.state === 'floor' || pc.state === 'fall') pc.glitch += dt
  }

  function blockHit(b: Blk) {
    if (m.defend || b.dying || phase !== 'play') {
      if (!b.dying) { b.vx = (b.x < m.x ? -1 : 1) * 110; b.vy = -170; b.hit = 0.2; sfx.hit(); m.sy = 0.92 }
      return
    }
    const power = POWERS[powerIdx++ % POWERS.length]
    const side = b.x < m.x ? -1 : 1
    const dur = power === 'lash' ? 0.5 : power === 'calc' ? 0.55 : 0.6
    m.defend = { power, t: 0, dur, side, tx: b.x, ty: b.y - b.h / 2, thrown: false }
    b.dying = { type: power, t: 0, dur, fx: false }
    b.vx = b.vy = 0; b.live = false
    m.sy = 0.9; m.flinch = 0.15
    ;(sfx as any)[power === 'calc' ? 'calc' : power]()
    armTo(side, b.x, b.y - b.h / 2, 0.1)
  }

  function updateMascot(dt: number) {
    // hop
    if (m.hop) {
      const h = m.hop; h.t += dt / h.dur
      const t = clamp(h.t, 0, 1)
      m.x = lerp(h.x0, h.x1, t); m.y = lerp(h.y0, h.y1, t) - 4 * h.h * t * (1 - t)
      m.legL = -0.5 * Math.sin(t * Math.PI); m.legR = 0.5 * Math.sin(t * Math.PI)
      m.sy = 1 + 0.12 * Math.sin(t * Math.PI)
      if (h.t >= 1) { m.x = h.x1; m.y = h.y1; m.hop = null; m.legL = m.legR = 0; m.sy = 0.86; sfx.land(); spawn(m.x, m.y, 4, [LINE, MID], 40, 0.3, 1, 150) }
    }
    // caminar
    if (m.target !== null && !m.hop) {
      const d = m.target - m.x, step = m.speed * dt
      m.dir = d < 0 ? -1 : 1
      if (Math.abs(d) <= step) { m.x = m.target; m.target = null; m.walking = false; m.legL = m.legR = 0 }
      else { m.x += Math.sign(d) * step; m.walkPhase += dt * 14; m.legL = Math.sin(m.walkPhase) * 0.55; m.legR = -m.legL }
    }
    m.bob = m.walking && !m.hop ? Math.abs(Math.sin(m.walkPhase)) * 2 : Math.sin(time * 3.2) * 0.9 + 0.9
    // recuperar squash
    m.sy += (1 - m.sy) * Math.min(1, dt * 14)
    // antenas / respiración secundarias
    const swayA = Math.sin(time * 2.2) * 0.1, swayB = Math.sin(time * 2.7 + 1) * 0.13
    m.aA += (swayA + (m.defend ? 0 : 0) - m.aA) * 0.02 * 0
    // parpadeo automático
    m.blinkT -= dt
    if (m.blinkT <= 0 && !tweens.some((t) => t.o === m && t.k === 'blink')) { m.blinkT = rnd(2, 4.5); go(m, { blink: 1 }, 0.07); setTimeout(() => go(m, { blink: 0 }, 0.09), 80) }
    ;(m as any)._swayA = swayA; (m as any)._swayB = swayB
    // defensa
    if (m.defend) {
      const d = m.defend; d.t += dt
      const hx = m.x + d.side * 24, hy = m.y - 44
      if (d.power === 'fire' && Math.random() < 0.9) spawn(lerp(hx, d.tx, Math.random() * 0.8), lerp(hy, d.ty, Math.random() * 0.8), 1, FIRE, 30, 0.35, 2, -50)
      if (d.power === 'lash') m.aB = Math.sin(d.t * 40) * 1.2 * (1 - d.t / d.dur)
      if (d.power === 'goo' && Math.random() < 0.5) spawn(lerp(hx, d.tx, Math.random()), lerp(hy, d.ty, Math.random()), 1, [INK, GRAPH], 20, 0.4, 2, 100)
      if (d.t >= d.dur) { m.defend = null; go(m, { armL: 0, armR: 0, aB: 0 }, 0.18) }
    }
    // colisión con bloques
    if (phase === 'play' && m.fall === 0) {
      for (const b of blocks) {
        if (b.dying || !b.live) continue
        if (Math.abs(b.x - m.x) < b.w / 2 + 20 && b.y > m.y - 84 && b.y - b.h < m.y) {
          if (Math.abs(b.vx) > 8 || b.vy !== 0 || !b.grounded || Math.abs(b.x - m.x) < b.w / 2 + 12) blockHit(b)
        }
      }
    }
    // interactividad final: tambalearse y caer
    if (m.cooldown > 0) m.cooldown -= dt
    if (phase === 'done' && !m.hop && !m.defend) {
      if (m.fall === 0) {
        const inside = Math.abs(ptr.x - m.x) < 30 && ptr.y > m.y - 92 && ptr.y < m.y + 4
        ptr.inside = inside
        const push = inside ? clamp(ptr.vx, -800, 800) / 800 : 0
        m.leanV += (push * 60 - 18 * m.lean - 4 * m.leanV) * dt
        m.lean += m.leanV * dt
        m.lean = clamp(m.lean, -1.1, 1.1)
        if (Math.abs(m.lean) > 0.62 && m.cooldown <= 0) { m.fall = 1; m.fallT = 0; sfx.fall(); m.spark = 1; talk(Math.random() < 0.5 ? '¡EH!' : '¡AY!', 1) }
      } else {
        m.fallT += dt
        if (m.fall === 1) {
          const s = Math.sign(m.lean || 1)
          m.lean = lerp(m.lean, s * 1.5, Math.min(1, dt * 12))
          if (m.fallT > 0.16 && !(m as any)._thud) { (m as any)._thud = true; spawn(m.x + s * 20, m.y, 8, [LINE, MID], 70, 0.4, 1, 180) }
          if (m.fallT > 0.85) { m.fall = 2; m.fallT = 0; (m as any)._thud = false }
        } else {
          m.lean = lerp(m.lean, 0, Math.min(1, dt * 10)); m.sy = 1 + Math.sin(m.fallT * 14) * 0.04
          if (m.fallT > 0.35) { m.fall = 0; m.lean = 0; m.leanV = 0; m.spark = 0; m.cooldown = 1.0; m.sy = 0.8; sfx.hop(); talk(cue ? 'BAJA PARA ELEGIR TU ÁREA' : '', 0) }
        }
      }
    } else if (m.fall === 0) { m.lean += (0 - m.lean) * Math.min(1, dt * 10) }
    if (m.flinch > 0) m.flinch -= dt
  }

  function updatePlay(dt: number) {
    if (phase !== 'play') return
    playTime += dt
    attackT -= dt
    if (attackT <= 0) {
      const cand = blocks.filter((b) => b.live && !b.dying && b.grounded && Math.abs(b.x - m.x) > 36)
      const flying = blocks.filter((b) => !b.grounded && !b.dying).length
      if (cand.length && flying < 3) {
        const b = cand[(Math.random() * cand.length) | 0]
        b.vy = -rnd(280, 380); b.vx = Math.sign(m.x - b.x) * rnd(90, 170); b.grounded = false
      }
      attackT = Math.max(0.4, 1.25 - playTime * 0.035) * rnd(0.8, 1.2)
    }
  }

  function pointerMove(x: number, y: number, now: number) {
    const dtp = Math.max(0.008, (now - ptr.lt) / 1000)
    if (ptr.lx > -900) { ptr.vx = lerp(ptr.vx, (x - ptr.lx) / dtp, 0.6); ptr.vy = lerp(ptr.vy, (y - ptr.ly) / dtp, 0.6) }
    ptr.x = x; ptr.y = y; ptr.lx = x; ptr.ly = y; ptr.lt = now
    if (phase === 'play') {
      for (const b of blocks) {
        if (!b.live || b.dying) continue
        const bx = b.x, by = b.y - b.h / 2
        const dx = bx - x, dy = by - y, d = Math.hypot(dx, dy)
        const R = 26 + Math.max(b.w, b.h) / 2
        if (d < R) {
          const k = 1 - d / R, sp = Math.hypot(ptr.vx, ptr.vy)
          b.vx += (dx / (d || 1)) * 130 * k + clamp(ptr.vx, -700, 700) * 0.28 * k
          b.vy += -90 * k + clamp(ptr.vy, -700, 700) * 0.16 * k
          if (sp > 80) b.grounded = false
          b.vx = clamp(b.vx, -340, 340); b.vy = clamp(b.vy, -420, 300)
        }
      }
    }
  }

  // ── Dibujo ─────────────────────────────────────────────────────────────────
  function r(x: number, y: number, w: number, h: number, c: string) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)) }
  const SHADES = [INK, DARK, '#2a2a31']

  function drawBlock(b: Blk) {
    const s = b.scale
    if (s <= 0.02) return
    const x0 = Math.round(b.x - b.w / 2), y0 = Math.round(b.y - b.h)
    ctx.save()
    if (s !== 1) { ctx.translate(Math.round(b.x), Math.round(b.y - b.h / 2)); ctx.scale(s, s); ctx.translate(-Math.round(b.x), -Math.round(b.y - b.h / 2)) }
    const w = Math.round(b.w), h = Math.round(b.h)
    const flash = b.hit > 0 && Math.floor(time * 30) % 2 === 0
    const body = flash ? MID : SHADES[b.shade % 3]
    if (b.kind === 'crate') {
      r(x0, y0 + 5, w, h - 5, MID); r(x0, y0 + 5, w, 1, LIGHT)
      for (let i = 1; i < 4; i++) r(x0 + 2, y0 + 5 + i * Math.floor((h - 5) / 4), w - 4, 1, GRAPH)
      r(x0, y0 + 5, 2, h - 5, GRAPH); r(x0 + w - 2, y0 + 5, 2, h - 5, GRAPH)
      r(x0 + w / 2 - 4, y0 + h / 2 + 2, 8, 6, WHITE); r(x0 + w / 2 - 3, y0 + h / 2 + 3, 6, 1, INK); r(x0 + w / 2 - 3, y0 + h / 2 + 5, 4, 1, INK)
      const open = 1 - b.lid
      if (open > 0.05) { r(x0 + 1, y0 + 2, w - 2, 3, INK) }                         // interior oscuro
      const ly = y0 - Math.round(open * 7), lx = x0 + Math.round(open * 6)
      r(lx - 1, ly, w + 2, 5, GRAPH); r(lx - 1, ly, w + 2, 1, LIGHT); r(lx - 1, ly + 4, w + 2, 1, INK)
    } else if (b.kind === 'flat') {
      r(x0, y0, w, h, body); r(x0, y0, w, 2, MID)
      r(x0 + w - 6, y0 + 2, 6, h - 3, WHITE); for (let y = y0 + 3; y < y0 + h - 1; y += 2) r(x0 + w - 6, y, 6, 1, LINE)
      r(x0 + 3, y0 + 4, w - 14, 2, LIGHT); r(x0, y0 + h - 1, w, 1, INK)
    } else if (b.kind === 'tall') {
      r(x0, y0, w, h, body); r(x0, y0, 2, h, MID)
      r(x0 + w - 4, y0 + 1, 4, h - 2, WHITE); for (let y = y0 + 2; y < y0 + h - 2; y += 2) r(x0 + w - 4, y, 4, 1, LINE)
      r(x0 + 3, y0 + 3, w - 8, 6, LIGHT); r(x0 + 4, y0 + 5, w - 10, 1, GRAPH)
      r(x0 + 3, y0 + h - 8, w - 8, 2, MID); r(x0, y0, w, 1, MID)
    } else { // tome: libro grande cuadrado
      r(x0, y0, w, h, body)
      r(x0, y0, w, 2, MID); r(x0, y0, 3, h, GRAPH); r(x0 + 3, y0, 1, h, MID)
      r(x0 + w - 5, y0 + 2, 5, h - 3, WHITE); for (let y = y0 + 3; y < y0 + h - 1; y += 2) r(x0 + w - 5, y, 5, 1, LINE)
      const lw = w - 16, lh = Math.min(10, h - 10)
      if (lh > 3) { r(x0 + 8, y0 + 5, lw, lh, LIGHT); r(x0 + 10, y0 + 7, lw - 4, 1, GRAPH); if (lh > 6) r(x0 + 10, y0 + 9, lw - 8, 1, GRAPH) }
      r(x0, y0 + h - 1, w, 1, INK)
      for (let y = y0 + 12; y < y0 + h - 4; y += 10) { r(x0 + 3, y, w - 8, 1, MID) }
    }
    if (b.dying && b.dying.type === 'fire') { for (let i = 0; i < 5; i++) r(x0 + Math.random() * w, y0 + Math.random() * h, 2, 2, FIRE[(Math.random() * 3) | 0]) }
    ctx.restore()
  }

  function drawPC() {
    if (pc.state === 'box' && pc.scale <= 0) return
    if (pc.state === 'box') return
    const s = pc.scale; if (s <= 0.02) return
    const x0 = Math.round(pc.x - pc.w / 2), y0 = Math.round(pc.y - pc.h)
    ctx.save()
    if (s !== 1) { ctx.translate(Math.round(pc.x), Math.round(pc.y - pc.h / 2)); ctx.scale(s, s); ctx.translate(-Math.round(pc.x), -Math.round(pc.y - pc.h / 2)) }
    r(x0, y0, pc.w, 18, INK); r(x0 + 2, y0 + 2, pc.w - 4, 14, LIGHT)
    const broken = pc.state !== 'desk' && pc.glitch > 0.1
    if (!broken) {
      r(x0 + 4, y0 + 4, 12, 1, GRAPH); r(x0 + 4, y0 + 7, 16, 1, GRAPH); r(x0 + 4, y0 + 10, 9, 1, GRAPH)
      if (Math.floor(time * 2) % 2 === 0) r(x0 + 14, y0 + 10, 3, 1, INK)
    } else {
      for (let i = 0; i < 5; i++) r(x0 + 3 + i * 4, y0 + 3 + ((i * 5 + Math.floor(time * 12)) % 11), 5, 1, i % 2 ? INK : MID)
      r(x0 + 9, y0 + 6, 2, 2, INK); r(x0 + 15, y0 + 6, 2, 2, INK); r(x0 + 11, y0 + 8, 4, 1, INK)
    }
    r(x0 + pc.w / 2 - 3, y0 + 18, 6, 3, DARK); r(x0 + pc.w / 2 - 7, y0 + 21, 14, 2, INK)
    ctx.restore()
  }

  function drawPuddle() {
    if (!puddle.on || puddle.k <= 0.02) return
    const hw = Math.round(30 * puddle.k + 3), hh = Math.round(6 * puddle.k + 1), px = Math.round(puddle.x), py = floor
    for (let j = -hh; j <= 0; j++) {
      const w = Math.round(hw * Math.sqrt(Math.max(0, 1 - (j * j) / (hh * hh))))
      r(px - w, py + j + hh - 1, w * 2, 1, j === -hh ? GRAPH : INK)
    }
    r(px - hw * 0.5, py - 1, hw * 0.35, 1, WHITE); r(px - hw * 0.5 + 2, py - 2, 2, 1, LIGHT)
    // ondas
    const a = (time * 1.6) % 1
    const rw = Math.round(hw * (0.6 + a * 0.7))
    if (puddle.k > 0.3) { r(px - rw, py + 1, rw * 2, 1, LINE) }
  }

  function drawShadow(x: number, y: number, w: number) {
    ctx.fillStyle = '#d3d5e3'
    const hw = Math.round(w), py = Math.round(y)
    for (let j = 0; j < 3; j++) { const ww = hw - j * 4; if (ww > 0) ctx.fillRect(Math.round(x - ww), py + j, ww * 2, 1) }
  }

  function part(name: string, px: number, py: number, rot: number) {
    const im = imgs[name], mt = meta[name]; if (!im || !mt) return
    ctx.save(); ctx.translate(px, py); ctx.rotate(rot); ctx.translate(-px, -py); ctx.drawImage(im, mt.x, mt.y); ctx.restore()
  }

  function drawMascot() {
    if (!m.visible) return
    const baseY = m.y
    // sombra
    let gy = floor; for (const b of blocks) if (!b.dying && Math.abs(b.x - m.x) < b.w / 2 && m.y <= b.y - b.h + 2) gy = Math.min(gy, b.y - b.h)
    drawShadow(m.x, Math.min(gy, m.hop ? Math.max(m.hop.y0, m.hop.y1) : m.y), m.fall ? 34 : 24)
    ctx.save()
    if (m.rise < 1) { ctx.beginPath(); ctx.rect(m.x - 70, baseY - 90 * m.rise, 140, 100); ctx.clip() }
    const lean = m.lean
    const pivotX = Math.round(m.x + (Math.abs(lean) > 0.05 ? Math.sign(lean) * 18 * Math.min(1, Math.abs(lean) * 1.5) : 0))
    ctx.translate(pivotX, Math.round(baseY + (1 - m.rise) * 86))
    ctx.rotate(lean)
    ctx.translate(Math.round(m.x) - pivotX, 0)
    ctx.scale(m.dir * (1 / m.sy), m.sy)
    ctx.translate(-43, -86)
    const bob = -Math.round(m.bob)
    const sA = (m as any)._swayA ?? 0, sB = (m as any)._swayB ?? 0
    // antenas (detrás)
    ctx.save(); ctx.translate(0, bob); ctx.translate(43, 56); ctx.rotate(m.headRot); ctx.translate(-43, -56)
    part('antenna_b', 61, 24, m.aB + sB); part('antenna_a', 51, 14, m.aA + sA)
    ctx.restore()
    ctx.save(); ctx.translate(0, bob); part('torso', 43, 71, 0); ctx.restore()
    part('leg_l', 37, 72, m.legL); part('leg_r', 49, 72, m.legR)
    ctx.save(); ctx.translate(0, bob); part('arm_l', 31, 60, m.armL); part('arm_r', 54, 61, m.armR); ctx.restore()
    // cabeza
    ctx.save(); ctx.translate(0, bob); ctx.translate(43, 56); ctx.rotate(m.headRot); ctx.translate(-43, -56)
    part('head', 43, 56, 0)
    if (m.blink > 0.02) {
      ctx.fillStyle = INK
      const b = m.blink
      ctx.fillRect(25, 32, 12, Math.round(18 * b)); ctx.fillRect(42, 37, 16, Math.round(12 * b))
    }
    ctx.restore()
    if (m.spark && Math.floor(time * 14) % 2 === 0) { ctx.save(); ctx.translate(0, bob); part('sparks', 0, 0, 0); ctx.restore() }
    ctx.restore()
  }

  function drawEffects() {
    // poderes de defensa
    const d = m.defend
    if (d) {
      const sx = m.x + d.side * 14, sy = m.y - 30
      const hx = m.x + d.side * 26, hy = m.y - 46
      const t = d.t / d.dur
      if (d.power === 'goo') {
        // tentáculo líquido negro hasta el bloque
        const n = 18
        for (let i = 0; i <= n; i++) {
          const u = i / n * easeOut(clamp(t * 2.2, 0, 1))
          const x = lerp(hx, d.tx, u), y = lerp(hy, d.ty, u) + Math.sin(u * 9 + time * 30) * 4 * (1 - u)
          const th = Math.round(4 - u * 2)
          r(x - th / 2, y - th / 2, th, th, INK)
          if (i % 3 === 0) r(x - 1, y - th / 2, 1, 1, WHITE)
        }
        const R = Math.round(10 + 8 * Math.sin(t * Math.PI))
        for (let a = 0; a < 20; a++) { const an = a / 20 * Math.PI * 2; r(d.tx + Math.cos(an) * R, d.ty + Math.sin(an) * R, 2, 2, a % 5 === 0 ? WHITE : INK) }
      } else if (d.power === 'fire') {
        for (let i = 0; i < 4; i++) { const u = i / 4; r(lerp(hx, d.tx, u * 0.5) + rnd(-1, 1), lerp(hy, d.ty, u * 0.5) + rnd(-2, 1) - 2, 4 - i, 4 - i, FIRE[(i + (time * 20 | 0)) % 3]) }
      } else if (d.power === 'lash') {
        if (t < 0.5) for (let i = 0; i < 12; i++) { const u = i / 12; r(lerp(m.x + 16, d.tx, u), lerp(m.y - 70, d.ty, u), 2, 2, i % 2 ? WHITE : INK) }
      } else if (d.power === 'calc') {
        const u = easeInOut(clamp(t * 1.8, 0, 1))
        const cxp = lerp(hx, d.tx, u), cyp = lerp(hy, d.ty, u) - 8 * Math.sin(u * Math.PI)
        r(cxp - 5, cyp - 7, 10, 14, GRAPH); r(cxp - 4, cyp - 6, 8, 4, LIGHT); r(cxp - 3, cyp - 5, 4, 1, INK)
        for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) r(cxp - 4 + i * 3, cyp - 1 + j * 3, 2, 2, i === 2 && j === 2 ? FIRE[1] : WHITE)
        if (t > 0.5) drawText(ctx, '=', d.tx - 2, d.ty - 18, INK)
      }
      void sx; void sy
    }
    // partículas
    for (const p of parts) r(p.x, p.y, p.s, p.s, p.c)
  }

  function drawBubble() {
    if (!say.text) return
    if (say.ttl > 0 && say.t > say.ttl) { say.text = ''; return }
    const tw = textWidth(say.text), bw = tw + 10, bh = FONT_H + 9
    let bx = Math.round(m.x - bw / 2), by = Math.round(m.y - 86 - bh - 8 - (Math.sin(time * 4) > 0 ? 0 : 1))
    let tail = 'down'
    if (by < 4) { by = Math.round(m.y - 72); bx = Math.round(m.x - 34 - bw); tail = 'right' }
    bx = clamp(bx, 3, W - bw - 3); by = clamp(by, 3, H - bh - 3)
    r(bx + 1, by, bw - 2, bh, INK); r(bx, by + 1, bw, bh - 2, INK)
    r(bx + 1, by + 1, bw - 2, bh - 2, WHITE); r(bx + 2, by + 2, bw - 4, 1, WHITE)
    if (tail === 'down') { const tx = clamp(Math.round(m.x) - 2, bx + 3, bx + bw - 8); r(tx, by + bh, 5, 1, INK); r(tx + 1, by + bh + 1, 3, 1, INK); r(tx + 2, by + bh + 2, 1, 1, INK); r(tx + 1, by + bh - 1, 3, 1, WHITE); r(tx + 2, by + bh, 1, 1, WHITE) }
    else { r(bx + bw, by + bh / 2 - 2, 1, 5, INK); r(bx + bw + 1, by + bh / 2 - 1, 1, 3, INK); r(bx + bw + 2, by + bh / 2, 1, 1, INK) }
    drawText(ctx, say.text, bx + 5, by + 5, INK)
  }

  function drawPointer() {
    // flecha pixel hacia el botón de sonido mientras lo pide
    if (say.text === '¡ACTIVA EL SONIDO!' && !gotSound) {
      const n = 4
      for (let i = 0; i < n; i++) {
        const u = (i / n + time * 0.8) % 1
        const sx = m.x + 18, sy = m.y - 80
        r(lerp(sx, pointTarget.x - 8, u), lerp(sy, pointTarget.y + 8, u), 4, 4, u > 0.8 ? MID : INK)
      }
      const rr = Math.round(24 / SC) + 3 + (Math.floor(time * 3) % 3)
      for (let k = 0; k < 28; k++) { const an = (k / 28) * Math.PI * 2; if (k % 2 === 0) r(pointTarget.x + Math.cos(an) * rr, pointTarget.y + Math.sin(an) * rr, 2, 2, INK) }
      const a = Math.floor(time * 4) % 2
      r(pointTarget.x - 12 + a, pointTarget.y + 14 + a, 5, 1, INK); r(pointTarget.x - 12 + a, pointTarget.y + 14 + a, 1, 5, INK)
    }
    if (cue) {
      const bx = Math.round(cx), by = Math.round(H - 22 + Math.sin(time * 5) * 3)
      for (let i = 0; i < 6; i++) r(bx - 6 + i, by + i, 13 - i * 2, 1, INK)
      r(bx - 1, by - 8, 3, 8, INK)
    }
  }

  function render() {
    if (!bg) return
    ctx.drawImage(bg, 0, 0)
    // sombras de objetos
    drawPuddle()
    for (const b of blocks.filter((o) => o.kind !== 'crate')) drawBlock(b)
    for (const b of blocks.filter((o) => o.kind === 'crate')) drawBlock(b)
    drawPC()
    drawMascot()
    drawEffects()
    drawBubble()
    drawPointer()
  }

  // ── Bucle ──────────────────────────────────────────────────────────────────
  function step(dt: number) {
    time += dt
    // tweens
    for (let i = tweens.length - 1; i >= 0; i--) {
      const tw = tweens[i]; tw.t = Math.min(1, tw.t + dt / tw.dur)
      tw.o[tw.k] = lerp(tw.a, tw.b, tw.ease(tw.t))
      if (tw.t >= 1) tweens.splice(i, 1)
    }
    // guion
    if (gen) {
      let guard = 0
      while (guard++ < 4) {
        if (typeof wait === 'number') { wait -= dt; dt = 0; if (wait > 0) break }
        else if (!wait()) break
        const n = gen.next()
        if (n.done) { gen = null; break }
        wait = n.value
        if (typeof wait === 'number' && wait <= 0) continue
        if (typeof wait === 'number') break
      }
    }
    if (say.text) say.t += dt
    if (say.ttl > 0 && say.t > say.ttl) { say.text = ''; announce('') }
    ptr.vx *= Math.pow(0.02, dt); ptr.vy *= Math.pow(0.02, dt)
    updateMascot(dt)
    updatePlay(dt)
    updateBlocks(dt)
    for (let i = parts.length - 1; i >= 0; i--) {
      const p = parts[i]; p.life += dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt
      if (p.life > p.max || p.y > H + 4) parts.splice(i, 1)
    }
    puddle.on = puddle.k > 0.02
  }

  function frame(now: number) {
    raf = 0
    if (destroyed || !running) return
    const dt = Math.min(0.05, (now - last) / 1000 || 0.016); last = now
    step(dt); render()
    if (running && visible && !document.hidden) raf = requestAnimationFrame(frame)
  }
  function kick() { if (!raf && running && visible && !document.hidden && !opts.reduced) { last = performance.now(); raf = requestAnimationFrame(frame) } }

  // ── API pública ────────────────────────────────────────────────────────────
  async function load() {
    const base = '/mascota/escena'
    meta = await (await fetch(`${base}/meta.json`)).json()
    const names = ['antenna_b', 'antenna_a', 'torso', 'leg_l', 'leg_r', 'arm_l', 'arm_r', 'head', 'sparks']
    await Promise.all(names.map((n) => new Promise<void>((res) => { const im = new Image(); im.onload = () => res(); im.onerror = () => res(); im.src = `${base}/${n}.png`; imgs[n] = im })))
    ready = true
  }

  function resize() { if (!ready) return; layout(false); if (opts.reduced || !running) render() }

  async function start() {
    layout(true)
    await load()
    if (destroyed) return
    running = true
    if (opts.startDone || opts.reduced) { jumpToDone(); step(0.016); render(); if (opts.reduced) return }
    else { gen = director(); wait = 0 }
    kick()
  }

  return {
    start,
    resize,
    destroy() { destroyed = true; running = false; if (raf) cancelAnimationFrame(raf) },
    setVisible(v: boolean) { visible = v; if (v) kick() },
    visibilityChanged() { kick() },
    pointer(clientX: number, clientY: number, now: number) {
      const rc = canvas.getBoundingClientRect()
      pointerMove((clientX - rc.left) / SC, (clientY - rc.top) / SC, now)
    },
    pointerDown(clientX: number, clientY: number, now: number) {
      const rc = canvas.getBoundingClientRect(); const x = (clientX - rc.left) / SC, y = (clientY - rc.top) / SC
      ptr.vx = 0; ptr.vy = 0
      if (phase === 'play') for (const b of blocks) { if (b.live && !b.dying && Math.abs(b.x - x) < b.w / 2 + 6 && y > b.y - b.h - 6 && y < b.y + 2) { b.vy = -300; b.vx = Math.sign(m.x - b.x) * 140; b.grounded = false } }
      else if (phase === 'done' && Math.abs(x - m.x) < 30 && y > m.y - 92 && y < m.y + 4 && m.fall === 0 && m.cooldown <= 0) { m.leanV = (x < m.x ? 1 : -1) * 6 }
      void now
    },
    pointerLeave() { ptr.x = ptr.y = ptr.lx = ptr.ly = -999; ptr.vx = ptr.vy = 0 },
    setSound(on: boolean) {
      soundOn = on
      if (on) { try { const C = window.AudioContext ?? (window as any).webkitAudioContext; audio = audio ?? new C(); void audio!.resume() } catch { /* */ } }
      if (on) { gotSound = true; sfx.thanks() }
    },
    skip() { jumpToDone(); if (!running) return; kick() },
    isDone: () => phase === 'done',
  }
}
