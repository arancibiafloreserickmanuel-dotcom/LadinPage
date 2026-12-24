'use client'

import { useEffect, useState } from 'react'
import NextPageBlock from '@/components/NextPageBlock'
import ParticlePortrait3D from '@/components/sections/ParticlePortrait3D'
import HandHero from '@/components/sections/mano/HandHero'
import AgentIntro from '@/components/sections/ser/AgentIntro'
import { stage } from '@/components/sections/ser/stage'

export default function NosotrosClient() {
  // el retrato y el fondo líquido de abajo se preparan cuando la entrada ya está lista
  const [later, setLater] = useState(0)
  useEffect(() => {
    let dead = false
    for (const step of [1, 2]) stage.next(() => { if (!dead) setLater(step) })
    return () => { dead = true }
  }, [])
  return (
    <main style={{ background: '#f0f1fa' }}>
      <AgentIntro />
      <HandHero />
      <section
        className="grid grid-cols-1 lg:grid-cols-2 items-center"
        style={{ minHeight: '100vh', gap: '48px', padding: '16vh max(16px, 5vw) 10vh' }}
      >
        <div>
          <p style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '-0.01em', margin: '0 0 28px' }}>Nosotros</p>
          <h1 className="font-display" style={{ fontWeight: 400, fontSize: 'clamp(2.5rem, 5vw, 5.5rem)', letterSpacing: '-0.04em', lineHeight: 1.05, maxWidth: '900px', margin: 0 }}>
            Creamos software que ayuda a los negocios a trabajar mejor.
          </h1>
          <p style={{ marginTop: '40px', maxWidth: '520px', fontSize: 'clamp(1rem, 1.2vw, 1.25rem)', lineHeight: 1.7, color: '#6b6f7b' }}>
            Somos un equipo pequeño. Aquí contaremos quiénes somos y cómo trabajamos.
          </p>
        </div>
        <div style={{ height: 'min(78vh, 760px)', minHeight: '420px' }}>
          {later > 0 && <ParticlePortrait3D src="/nosotros/retrato.webp" depthSrc="/nosotros/depth.png" alt="Retrato en partículas 3D del fundador" />}
        </div>
      </section>
      {later > 1 && <NextPageBlock nextSlug="proyectos" nextName="Proyectos" href="/proyectos" />}
    </main>
  )
}
