import type { MetadataRoute } from 'next'

// TODO B1/F7: reemplazar por el dominio real cuando exista
const SITE_URL = 'https://tudominio.com'

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: '*',
      allow: '/',
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  }
}
