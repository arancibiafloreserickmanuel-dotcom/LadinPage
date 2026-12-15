/**
 * F7 — convierte todas las imágenes de public/imagenes/ a WebP y les da
 * nombres ASCII (sin acentos/&/comas) para evitar el bug del optimizador
 * de imágenes de Next.js con caracteres especiales en rutas locales
 * (confirmado con Lighthouse contra el build de producción: rutas con
 * "&" o acentos devuelven 400 en /_next/image, aunque el archivo estático
 * sirve bien). Usa el mismo slug determinístico que ya usa `id` en
 * categories.ts, así que las carpetas nuevas calzan 1:1.
 *
 * Re-correr: node scripts/convert-images-to-webp.mjs
 */

import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const PROJECT_ROOT = path.join(__dirname, '..')
const PUBLIC_ROOT = path.join(PROJECT_ROOT, 'public')
const CATEGORIES_FILE = path.join(PROJECT_ROOT, 'content', 'categories.ts')

function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

async function convertOne(oldRelPath, newRelPath) {
  const oldAbs = path.join(PUBLIC_ROOT, oldRelPath)
  const newAbs = path.join(PUBLIC_ROOT, newRelPath)
  fs.mkdirSync(path.dirname(newAbs), { recursive: true })
  await sharp(oldAbs).webp({ quality: 80 }).toFile(newAbs)
  return newRelPath
}

async function main() {
  const src = fs.readFileSync(CATEGORIES_FILE, 'utf-8')
  const match = src.match(/export const categories: Category\[\] = (\[[\s\S]*?\n\])\n/)
  if (!match) {
    console.error('[ERROR] No se pudo extraer el array de categories.ts')
    process.exit(1)
  }
  const categories = JSON.parse(match[1])

  // Solo se borran los archivos VIEJOS puntuales que quedaron reemplazados
  // (no carpetas enteras) — algunas subcarpetas de negocio tienen imágenes
  // extra (capturas del sistema) sin usar todavía en la app; no se tocan.
  const oldFilesToDelete = []

  for (const cat of categories) {
    const catSlug = cat.id
    const newCatDir = `imagenes/${catSlug}`

    if (cat.portada) {
      const oldRel = cat.portada.replace(/^\//, '')
      oldFilesToDelete.push(oldRel)
      const newRel = `/${newCatDir}/${catSlug}.webp`
      await convertOne(oldRel, newRel.replace(/^\//, ''))
      console.log(`  [portada] ${cat.name} → ${newRel}`)
      cat.portada = newRel
    }

    for (const biz of cat.businesses) {
      const oldRel = biz.image.replace(/^\//, '')
      oldFilesToDelete.push(oldRel)
      const bizSlug = slugify(biz.name)
      const newRel = `/${newCatDir}/${bizSlug}.webp`
      await convertOne(oldRel, newRel.replace(/^\//, ''))
      biz.image = newRel
    }
    console.log(`[OK] ${cat.name}: ${cat.businesses.length} negocios convertidos`)
  }

  const newSrc = src.replace(match[1], JSON.stringify(categories, null, 2))
  fs.writeFileSync(CATEGORIES_FILE, newSrc, 'utf-8')
  console.log(`\n[OK] categories.ts actualizado con rutas .webp ASCII-safe`)

  // Borrar solo los archivos PNG puntuales ya convertidos (no las carpetas)
  let deleted = 0
  for (const rel of oldFilesToDelete) {
    const abs = path.join(PUBLIC_ROOT, rel)
    if (fs.existsSync(abs)) {
      fs.rmSync(abs, { force: true })
      deleted++
    }
  }
  console.log(`[OK] ${deleted} archivos PNG originales eliminados (reemplazados por .webp)`)
}

main().catch((err) => {
  console.error('[ERROR]', err)
  process.exit(1)
})
