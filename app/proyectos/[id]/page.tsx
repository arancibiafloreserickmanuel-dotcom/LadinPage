import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import { projects, projectMap } from '@/content/projects'
import { brandName } from '@/content/copy'
import ProyectoDetalleClient from './ProyectoDetalleClient'

interface Props { params: Promise<{ id: string }> }

export function generateStaticParams() {
  return projects.map((p) => ({ id: p.id }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params
  const p = projectMap[id]
  return { title: p ? `${p.name} — ${brandName}` : `Proyecto no encontrado — ${brandName}` }
}

export default async function ProyectoPage({ params }: Props) {
  const { id } = await params
  const project = projectMap[id]
  if (!project) notFound()
  const idx = projects.findIndex((p) => p.id === id)
  const next = projects[idx + 1] ?? null
  return <ProyectoDetalleClient project={project} next={next ? { id: next.id, name: next.name } : null} />
}
