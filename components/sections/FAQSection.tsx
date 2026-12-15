'use client'

import { faqTitle, generalFaq } from '@/content/copy'
import GlowTitle from '@/components/ui/GlowTitle'
import FAQAccordion from '@/components/ui/FAQAccordion'

export default function FAQSection() {
  return (
    <section
      id="faq"
      aria-label="Preguntas frecuentes"
      style={{ backgroundColor: '#0A0A0F', padding: '15vh 8vw' }}
    >
      <div style={{ marginBottom: '8vh' }}>
        <GlowTitle text={faqTitle} />
      </div>

      <div style={{ maxWidth: '720px', margin: '0 auto' }}>
        <FAQAccordion items={generalFaq} />
      </div>
    </section>
  )
}
