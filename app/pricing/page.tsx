'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { AnimatePresence, motion } from 'framer-motion'
import { categories } from '@/content/categories'
import { pricingIntakeCopy } from '@/content/copy'
import type { PricingBranch } from '@/content/pricing'
import { useMotionPreferences } from '@/lib/motion'
import GlassCard from '@/components/ui/GlassCard'
import PrimaryButton from '@/components/ui/PrimaryButton'
import PlansSection from '@/components/sections/PlansSection'
import FAQSection from '@/components/sections/FAQSection'

// Camino B (B1-F3): quien llega directo a /pricing sin haber elegido
// categoría antes responde este formulario corto — es obligatorio, no hay
// forma de ver el pricing sin pasar por acá.
// B1-F8 Pendiente 2: se agregó una tercera pregunta (tipo de negocio dentro
// de la categoría), oculta hasta elegir categoría — sus opciones dependen
// de qué categoría se eligió, así que no puede mostrarse antes.
export default function PricingPage() {
  return (
    <main style={{ background: '#f0f1fa' }}>
      <PlansSection />
      <FAQSection />
      <PricingIntake />
    </main>
  )
}

function PricingIntake() {
  const router = useRouter()
  const { reduceMotion } = useMotionPreferences()
  const [categorySlug, setCategorySlug] = useState('')
  const [negocio, setNegocio] = useState('')
  const [branch, setBranch] = useState<PricingBranch | ''>('')
  const [showError, setShowError] = useState(false)

  const selectedCategory = categories.find((c) => c.id === categorySlug) ?? null

  // Cambiar de categoría invalida el negocio elegido antes (pertenece a otra lista).
  useEffect(() => {
    setNegocio('')
  }, [categorySlug])

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault()
    if (!categorySlug || !negocio || !branch) {
      setShowError(true)
      return
    }
    router.push(`/pricing/${categorySlug}?branch=${branch}&negocio=${encodeURIComponent(negocio)}`)
  }

  return (
    <section
      style={{
        minHeight: '80vh',
        background: '#f0f1fa',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '4vh 6vw 14vh',
      }}
    >
      <GlassCard
        opacity={8}
        blur="lg"
        style={{ maxWidth: '480px', width: '100%', padding: '3rem 2.5rem' }}
      >
        <p
          className="font-display"
          style={{ color: '#6b6f7b', fontSize: '0.85rem', marginBottom: '0.5rem', textAlign: 'center' }}
        >
          {pricingIntakeCopy.subtitle}
        </p>
        <h1
          className="font-display"
          style={{ color: '#000000', fontWeight: 400, fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', textAlign: 'center', margin: '0 0 2.5rem' }}
        >
          {pricingIntakeCopy.title}
        </h1>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.75rem' }}>
          <label style={{ display: 'grid', gap: '0.6rem' }}>
            <span style={{ color: '#000000', fontSize: '0.9rem' }}>{pricingIntakeCopy.categoryLabel}</span>
            <select
              value={categorySlug}
              onChange={(e) => setCategorySlug(e.target.value)}
              style={{
                background: '#ffffff',
                border: '1px solid #e4e6ef',
                borderRadius: '18px',
                padding: '0.75rem 1rem',
                color: '#000000',
                fontSize: '0.95rem',
              }}
            >
              <option value="" disabled style={{ color: '#ffffff' }}>
                {pricingIntakeCopy.categoryPlaceholder}
              </option>
              {categories.map((c) => (
                <option key={c.id} value={c.id} style={{ color: '#ffffff' }}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>

          <AnimatePresence>
            {selectedCategory && (
              <motion.label
                key={selectedCategory.id}
                initial={reduceMotion ? false : { opacity: 0, height: 0 }}
                animate={{ opacity: 1, height: 'auto' }}
                exit={reduceMotion ? undefined : { opacity: 0, height: 0 }}
                transition={{ duration: 0.3, ease: 'easeOut' }}
                style={{ display: 'grid', gap: '0.6rem', overflow: 'hidden' }}
              >
                <span style={{ color: '#000000', fontSize: '0.9rem' }}>{pricingIntakeCopy.businessLabel}</span>
                <select
                  value={negocio}
                  onChange={(e) => setNegocio(e.target.value)}
                  style={{
                    background: '#ffffff',
                    border: '1px solid #e4e6ef',
                    borderRadius: '18px',
                    padding: '0.75rem 1rem',
                    color: '#000000',
                    fontSize: '0.95rem',
                  }}
                >
                  <option value="" disabled style={{ color: '#ffffff' }}>
                    {pricingIntakeCopy.businessPlaceholder}
                  </option>
                  {selectedCategory.businesses.map((b) => (
                    <option key={b.name} value={b.name} style={{ color: '#ffffff' }}>
                      {b.name}
                    </option>
                  ))}
                </select>
              </motion.label>
            )}
          </AnimatePresence>

          <div style={{ display: 'grid', gap: '0.6rem' }}>
            <span style={{ color: '#000000', fontSize: '0.9rem' }}>{pricingIntakeCopy.audienceLabel}</span>
            <div style={{ display: 'flex', gap: '0.75rem' }}>
              {(Object.keys(pricingIntakeCopy.audienceOptions) as PricingBranch[]).map((key) => {
                const isActive = branch === key
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={() => setBranch(key)}
                    aria-pressed={isActive}
                    style={{
                      flex: 1,
                      padding: '0.75rem 1rem',
                      borderRadius: '18px',
                      border: isActive ? '1px solid #000000' : '1px solid #e4e6ef',
                      background: isActive ? '#000000' : '#ffffff',
                      color: isActive ? '#ffffff' : '#6b6f7b',
                      fontSize: '0.88rem',
                      cursor: 'pointer',
                      transition: 'background 200ms ease, border 200ms ease, color 200ms ease',
                    }}
                  >
                    {pricingIntakeCopy.audienceOptions[key]}
                  </button>
                )
              })}
            </div>
          </div>

          {showError && (
            <p style={{ color: '#000000', fontSize: '0.85rem', textAlign: 'center', margin: 0 }}>
              {pricingIntakeCopy.requiredError}
            </p>
          )}

          <PrimaryButton type="submit" style={{ width: '100%', justifyContent: 'center' }}>
            {pricingIntakeCopy.submitButton}
          </PrimaryButton>
        </form>
      </GlassCard>
    </section>
  )
}
