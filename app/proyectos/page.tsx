import type { Metadata } from 'next'
import { brandName } from '@/content/copy'
import ProyectosClient from './ProyectosClient'

export const metadata: Metadata = { title: `Proyectos — ${brandName}` }

export default function ProyectosPage() {
  return <ProyectosClient />
}
