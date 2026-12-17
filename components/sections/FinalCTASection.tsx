'use client'

import { useState } from 'react'
import { ctaTitle, ctaSubtitle, contactPlaceholders } from '@/content/copy'
import { briefCopy } from '@/content/brief'
import BriefWizard from '@/components/brief/BriefWizard'
import GlowTitle from '@/components/ui/GlowTitle'
import DemoButton from '@/components/ui/DemoButton'

export default function FinalCTASection() {
  const [briefOpen, setBriefOpen] = useState(false)
  return (
    <section
      id="cta-final"
      aria-label="Llamado a la acción final"
      style={{
        backgroundColor: '#f0f1fa',
        minHeight:       '90vh',
        display:         'flex',
        flexDirection:   'column',
        alignItems:      'center',
        justifyContent:  'center',
        textAlign:       'center',
        padding:         '10vh 8vw',
      }}
    >
      <GlowTitle text={ctaTitle} />

      <p style={{ color: '#6b6f7b', fontSize: '1.05rem', marginTop: '1.75rem', marginBottom: '3rem' }}>
        {ctaSubtitle}
      </p>

      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '1.25rem' }}>
        {/* Precio tachado + GRATIS (marketing) */}
        <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, color: '#6b6f7b', fontSize: '0.95rem' }}>
          <span>Demo personalizada</span>
          <span style={{ textDecoration: 'line-through', textDecorationColor: '#e5412d', textDecorationThickness: '2px' }}>{briefCopy.regularPrice}</span>
          <span style={{ background: '#000', color: '#fff', borderRadius: 87.5, padding: '4px 14px', fontSize: '0.85rem' }}>{briefCopy.free}</span>
        </div>
        <DemoButton onClick={() => setBriefOpen(true)} />

        {/* TODO B1: número de WhatsApp real */}
        <a
          href={contactPlaceholders.whatsappHref}
          target="_blank"
          rel="noopener noreferrer"
          style={{
            background: 'transparent',
            border:     'none',
            color:      '#6b6f7b',
            fontSize:   '0.9rem',
            textDecoration: 'none',
          }}
        >
          Hablar por WhatsApp
        </a>
      </div>
      <BriefWizard open={briefOpen} onClose={() => setBriefOpen(false)} />
    </section>
  )
}
