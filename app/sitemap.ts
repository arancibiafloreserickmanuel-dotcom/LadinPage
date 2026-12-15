import type { MetadataRoute } from 'next'
import { categories } from '@/content/categories'

// TODO B1/F7: reemplazar por el dominio real cuando exista
const SITE_URL = 'https://tudominio.com'

export default function sitemap(): MetadataRoute.Sitemap {
  const categoryRoutes: MetadataRoute.Sitemap = categories.flatMap((c) => [
    { url: `${SITE_URL}/categoria/${c.id}`, changeFrequency: 'weekly', priority: 0.8 },
    { url: `${SITE_URL}/pricing/${c.id}`, changeFrequency: 'weekly', priority: 0.7 },
  ])

  return [
    { url: SITE_URL, changeFrequency: 'weekly', priority: 1 },
    ...categoryRoutes,
  ]
}
