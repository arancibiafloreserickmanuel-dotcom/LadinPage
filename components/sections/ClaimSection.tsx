'use client'

import { useRef, useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { claimCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'

const WORD = {
  hidden:  { opacity: 0, y: 28 },
  visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: [0.22, 1, 0.36, 1] as const } },
}
const HEADLINE = {
  hidden:  {},
  visible: { transition: { staggerChildren: 0.08 } },
}

export default function ClaimSection() {
  const sectionRef = useRef<HTMLElement>(null)
  const [inView, setInView]   = useState(false)
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  useEffect(() => {
    const el = sectionRef.current
    if (!el) return
    const obs = new IntersectionObserver(
      ([entry]) => { if (entry.isIntersecting) { setInView(true); obs.disconnect() } },
      { threshold: 0.2 }
    )
    obs.observe(el)
    return () => obs.disconnect()
  }, [])

  const words = claimCopy.headline.split(' ')

  return (
    <section
      ref={sectionRef}
      className="bg-space flex flex-col items-center justify-center text-center px-6"
      style={{ paddingTop: '20vh', paddingBottom: '20vh', minHeight: '60vh' }}
    >
      {isReduced ? (
        // Reduce-motion: fade ensemble, no stagger
        <motion.h2
          className="font-display text-soft-white max-w-4xl"
          style={{
            fontWeight:    200,
            fontSize:      'clamp(2.5rem, 6vw, 7rem)',
            lineHeight:    1.05,
            letterSpacing: '-0.02em',
          }}
          initial={{ opacity: 0 }}
          animate={{ opacity: inView ? 1 : 0 }}
          transition={{ duration: 0.6 }}
        >
          {claimCopy.headline}
        </motion.h2>
      ) : (
        // Normal: word-by-word stagger
        <motion.h2
          className="font-display text-soft-white max-w-4xl"
          style={{
            fontWeight:    200,
            fontSize:      'clamp(2.5rem, 6vw, 7rem)',
            lineHeight:    1.05,
            letterSpacing: '-0.02em',
          }}
          variants={HEADLINE}
          initial="hidden"
          animate={inView ? 'visible' : 'hidden'}
        >
          {words.map((word, i) => (
            <motion.span
              key={i}
              variants={WORD}
              style={{ display: 'inline-block', marginRight: '0.28em' }}
            >
              {word}
            </motion.span>
          ))}
        </motion.h2>
      )}

      {/* Subheadline — delayed slightly after headline completes */}
      <motion.p
        className="text-silver-mist mt-8 max-w-2xl"
        style={{
          fontWeight: 400,
          fontSize:   'clamp(0.95rem, 1.2vw, 1.2rem)',
          lineHeight: 1.75,
        }}
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: inView ? 1 : 0, y: inView ? 0 : 16 }}
        transition={{ duration: 0.6, delay: isReduced ? 0.1 : words.length * 0.08 + 0.2, ease: 'easeOut' }}
      >
        {claimCopy.subheadline}
      </motion.p>
    </section>
  )
}
