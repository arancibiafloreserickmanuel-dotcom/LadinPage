// content/media.ts — Rutas y metadatos de frames para scroll-scrubbing
// Generado con: npm run extract-frames  (scripts/extract-frames.ps1)
// Última extracción: 2026-07-01 · fps=12 · ffmpeg 8.1.2

// ── Nomenclatura de frames ────────────────────────────────────────────────────
// Todos los frames siguen el patrón: /frames/<sección>/<tamaño>/f_%04d.webp
// Tamaños: desktop (1920px ancho) | mobile (1080px ancho)
// Hero: numeración continua f_0001 … f_0171

export const FPS = 12

// ── INTRO ─────────────────────────────────────────────────────────────────────
export const introMedia = {
  desktop: {
    dir:         '/frames/intro/desktop',
    pattern:     '/frames/intro/desktop/f_%04d.webp',
    totalFrames: 73,
    sizeMB:      0.94,
  },
  mobile: {
    dir:         '/frames/intro/mobile',
    pattern:     '/frames/intro/mobile/f_%04d.webp',
    totalFrames: 73,
    sizeMB:      0.35,
  },
  staticFallback: '/frames/intro/desktop/f_0001.webp',
  sourceVideo: 'D:\\Saas\\imagenes\\Ladinpage\\Intro.mp4',
}

// ── HERO — secuencia continua f_0001→f_0171 ──────────────────────────────────
export const heroMedia = {
  desktop: {
    dir:         '/frames/hero/desktop',
    pattern:     '/frames/hero/desktop/f_%04d.webp',
    totalFrames: 171,
    sizeMB:      16.53,
  },
  mobile: {
    dir:         '/frames/hero/mobile',
    pattern:     '/frames/hero/mobile/f_%04d.webp',
    totalFrames: 171,
    sizeMB:      4.96,
  },
  staticFallback: '/frames/hero/desktop/f_0001.webp',
}

// ── Assets adicionales Ladinpage ─────────────────────────────────────────────
export const brandAssets = {
  ia:       'D:\\Saas\\imagenes\\Ladinpage\\IA.png',
  iaIphone: 'D:\\Saas\\imagenes\\Ladinpage\\IA Iphone.png',
}
