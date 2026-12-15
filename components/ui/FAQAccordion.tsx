'use client'

import { useState } from 'react'

interface FAQItem {
  q: string
  a: string
}

interface FAQAccordionProps {
  items: FAQItem[]
}

// Mismo acordeón usado en el FAQ de pricing (PricingPageClient) — clases
// .faq-item / .faq-answer definidas en globals.css (max-height transition).
export default function FAQAccordion({ items }: FAQAccordionProps) {
  const [openIndex, setOpenIndex] = useState<number | null>(null)

  return (
    <>
      {items.map((item, i) => {
        const isOpen = openIndex === i
        return (
          <div
            key={i}
            className={`faq-item${isOpen ? ' open' : ''}`}
            style={{ borderBottom: '1px solid rgba(255,255,255,0.08)' }}
          >
            <button
              onClick={() => setOpenIndex(isOpen ? null : i)}
              style={{
                width:          '100%',
                display:        'flex',
                justifyContent: 'space-between',
                alignItems:     'center',
                background:     'transparent',
                border:         'none',
                padding:        '1.25rem 0',
                color:          '#F5F7FA',
                fontSize:       '1rem',
                textAlign:      'left',
                cursor:         'pointer',
              }}
            >
              {item.q}
              <span style={{ color: '#94a3b8', marginLeft: '1rem', flexShrink: 0 }}>{isOpen ? '−' : '+'}</span>
            </button>
            <div className="faq-answer">
              <p style={{ color: '#94a3b8', fontSize: '0.9rem', lineHeight: 1.6, paddingBottom: '1.25rem', margin: 0 }}>
                {item.a}
              </p>
            </div>
          </div>
        )
      })}
    </>
  )
}
