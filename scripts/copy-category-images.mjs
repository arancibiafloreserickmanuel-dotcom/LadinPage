/**
 * Copia imágenes de categorías de D:\Saas\imagenes\ a public\imagenes\
 * preservando la estructura de carpetas.
 * Excluye: admin, Ladinpage (son videos del hero).
 * No convierte a WebP aquí — Next.js Image las optimiza on-the-fly al servir.
 *
 * Re-correr: node scripts/copy-category-images.mjs
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const SRC_ROOT  = 'D:\\Saas\\imagenes'
const DEST_ROOT = path.join(__dirname, '..', 'public', 'imagenes')

const EXCLUDE = new Set(['admin', 'ladinpage'])
const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif'])

function isImage(filename) {
  return IMAGE_EXTS.has(path.extname(filename).toLowerCase())
}

function shouldExclude(name) {
  return EXCLUDE.has(name.toLowerCase()) || /admin/i.test(name)
}

function copyDir(src, dest) {
  fs.mkdirSync(dest, { recursive: true })
  const entries = fs.readdirSync(src, { withFileTypes: true })
  let copied = 0

  for (const entry of entries) {
    if (shouldExclude(entry.name)) continue

    const srcPath  = path.join(src, entry.name)
    const destPath = path.join(dest, entry.name)

    if (entry.isDirectory()) {
      copied += copyDir(srcPath, destPath)
    } else if (entry.isFile() && isImage(entry.name)) {
      fs.copyFileSync(srcPath, destPath)
      copied++
    }
  }
  return copied
}

if (!fs.existsSync(SRC_ROOT)) {
  console.error(`[ERROR] Source not found: ${SRC_ROOT}`)
  process.exit(1)
}

const entries = fs.readdirSync(SRC_ROOT, { withFileTypes: true })
let totalCopied = 0

for (const entry of entries) {
  if (!entry.isDirectory()) continue
  if (shouldExclude(entry.name)) {
    console.log(`  [skip] ${entry.name}`)
    continue
  }
  const src  = path.join(SRC_ROOT, entry.name)
  const dest = path.join(DEST_ROOT, entry.name)
  const count = copyDir(src, dest)
  totalCopied += count
  console.log(`  [ok]   ${entry.name}: ${count} imágenes`)
}

console.log(`\n[OK] ${totalCopied} imágenes copiadas a public/imagenes/`)
