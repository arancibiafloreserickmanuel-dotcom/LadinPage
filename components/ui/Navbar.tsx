'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import { navbarCopy, brandName, contactPlaceholders } from '@/content/copy'
import BackButton from '@/components/ui/BackButton'
import { categories } from '@/content/categories'
import { playSfx } from '@/lib/sfx'

export default function Navbar() {
  const router   = useRouter()
  const pathname = usePathname()
  const [soundOn,  setSoundOn]  = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)

  // Extract slug when on /categoria/[slug] so Atrás pushes /?from=slug
  const categorySlug = pathname.startsWith('/categoria/')
    ? pathname.replace('/categoria/', '')
    : null

  // On /pricing/[slug], Atrás must go back to the category page, not to '/'
  const pricingSlug = pathname.startsWith('/pricing/')
    ? pathname.replace('/pricing/', '')
    : null

  // Detalle de un proyecto (/proyectos/[id]): al volver suena el mismo "cerrar proyecto"
  const inProject = pathname.startsWith('/proyectos/')

  // «Atrás» sale como cuarto botón dentro de un proyecto, un área o su plan
  const canGoBack = inProject || !!categorySlug || !!pricingSlug

  const handleBack = useCallback(() => {
    // Si hay un detalle de negocio abierto: solo fade simple, sin zoom de imagen.
    // El zoom reverso es exclusivo de categoría → home.
    const closeBusinessDetail = (window as unknown as { __closeBusinessDetail?: () => void }).__closeBusinessDetail
    if (closeBusinessDetail) {
      document.body.style.transition = 'opacity 0.2s ease'
      document.body.style.opacity = '0'
      setTimeout(() => {
        closeBusinessDetail()
        document.body.style.opacity = '1'
        document.body.style.transition = ''
      }, 200)
      return
    }

    if (pricingSlug && categories.some((c) => c.id === pricingSlug)) {
      router.push(`/categoria/${pricingSlug}`, { scroll: false })
      return
    }

    if (!categorySlug) {
      if (inProject) playSfx('project-close', { gap: 400 })
      // si se abrió el enlace directo no hay a dónde volver: a la sala de proyectos
      if (window.history.length > 1) router.back()
      else router.push('/proyectos')
      return
    }

    playSfx('project-close', { gap: 400 })

    // Fade out inmediato de la página de categoría
    document.body.style.transition = 'opacity 0.25s ease-in'
    document.body.style.opacity = '0'

    setTimeout(() => {
      document.body.style.opacity = '1'
      document.body.style.transition = ''
    }, 300)

    document.querySelectorAll('#back-overlay').forEach(el => el.remove())

    const zoomRect  = JSON.parse(sessionStorage.getItem('zoomRect') || 'null')
    const zoomImage = sessionStorage.getItem('zoomImage')

    if (!zoomRect || !zoomImage) {
      sessionStorage.setItem('isReturning', 'true')
      router.push('/', { scroll: false })
      return
    }

    const overlay = document.createElement('div')
    overlay.id = 'back-overlay'
    overlay.style.cssText = `
      position: fixed;
      top: 0;
      left: 0;
      width: 100vw;
      height: 100vh;
      background-image: url('${zoomImage}');
      background-size: cover;
      background-position: center;
      border-radius: 0px;
      z-index: 9999;
      pointer-events: none;
      transition: top 1.4s cubic-bezier(0.25,0.1,0.25,1),
                  left 1.4s cubic-bezier(0.25,0.1,0.25,1),
                  width 1.4s cubic-bezier(0.25,0.1,0.25,1),
                  height 1.4s cubic-bezier(0.25,0.1,0.25,1),
                  border-radius 1.4s cubic-bezier(0.25,0.1,0.25,1);
    `
    document.body.appendChild(overlay)

    overlay.getBoundingClientRect()

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        overlay.style.top          = `${zoomRect.top}px`
        overlay.style.left         = `${zoomRect.left}px`
        overlay.style.width        = `${zoomRect.width}px`
        overlay.style.height       = `${zoomRect.height}px`
        overlay.style.borderRadius = '15px'
      })
    })

    setTimeout(() => {
      sessionStorage.setItem('isReturning', 'true')
      router.push('/', { scroll: false })
    }, 250)
  }, [router, categorySlug, pricingSlug, inProject])

  // "Categorías" — scroll suave si ya estamos en la home, navega con anchor
  // si estamos en cualquier otra página. El id real de la sección es
  // "categories-section" (el mismo que ya usa Footer.tsx), no "categorias".
  const handleCategorias = useCallback(() => {
    if (pathname === '/') {
      document.getElementById('categories-section')?.scrollIntoView({ behavior: 'smooth' })
    } else {
      router.push('/#categories-section')
    }
  }, [pathname, router])

  const closeMenu = useCallback(() => setMenuOpen(false), [])

  // Sonido: un solo toque activa/desactiva; al activar, el navegador concede
  // el permiso de audio (AudioContext.resume requiere un gesto del usuario).
  const audioRef = useRef<AudioContext | null>(null)
  const toggleSound = useCallback(() => {
    setSoundOn((on) => {
      const next = !on
      try {
        if (next) {
          const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
          if (Ctx) {
            audioRef.current = audioRef.current ?? new Ctx()
            void audioRef.current.resume()
          }
        } else {
          void audioRef.current?.suspend()
        }
      } catch { /* sin audio disponible */ }
      return next
    })
  }, [])

  // Avisa a la escena pixel de la mascota cuando el usuario enciende/apaga el sonido
  const soundMounted = useRef(false)
  useEffect(() => {
    if (!soundMounted.current) { soundMounted.current = true; return }
    window.dispatchEvent(new CustomEvent('ladin:sound', { detail: { on: soundOn } }))
  }, [soundOn])

  // Cierra el panel con Escape
  useEffect(() => {
    if (!menuOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setMenuOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [menuOpen])

  const shadow = 'rgba(0,0,0,0.04) 0px 6px 10px 0px, rgba(0,0,0,0.04) 0px 2px 4px 0px'

  const circleBtn: React.CSSProperties = {
    width: '40px', height: '40px', borderRadius: '50%',
    background: '#ffffff', border: 'none', cursor: 'pointer',
    display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
    color: '#000000', boxShadow: shadow, transition: 'opacity 150ms ease',
  }
  const pillBtn: React.CSSProperties = {
    display: 'inline-flex', alignItems: 'center', gap: '10px',
    height: '40px', padding: '0 20px', borderRadius: '87.5px', border: 'none', cursor: 'pointer',
    background: '#ffffff',
    color: '#000000',
    fontSize: '0.75rem', fontWeight: 500, textTransform: 'uppercase', letterSpacing: '-0.02em',
    fontFamily: 'var(--font-inter, Inter, sans-serif)', boxShadow: shadow, transition: 'opacity 150ms ease',
  }

  return (
    <>
      {/* ── Marca — texto simple, pequeño, sin contenedor ─────────────────── */}
      <Link
        href="/"
        className={`nav-brand ${canGoBack ? 'nav-brand-covered' : ''}`}
        style={{
          position: 'fixed', top: '22px', left: '24px', zIndex: 50,
          color: '#ffffff', mixBlendMode: 'difference',
          fontSize: '0.75rem', fontWeight: 500, letterSpacing: '-0.02em',
          textTransform: 'uppercase', textDecoration: 'none',
        }}
      >
        {brandName}
      </Link>

      {/* ── Controles: (Atrás) · sonido · Hablemos · Menú ─────────────────── */}
      {/* Cada control es fixed por separado: así el efecto Goey (mix-blend) mezcla
          con la página y no con un contenedor intermedio. */}
      <style>{`
        :root { --nav-menu: 108px; --nav-talk: 128px; }
        .nav-veil { display: none; position: fixed; inset: 0 0 auto; height: 84px; z-index: 49; pointer-events: none; -webkit-backdrop-filter: blur(10px); backdrop-filter: blur(10px); -webkit-mask-image: linear-gradient(#000 55%, transparent); mask-image: linear-gradient(#000 55%, transparent); }
        .nav-back { right: calc(16px + var(--nav-menu) + var(--nav-talk) + 80px); }
        @media (max-width: 639px) {
          :root { --nav-menu: 40px; --nav-talk: 112px; }
          .nav-back { left: 16px; right: auto; }
          .nav-label { display: none; }
          /* se queda arriba: al bajar ya no se encima con los textos */
          .nav-brand { position: absolute !important; left: 16px !important; }
          .nav-brand-covered { display: none; }
          .nav-veil { display: block; }
        }
      `}</style>

      {canGoBack && <div aria-hidden className="nav-veil" />}

      {canGoBack && (
        <BackButton
          onClick={() => { closeMenu(); handleBack() }}
          ownSound={!!categorySlug || inProject}
          className="nav-back"
          style={{ position: 'fixed', top: '16px', zIndex: 53, boxShadow: shadow }}
        />
      )}

      <button
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={soundOn ? 'Desactivar sonido' : 'Activar sonido'}
        title={soundOn ? 'Desactivar sonido' : 'Activar sonido'}
        style={{ ...circleBtn, position: 'fixed', top: '16px', right: 'calc(16px + var(--nav-menu) + var(--nav-talk) + 16px)', zIndex: 53 }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.7' }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
      >
        {soundOn ? (
          <svg width="18" height="10" viewBox="0 0 18 10" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden>
            <path d="M1 5c2-5 3-5 4 0s2 5 4 0 3-5 4 0 2 4 4 0" />
          </svg>
        ) : (
          <span aria-hidden style={{ width: '16px', height: '2px', background: 'currentColor', display: 'block' }} />
        )}
      </button>

      {/* Hablemos: directo al WhatsApp. Sin efectos de mezcla, para que se lea también en páginas oscuras */}
      <a
        href={contactPlaceholders.whatsappHref}
        target="_blank"
        rel="noopener noreferrer"
        style={{ ...pillBtn, position: 'fixed', top: '16px', right: 'calc(16px + var(--nav-menu) + 8px)', zIndex: 53, width: 'var(--nav-talk)', padding: 0, justifyContent: 'center', background: '#2b2e3a', color: '#ffffff', textDecoration: 'none' }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8' }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
      >
        {navbarCopy.talk}
        <span aria-hidden style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor' }} />
      </a>

      <button
        onClick={() => setMenuOpen((open) => !open)}
        aria-expanded={menuOpen}
        aria-label={menuOpen ? 'Cerrar menú' : 'Abrir menú'}
        style={{ ...pillBtn, position: 'fixed', top: '16px', right: '16px', zIndex: 53, width: 'var(--nav-menu)', padding: 0, justifyContent: 'center', gap: '8px' }}
        onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.7' }}
        onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
      >
        <span className="nav-label">{menuOpen ? 'Cerrar' : navbarCopy.menu}</span>
        <span aria-hidden style={{ display: 'inline-flex', gap: '3px' }}>
          {[0, 1].slice(0, menuOpen ? 1 : 2).map((i) => (
            <span key={i} style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor' }} />
          ))}
        </span>
      </button>

      {/* ── Panel desplegable ─────────────────────────────────────────────── */}
      {menuOpen && (
        <>
          <div onClick={closeMenu} aria-hidden style={{ position: 'fixed', inset: 0, zIndex: 51 }} />
          <div
            role="menu"
            style={{
              position: 'fixed', top: '64px', right: '16px', zIndex: 52,
              width: 'min(320px, calc(100vw - 32px))',
              background: '#ffffff', borderRadius: '15px', boxShadow: shadow,
              padding: '24px', display: 'grid', gap: '4px',
            }}
          >
            <PanelLink onClick={() => { closeMenu(); handleCategorias() }}>{navbarCopy.categorias}</PanelLink>
            <PanelLink href="/nosotros" active={pathname === '/nosotros'} onClick={closeMenu}>Nosotros</PanelLink>
            <PanelLink href="/proyectos" active={pathname.startsWith('/proyectos')} onClick={closeMenu}>Proyectos</PanelLink>
            <PanelLink href="/pricing" active={pathname.startsWith('/pricing')} onClick={closeMenu}>{navbarCopy.precios}</PanelLink>
          </div>
        </>
      )}
    </>
  )
}

// ── PanelLink ─────────────────────────────────────────────────────────────────
// Fila grande en mayúsculas del panel; punto negro a la derecha en la página actual.

function PanelLink({ children, href, onClick, active }: { children: React.ReactNode; href?: string; onClick?: () => void; active?: boolean }) {
  const style: React.CSSProperties = {
    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
    width: '100%', padding: '8px 0', background: 'none', border: 'none', cursor: 'pointer',
    color: '#000000', fontSize: '1.375rem', fontWeight: 400, letterSpacing: '-0.02em',
    textTransform: 'uppercase', textDecoration: 'none', textAlign: 'left',
    fontFamily: 'var(--font-inter, Inter, sans-serif)', transition: 'opacity 150ms ease',
  }
  const dot = active ? <span aria-hidden style={{ width: '8px', height: '8px', borderRadius: '50%', background: '#000000' }} /> : null
  const enter = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.opacity = '0.6' }
  const leave = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.opacity = '1' }
  if (href) {
    return <Link href={href} onClick={onClick} style={style} onMouseEnter={enter} onMouseLeave={leave}>{children}{dot}</Link>
  }
  return <button onClick={onClick} style={style} onMouseEnter={enter} onMouseLeave={leave}>{children}{dot}</button>
}
