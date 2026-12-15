'use client'

import { useRef, useEffect } from 'react'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'

interface GlowTitleProps {
  text: string
  style?: React.CSSProperties
  className?: string
}

// Mismo patrón que "ELIGE TU ÁREA" en CategoriesSection: palabra por palabra
// emerge al entrar al viewport, luego glow progresivo con delay por palabra,
// y al final el pulso continuo (.is-visible, definido en globals.css).
export default function GlowTitle({ text, style, className = 'font-display' }: GlowTitleProps) {
  const titleRef = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (!titleRef.current) return
    registerGSAPPlugins()

    const ctx = gsap.context(() => {
      const words = Array.from(titleRef.current!.querySelectorAll<HTMLSpanElement>('.word-inner'))
      if (!words.length) return
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      ScrollTrigger.create({
        trigger: titleRef.current as Element,
        start:   'top 88%',
        once:    true,
        onEnter: () => {
          gsap.to(words, {
            y: 0, opacity: 1,
            duration: 1.0, ease: 'power3.out', stagger: 0.16,
            onComplete: () => {
              words.forEach((el, i) => {
                const outer = el.parentElement
                if (outer) outer.style.overflow = 'visible'

                setTimeout(() => {
                  el.style.transition = 'text-shadow 1.2s ease-out'
                  el.style.textShadow = `
                    0 0 20px rgba(245,247,250,0.9),
                    0 0 40px rgba(245,247,250,0.6),
                    0 0 80px rgba(245,247,250,0.35),
                    0 0 120px rgba(245,247,250,0.15)
                  `
                  setTimeout(() => {
                    el.classList.add('is-visible')
                    el.style.transition = ''
                    el.style.textShadow = ''
                  }, 1200)
                }, i * 200)
              })
            },
          })
        },
      })
    }, titleRef)

    return () => ctx.revert()
  }, [])

  const words = text.split(' ')

  return (
    <h2
      ref={titleRef}
      aria-label={text}
      className={className}
      style={{
        margin:        0,
        padding:       0,
        fontWeight:    200,
        fontSize:      'clamp(2.25rem, 5.5vw, 5rem)',
        letterSpacing: '0.15em',
        lineHeight:    1.2,
        textTransform: 'uppercase',
        textAlign:     'center',
        ...style,
      }}
    >
      {words.map((word, i) => (
        <span key={i} className="word-outer">
          <span className="word-inner">{word}</span>
        </span>
      ))}
    </h2>
  )
}
