'use client'

import { useRef, useEffect } from 'react'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import { howItWorksTitle, howItWorksSteps } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import GlowTitle from '@/components/ui/GlowTitle'

export default function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const stepRefs    = useRef<(HTMLDivElement | null)[]>([])
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  useEffect(() => {
    registerGSAPPlugins()
    const section = sectionRef.current
    const steps    = stepRefs.current.filter((s): s is HTMLDivElement => Boolean(s))
    if (!section || steps.length === 0) return

    const ctx = gsap.context(() => {
      if (isReduced) {
        gsap.fromTo(steps, { opacity: 0 }, {
          opacity: 1, duration: 0.5, stagger: 0.08,
          scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
        })
        return
      }
      gsap.set(steps, { opacity: 0, y: 40 })
      gsap.to(steps, {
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
      id="como-funciona"
      aria-label="Cómo funciona"
      style={{ backgroundColor: '#0A0A0F', padding: '15vh 8vw' }}
    >
      <div style={{ marginBottom: '10vh' }}>
        <GlowTitle text={howItWorksTitle} />
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-3"
        style={{ gap: '4vw', maxWidth: '1200px', margin: '0 auto', position: 'relative' }}
      >
        {/* Línea conectora — solo desktop, al 50% de altura de los pasos */}
        <div
          aria-hidden
          className="hidden md:block"
          style={{
            position: 'absolute',
            top:      '50%',
            left:     'calc(100% / 6)',
            right:    'calc(100% / 6)',
            height:   '1px',
            background: 'rgba(255,255,255,0.06)',
            zIndex:   0,
          }}
        />

        {howItWorksSteps.map((step, i) => (
          <div
            key={step.title}
            ref={(el) => { stepRefs.current[i] = el }}
            style={{ position: 'relative', textAlign: 'center', zIndex: 1 }}
          >
            {/* Número grande de fondo */}
            <p
              aria-hidden
              className="font-display"
              style={{
                position:      'absolute',
                top:           '-2.5rem',
                left:          '50%',
                transform:     'translateX(-50%)',
                fontSize:      '8rem',
                fontWeight:    700,
                color:         '#94a3b8',
                opacity:       0.06,
                margin:        0,
                lineHeight:    1,
                userSelect:    'none',
                pointerEvents: 'none',
              }}
            >
              {step.number}
            </p>

            <h3
              className="font-display"
              style={{ position: 'relative', color: '#F5F7FA', fontWeight: 300, fontSize: '1.4rem', margin: '64px 0 12px' }}
            >
              {step.title}
            </h3>
            <p style={{ position: 'relative', color: '#94a3b8', fontWeight: 300, fontSize: '0.95rem', lineHeight: 1.7, maxWidth: '320px', margin: '0 auto' }}>
              {step.description}
            </p>
          </div>
        ))}
      </div>
    </section>
  )
}
