'use client'

import Link from 'next/link'
import Image from 'next/image'
import { projects } from '@/content/projects'
import NextPageBlock from '@/components/NextPageBlock'
import { playSfx } from '@/lib/sfx'

export default function ProyectosClient() {
  return (
    <main style={{ background: '#f0f1fa' }}>
      <section style={{ paddingTop: '18vh' }}>
        <h1 className="font-display" style={{ margin: 0, padding: '0 24px 80px', textAlign: 'center', fontWeight: 400, fontSize: 'clamp(2.75rem, 7vw, 7rem)', letterSpacing: '-0.04em', lineHeight: 1 }}>
          Proyectos
        </h1>
        <div
          className="grid grid-cols-1 sm:grid-cols-2 max-w-[1600px] mx-auto pb-24"
          style={{ gap: '56px 24px', paddingLeft: 'max(16px, 5vw)', paddingRight: 'max(16px, 5vw)' }}
        >
          {projects.map((p) => (
            <Link key={p.id} href={`/proyectos/${p.id}`} onClick={() => playSfx('project-open', { gap: 400 })} style={{ display: 'block', color: '#000' }}>
              <div className="relative overflow-hidden w-full" style={{ borderRadius: '24px', aspectRatio: '1.54 / 1', background: '#e4e6ef' }}>
                {(p.cover ?? p.images[0]) && (
                  <Image src={(p.cover ?? p.images[0])!} alt={p.name} fill sizes="(max-width: 639px) 100vw, 700px" className="object-cover object-center" />
                )}
              </div>
              <div style={{ paddingTop: '40px' }}>
                <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '-0.01em', margin: 0 }}>{p.tags.join(' • ')}</p>
                <p className="font-display" style={{ fontWeight: 400, fontSize: 'clamp(1.5rem, 2.6vw, 2.25rem)', lineHeight: 1.1, letterSpacing: '-0.03em', margin: '6px 0 0' }}>{p.name}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
      <NextPageBlock nextSlug="contacto" nextName="Contáctanos" href="/contacto" />
    </main>
  )
}
