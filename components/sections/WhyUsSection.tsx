'use client'

import { useRef, useEffect } from 'react'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import { whyUsTitle, whyUsPoints } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import GlowTitle from '@/components/ui/GlowTitle'
import GlassCard from '@/components/ui/GlassCard'

export default function WhyUsSection() {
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
          opacity: 1, duration: 0.5, stagger: 0.08,
          scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
        })
        return
      }
      gsap.set(cards, { opacity: 0, y: 40 })
      gsap.to(cards, {
        opacity: 1, y: 0,
        duration: 0.8, stagger: 0.12, ease: 'power2.out',
        scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
      })
    }, section)

    return () => ctx.revert()
  }, [isReduced])

  return (
    <section
      ref={sectionRef}
      id="hecho-para-ti"
      aria-label="Hecho para ti"
      style={{ backgroundColor: '#0A0A0F', padding: '15vh 8vw' }}
    >
      <div style={{ marginBottom: '10vh' }}>
        <GlowTitle text={whyUsTitle} />
      </div>

      <div
        className="grid grid-cols-1 sm:grid-cols-2"
        style={{ gap: '24px', maxWidth: '900px', margin: '0 auto' }}
      >
        {whyUsPoints.map((point, i) => (
          <GlassCard
            key={point.title}
            opacity={5}
            blur="md"
            ref={(el) => { cardRefs.current[i] = el }}
            style={{ padding: '32px' }}
          >
            <h3
              className="font-display"
              style={{ color: '#F5F7FA', fontWeight: 200, fontSize: '1.25rem', margin: '0 0 12px' }}
            >
              {point.title}
            </h3>
            <p style={{ color: '#94a3b8', fontWeight: 300, fontSize: '0.9rem', lineHeight: 1.7, margin: 0 }}>
              {point.description}
            </p>
          </GlassCard>
        ))}
      </div>
    </section>
  )
}
