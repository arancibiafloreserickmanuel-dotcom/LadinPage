'use client'

import { ctaTitle, ctaSubtitle, contactPlaceholders } from '@/content/copy'
import GlowTitle from '@/components/ui/GlowTitle'
import PrimaryButton from '@/components/ui/PrimaryButton'

export default function FinalCTASection() {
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
        {/* TODO B1: conectar a formulario de "Agendar demo" funcional */}
        <PrimaryButton size="lg" href={contactPlaceholders.demoHref}>
          Agendar demo
        </PrimaryButton>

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
    </section>
  )
}
