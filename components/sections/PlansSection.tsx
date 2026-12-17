'use client'

import { useState } from 'react'
import { useMotionPreferences } from '@/lib/motion'
import { plansCopy, planTiers, type PlanModel } from '@/content/plans'
import { LiquidChoice } from '@/components/ui/LiquidToggle'
import RubikPlanCard from '@/components/sections/RubikPlanCard'

export default function PlansSection() {
  const [model, setModel] = useState<PlanModel>('unico')
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const float = !reduceMotion && !lowPerformance

  return (
    <section
      id="pricing-overview"
      aria-label="Planes"
      style={{ background: '#f0f1fa', padding: '14vh max(16px, 5vw) 12vh' }}
    >
      <div style={{ maxWidth: '1320px', margin: '0 auto' }}>
        <div style={{ textAlign: 'center' }}>
          <p style={{ margin: '0 0 20px', color: '#6b6f7b', fontSize: '0.7rem', letterSpacing: '-0.02em', textTransform: 'uppercase' }}>
            {plansCopy.eyebrow}
          </p>
          <h2 className="font-display" style={{ margin: 0, color: '#000000', fontSize: 'clamp(2.5rem, 5vw, 5rem)', fontWeight: 400, letterSpacing: '-0.04em', lineHeight: 1 }}>
            {plansCopy.title}
          </h2>
          <p style={{ margin: '20px auto 0', maxWidth: '520px', color: '#6b6f7b', fontSize: '1rem', lineHeight: 1.5 }}>
            {plansCopy.subtitle}
          </p>

          {/* Toggle líquido pago único / suscripción */}
          <LiquidChoice
            ariaLabel="Modelo de pago"
            value={model}
            onChange={(v) => setModel(v as PlanModel)}
            options={[{ value: 'unico', label: plansCopy.toggle.unico }, { value: 'suscripcion', label: plansCopy.toggle.suscripcion }]}
            style={{ marginTop: '36px' }}
          />
          <p style={{ margin: '14px 0 0', color: '#6b6f7b', fontSize: '0.85rem' }}>{plansCopy.toggleHint[model]}</p>
        </div>

        <div
          style={{
            marginTop: '56px',
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '24px',
            alignItems: 'start',
          }}
        >
          {planTiers.map((tier, i) => (
            <RubikPlanCard key={tier.id} tier={tier} model={model} float={float} delay={i * 130} side={i === planTiers.length - 1 ? -1 : 1} animate={!reduceMotion} variant={i} />
          ))}
        </div>

        <p style={{ margin: '40px 0 0', textAlign: 'center', color: '#000000', fontSize: '0.95rem' }}>{plansCopy.upgradeNote}</p>
        <ul style={{ margin: '20px 0 0', padding: 0, listStyle: 'none', display: 'flex', flexWrap: 'wrap', justifyContent: 'center', gap: '8px 28px' }}>
          {plansCopy.trust.map((t) => (
            <li key={t} style={{ color: '#6b6f7b', fontSize: '0.8rem', textTransform: 'uppercase', letterSpacing: '-0.01em' }}>+ {t}</li>
          ))}
        </ul>
        <p style={{ margin: '20px 0 0', textAlign: 'center', color: '#6b6f7b', fontSize: '0.75rem' }}>{plansCopy.footnote}</p>
      </div>
    </section>
  )
}
