'use client'

import { useRef, useEffect, useLayoutEffect, useState, useCallback } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { gsap, registerGSAPPlugins } from '@/lib/gsap-setup'
import { Category } from '@/content/categories'
import { getPricingPlans, type PricingBranch, type PricingPlan } from '@/content/pricing'
import { pricingCopy, pricingAiCopy } from '@/content/copy'
import PrimaryButton from '@/components/ui/PrimaryButton'
import FAQAccordion from '@/components/ui/FAQAccordion'
import { useMotionPreferences } from '@/lib/motion'
import { getLenis } from '@/lib/lenis'
import { createClient } from '@/lib/supabase/client'

const VALID_BRANCHES: PricingBranch[] = ['empresas', 'personal']

interface Props {
  category: Category | null
  slug: string
}

interface Particle {
  left: string
  top: string
  size: number
  delay: string
}

export default function PricingPageClient({ category, slug }: Props) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  const titleRef  = useRef<HTMLHeadingElement>(null)
  const cardRefs  = useRef<(HTMLDivElement | null)[]>([])

  const [hoveredId, setHoveredId] = useState<string | null>(null)
  const [particles, setParticles] = useState<Particle[]>([])
  // Controla si la página ya es visible — arranca en false para que el
  // primer paint del navegador nunca muestre el scroll heredado de la
  // página anterior (ver useLayoutEffect debajo, mismo patrón que
  // CategoryPageClient.tsx).
  const [ready, setReady] = useState(false)

  // Camino A (explorando una categoría) siempre entra sin ?branch → Empresas
  // por defecto. Camino B (formulario en /pricing) sí manda ?branch=personal.
  const branchParam = searchParams.get('branch')
  const initialBranch: PricingBranch = VALID_BRANCHES.includes(branchParam as PricingBranch)
    ? (branchParam as PricingBranch)
    : 'empresas'
  const [branch, setBranch] = useState<PricingBranch>(initialBranch)

  const plans = getPricingPlans(branch)

  // Fondo negro inicial — mismo criterio que CategoryPageClient.
  // useLayoutEffect (no useEffect): corre síncronamente antes del primer
  // paint, así que combinado con `ready` (visibility:hidden en el <main>)
  // la página nunca llega a pintarse en la posición heredada.
  useLayoutEffect(() => {
    document.body.style.backgroundColor = '#0A0A0F'

    const isReturning = sessionStorage.getItem('isReturning')
    if (isReturning) {
      setReady(true)
      return // el zoom reverso maneja su propio scroll
    }

    history.scrollRestoration = 'manual'

    // Lenis es un singleton en app/layout.tsx que persiste entre navegaciones
    // (ver mismo comentario en CategoryPageClient.tsx) — hay que resetear su
    // estado interno, no solo el scroll nativo, o vuelve a imponer la
    // posición vieja en su próximo tick.
    const forceTop = () => {
      const lenis = getLenis()
      if (lenis) {
        lenis.scrollTo(0, { immediate: true, force: true })
      }
      window.scrollTo(0, 0)
    }
    forceTop()
    setReady(true)

    requestAnimationFrame(forceTop)
    setTimeout(forceTop, 50)
    setTimeout(forceTop, 150)
    setTimeout(forceTop, 350)
  }, [])

  // Partículas sutiles — generadas solo en cliente para evitar mismatch de hidratación
  useEffect(() => {
    if (isReduced) return
    setParticles(Array.from({ length: 24 }, () => ({
      left:  `${Math.random() * 100}%`,
      top:   `${Math.random() * 100}%`,
      size:  1 + Math.random() * 2,
      delay: `${(Math.random() * 6).toFixed(2)}s`,
    })))
  }, [isReduced])

  // Título — glow progresivo (mismo patrón que "ELIGE TU ÁREA" en CategoriesSection)
  useEffect(() => {
    if (!titleRef.current || isReduced) return
    registerGSAPPlugins()
    const words = Array.from(titleRef.current.querySelectorAll<HTMLSpanElement>('.word-inner'))
    if (!words.length) return

    const ctx = gsap.context(() => {
      gsap.to(words, {
        y: 0, opacity: 1,
        duration: 1.0, ease: 'power3.out', stagger: 0.16,
        onComplete: () => {
          words.forEach((el, i) => {
            const outer = el.parentElement
            if (outer) outer.style.overflow = 'visible'

            setTimeout(() => {
              el.style.transition = 'text-shadow 1.2s ease-out'
              el.style.textShadow = `
                0 0 20px rgba(245,247,250,0.9),
                0 0 40px rgba(245,247,250,0.6),
                0 0 80px rgba(245,247,250,0.35),
                0 0 120px rgba(245,247,250,0.15)
              `
              setTimeout(() => {
                el.classList.add('is-visible')
                el.style.transition = ''
                el.style.textShadow = ''
              }, 1200)
            }, i * 200)
          })
        },
      })
    }, titleRef)

    return () => ctx.revert()
  }, [isReduced])

  // Tarjetas — stagger fade+scale; la destacada entra 100ms después.
  // Depende de `branch`: al cambiar de tab, las tarjetas son elementos DOM
  // nuevos (distinto plan.id como key) y deben re-animarse desde cero.
  useEffect(() => {
    registerGSAPPlugins()
    const cards = cardRefs.current.filter((c): c is HTMLDivElement => Boolean(c))
    if (!cards.length) return

    if (isReduced) {
      gsap.fromTo(cards, { opacity: 0 }, { opacity: 1, duration: 0.5, stagger: 0.06 })
      return
    }

    const ctx = gsap.context(() => {
      gsap.set(cards, { opacity: 0, scale: 0.92, y: 40 })
      cards.forEach((card, i) => {
        gsap.to(card, {
          opacity: 1, scale: 1, y: 0,
          duration: 0.9, ease: 'power2.out',
          delay: plans[i]?.highlight ? 0.1 : 0,
          scrollTrigger: { trigger: card, start: 'top 85%', toggleActions: 'play none none none' },
        })
      })
    })

    return () => ctx.revert()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReduced, branch])

  const handleBackToCategory = useCallback(() => {
    document.body.style.transition = 'opacity 0.25s ease-in'
    document.body.style.opacity = '0'
    setTimeout(() => {
      router.push(`/categoria/${slug}`, { scroll: false })
    }, 250)
  }, [router, slug])

  // Selección de plan: guarda el plan elegido en sessionStorage (para
  // retomarlo después del login si hace falta) y navega a /checkout.
  // Sin sesión: pasa primero por Google, con next=/checkout ya apuntado.
  const handleSelectPlan = useCallback(async (plan: PricingPlan) => {
    sessionStorage.setItem('selectedPlan', JSON.stringify({
      planId: plan.id, planName: plan.name, branch, categorySlug: slug,
    }))

    const supabase = createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: { redirectTo: `${window.location.origin}/auth/callback?next=/checkout` },
      })
      return
    }

    router.push('/checkout')
  }, [branch, slug, router])

  if (!category) {
    return (
      <main className="bg-space min-h-screen flex items-center justify-center fade-from-black">
        <p style={{ color: '#B8C1CC' }}>Categoría no encontrada.</p>
      </main>
    )
  }

  const titleWords = pricingCopy.title.split(' ')

  return (
    <main
      className="fade-from-black"
      style={{
        position:   'relative',
        overflow:   'hidden',
        minHeight:  '100vh',
        color:      '#F5F7FA',
        background: 'linear-gradient(180deg, #0A0A0F 0%, #0d1117 40%, #0A0A0F 100%)',
        visibility: ready ? 'visible' : 'hidden',
      }}
    >
      {/* Partículas sutiles — CSS, no Three.js (eso es F7) */}
      <div aria-hidden style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
        {particles.map((p, i) => (
          <span
            key={i}
            className="pricing-particle"
            style={{ left: p.left, top: p.top, width: p.size, height: p.size, animationDelay: p.delay }}
          />
        ))}
      </div>

      <div style={{ position: 'relative', zIndex: 1, padding: '14vh 8vw 12vh' }}>

        {/* ── Header ────────────────────────────────────────────────── */}
        <div style={{ textAlign: 'center', marginBottom: '8vh' }}>
          <p
            className="font-display"
            style={{ fontWeight: 200, fontSize: 'clamp(1rem, 2vw, 1.5rem)', color: '#B8C1CC', marginBottom: '0.75rem' }}
          >
            {category.name}
          </p>
          <h1
            ref={titleRef}
            aria-label={pricingCopy.title}
            className="font-display"
            style={{ fontWeight: 200, fontSize: 'clamp(2.5rem, 5vw, 5rem)', color: '#f8fafc', lineHeight: 1.15, margin: 0 }}
          >
            {titleWords.map((word, i) => (
              <span key={i} className="word-outer">
                <span className="word-inner">{word}</span>
              </span>
            ))}
          </h1>
          <p style={{ color: '#94a3b8', marginTop: '1.5rem', fontSize: '1rem' }}>
            {pricingCopy.subtitle}
          </p>

          {/* ── Selector Empresas / Personal ──────────────────────────── */}
          <div
            role="tablist"
            aria-label="Tipo de plan"
            style={{
              display:      'inline-flex',
              gap:          '6px',
              marginTop:    '2.5rem',
              padding:      '6px',
              borderRadius: '999px',
              background:   'rgba(255,255,255,0.04)',
              border:       '1px solid rgba(255,255,255,0.08)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
            }}
          >
            {(Object.keys(pricingCopy.branchTabs) as PricingBranch[]).map((key) => {
              const isActive = branch === key
              return (
                <button
                  key={key}
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setBranch(key)}
                  style={{
                    padding:      '0.55rem 1.6rem',
                    borderRadius: '999px',
                    border:       'none',
                    fontSize:     '0.9rem',
                    fontWeight:   isActive ? 500 : 400,
                    cursor:       'pointer',
                    background:   isActive ? 'var(--color-atmosphere)' : 'transparent',
                    color:        isActive ? '#F5F7FA' : '#94a3b8',
                    boxShadow:    isActive ? 'var(--shadow-glow-atmosphere)' : 'none',
                    transition:   'background 200ms ease, color 200ms ease, box-shadow 200ms ease',
                  }}
                >
                  {pricingCopy.branchTabs[key]}
                </button>
              )
            })}
          </div>
        </div>

        {/* ── Planes ────────────────────────────────────────────────── */}
        <div
          style={{
            display:             'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))',
            gap:                 '32px',
            maxWidth:            '1200px',
            margin:              '0 auto',
            alignItems:          'center',
          }}
        >
          {plans.map((plan, i) => {
            const isHovered = hoveredId === plan.id
            const isDimmed  = hoveredId !== null && !isHovered

            return (
              <div
                key={plan.id}
                ref={(el) => { cardRefs.current[i] = el }}
                onMouseEnter={() => setHoveredId(plan.id)}
                onMouseLeave={() => setHoveredId(null)}
                className="pricing-card"
                style={{
                  position:       'relative',
                  background:     'rgba(255,255,255,0.04)',
                  border:         plan.highlight ? '1px solid rgba(29,111,238,0.4)' : '1px solid rgba(255,255,255,0.08)',
                  borderRadius:   '20px',
                  padding:        plan.highlight ? '48px 32px' : '40px 32px',
                  backdropFilter: 'blur(12px)',
                  WebkitBackdropFilter: 'blur(12px)',
                  boxShadow:      plan.highlight
                    ? (isHovered ? '0 0 60px rgba(29,111,238,0.18)' : '0 0 40px rgba(29,111,238,0.08)')
                    : 'none',
                  marginTop:      plan.highlight ? '-16px' : 0,
                  transform:      isHovered ? 'translateY(-8px) scale(1.02)' : 'translateY(0) scale(1)',
                  opacity:        isDimmed ? 0.6 : 1,
                  transition:     'transform 300ms ease, opacity 300ms ease, box-shadow 300ms ease',
                  cursor:         'default',
                }}
              >
                {plan.highlight && (
                  <span
                    style={{
                      position:      'absolute',
                      top:           '-14px',
                      left:          '50%',
                      transform:     'translateX(-50%)',
                      background:    '#0d1117',
                      border:        '1px solid rgba(29,111,238,0.4)',
                      color:         '#7BAAFF',
                      fontSize:      '0.7rem',
                      letterSpacing: '0.08em',
                      textTransform: 'uppercase',
                      padding:       '0.3rem 0.9rem',
                      borderRadius:  '999px',
                    }}
                  >
                    {pricingCopy.popularBadge}
                  </span>
                )}

                <p className="font-display" style={{ color: '#f8fafc', fontWeight: 300, fontSize: '1.4rem', margin: 0 }}>
                  {plan.name}
                </p>
                <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '0.5rem', marginBottom: '24px' }}>
                  {plan.description}
                </p>

                {/* Precio — oculto hasta hover (blur + opacity), con light-sweep */}
                <div className="pricing-price" style={{ marginBottom: '24px' }}>
                  {plan.price === null ? (
                    <span className="font-display" style={{ color: '#f8fafc', fontSize: '2rem', fontWeight: 300 }}>
                      {pricingCopy.priceFallback}
                    </span>
                  ) : (
                    <>
                      {plan.pricePrefix && (
                        <span style={{ color: '#94a3b8', fontSize: '0.85rem', display: 'block', marginBottom: '0.2rem' }}>
                          {plan.pricePrefix}
                        </span>
                      )}
                      <span className="font-display" style={{ color: '#f8fafc', fontSize: '2rem', fontWeight: 300 }}>
                        Bs. {plan.price}
                      </span>
                    </>
                  )}
                  <div style={{ color: '#94a3b8', fontSize: '0.8rem', marginTop: '0.2rem' }}>
                    {plan.period === 'pago único' ? plan.period : `${pricingCopy.periodPrefix} ${plan.period}`}
                  </div>
                </div>

                <div style={{ borderTop: '1px solid rgba(255,255,255,0.08)', margin: '0 0 24px' }} />

                <ul style={{ listStyle: 'none', padding: 0, margin: 0, display: 'grid', gap: '0.65rem', marginBottom: '32px' }}>
                  {plan.features.map((f, fi) => (
                    <li key={fi} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', color: '#94a3b8', fontSize: '0.88rem' }}>
                      <span style={{ color: '#1d6fee', flexShrink: 0 }}>✓</span>
                      {f}
                    </li>
                  ))}
                </ul>

                {plan.highlight ? (
                  <PrimaryButton onClick={() => handleSelectPlan(plan)} style={{ width: '100%' }}>
                    {pricingCopy.selectPlanLabel}
                  </PrimaryButton>
                ) : (
                  <button
                    onClick={() => handleSelectPlan(plan)}
                    style={{
                      width:        '100%',
                      background:   'transparent',
                      border:       '1px solid rgba(255,255,255,0.4)',
                      borderRadius: '8px',
                      padding:      '0.75rem 1.5rem',
                      color:        '#F5F7FA',
                      fontSize:     '0.95rem',
                      cursor:       'pointer',
                    }}
                  >
                    {pricingCopy.selectPlanLabel}
                  </button>
                )}
              </div>
            )
          })}
        </div>

        {/* ── IA (placeholder visual) ──────────────────────────────────
            Erick pidió explícitamente que este bloque vaya debajo de los
            planes, no arriba. TODO: reemplazar el bloque glass por el
            video real de Eva cuando esté listo. */}
        <div style={{ textAlign: 'center', maxWidth: '720px', margin: '14vh auto 0' }}>
          <h2
            className="font-display"
            style={{ fontWeight: 200, fontSize: 'clamp(1.75rem, 3.5vw, 2.75rem)', color: '#f8fafc', margin: 0 }}
          >
            {pricingAiCopy.title}
          </h2>
          <p style={{ color: '#94a3b8', marginTop: '1rem', fontSize: '1rem', lineHeight: 1.6 }}>
            {pricingAiCopy.subtitle}
          </p>
          <div
            style={{
              marginTop:      '3rem',
              padding:        '4rem 2rem',
              borderRadius:   '20px',
              background:     'rgba(255,255,255,0.04)',
              border:         '1px solid rgba(255,255,255,0.08)',
              backdropFilter: 'blur(12px)',
              WebkitBackdropFilter: 'blur(12px)',
              color:          '#94a3b8',
              fontSize:       '0.95rem',
            }}
          >
            {/* TODO: reemplazar por el video real de Eva */}
            {pricingAiCopy.videoPlaceholder}
          </div>
        </div>

        {/* ── FAQ ───────────────────────────────────────────────────── */}
        <div style={{ maxWidth: '720px', margin: '14vh auto 0' }}>
          <FAQAccordion items={pricingCopy.faq} />
        </div>

        {/* ── CTA final ─────────────────────────────────────────────── */}
        <div id="pricing-cta" style={{ textAlign: 'center', marginTop: '14vh' }}>
          <h2
            className="font-display"
            style={{ fontWeight: 200, fontSize: 'clamp(2rem, 4vw, 3.5rem)', color: '#f8fafc', margin: 0 }}
          >
            {pricingCopy.ctaTitle}
          </h2>
          <p style={{ color: '#94a3b8', marginTop: '1rem', fontSize: '1rem' }}>
            {pricingCopy.ctaSubtitle}
          </p>
          <div style={{ marginTop: '2rem' }}>
            <PrimaryButton size="lg">
              {pricingCopy.ctaButton}
            </PrimaryButton>
          </div>
          <div style={{ marginTop: '2rem' }}>
            <button
              onClick={handleBackToCategory}
              style={{
                background: 'transparent',
                border:     'none',
                color:      '#B8C1CC',
                fontSize:   '0.85rem',
                cursor:     'pointer',
              }}
            >
              {pricingCopy.backToCategory} {category.name}
            </button>
          </div>
        </div>
      </div>
    </main>
  )
}
