'use client'

import { useRef, useEffect } from 'react'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import { securityTitle, securityPoints } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import GlowTitle from '@/components/ui/GlowTitle'
import GlassCard from '@/components/ui/GlassCard'

// Sección sobria — vende con seriedad, no con efectos. GlassCard pequeña
// por punto, sin glow decorativo extra; solo el título comparte el patrón general.
export default function SecuritySection() {
  const sectionRef = useRef<HTMLElement>(null)
  const pointRefs   = useRef<(HTMLDivElement | null)[]>([])
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  useEffect(() => {
    registerGSAPPlugins()
    const section = sectionRef.current
    const points   = pointRefs.current.filter((p): p is HTMLDivElement => Boolean(p))
    if (!section || points.length === 0) return

    const ctx = gsap.context(() => {
      if (isReduced) {
        gsap.fromTo(points, { opacity: 0 }, {
          opacity: 1, duration: 0.5, stagger: 0.08,
          scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
        })
        return
      }
      gsap.set(points, { opacity: 0, y: 24 })
      gsap.to(points, {
        opacity: 1, y: 0,
        duration: 0.7, stagger: 0.12, ease: 'power2.out',
        scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
      })
    }, section)

    return () => ctx.revert()
  }, [isReduced])

  return (
    <section
      ref={sectionRef}
      id="seguridad"
      aria-label="Seguridad"
      style={{ backgroundColor: '#f0f1fa', padding: '14vh 8vw' }}
    >
      <div style={{ marginBottom: '9vh' }}>
        <GlowTitle text={securityTitle} />
      </div>

      <div
        className="grid grid-cols-1 md:grid-cols-3"
        style={{ gap: '32px', maxWidth: '1000px', margin: '0 auto' }}
      >
        {securityPoints.map((point, i) => (
          <GlassCard
            key={point.title}
            opacity={5}
            blur="sm"
            ref={(el) => { pointRefs.current[i] = el }}
            style={{ padding: '28px 24px', textAlign: 'center' }}
          >
            <p aria-hidden style={{ fontSize: '1.5rem', fontWeight: 500, margin: '0 0 14px', color: '#000000' }}>
              +
            </p>
            <h3
              className="font-display"
              style={{ color: '#000000', fontWeight: 400, fontSize: '1.1rem', margin: '0 0 8px' }}
            >
              {point.title}
            </h3>
            <p style={{ color: '#6b6f7b', fontWeight: 400, fontSize: '0.85rem', lineHeight: 1.6, margin: '0 auto', maxWidth: '260px' }}>
              {point.description}
            </p>
          </GlassCard>
        ))}
      </div>
    </section>
  )
}
