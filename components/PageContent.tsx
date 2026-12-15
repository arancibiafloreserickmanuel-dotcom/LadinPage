'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { AnimatePresence, motion } from 'framer-motion'
import IntroSection from '@/components/sections/IntroSection'
import HeroSection from '@/components/sections/HeroSection'
import CategoriesSection from '@/components/sections/CategoriesSection'

export default function PageContent() {
  const returningValue = typeof window !== 'undefined'
    ? sessionStorage.getItem('isReturning') === 'true'
    : false

  const [introDone, setIntroDone] = useState(returningValue)
  const isReturning = returningValue
  const hasZoomReturn = typeof window !== 'undefined'
    ? sessionStorage.getItem('zoomScrollY') !== null
    : false
  const skipRef = useRef(false)

  if (typeof window !== 'undefined' && returningValue) {
    sessionStorage.removeItem('isReturning')
  }

  // ── Scroll control on mount ─────────────────────────────────────────────────
  useEffect(() => {
    const savedScrollY = sessionStorage.getItem('zoomScrollY')
    if (savedScrollY !== null) {

      history.scrollRestoration = 'manual'
      const y = parseInt(savedScrollY)
      window.scrollTo(0, y)
      setTimeout(() => window.scrollTo(0, y), 0)
      setTimeout(() => window.scrollTo(0, y), 100)

      setTimeout(() => {
        document.querySelectorAll('#back-overlay').forEach(el => {
          (el as HTMLElement).style.transition = 'opacity 0.2s ease-in';
          (el as HTMLElement).style.opacity = '0'
          setTimeout(() => el.remove(), 200)
        })

        const cards = document.getElementById('categories-section')
        if (cards) {
          cards.style.transition = 'opacity 0.3s ease-out'
          cards.style.opacity = '1'
        }

        const wrapper = document.getElementById('intro-hero-wrapper')
        if (wrapper) {
          wrapper.style.visibility = 'visible'
          wrapper.style.pointerEvents = 'auto'
        }

        sessionStorage.removeItem('zoomScrollY')
        sessionStorage.removeItem('zoomSlug')
        sessionStorage.removeItem('zoomRect')
        sessionStorage.removeItem('zoomImage')
      }, 1200)

    } else {
      if ('scrollRestoration' in history) {
        history.scrollRestoration = 'manual'
      }
      window.scrollTo(0, 0)
    }
  }, [])

  // ── Skip-intro detection ────────────────────────────────────────────────────
  useEffect(() => {
    if (new URLSearchParams(window.location.search).has('skip-intro')) {
      skipRef.current = true
      setIntroDone(true)
    }
  }, [])

  const handleIntroComplete = useCallback(() => setIntroDone(true), [])

  if (skipRef.current) {
    return (
      <>
        <div style={{ opacity: 1 }}>
          <HeroSection />
        </div>
        <CategoriesSection isReturning={hasZoomReturn} />
      </>
    )
  }

  return (
    <>
      <div
        id="intro-hero-wrapper"
        suppressHydrationWarning
        style={{
          visibility:    isReturning ? 'hidden' : 'visible',
          pointerEvents: isReturning ? 'none'   : 'auto',
        }}
      >
        <AnimatePresence>
          {!introDone && !isReturning && (
            <IntroSection key="intro" onComplete={handleIntroComplete} />
          )}
        </AnimatePresence>

        <motion.div
          suppressHydrationWarning
          initial={{ opacity: 0 }}
          animate={{ opacity: introDone ? 1 : 0 }}
          transition={{ duration: 0.8, ease: 'easeInOut' }}
        >
          <HeroSection />
        </motion.div>
      </div>

      <CategoriesSection isReturning={hasZoomReturn} />
    </>
  )
}
