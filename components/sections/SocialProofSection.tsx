'use client'

import { useRef, useEffect } from 'react'
import Image from 'next/image'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import { socialProofCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import GlowTitle from '@/components/ui/GlowTitle'

export default function SocialProofSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const cardRefs    = useRef<(HTMLDivElement | null)[]>([])
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  useEffect(() => {
    registerGSAPPlugins()
    const section = sectionRef.current
    const cards    = cardRefs.current.filter((c): c is HTMLDivElement => Boolean(c))
    if (!section || cards.length === 0) return

    const ctx = gsap.context(() => {
      if (isReduced) {
        gsap.fromTo(cards, { opacity: 0 }, {
          opacity: 1, duration: 0.5, stagger: 0.1,
          scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
        })
        return
      }
      gsap.set(cards, { opacity: 0, y: 40 })
      gsap.to(cards, {
        opacity: 1, y: 0,
        duration: 0.8, stagger: 0.15, ease: 'power2.out',
        scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
      })
    }, section)

    return () => ctx.revert()
  }, [isReduced])

  return (
    <section
      ref={sectionRef}
      id="proyectos-reales"
      aria-label="Proyectos reales"
      style={{ backgroundColor: '#0A0A0F', padding: '15vh 8vw' }}
    >
      <div style={{ marginBottom: '10vh' }}>
        <GlowTitle text={socialProofCopy.title} />
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-2"
        style={{ gap: '32px', maxWidth: '1100px', margin: '0 auto' }}
      >
        {socialProofCopy.caseStudies.map((project, i) => (
          <div
            key={project.name}
            ref={(el) => { cardRefs.current[i] = el }}
            style={{
              borderRadius: '20px',
              overflow:     'hidden',
              border:       '1px solid rgba(255,255,255,0.08)',
              background:   'rgba(255,255,255,0.02)',
            }}
          >
            {/* Imagen — si no hay captura real, gradiente con el nombre */}
            <div
              style={{
                position:   'relative',
                height:     '220px',
                display:    'flex',
                alignItems: 'center',
                justifyContent: 'center',
                background: project.image
                  ? undefined
                  : 'linear-gradient(135deg, rgba(29,111,238,0.18) 0%, rgba(124,58,237,0.14) 100%)',
              }}
            >
              {project.image ? (
                <Image src={project.image} alt={project.name} fill className="object-cover" />
              ) : (
                <p
                  className="font-display"
                  style={{
                    color:         '#F5F7FA',
                    fontWeight:    300,
                    fontSize:      'clamp(1.4rem, 2.5vw, 2rem)',
                    textAlign:     'center',
                    padding:       '0 24px',
                    margin:        0,
                    letterSpacing: '0.02em',
                  }}
                >
                  {project.name}
                </p>
              )}
            </div>

            <div style={{ padding: '28px 32px 32px' }}>
              <p style={{ color: '#7BAAFF', fontSize: '0.75rem', letterSpacing: '0.15em', textTransform: 'uppercase', margin: '0 0 8px' }}>
                {project.category}
              </p>
              <h3
                className="font-display"
                style={{ color: '#F5F7FA', fontWeight: 300, fontSize: '1.3rem', margin: '0 0 12px' }}
              >
                {project.name}
              </h3>
              <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6, margin: 0 }}>
                {project.description}
              </p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}
