'use client'

import { useEffect, useRef } from 'react'

// Ondas de agua en toda la página: simulación de ondas (altura) que reacciona al cursor
// y se dibuja como luces/sombras de refracción sobre el contenido. No bloquea clics.
export default function WaterRipples() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (!canvas) return
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return

    const GW = 260
    let GH = 146
    let a = new Float32Array(GW * GH)
    let b = new Float32Array(GW * GH)
    let img = ctx.createImageData(GW, GH)
    const resize = () => {
      GH = Math.max(40, Math.round((GW * window.innerHeight) / window.innerWidth))
      a = new Float32Array(GW * GH); b = new Float32Array(GW * GH)
      canvas.width = GW; canvas.height = GH
      img = ctx.createImageData(GW, GH)
    }
    resize()
    window.addEventListener('resize', resize)

    let lx = -1, ly = -1, energy = 0, raf = 0, running = false
    const splash = (x: number, y: number, amp: number) => {
      const cx = Math.round((x / window.innerWidth) * GW)
      const cy = Math.round((y / window.innerHeight) * GH)
      for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) {
        const xx = cx + i, yy = cy + j
        if (xx < 1 || yy < 1 || xx >= GW - 1 || yy >= GH - 1) continue
        const f = Math.exp(-(i * i + j * j) / 1.8)
        a[yy * GW + xx] += amp * f
      }
    }
    const onMove = (e: PointerEvent) => {
      if (lx >= 0) {
        const dx = e.clientX - lx, dy = e.clientY - ly
        const dist = Math.hypot(dx, dy)
        const steps = Math.min(8, Math.ceil(dist / 14))
        for (let s = 1; s <= steps; s++) splash(lx + (dx * s) / steps, ly + (dy * s) / steps, Math.min(dist, 40) * 0.12)
        energy = 1
      }
      lx = e.clientX; ly = e.clientY
      if (!running) { running = true; raf = requestAnimationFrame(tick) }
    }
    const onLeave = () => { lx = -1 }
    window.addEventListener('pointermove', onMove, { passive: true })
    document.addEventListener('pointerleave', onLeave)

    // Paso fijo de 60 Hz: la duración del efecto no depende de los Hz de la pantalla.
    // Amortiguación 0.91, salpicadura pequeña: las ondas tardan ~1.2 s en apagarse tras dejar de mover el cursor.
    const STEP = 1000 / 60
    let acc = 0, last = 0, idle = 0, maxH = 0
    const step = () => {
      let maxH = 0
      for (let y = 1; y < GH - 1; y++) {
        for (let x = 1; x < GW - 1; x++) {
          const i = y * GW + x
          const v = (2 * a[i] - b[i] + 0.16 * (a[i - 1] + a[i + 1] + a[i - GW] + a[i + GW] - 4 * a[i])) * 0.91
          b[i] = v
          const av = v < 0 ? -v : v
          if (av > maxH) maxH = av
        }
      }
      const t = a; a = b; b = t
      return maxH
    }
    const tick = (now: number) => {
      if (!last) last = now
      acc += Math.min(now - last, 100); last = now
      while (acc >= STEP) { maxH = step(); acc -= STEP; idle++ }
      // sombreado: pendiente de la superficie → luz / sombra
      const d = img.data
      for (let y = 1; y < GH - 1; y++) {
        for (let x = 1; x < GW - 1; x++) {
          const i = y * GW + x
          const s = ((a[i - 1] - a[i + 1]) + (a[i - GW] - a[i + GW])) * 0.09
          const o = i * 4
          const k = Math.max(-0.2, Math.min(0.2, s))
          if (k > 0) { d[o] = 255; d[o + 1] = 255; d[o + 2] = 255; d[o + 3] = k * 200 }
          else { d[o] = 40; d[o + 1] = 30; d[o + 2] = 90; d[o + 3] = -k * 150 }
        }
      }
      ctx.putImageData(img, 0, 0)
      if (maxH < 0.012 && energy <= 0) { running = false; last = 0; acc = 0; maxH = 0; ctx.clearRect(0, 0, GW, GH); return }
      energy = Math.max(0, energy - 0.02)
      raf = requestAnimationFrame(tick)
    }
    void idle

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('resize', resize)
      window.removeEventListener('pointermove', onMove)
      document.removeEventListener('pointerleave', onLeave)
    }
  }, [])

  return (
    <canvas
      ref={ref}
      aria-hidden
      style={{ position: 'fixed', inset: 0, width: '100vw', height: '100vh', pointerEvents: 'none', zIndex: 9990 }}
    />
  )
}
