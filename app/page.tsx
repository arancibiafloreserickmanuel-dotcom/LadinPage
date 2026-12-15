import PageContent from '@/components/PageContent'
import HowItWorksSection from '@/components/sections/HowItWorksSection'
import SecuritySection from '@/components/sections/SecuritySection'
import WhyUsSection from '@/components/sections/WhyUsSection'
import FAQSection from '@/components/sections/FAQSection'
import FinalCTASection from '@/components/sections/FinalCTASection'

// NOTA F7: se intentó lazy-load de estas 5 secciones con next/dynamic, pero
// en esta versión de Next.js/Turbopack (16.2.9) el wrapper que genera queda
// atascado en display:none de forma permanente (confirmado con claude-in-chrome:
// las secciones existen en el DOM con contenido real, pero su contenedor nunca
// pasa a visible) — un bug reproducible de esta versión, no una condición de
// carrera. Se revirtió a imports estáticos normales para garantizar que el
// contenido se vea; investigar de nuevo cuando Next actualice esta API.

export default function Page() {
  return (
    <main>
      <PageContent />

      {/* ── Placeholder de precios en la landing principal (F5→F7) ───────── */}
      <section id="pricing-overview" style={{
        minHeight:      '100vh',
        background:     '#0A0A0F',
        display:        'flex',
        flexDirection:  'column',
        alignItems:     'center',
        justifyContent: 'center',
        padding:        '10vh 5vw',
      }}>
        <p style={{
          color:         '#94a3b8',
          fontSize:      '0.7rem',
          letterSpacing: '0.25em',
          textTransform: 'uppercase',
          marginBottom:  '24px',
        }}>
          Planes
        </p>
        <h2 style={{
          fontFamily:    'var(--font-display)',
          color:         '#F5F7FA',
          fontSize:      'clamp(2.5rem, 5vw, 5rem)',
          fontWeight:    200,
          letterSpacing: '0.08em',
          marginBottom:  '16px',
          textAlign:     'center',
        }}>
          Elige tu plan
        </h2>
        <p style={{
          color:        '#B8C1CC',
          fontSize:     '1rem',
          marginBottom: '80px',
          textAlign:    'center',
        }}>
          El video de fondo y los precios reales se añaden en F7.
        </p>

        {/* Placeholder de las 3 tarjetas */}
        <div style={{
          display:              'grid',
          gridTemplateColumns:  'repeat(3, 1fr)',
          gap:                  '24px',
          maxWidth:             '900px',
          width:                '100%',
        }}>
          {['Inicial', 'Negocio', 'Empresa'].map((name, i) => (
            <div key={name} style={{
              background: i === 1
                ? 'rgba(20,123,255,0.06)'
                : 'rgba(255,255,255,0.03)',
              border: i === 1
                ? '1px solid rgba(20,123,255,0.3)'
                : '1px solid rgba(255,255,255,0.08)',
              borderRadius: '20px',
              padding:      '40px 28px',
              textAlign:    'center',
            }}>
              <p style={{
                color:        '#F5F7FA',
                fontFamily:   'var(--font-display)',
                fontSize:     '1.4rem',
                fontWeight:   300,
                marginBottom: '12px',
              }}>{name}</p>
              <p style={{
                color:    '#B8C1CC',
                fontSize: '0.85rem',
              }}>Consultar precio</p>
            </div>
          ))}
        </div>
      </section>

      {/* ── F6 — Confianza y cierre ────────────────────────────────────── */}
      <HowItWorksSection />
      <SecuritySection />
      <WhyUsSection />
      <FAQSection />
      <FinalCTASection />
    </main>
  )
}
