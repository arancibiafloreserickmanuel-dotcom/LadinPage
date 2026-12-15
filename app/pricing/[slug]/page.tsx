import type { Metadata } from 'next'
import { Suspense } from 'react'
import { categories, categoryMap } from '@/content/categories'
import { brandName } from '@/content/copy'
import PricingPageClient from './PricingPageClient'

interface Props {
  params: Promise<{ slug: string }>
}

export function generateStaticParams() {
  return categories.map((c) => ({ slug: c.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const category = categoryMap[slug] ?? null
  if (!category) return { title: `Categoría no encontrada — ${brandName}` }
  return {
    title: `Precios para ${category.name} — ${brandName}`,
    description: `Planes y precios del sistema de gestión con IA para negocios de ${category.name}.`,
  }
}

export default async function PricingPage({ params }: Props) {
  const { slug } = await params
  const category = categoryMap[slug] ?? null
  return (
    // useSearchParams() en PricingPageClient (para leer ?branch=) requiere
    // un límite de Suspense en páginas prerenderizadas estáticamente.
    <Suspense fallback={null}>
      <PricingPageClient category={category} slug={slug} />
    </Suspense>
  )
}
