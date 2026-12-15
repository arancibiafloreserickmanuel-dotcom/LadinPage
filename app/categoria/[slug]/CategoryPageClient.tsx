'use client'

import { useRef, useEffect, useLayoutEffect, useState, useCallback } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { gsap, ScrollTrigger, Flip, registerGSAPPlugins } from '@/lib/gsap-setup'
import { Category, Business, categories } from '@/content/categories'
import { businessCopyFallback, pricingCopy, getBusinessDescription } from '@/content/copy'
import PrimaryButton from '@/components/ui/PrimaryButton'
import NextPageBlock from '@/components/NextPageBlock'
import { useMotionPreferences } from '@/lib/motion'
import { getLenis } from '@/lib/lenis'

interface Props {
  category: Category | null
  slug: string
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function getNextCategory(currentSlug: string): Category | null {
  const idx = categories.findIndex(c => c.id === currentSlug)
  if (idx === -1 || idx >= categories.length - 1) return null
  return categories[idx + 1]
}

function getNextCategorySlug(currentSlug: string): string | null {
  return getNextCategory(currentSlug)?.id ?? null
}

function splitIntoLines(text: string): string[] {
  const words = text.split(' ')
  const lines: string[] = []
  let current = ''
  words.forEach((word, i) => {
    current += (current ? ' ' : '') + word
    if ((i + 1) % 6 === 0 || i === words.length - 1) {
      lines.push(current)
      current = ''
    }
  })
  return lines
}

// Descripción del negocio — cada línea se ilumina (opaco→claro) al entrar al viewport.
// Cada instancia trae su propio IntersectionObserver, escaneando solo sus propias
// líneas (`.reading-line` dentro de su propio <p>): con 10 negocios por categoría,
// un observer global por `document.querySelectorAll('.reading-line')` cruzaría el
// índice de una descripción con las de las otras 9.
function ReadingDescription({ text }: { text: string }) {
  const containerRef = useRef<HTMLParagraphElement>(null)
  const lines = splitIntoLines(text)

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let observer: IntersectionObserver | null = null
    const timeoutId = setTimeout(() => {
      const lineEls = Array.from(container.querySelectorAll<HTMLElement>('.reading-line'))
      if (!lineEls.length) return

      observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
          if (entry.isIntersecting) {
            const index = parseInt(entry.target.getAttribute('data-index') || '0')
            lineEls.forEach((line, i) => {
              if (i <= index) {
                setTimeout(() => {
                  line.classList.add('is-reading')
                }, i * 300) // 300ms entre cada línea
              }
            })
          }
        })
      }, {
        threshold: 0.8,
        rootMargin: '0px 0px -20% 0px',
      })

      lineEls.forEach(line => observer!.observe(line))

      // Activar la primera línea inmediatamente
      if (lineEls[0]) lineEls[0].classList.add('is-reading')
    }, 100) // pequeño delay para que el DOM esté listo

    return () => {
      clearTimeout(timeoutId)
      observer?.disconnect()
    }
  }, [text])

  return (
    <p
      ref={containerRef}
      style={{
        fontSize:     'clamp(1rem, 1.2vw, 1.25rem)',
        fontWeight:   300,
        lineHeight:   1.8,
        maxWidth:     '420px',
        marginBottom: '40px',
      }}
    >
      {lines.map((line, i) => (
        <span
          key={i}
          className="reading-line"
          data-index={i}
          style={{
            display:    'block',
            opacity:    0.12,
            transition: `opacity 1.8s ease ${i * 0.4}s`,
            color:      '#B8C1CC',
          }}
        >
          {line}
        </span>
      ))}
    </p>
  )
}

// ── Component ─────────────────────────────────────────────────────────────────

export default function CategoryPageClient({ category, slug }: Props) {
  const router = useRouter()
  const { reduceMotion, lowPerformance } = useMotionPreferences()
  const isReduced = reduceMotion || lowPerformance

  // ── Refs ────────────────────────────────────────────────────────────────
  const hContainerRef       = useRef<HTMLDivElement>(null)   // horizontal scroll wrapper
  const panelRefs           = useRef<(HTMLDivElement | null)[]>([])
  const imgContainerRefs    = useRef<(HTMLDivElement | null)[]>([]) // per-business image boxes
  const detailOverlayRef    = useRef<HTMLDivElement>(null)
  const hstRef              = useRef<InstanceType<typeof ScrollTrigger> | null>(null)
  const savedImgParentRef   = useRef<{ parent: Element; next: ChildNode | null } | null>(null)
  const currentZoomedImgRef = useRef<HTMLDivElement | null>(null)
  const isZoomingRef   = useRef(false)

  // ── State ───────────────────────────────────────────────────────────────
  const [showDetailInfo, setShowDetailInfo] = useState(false)
  const [detailBusiness, setDetailBusiness] = useState<Business | null>(null)
  // Controla si la página ya es visible — arranca en false para que el
  // primer paint del navegador nunca muestre el scroll heredado de la
  // página anterior (ver useLayoutEffect debajo).
  const [ready, setReady] = useState(false)

  // Fondo negro inicial — cubre el flash antes de que el overlay haga fade.
  // También resetea opacity/transition del body: si llegamos vía NextCategoryBlock
  // (fade a 0 antes de navegar) el <body> persiste entre rutas y quedaría invisible.
  //
  // useLayoutEffect (no useEffect): corre SÍNCRONAMENTE antes de que el
  // navegador pinte el primer frame. Combinado con `ready` arrancando en
  // false (visibility:hidden en el <main>), la página nunca llega a
  // pintarse en la posición de scroll heredada — se revela ya con scroll:0,
  // sin el salto/flash intermedio que useEffect (que corre DESPUÉS del
  // primer paint) sí dejaba ver.
  useLayoutEffect(() => {
    document.body.style.backgroundColor = '#0A0A0F'
    document.body.style.opacity = '1'
    document.body.style.transition = ''

    const isReturning = sessionStorage.getItem('isReturning')
    if (isReturning) {
      setReady(true)
      return // el zoom reverso maneja su propio scroll
    }

    history.scrollRestoration = 'manual'

    // IMPORTANTE: Lenis vive en un singleton montado en app/layout.tsx que
    // persiste entre navegaciones — nunca se destruye ni se re-crea al
    // cambiar de categoría. Si solo hacemos window.scrollTo(0,0), Lenis
    // sigue creyendo que el scroll objetivo es el de la página anterior
    // (su animatedScroll/targetScroll interno no se entera del cambio) y
    // en su próximo tick de rAF vuelve a imponer esa posición vieja,
    // deshaciendo el reset. Hay que resetear Lenis directamente.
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

  // Opacidad progresiva del texto según cuánto está en el viewport
  useEffect(() => {
    const textEls = document.querySelectorAll('.category-text')
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        const ratio = entry.intersectionRatio
        ;(entry.target as HTMLElement).style.opacity = String(0.3 + ratio * 0.7)
      })
    }, {
      threshold: Array.from({ length: 20 }, (_, i) => i / 20),
    })
    textEls.forEach(el => observer.observe(el))
    return () => observer.disconnect()
  }, [showDetailInfo])

  // Descripción del negocio en el detalle — empieza opaca, se aclara al entrar al viewport
  useEffect(() => {
    const el = document.querySelector('.business-description')
    if (!el) return
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-readable')
        observer.disconnect()
      }
    }, { threshold: 0.3 })
    observer.observe(el)
    return () => observer.disconnect()
  }, [detailBusiness])

  // ── Not found ───────────────────────────────────────────────────────────
  if (!category) {
    return (
      <main className="bg-space min-h-screen flex items-center justify-center fade-from-black">
        <p style={{ color: '#B8C1CC' }}>Categoría no encontrada.</p>
      </main>
    )
  }

  const businesses = category.businesses
  // Total panels: 1 intro + one per business
  const totalPanels = 1 + businesses.length
  const nextCategory = getNextCategory(slug)

  // ── Horizontal scroll setup ─────────────────────────────────────────────
  // eslint-disable-next-line react-hooks/rules-of-hooks
  useEffect(() => {
    if (isReduced) return
    registerGSAPPlugins()
    const container = hContainerRef.current
    const panels    = panelRefs.current.filter((p): p is HTMLDivElement => Boolean(p))
    if (!container || panels.length < 2) return

    const ctx = gsap.context(() => {
      const scrollDistance = (panels.length - 1) * window.innerWidth

      const tween = gsap.to(panels, {
        xPercent: -100 * (panels.length - 1),
        ease:     'none',
        scrollTrigger: {
          trigger:      container,
          pin:          true,
          scrub:        1,
          anticipatePin: 1,
          end:          () => `+=${scrollDistance}`,
          // snap works best without Lenis; left here for visual check
          // TODO F5: integrate snap with Lenis using lenis.scrollTo
          snap: {
            snapTo:   1 / (panels.length - 1),
            duration: { min: 0.2, max: 0.4 },
            ease:     'power1.out',
          },
          // El avance a la siguiente categoría ahora lo maneja NextCategoryBlock
          // (bloque visible con barra de progreso), no un auto-advance silencioso.
        },
      })
      hstRef.current = tween.scrollTrigger ?? null
    }, container)

    return () => ctx.revert()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isReduced, slug])

  // ── Business image Flip zoom ────────────────────────────────────────────
  const handleBusinessZoom = useCallback((index: number) => {
    const imgBox = imgContainerRefs.current[index]
    if (!imgBox || isZoomingRef.current) return
    if (Flip.isFlipping(imgBox)) return

    // Limpieza defensiva: si quedó un overlay visible de una sesión anterior
    // (p. ej. tras volver a entrar al mismo negocio), ocúltalo antes de abrir uno nuevo.
    const staleOverlay = detailOverlayRef.current
    if (staleOverlay && staleOverlay.style.display !== 'none' && staleOverlay.style.display !== '') {
      staleOverlay.style.display = 'none'
    }

    isZoomingRef.current = true

    // Save where image lives so we can restore it
    savedImgParentRef.current   = { parent: imgBox.parentElement!, next: imgBox.nextSibling }
    currentZoomedImgRef.current = imgBox

    // Capture image's current position in the panel
    const state = Flip.getState(imgBox, { props: 'borderRadius' })

    // Disable horizontal scroll so user can't scroll while detail is open
    hstRef.current?.disable()

    // Show overlay and move imgBox into it
    const overlay = detailOverlayRef.current!
    overlay.style.display = 'flex'
    overlay.appendChild(imgBox)
    imgBox.style.position     = 'absolute'
    imgBox.style.inset        = '0'
    imgBox.style.width        = '100%'
    imgBox.style.height       = '100%'
    imgBox.style.borderRadius = '0'
    imgBox.style.zIndex       = '1'
    imgBox.style.cursor       = 'default'

    // Flip from panel position to fullscreen
    Flip.from(state, {
      duration: 0.6,
      ease:     'power3.inOut',
      scale:    true,
      onComplete: () => {
        setDetailBusiness(businesses[index])
        setShowDetailInfo(true)
      },
    })
  }, [businesses])

  // ── Close detail → Flip zoom back ──────────────────────────────────────
  const handleCloseDetail = useCallback(() => {
    setShowDetailInfo(false)

    const imgBox = currentZoomedImgRef.current
    const saved  = savedImgParentRef.current

    if (!imgBox || !saved) {
      // No hay nada que animar, pero igual hay que limpiar por completo:
      // si no, isZoomingRef queda atascado en true y bloquea el próximo
      // zoom al volver a entrar al mismo negocio.
      const overlay = detailOverlayRef.current
      if (overlay) overlay.style.display = 'none'
      setDetailBusiness(null)
      currentZoomedImgRef.current = null
      savedImgParentRef.current   = null
      hstRef.current?.enable()
      isZoomingRef.current = false
      return
    }

    // Capture current fullscreen state
    const fullscreenState = Flip.getState(imgBox, { props: 'borderRadius' })

    // Reset styles before restoring to DOM — deben coincidir EXACTO con el
    // style de la JSX (no limpiar con ''): React solo reescribe una propiedad
    // inline si su valor cambió respecto al render anterior, y esta JSX nunca
    // cambia, así que un '' se queda así para siempre y el contenedor pierde
    // su tamaño/posicionamiento (el <Image fill> se descontrola y se ve "grande").
    imgBox.style.position     = 'relative'
    imgBox.style.inset        = ''
    imgBox.style.width        = '55vw'
    imgBox.style.height       = '75vh'
    imgBox.style.borderRadius = '16px'
    imgBox.style.zIndex       = ''
    imgBox.style.cursor       = 'pointer'

    if (saved.next) {
      saved.parent.insertBefore(imgBox, saved.next)
    } else {
      saved.parent.appendChild(imgBox)
    }

    // Flip from fullscreen back to panel position
    Flip.from(fullscreenState, {
      duration: 0.5,
      ease:     'power3.inOut',
      scale:    true,
      onComplete: () => {
        const overlay = detailOverlayRef.current!
        overlay.style.display = 'none'
        setDetailBusiness(null)
        currentZoomedImgRef.current = null
        savedImgParentRef.current   = null
        hstRef.current?.enable()
        isZoomingRef.current = false
      },
    })
  }, [])

  // ── Cerrar detalle sin animación — usado por el botón Atrás del Navbar ──
  // (el zoom reverso de imagen es solo para categoría → home, no para negocio → categoría)
  const handleInstantCloseDetail = useCallback(() => {
    setShowDetailInfo(false)
    setDetailBusiness(null)

    const imgBox = currentZoomedImgRef.current
    const saved  = savedImgParentRef.current

    if (imgBox && saved) {
      // Mismo motivo que en handleCloseDetail: restaurar a los valores
      // exactos de la JSX, no a '' — React no los va a reponer solo.
      imgBox.style.position     = 'relative'
      imgBox.style.inset        = ''
      imgBox.style.width        = '55vw'
      imgBox.style.height       = '75vh'
      imgBox.style.borderRadius = '16px'
      imgBox.style.zIndex       = ''
      imgBox.style.cursor       = 'pointer'

      if (saved.next) {
        saved.parent.insertBefore(imgBox, saved.next)
      } else {
        saved.parent.appendChild(imgBox)
      }
    }

    const overlay = detailOverlayRef.current
    if (overlay) overlay.style.display = 'none'

    currentZoomedImgRef.current = null
    savedImgParentRef.current   = null
    hstRef.current?.enable()
    isZoomingRef.current = false
  }, [])

  // Expone el cierre instantáneo al Navbar (componente hermano, sin state compartido)
  // mientras el detalle de negocio está abierto — así Atrás sabe que debe hacer
  // solo fade simple en vez del zoom reverso de categoría.
  useEffect(() => {
    const w = window as unknown as { __closeBusinessDetail?: () => void }
    w.__closeBusinessDetail = showDetailInfo ? handleInstantCloseDetail : undefined
    return () => { w.__closeBusinessDetail = undefined }
  }, [showDetailInfo, handleInstantCloseDetail])

  // ── Reduce-motion: entrance for vertical list ───────────────────────────
  const verticalCardRefs = useRef<(HTMLDivElement | null)[]>([])
  const verticalCanInteractRef = useRef(false)

  useEffect(() => {
    if (!isReduced) return
    registerGSAPPlugins()
    const cards = verticalCardRefs.current.filter((c): c is HTMLDivElement => Boolean(c))
    if (!cards.length) return
    gsap.fromTo(cards,
      { opacity: 0, y: 40 },
      {
        opacity: 1, y: 0,
        duration: 0.5, stagger: 0.06, delay: 0.15,
        onComplete: () => { verticalCanInteractRef.current = true },
      }
    )
    return () => gsap.killTweensOf(cards)
  }, [isReduced])

  // ─────────────────────────────────────────────────────────────────────────
  // RENDER
  // ─────────────────────────────────────────────────────────────────────────
  return (
    <main
      className="bg-space fade-from-black"
      style={{ color: '#F5F7FA', visibility: ready ? 'visible' : 'hidden' }}
    >

      {/* ── Business detail overlay (Flip zoom destination) ─────────────── */}
      <div
        ref={detailOverlayRef}
        style={{
          position:      'fixed',
          inset:         0,
          zIndex:        9997,
          display:       'none',
          flexDirection: 'column',
          background:    '#0A0A0F',
          overflow:      'hidden',
        }}
      >
        {/* Business info fades in after Flip completes */}
        {showDetailInfo && detailBusiness && (
          <BusinessDetail
            business={detailBusiness}
            onClose={handleCloseDetail}
          />
        )}
      </div>

      {/* ── REDUCE MOTION: vertical list ─────────────────────────────────── */}
      {isReduced && (
        <div style={{ paddingTop: '80px', paddingBottom: '120px' }}>
          {/* Category header */}
          <div style={{ textAlign: 'center', padding: '4vh 24px 6vh' }}>
            <h1
              className="font-display"
              style={{ fontWeight: 200, fontSize: 'clamp(2rem, 6vw, 5rem)', color: '#F5F7FA', lineHeight: 1.1 }}
            >
              {category.name}
            </h1>
            <p style={{ color: '#94a3b8', marginTop: '0.75rem', fontSize: '0.9rem' }}>
              {businesses.length} soluciones disponibles
            </p>
          </div>

          {/* Business cards — vertical */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 max-w-[900px] mx-auto px-6">
            {businesses.map((biz, i) => (
              <div
                key={biz.name}
                ref={(el) => { verticalCardRefs.current[i] = el }}
                style={{
                  position:     'relative',
                  overflow:     'hidden',
                  borderRadius: '12px',
                  border:       '1px solid rgba(255,255,255,0.08)',
                  height:       '300px',
                }}
              >
                {biz.image && (
                  <Image src={biz.image} alt={biz.name} fill className="object-cover"
                    sizes="(max-width:639px) 100vw, 420px" />
                )}
                <div style={{ position: 'absolute', inset: 0, background: 'linear-gradient(to top, rgba(10,10,15,0.9) 0%, rgba(10,10,15,0.2) 60%, transparent 100%)' }} />
                <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, padding: '1.25rem' }}>
                  <p className="font-display" style={{ fontWeight: 300, fontSize: '1.1rem' }}>{biz.name}</p>
                </div>
              </div>
            ))}
          </div>

          {/* Next category link */}
          {getNextCategorySlug(slug) && (
            <div style={{ textAlign: 'center', marginTop: '4rem' }}>
              <PrimaryButton
                variant="outline"
                onClick={() => router.push(`/categoria/${getNextCategorySlug(slug)!}`)}
              >
                Siguiente categoría →
              </PrimaryButton>
            </div>
          )}
        </div>
      )}

      {/* ── HORIZONTAL SCROLL ────────────────────────────────────────────── */}
      {!isReduced && (
        <div
          ref={hContainerRef}
          style={{
            display: 'flex',
            width:   `${totalPanels * 100}vw`,
          }}
        >
          {/* ── INTRO PANEL ─────────────────────────────────────────────── */}
          <div
            ref={(el) => { panelRefs.current[0] = el }}
            style={{
              width:          '100vw',
              height:         '100vh',
              flexShrink:     0,
              display:        'flex',
              flexDirection:  'column',
              alignItems:     'center',
              justifyContent: 'center',
              padding:        '0 8vw 100px',
              textAlign:      'center',
            }}
          >
            <p style={{ color: '#94a3b8', fontSize: '0.75rem', letterSpacing: '0.3em', textTransform: 'uppercase', marginBottom: '1.5rem' }}>
              {businesses.length} soluciones
            </p>
            <h1
              className="category-text font-display"
              style={{ fontWeight: 200, fontSize: 'clamp(3rem, 8vw, 7rem)', color: '#F5F7FA', lineHeight: 1.05, letterSpacing: '-0.01em' }}
            >
              {category.name}
            </h1>
            <p style={{ color: '#94a3b8', marginTop: '2.5rem', fontSize: '0.85rem', letterSpacing: '0.08em' }}>
              Desliza para explorar →
            </p>
          </div>

          {/* ── BUSINESS PANELS ─────────────────────────────────────────── */}
          {businesses.map((biz, i) => (
            <div
              key={biz.name}
              ref={(el) => { panelRefs.current[i + 1] = el }}
              style={{
                width:         '100vw',
                height:        '100vh',
                flexShrink:    0,
                display:       'flex',
                flexDirection: 'row',
                alignItems:    'center',
                justifyContent:'space-between',
                padding:       '0 8vw 100px',
                gap:           '6vw',
              }}
            >
              {/* Business info — izquierda (~35% del ancho) */}
              <div style={{ flex: '1 1 auto', maxWidth: '35%' }}>
                <p className="category-text" style={{ fontSize: '0.75rem', letterSpacing: '0.2em', color: 'rgba(184,193,204,0.5)', marginBottom: '20px' }}>
                  {i + 1} / {businesses.length}
                </p>
                <h2
                  className="category-text font-display"
                  style={{
                    fontSize:      'clamp(2.8rem, 4.5vw, 5rem)',
                    fontWeight:    200,
                    letterSpacing: '0.02em',
                    color:         '#F5F7FA',
                    fontFamily:    'var(--font-display)',
                    lineHeight:    1.1,
                    marginBottom:  '32px',
                  }}
                >
                  {biz.name}
                </h2>

                <ReadingDescription text={getBusinessDescription(biz.name)} />

                {/* Botones debajo de la descripción — ocultos por completo mientras el detalle está abierto */}
                {!showDetailInfo && (
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '12px', alignItems: 'flex-start' }}>
                    <button
                      onClick={() => handleBusinessZoom(i)}
                      onMouseEnter={(e) => { e.currentTarget.style.background = 'rgba(20,123,255,0.25)' }}
                      onMouseLeave={(e) => { e.currentTarget.style.background = 'rgba(20,123,255,0.12)' }}
                      style={{
                        background:     'rgba(20,123,255,0.12)',
                        border:         '1px solid rgba(20,123,255,0.4)',
                        borderRadius:   '12px',
                        padding:        '14px 32px',
                        color:          '#F5F7FA',
                        fontSize:       '1rem',
                        fontWeight:     500,
                        letterSpacing:  '0.05em',
                        cursor:         'pointer',
                        backdropFilter: 'blur(8px)',
                        transition:     'all 0.3s ease',
                      }}
                    >
                      {businessCopyFallback.verDetalle}
                    </button>

                    <button
                      onClick={() => router.push(`/pricing/${slug}`, { scroll: false })}
                      style={{
                        background:   'transparent',
                        border:       '1px solid rgba(255,255,255,0.15)',
                        borderRadius: '12px',
                        padding:      '12px 24px',
                        color:        '#B8C1CC',
                        fontSize:     '0.85rem',
                        cursor:       'pointer',
                      }}
                    >
                      {businessCopyFallback.verPrecios} →
                    </button>
                  </div>
                )}
              </div>

              {/* Clickable image container — Flip target, derecha (~55% del ancho) */}
              <div
                ref={(el) => { imgContainerRefs.current[i] = el }}
                role="button"
                tabIndex={0}
                aria-label={`Ver detalle de ${biz.name}`}
                onClick={() => handleBusinessZoom(i)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault()
                    handleBusinessZoom(i)
                  }
                }}
                style={{
                  position:     'relative',
                  width:        '55vw',
                  maxWidth:     '55vw',
                  height:       '75vh',
                  marginLeft:   'auto',
                  borderRadius: '16px',
                  overflow:     'hidden',
                  cursor:       'pointer',
                  flexShrink:   0,
                }}
              >
                {biz.image && (
                  <Image
                    src={biz.image}
                    alt={biz.name}
                    fill
                    sizes="55vw"
                    className="object-cover object-center"
                    priority={i < 2}
                  />
                )}
                <div
                  style={{
                    position: 'absolute', inset: 0,
                    background: 'linear-gradient(to top, rgba(10,10,15,0.6) 0%, rgba(10,10,15,0.1) 60%, transparent 100%)',
                  }}
                />
                {/* Expand hint */}
                <div
                  style={{
                    position:   'absolute',
                    bottom:     '1rem',
                    right:      '1rem',
                    background: 'rgba(10,10,15,0.6)',
                    backdropFilter: 'blur(6px)',
                    borderRadius: '999px',
                    padding:    '0.3rem 0.75rem',
                    fontSize:   '0.7rem',
                    color:      '#94a3b8',
                    letterSpacing: '0.06em',
                  }}
                >
                  Ver más ↗
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* ── Anchor a pricing de esta categoría (F5) ─────────────────────── */}
      <div style={{ textAlign: 'center', padding: '10vh 8vw 8vh' }}>
        <Link
          id="pricing"
          href={`/pricing/${slug}`}
          style={{
            display:       'inline-block',
            color:         '#7BAAFF',
            fontSize:      '0.95rem',
            letterSpacing: '0.04em',
            textDecoration: 'underline',
            textUnderlineOffset: '4px',
          }}
        >
          {pricingCopy.viewPricingPrefix} {category.name} →
        </Link>
      </div>

      {/* ── Transición a la siguiente categoría (o a precios si es la última) ── */}
      {!isReduced && (
        nextCategory ? (
          <NextPageBlock
            nextSlug={nextCategory.id}
            nextName={nextCategory.name}
            basePath="/categoria"
          />
        ) : (
          <NextPageBlock
            nextSlug="overview"
            nextName="Elige tu plan"
            basePath="/pricing"
          />
        )
      )}
    </main>
  )
}

// ── Business detail overlay content ──────────────────────────────────────────

function BusinessDetail({ business, onClose }: { business: Business; onClose: () => void }) {
  return (
    <div
      style={{
        position:      'absolute',
        inset:         0,
        zIndex:        2,
        display:       'flex',
        flexDirection: 'column',
        padding:       '0 8vw 120px',
        justifyContent:'flex-end',
        animation:     'fadeFromBlack 0.35s ease-out forwards',
        pointerEvents: 'none',
      }}
    >
      {/* Close button */}
      <button
        onClick={onClose}
        style={{
          position:    'absolute',
          top:         '2rem',
          right:       '2rem',
          background:  'rgba(10,10,15,0.7)',
          backdropFilter: 'blur(8px)',
          border:      '1px solid rgba(255,255,255,0.12)',
          borderRadius:'999px',
          color:       '#F5F7FA',
          fontSize:    '1.1rem',
          width:       '2.5rem',
          height:      '2.5rem',
          cursor:      'pointer',
          display:     'flex',
          alignItems:  'center',
          justifyContent: 'center',
          pointerEvents: 'auto',
        }}
        aria-label="Cerrar"
      >
        ×
      </button>

      {/* Business info */}
      <div style={{ pointerEvents: 'auto' }}>
        <h2
          className="category-text font-display"
          style={{ fontWeight: 200, fontSize: 'clamp(2.5rem, 5vw, 4.5rem)', letterSpacing: '0.05em', color: '#F5F7FA', lineHeight: 1.1 }}
        >
          {business.name}
        </h2>

        <p className="business-description" style={{ color: '#B8C1CC', marginTop: '0.75rem', fontSize: '1rem', lineHeight: 1.7, maxWidth: '520px' }}>
          {getBusinessDescription(business.name)}
        </p>

        <ul style={{ marginTop: '1.5rem', listStyle: 'none', padding: 0, display: 'grid', gap: '0.6rem' }}>
          {businessCopyFallback.features.map((f, i) => (
            <li key={i} style={{ display: 'flex', gap: '0.6rem', alignItems: 'flex-start', color: '#E2E8F0', fontSize: '0.9rem' }}>
              <FeatureIcon />
              {f}
            </li>
          ))}
        </ul>

        <div style={{ marginTop: '2rem' }}>
          <PrimaryButton
            size="lg"
            onClick={() => {
              const el = document.getElementById('pricing')
              if (el) el.scrollIntoView({ behavior: 'smooth' })
            }}
          >
            {businessCopyFallback.ctaLabel}
          </PrimaryButton>
        </div>
      </div>
    </div>
  )
}

// ── Helpers ───────────────────────────────────────────────────────────────────

function FeatureIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" aria-hidden="true"
      style={{ flexShrink: 0, marginTop: '0.2em' }}>
      <circle cx="7" cy="7" r="5.75" stroke="#6B8AFD" strokeWidth="1.25" />
      <polyline points="4.5,7 6,8.5 9.5,5" stroke="#6B8AFD" strokeWidth="1.25"
        strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}
