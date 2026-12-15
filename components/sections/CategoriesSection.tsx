'use client'

import { useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { gsap, ScrollTrigger, registerGSAPPlugins } from '@/lib/gsap-setup'
import { categories } from '@/content/categories'
import { categoriesCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'

interface CategoriesSectionProps {
  isReturning?: boolean
}

export default function CategoriesSection({ isReturning = false }: CategoriesSectionProps) {
  const sectionRef = useRef<HTMLElement>(null)
  const titleRef   = useRef<HTMLHeadingElement>(null)

  // Keyed by slug for direct access in handleCardClick
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const isAnimating    = useRef(false)
  const canInteractRef = useRef(false)
  const stRef          = useRef<InstanceType<typeof ScrollTrigger> | null>(null)

  const router = useRouter()
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  // ── Title animation ──────────────────────────────────────────────────────────
  useEffect(() => {
    if (!titleRef.current) return
    registerGSAPPlugins()

    const ctx = gsap.context(() => {
      const words = Array.from(
        (titleRef.current as HTMLHeadingElement).querySelectorAll<HTMLSpanElement>('.word-inner')
      )
      if (!words.length) return

      // Reduce-motion: CSS se encarga (opacity:1 !important en media query)
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return

      ScrollTrigger.create({
        trigger: titleRef.current as Element,
        start:   'top 88%',
        once:    true,
        onEnter: () => {
          gsap.to(words, {
            y: 0, opacity: 1,
            duration: 1.0, ease: 'power3.out', stagger: 0.16,
            onComplete: () => {
              words.forEach((el, i) => {
                const outer = el.parentElement
                if (outer) outer.style.overflow = 'visible'

                // El glow sube progresivamente con delay por palabra
                setTimeout(() => {
                  el.style.transition = 'text-shadow 1.2s ease-out'
                  el.style.textShadow = `
                    0 0 20px rgba(245,247,250,0.9),
                    0 0 40px rgba(245,247,250,0.6),
                    0 0 80px rgba(245,247,250,0.35),
                    0 0 120px rgba(245,247,250,0.15)
                  `
                  // Después de llegar, activar el pulso continuo
                  setTimeout(() => {
                    el.classList.add('is-visible')
                    el.style.transition = ''
                    el.style.textShadow = ''
                  }, 1200)
                }, i * 200)
              })
            },
          })
        },
      })
    }, titleRef)

    return () => ctx.revert()
  }, [])

  // ── Cards entrance animation ──────────────────────────────────────────────────
  useEffect(() => {
    registerGSAPPlugins()
    const section = sectionRef.current
    const cards   = Object.values(cardRefs.current).filter((c): c is HTMLDivElement => Boolean(c))
    if (!section || cards.length === 0) return

    if (isReduced) {
      const ctx = gsap.context(() => {
        gsap.fromTo(cards, { opacity: 0 }, {
          opacity: 1, duration: 0.5, stagger: 0.06,
          onComplete: () => { canInteractRef.current = true },
          scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
        })
      }, section)
      return () => ctx.revert()
    }

    const ctx = gsap.context(() => {
      gsap.set(cards, { opacity: 0, scale: 0.92, y: 60 })
      const tween = gsap.to(cards, {
        opacity: 1, scale: 1, y: 0,
        duration: 0.9, stagger: 0.15, ease: 'power2.out',
        onComplete: () => { canInteractRef.current = true },
        scrollTrigger: { trigger: section, start: 'top 80%', toggleActions: 'play none none none' },
      })
      stRef.current = tween.scrollTrigger ?? null
    }, section)

    return () => ctx.revert()
  }, [isReduced])

  // ── Hover ─────────────────────────────────────────────────────────────────────
  const handleMouseEnter = useCallback((slug: string) => {
    if (!canInteractRef.current || isReduced) return
    Object.entries(cardRefs.current).forEach(([s, el]) => {
      if (!el) return
      el.style.transition = 'transform 300ms ease, opacity 300ms ease'
      el.style.transform  = s === slug ? 'scale(1.03) translateY(-8px)' : ''
      el.style.opacity    = s === slug ? '' : '0.6'
    })
  }, [isReduced])

  const handleMouseLeave = useCallback(() => {
    if (!canInteractRef.current) return
    Object.values(cardRefs.current).forEach(el => {
      if (!el) return
      el.style.transform = ''
      el.style.opacity   = ''
    })
  }, [])

  // ── Click: overlay imagen con CSS transition ────────────────────────────────
  const handleCardClick = useCallback((category: { slug: string; coverImage: string }) => {
    if (isAnimating.current) return
    isAnimating.current = true

    document.querySelectorAll('#back-overlay').forEach(el => el.remove())

    const card = cardRefs.current[category.slug]
    if (!card) { isAnimating.current = false; return }

    const rect = card.getBoundingClientRect()

    const overlay = document.createElement('div')
    overlay.style.cssText = `
      position: fixed;
      top: ${rect.top}px;
      left: ${rect.left}px;
      width: ${rect.width}px;
      height: ${rect.height}px;
      border-radius: 16px;
      overflow: hidden;
      z-index: 9999;
      pointer-events: none;
      background-image: url('${category.coverImage}');
      background-size: cover;
      background-position: center;
      transition: top 1.8s cubic-bezier(0.16,1,0.3,1),
                  left 1.8s cubic-bezier(0.16,1,0.3,1),
                  width 1.8s cubic-bezier(0.16,1,0.3,1),
                  height 1.8s cubic-bezier(0.16,1,0.3,1),
                  border-radius 1.8s cubic-bezier(0.16,1,0.3,1);
    `
    document.body.appendChild(overlay)

    sessionStorage.setItem('zoomSlug',    category.slug)
    sessionStorage.setItem('zoomImage',   category.coverImage)
    sessionStorage.setItem('zoomScrollY', String(window.scrollY))
    sessionStorage.setItem('zoomRect',    JSON.stringify({
      top: rect.top, left: rect.left,
      width: rect.width, height: rect.height,
    }))

    // Doble rAF: fuerza al browser a pintar el estado inicial antes de animar
    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.style.top          = '0px'
        overlay.style.left         = '0px'
        overlay.style.width        = '100vw'
        overlay.style.height       = '100vh'
        overlay.style.borderRadius = '0px'
      })
    })

    setTimeout(() => {
      // Primero navegar, LUEGO hacer fade del overlay
      router.push(`/categoria/${category.slug}`, { scroll: false })

      // El overlay se queda encima durante la navegación
      // y hace fade solo después de que la nueva página cargó
      setTimeout(() => {
        overlay.style.transition = 'opacity 0.4s ease-in'
        overlay.style.opacity = '0'
        setTimeout(() => overlay.remove(), 400)
      }, 300)  // espera 300ms para que Next.js monte la nueva página
    }, 1800)
  }, [router])

  const titleWords = categoriesCopy.sectionTitle.split(' ')

  return (
    <section
      ref={sectionRef}
      id="categories-section"
      aria-label="Categorías de negocios"
      style={{ backgroundColor: '#0A0A0F', paddingTop: '15vh', opacity: 1 }}
    >
      {/* ── Title — texto puro, glow vivo, emerge de abajo al scroll ──── */}
      <div className="pb-20 px-6 text-center">
        <h2
          ref={titleRef}
          aria-label={categoriesCopy.sectionTitle}
          className="font-display"
          style={{
            margin:        0,
            padding:       0,
            fontWeight:    200,
            fontSize:      'clamp(2.75rem, 7vw, 7rem)',
            letterSpacing: '0.2em',
            lineHeight:    1.2,
          }}
        >
          {titleWords.map((word, i) => (
            <span key={i} className="word-outer">
              <span className="word-inner">{word}</span>
            </span>
          ))}
        </h2>
      </div>

      {/* ── Cards grid — 480px altura, 64px gap, 8vw padding, max 1500px ── */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 max-w-[1500px] mx-auto pb-24"
        style={{ gap: '64px', paddingLeft: 'max(24px, 8vw)', paddingRight: 'max(24px, 8vw)' }}
      >
        {categories.map((cat) => {
          return (
            <div
              key={cat.id}
              role="button"
              tabIndex={0}
              onClick={() => handleCardClick({ slug: cat.id, coverImage: cat.portada ?? '' })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleCardClick({ slug: cat.id, coverImage: cat.portada ?? '' })
                }
              }}
              onMouseEnter={() => handleMouseEnter(cat.id)}
              onMouseLeave={handleMouseLeave}
              style={{ cursor: 'pointer' }}
            >
              {/* Imagen sola — el ref mide exactamente esta caja para el zoom */}
              <div
                ref={(el) => { cardRefs.current[cat.id] = el }}
                className="relative overflow-hidden h-[280px] sm:h-[480px] w-full"
                style={{
                  borderRadius: '16px',
                  border:       '1px solid rgba(255,255,255,0.08)',
                }}
              >
                {cat.portada && (
                  <Image
                    src={cat.portada}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 639px) 100vw, (max-width: 1500px) 50vw, 700px"
                    className="object-cover object-center"
                    priority={categories.indexOf(cat) < 4}
                  />
                )}
              </div>

              {/* Nombre e info DEBAJO de la imagen */}
              <div style={{ paddingTop: '16px', paddingLeft: '4px' }}>
                <p
                  className="font-display"
                  style={{ color: '#F5F7FA', fontWeight: 300, fontSize: 'clamp(1.1rem, 1.8vw, 1.5rem)', lineHeight: 1.2, margin: 0 }}
                >
                  {cat.name}
                </p>
                <p
                  style={{ color: '#B8C1CC', fontSize: '0.8rem', fontWeight: 400, marginTop: '0.3rem', letterSpacing: '0.05em' }}
                >
                  {cat.businesses.length} soluciones
                </p>
              </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
