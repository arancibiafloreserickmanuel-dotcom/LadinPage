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
              words.forEach((el) => {
                const outer = el.parentElement
                if (outer) outer.style.overflow = 'visible'
                el.classList.add('is-visible')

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
        fontWeight:    400,
        fontSize:      'clamp(2.5rem, 6vw, 6.5rem)',
        letterSpacing: '-0.02em',
        lineHeight:    0.95,
        color:         '#000000',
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
