import type { Metadata } from 'next'
import { categories, categoryMap } from '@/content/categories'
import { brandName } from '@/content/copy'
import CategoryPageClient from './CategoryPageClient'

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
    title: `${category.name} — ${brandName}`,
    description: `Software de gestión con IA para negocios de ${category.name}. ${category.businesses.length} soluciones disponibles.`,
  }
}

export default async function CategoriaPage({ params }: Props) {
  const { slug } = await params
  const category = categoryMap[slug] ?? null
  return <CategoryPageClient category={category} slug={slug} />
}
