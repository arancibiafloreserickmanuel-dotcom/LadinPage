/**
 * Generator: lee D:\Saas\imagenes\ y escribe content/categories.ts
 *
 * Reglas:
 *  - La imagen cuyo nombre (sin extensión) coincide EXACTO con el nombre
 *    de la carpeta = portada de categoría.
 *  - Las demás imágenes directas de la carpeta = negocios.
 *  - Las subcarpetas: si contienen una imagen con su mismo nombre = ese es
 *    el negocio (la imagen portada del negocio es <subcarpeta>/<subcarpeta>.ext).
 *  - EXCLUIR cualquier carpeta/imagen que contenga "admin" (case-insensitive).
 *  - EXCLUIR la carpeta "Ladinpage" (son los videos del hero, no categorías).
 *
 * Para re-correr: node scripts/generate-categories.mjs
 */

import fs from 'fs'
import path from 'path'
import { fileURLToPath } from 'url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const IMAGES_ROOT = 'D:\\Saas\\imagenes'
const OUTPUT_FILE = path.join(__dirname, '..', 'content', 'categories.ts')

const IMAGE_EXTS = new Set(['.png', '.jpg', '.jpeg', '.webp', '.avif', '.gif'])

function isImage(filename) {
  return IMAGE_EXTS.has(path.extname(filename).toLowerCase())
}

function slugify(name) {
  return name
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
}

function shouldExclude(name) {
  return /admin/i.test(name)
}

function scanCategories(root) {
  const entries = fs.readdirSync(root, { withFileTypes: true })

  const categoryDirs = entries.filter(
    (e) =>
      e.isDirectory() &&
      !shouldExclude(e.name) &&
      e.name.toLowerCase() !== 'ladinpage'
  )

  const categories = []

  for (const dir of categoryDirs) {
    const catPath = path.join(root, dir.name)
    const catName = dir.name

    const children = fs.readdirSync(catPath, { withFileTypes: true })

    let portada = null
    const businesses = []

    for (const child of children) {
      if (shouldExclude(child.name)) continue

      if (child.isFile() && isImage(child.name)) {
        const nameWithoutExt = path.basename(child.name, path.extname(child.name))
        const rel = '/' + path.join('imagenes', catName, child.name).replace(/\\/g, '/')

        if (nameWithoutExt === catName) {
          portada = { name: nameWithoutExt, path: rel }
        } else {
          businesses.push({ name: nameWithoutExt, image: rel })
        }
      } else if (child.isDirectory() && !shouldExclude(child.name)) {
        // Subcarpeta: buscar imagen con el mismo nombre que la subcarpeta
        const subName = child.name
        const subPath = path.join(catPath, subName)
        const subFiles = fs.readdirSync(subPath, { withFileTypes: true })

        const match = subFiles.find(
          (f) =>
            f.isFile() &&
            isImage(f.name) &&
            path.basename(f.name, path.extname(f.name)) === subName
        )

        if (match) {
          const rel = '/' + path
            .join('imagenes', catName, subName, match.name)
            .replace(/\\/g, '/')
          businesses.push({ name: subName, image: rel })
        }
      }
    }

    if (!portada) {
      console.warn(`[WARN] No portada found for category: "${catName}"`)
    }

    categories.push({
      id: slugify(catName),
      name: catName,
      portada: portada?.path ?? null,
      businesses: businesses.sort((a, b) => a.name.localeCompare(b.name)),
    })
  }

  return categories.sort((a, b) => a.name.localeCompare(b.name))
}

function generate() {
  if (!fs.existsSync(IMAGES_ROOT)) {
    console.error(`[ERROR] Images root not found: ${IMAGES_ROOT}`)
    process.exit(1)
  }

  const categories = scanCategories(IMAGES_ROOT)

  const totalBusinesses = categories.reduce((acc, c) => acc + c.businesses.length, 0)

  console.log(`[INFO] Found ${categories.length} categories, ${totalBusinesses} businesses total`)
  categories.forEach((c) =>
    console.log(`  • ${c.name}: portada=${c.portada ? 'ok' : 'MISSING'}, businesses=${c.businesses.length}`)
  )

  const ts = `// AUTO-GENERATED — run: node scripts/generate-categories.mjs
// Source: D:\\Saas\\imagenes\\
// Last generated: ${new Date().toISOString()}

export interface Business {
  name: string
  /** Relative path from project root, starts with "imagenes/..." */
  image: string
}

export interface Category {
  id: string
  name: string
  /** Portada image path — same-name image as the folder */
  portada: string | null
  businesses: Business[]
}

export const categories: Category[] = ${JSON.stringify(categories, null, 2)}

export const categoryMap = Object.fromEntries(
  categories.map((c) => [c.id, c])
) satisfies Record<string, Category>

export const CATEGORY_COUNT = ${categories.length}
export const BUSINESS_COUNT = ${totalBusinesses}
`

  fs.writeFileSync(OUTPUT_FILE, ts, 'utf-8')
  console.log(`[OK] Written to ${OUTPUT_FILE}`)
}

generate()
