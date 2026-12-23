'use client'

import { useRef, useEffect, useCallback } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { gsap, registerGSAPPlugins } from '@/lib/gsap-setup'
import { categories } from '@/content/categories'
import { categoriesCopy } from '@/content/copy'
import { useMotionPreferences } from '@/lib/motion'
import { playSfx } from '@/lib/sfx'
import { enterArea, preloadArea } from '@/lib/area-entrance'
import AreasFloor from './AreasFloor'

interface CategoriesSectionProps {
  isReturning?: boolean
}

export default function CategoriesSection({ isReturning = false }: CategoriesSectionProps) {
  const sectionRef = useRef<HTMLElement>(null)

  // Keyed by slug for direct access in handleCardClick
  const cardRefs = useRef<Record<string, HTMLDivElement | null>>({})

  const isAnimating    = useRef(false)
  const canInteractRef = useRef(false)

  const router = useRouter()
  // en celular también va el piso y el enfoque: solo se quitan si el equipo pide menos movimiento
  const { reduceMotion: isReduced } = useMotionPreferences()

  // ── Las tarjetas vuelven desde el lado por el que se fueron, según el scroll ──
  useEffect(() => {
    registerGSAPPlugins()
    const section = sectionRef.current
    if (!section) return
    const slots = [...section.querySelectorAll<HTMLElement>('[data-slot]')]

    if (isReduced) {
      canInteractRef.current = true
      return
    }

    let frame = 0
    const draw = () => {
      frame = requestAnimationFrame(draw)
      const h = window.innerHeight
      const w = window.innerWidth
      slots.forEach((slot, i) => {
        // 0 al asomar por abajo, 1 cuando ya subió algo menos de media pantalla
        const t = Math.min(1, Math.max(0, (h - slot.getBoundingClientRect().top) / (h * 0.45)))
        const rest = (1 - t) ** 3
        const x = (i % 2 ? 1 : -1) * rest * w * 0.75
        slot.style.transform = rest < 0.0005 ? '' : `translate3d(${x.toFixed(1)}px,0,0)`
      })
      canInteractRef.current = true
    }
    const seen = new IntersectionObserver(([entry]) => {
      cancelAnimationFrame(frame)
      if (entry.isIntersecting) frame = requestAnimationFrame(draw)
    }, { rootMargin: '100% 0px' })
    seen.observe(section)
    return () => {
      cancelAnimationFrame(frame)
      seen.disconnect()
      gsap.set(slots, { clearProps: 'transform' })
    }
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
  const handleCardClick = useCallback(async (category: { slug: string; coverImage: string }) => {
    if (isAnimating.current) return
    isAnimating.current = true

    document.querySelectorAll('#back-overlay').forEach(el => el.remove())

    const card = cardRefs.current[category.slug]
    if (!card) { isAnimating.current = false; return }

    const rect = card.getBoundingClientRect()

    playSfx('project-open', { gap: 400 })

    // datos para que "Atrás" devuelva a esta tarjeta
    sessionStorage.setItem('zoomSlug',    category.slug)
    sessionStorage.setItem('zoomImage',   category.coverImage)
    sessionStorage.setItem('zoomScrollY', String(window.scrollY))
    sessionStorage.setItem('zoomRect',    JSON.stringify({
      top: rect.top, left: rect.left,
      width: rect.width, height: rect.height,
    }))

    const go = () => router.push(`/categoria/${category.slug}`, { scroll: false })
    if (!isReduced) {
      if (!(await enterArea(category.slug, card, go))) go()
      return
    }

    const overlay = document.createElement('div')
    overlay.style.cssText = `
      position: fixed;
      top: ${rect.top}px;
      left: ${rect.left}px;
      width: ${rect.width}px;
      height: ${rect.height}px;
      border-radius: 24px;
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
  }, [router, isReduced])

  return (
    <section
      ref={sectionRef}
      id="categories-section"
      aria-label="Categorías de negocios"
      style={{ backgroundColor: '#f0f1fa', overflowX: 'clip', opacity: 1 }}
    >
      {isReduced ? (
        <h2 className="font-display px-6 pb-20 pt-[15vh] text-center uppercase" style={{ margin: 0, fontWeight: 400, fontSize: 'clamp(2.75rem, 10vw, 10rem)', letterSpacing: '-0.04em', lineHeight: 1, color: '#000000' }}>
          {categoriesCopy.sectionTitle}
        </h2>
      ) : (
        <AreasFloor />
      )}

      {/* ── Cards grid — tarjetas apaisadas, radio 24px, gap corto ── */}
      <div
        className="grid grid-cols-1 sm:grid-cols-2 max-w-[1600px] mx-auto pb-24"
        style={{ gap: '56px 24px', position: 'relative', marginTop: isReduced ? 0 : '-32vh', paddingLeft: 'max(16px, 5vw)', paddingRight: 'max(16px, 5vw)' }}
      >
        {categories.map((cat) => {
          const tags = cat.businesses.slice(0, 6).map((b) => b.name).join(' • ')
          return (
            <div key={cat.id} data-slot>
            <div
              role="button"
              tabIndex={0}
              onClick={() => handleCardClick({ slug: cat.id, coverImage: cat.portada ?? '' })}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault()
                  handleCardClick({ slug: cat.id, coverImage: cat.portada ?? '' })
                }
              }}
              onMouseEnter={() => { preloadArea(cat.id); handleMouseEnter(cat.id) }}
              onPointerDown={() => preloadArea(cat.id)}
              onMouseLeave={handleMouseLeave}
              style={{ cursor: 'pointer' }}
            >
              {/* Imagen sola — el ref mide exactamente esta caja para el zoom */}
              <div
                ref={(el) => { cardRefs.current[cat.id] = el }}
                className="relative overflow-hidden w-full"
                style={{ borderRadius: '24px', aspectRatio: '1.54 / 1' }}
              >
                {cat.portada && (
                  <Image
                    src={cat.portada}
                    alt={cat.name}
                    fill
                    sizes="(max-width: 639px) 100vw, 700px"
                    className="object-cover object-center"
                    priority={categories.indexOf(cat) < 4}
                  />
                )}
              </div>

              {/* Etiquetas + nombre DEBAJO de la imagen */}
              <div style={{ paddingTop: '40px' }}>
                <p
                  style={{
                    color: '#000000', fontSize: '0.75rem', fontWeight: 400, lineHeight: 1.3,
                    letterSpacing: '-0.01em', textTransform: 'uppercase', margin: 0,
                    whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis',
                  }}
                >
                  {tags || `${cat.businesses.length} soluciones`}
                </p>
                <p
                  className="font-display"
                  style={{ color: '#000000', fontWeight: 400, fontSize: 'clamp(1.5rem, 2.6vw, 2.25rem)', lineHeight: 1.1, letterSpacing: '-0.03em', margin: '6px 0 0' }}
                >
                  {cat.name}
                </p>
              </div>
            </div>
            </div>
          )
        })}
      </div>
    </section>
  )
}
