'use client'

import { useState, useCallback, useEffect } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { navbarCopy, brandName } from '@/content/copy'

export default function Navbar() {
  const router   = useRouter()
  const pathname = usePathname()
  const [soundOn,  setSoundOn]  = useState(false)
  const [menuOpen, setMenuOpen] = useState(false)
  const [user, setUser] = useState<User | null>(null)

  // Sesión de Supabase — se lee al montar y se sigue en vivo (login/logout
  // en otra pestaña, expiración de token, etc.)
  useEffect(() => {
    const supabase = createClient()
    supabase.auth.getUser().then(({ data }) => setUser(data.user))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setUser(session?.user ?? null)
    })
    return () => subscription.unsubscribe()
  }, [])

  const handleSignIn = useCallback(async () => {
    const supabase = createClient()
    await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: `${window.location.origin}/auth/callback` },
    })
  }, [])

  const isRoot = pathname === '/'

  // Extract slug when on /categoria/[slug] so Atrás pushes /?from=slug
  const categorySlug = pathname.startsWith('/categoria/')
    ? pathname.replace('/categoria/', '')
    : null

  // On /pricing/[slug], Atrás must go back to the category page, not to '/'
  const pricingSlug = pathname.startsWith('/pricing/')
    ? pathname.replace('/pricing/', '')
    : null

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

    if (pricingSlug) {
      router.push(`/categoria/${pricingSlug}`, { scroll: false })
      return
    }

    if (!categorySlug) { router.back(); return }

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
        overlay.style.borderRadius = '16px'
      })
    })

    setTimeout(() => {
      sessionStorage.setItem('isReturning', 'true')
      router.push('/', { scroll: false })
    }, 250)
  }, [router, categorySlug, pricingSlug])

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

  return (
    <>
      {/* ── Logo/marca — flotante, esquina superior izquierda ─────────────── */}
      <Link
        href="/"
        style={{
          position:       'fixed',
          top:            '24px',
          left:           '24px',
          zIndex:         50,
          display:        'inline-flex',
          alignItems:     'center',
          padding:        '10px 20px',
          background:     'rgba(10,10,15,0.75)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border:         '1px solid rgba(255,255,255,0.08)',
          borderRadius:   '999px',
          boxShadow:      '0 4px 24px rgba(0,0,0,0.35)',
          textDecoration: 'none',
        }}
      >
        <span
          className="font-display"
          style={{ color: '#F5F7FA', fontWeight: 300, fontSize: '0.95rem', letterSpacing: '0.02em' }}
        >
          {brandName}
        </span>
      </Link>

      {/* ── Floating pill — top right ─────────────────────────────────────── */}
      <nav
        aria-label="Barra de navegación"
        style={{
          position:       'fixed',
          top:            '24px',
          right:          '24px',
          zIndex:         50,
          display:        'flex',
          flexDirection:  'row',
          alignItems:     'center',
          gap:            '4px',
          padding:        '8px 16px',
          background:     'rgba(10,10,15,0.75)',
          backdropFilter: 'blur(12px)',
          WebkitBackdropFilter: 'blur(12px)',
          border:         '1px solid rgba(255,255,255,0.08)',
          borderRadius:   '999px',
          boxShadow:      '0 4px 24px rgba(0,0,0,0.35)',
          pointerEvents:  'auto',
        }}
      >
        {!isRoot && (
          <NavBtn onClick={handleBack}>
            {navbarCopy.back}
          </NavBtn>
        )}

        <NavBtn onClick={() => setSoundOn(v => !v)} active={soundOn} title="Activar/desactivar sonido" ariaLabel={soundOn ? 'Desactivar sonido' : 'Activar sonido'}>
          {navbarCopy.sound}
        </NavBtn>

        {/* Links de navegación — visibles solo en desktop, en móvil viven en el panel del ☰ */}
        <div className="hidden sm:flex" style={{ alignItems: 'center', gap: '1.25rem', margin: '0 0.5rem' }}>
          <NavLink onClick={handleCategorias}>{navbarCopy.categorias}</NavLink>
          <NavLink href="/pricing">{navbarCopy.precios}</NavLink>
          <NavLink href="/contacto">{navbarCopy.contacto}</NavLink>
        </div>

        <div className="hidden sm:block">
          <SessionButton user={user} onSignIn={handleSignIn} />
        </div>

        <div className="sm:hidden">
          <NavBtn onClick={() => setMenuOpen(v => !v)} active={menuOpen} ariaLabel={menuOpen ? 'Cerrar menú' : 'Abrir menú'}>
            {navbarCopy.menu}
          </NavBtn>
        </div>
      </nav>

      {/* ── Menu overlay (móvil) ─────────────────────────────────────────── */}
      {menuOpen && (
        <div
          onClick={closeMenu}
          style={{
            position:       'fixed',
            inset:          0,
            background:     'rgba(10,10,15,0.75)',
            backdropFilter: 'blur(8px)',
            WebkitBackdropFilter: 'blur(8px)',
            zIndex:         49,
            display:        'flex',
            alignItems:     'center',
            justifyContent: 'center',
          }}
        >
          <div
            onClick={e => e.stopPropagation()}
            style={{
              background:   'rgba(17,20,32,0.96)',
              border:       '1px solid rgba(255,255,255,0.10)',
              borderRadius: '20px',
              padding:      '2rem 2.5rem',
              minWidth:     '260px',
              maxWidth:     '380px',
              width:        '90vw',
              display:      'grid',
              gap:          '1.5rem',
            }}
          >
            <NavLink onClick={() => { handleCategorias(); closeMenu() }}>{navbarCopy.categorias}</NavLink>
            <NavLink href="/pricing" onClick={closeMenu}>{navbarCopy.precios}</NavLink>
            <NavLink href="/contacto" onClick={closeMenu}>{navbarCopy.contacto}</NavLink>

            <div style={{ marginTop: '0.5rem' }}>
              <SessionButton user={user} onSignIn={() => { handleSignIn(); closeMenu() }} />
            </div>
          </div>
        </div>
      )}
    </>
  )
}

// ── NavLink ───────────────────────────────────────────────────────────────────
// Link de texto plano del menú principal (distinto de NavBtn, que es un
// botón-símbolo en pill). Soft White, peso 300, sin subrayado, hover a
// opacity 0.7 — nada de colores nuevos.

interface NavLinkProps {
  children: React.ReactNode
  href?: string
  onClick?: () => void
}

function NavLink({ children, href, onClick }: NavLinkProps) {
  const style: React.CSSProperties = {
    color:          '#F5F7FA',
    fontWeight:     300,
    fontSize:       '0.9rem',
    textDecoration: 'none',
    cursor:         'pointer',
    background:     'none',
    border:         'none',
    padding:        0,
    fontFamily:     'var(--font-inter, Inter, sans-serif)',
    transition:     'opacity 200ms ease',
    whiteSpace:     'nowrap',
  }
  const onMouseEnter = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.opacity = '0.7' }
  const onMouseLeave = (e: React.MouseEvent<HTMLElement>) => { e.currentTarget.style.opacity = '1' }

  if (href) {
    return (
      <Link href={href} onClick={onClick} style={style} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
        {children}
      </Link>
    )
  }

  return (
    <button onClick={onClick} style={style} onMouseEnter={onMouseEnter} onMouseLeave={onMouseLeave}>
      {children}
    </button>
  )
}

// ── SessionButton ─────────────────────────────────────────────────────────────
// Pill blanco existente (sin cambios de estilo) — reutilizado en el pill de
// desktop y en el panel móvil.

function SessionButton({ user, onSignIn }: { user: User | null; onSignIn: () => void }) {
  const pillStyle: React.CSSProperties = {
    display:        'inline-flex',
    alignItems:     'center',
    justifyContent: 'center',
    gap:            '6px',
    padding:        '0.35rem 0.85rem',
    borderRadius:   '999px',
    background:     '#F5F7FA',
    color:          '#0A0A0F',
    fontSize:       '0.82rem',
    fontWeight:     500,
    whiteSpace:     'nowrap',
    fontFamily:     'var(--font-inter, Inter, sans-serif)',
    letterSpacing:  '0.02em',
    textDecoration: 'none',
    border:         'none',
  }

  if (user) {
    return (
      <Link href="/cuenta" style={pillStyle}>
        Mi cuenta
      </Link>
    )
  }

  return (
    <button
      onClick={onSignIn}
      aria-label="Iniciar sesión con Google"
      style={{ ...pillStyle, cursor: 'pointer', transition: 'filter 150ms ease' }}
      onMouseEnter={(e) => { e.currentTarget.style.filter = 'brightness(0.92)' }}
      onMouseLeave={(e) => { e.currentTarget.style.filter = '' }}
    >
      {navbarCopy.signIn}
      <span aria-hidden style={{ fontSize: '0.9rem' }}>→</span>
    </button>
  )
}

// ── NavBtn ────────────────────────────────────────────────────────────────────

interface NavBtnProps {
  children:  React.ReactNode
  onClick?:  () => void
  active?:   boolean
  accent?:   boolean
  title?:    string
  ariaLabel?: string
}

function NavBtn({ children, onClick, active, accent, title, ariaLabel }: NavBtnProps) {
  return (
    <button
      onClick={onClick}
      title={title}
      aria-label={ariaLabel ?? title}
      style={{
        display:       'inline-flex',
        alignItems:    'center',
        justifyContent:'center',
        padding:       '0.35rem 0.85rem',
        borderRadius:  '999px',
        background:    active ? 'rgba(255,255,255,0.10)' : 'transparent',
        border:        'none',
        color:         accent ? '#7BAAFF' : active ? '#F5F7FA' : 'rgba(245,247,250,0.7)',
        fontSize:      '0.82rem',
        fontWeight:    400,
        cursor:        'pointer',
        whiteSpace:    'nowrap',
        transition:    'color 150ms ease, background 150ms ease',
        fontFamily:    'var(--font-inter, Inter, sans-serif)',
        letterSpacing: '0.02em',
      }}
    >
      {/* Contenido visible decorativo (símbolo) oculto del árbol de accesibilidad
          cuando hay un ariaLabel explícito — evita el mismatch "texto visible
          vs. nombre accesible" (WCAG 2.5.3) que da un símbolo como "∿"/"☰". */}
      <span aria-hidden={ariaLabel ? true : undefined}>{children}</span>
    </button>
  )
}
