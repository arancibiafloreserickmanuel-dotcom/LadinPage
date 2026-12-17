'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { AnimatePresence } from 'framer-motion'
import PixelIntro from '@/components/sections/PixelIntro'
import PhoneWorldSection from '@/components/sections/PhoneWorldSection'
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

  // La intro es ahora la escena pixel de la mascota (PixelIntro): una pantalla completa propia,
  // antes de "Elige tu área". El mundo (frames) va después de las áreas.
  const skipFromUrl = typeof window !== 'undefined' && new URLSearchParams(window.location.search).has('skip-intro')
  const startDone = skipFromUrl || skipRef.current || isReturning || hasZoomReturn

  return (
    <>
      <PixelIntro startDone={startDone} />
      <CategoriesSection isReturning={hasZoomReturn} />

      {/* Mundo (frames con scroll): después de las áreas y antes de los planes */}
      <PhoneWorldSection />
    </>
  )
}
