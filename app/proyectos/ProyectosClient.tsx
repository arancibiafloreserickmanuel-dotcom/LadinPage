'use client'

import { projects } from '@/content/projects'
import NextPageBlock from '@/components/NextPageBlock'
import ProjectRoom from '@/components/sections/ProjectRoom'

export default function ProyectosClient() {
  // Una sala, dos proyectos. Al añadir un tercero hará falta otra sala (ver VISION_FUTURA.md).
  const [left, right] = projects
  return (
    <main style={{ background: '#e6e4e1' }}>
      <ProjectRoom left={left} right={right} />
      <NextPageBlock nextSlug="contacto" nextName="Contáctanos" href="/contacto" />
    </main>
  )
}
