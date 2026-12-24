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
        className="grid grid-cols-1 lg:grid-cols-2 items-center gap-10 px-[max(20px,5vw)] pt-[6vh] pb-[calc(22vh+32px)] lg:gap-12 lg:pt-[16vh] lg:pb-[10vh]"
        style={{ minHeight: '100vh' }}
      >
        <div>
          <p className="mb-5 lg:mb-7" style={{ fontSize: '0.75rem', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>Nosotros</p>
          <h1 className="font-display" style={{ fontWeight: 400, fontSize: 'clamp(2.5rem, 5vw, 5.5rem)', letterSpacing: '-0.04em', lineHeight: 1.05, maxWidth: '900px', margin: 0 }}>
            Creamos software que ayuda a los negocios a trabajar mejor.
          </h1>
          <p className="mt-6 lg:mt-10" style={{ maxWidth: '520px', fontSize: 'clamp(1.0625rem, 1.2vw, 1.25rem)', lineHeight: 1.6, color: '#4a4d5a' }}>
            Somos un equipo pequeño: hablas directo con quien diseña y programa tu sistema, de la primera idea a la entrega.
          </p>
        </div>
        <div className="h-[min(60svh,520px)] min-h-[380px] lg:h-[min(78vh,760px)] lg:min-h-[420px]">
          {later > 0 && <ParticlePortrait3D src="/nosotros/retrato.webp" depthSrc="/nosotros/depth.png" alt="Retrato en partículas 3D del fundador" />}
        </div>
      </section>
      {later > 1 && <NextPageBlock nextSlug="proyectos" nextName="Proyectos" href="/proyectos" />}
    </main>
  )
}
