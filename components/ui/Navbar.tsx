'use client'

import { useState, useCallback, useEffect, useRef } from 'react'
import { useRouter, usePathname } from 'next/navigation'
import Link from 'next/link'
import type { User } from '@supabase/supabase-js'
import { createClient } from '@/lib/supabase/client'
import { navbarCopy, brandName } from '@/content/copy'
import GoeyButton from '@/components/ui/GoeyButton'
import { playSfx } from '@/lib/sfx'

const PILL_W = 128 // ancho visible fijo del botón Hablemos / Cerrar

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

  // Detalle de un proyecto (/proyectos/[id]): al volver suena el mismo "cerrar proyecto"
  const inProject = pathname.startsWith('/proyectos/')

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

    if (!categorySlug) {
      if (inProject) playSfx('project-close', { gap: 400 })
      router.back()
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
        style={{
          position: 'fixed', top: '22px', left: '24px', zIndex: 50,
          color: '#ffffff', mixBlendMode: 'difference',
          fontSize: '0.75rem', fontWeight: 500, letterSpacing: '-0.02em',
          textTransform: 'uppercase', textDecoration: 'none',
        }}
      >
        {brandName}
      </Link>

      {/* ── Controles — sonido + Hablemos ─────────────────────────────────── */}
      {/* Cada control es fixed por separado: así el efecto Goey (mix-blend) mezcla
          con la página y no con un contenedor intermedio. */}
      <button
        onClick={toggleSound}
        aria-pressed={soundOn}
        aria-label={soundOn ? 'Desactivar sonido' : 'Activar sonido'}
        title={soundOn ? 'Desactivar sonido' : 'Activar sonido'}
        style={{ ...circleBtn, position: 'fixed', top: '16px', right: `${16 + PILL_W + 8}px`, zIndex: 52 }}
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

      {menuOpen ? (
        <button
          onClick={() => setMenuOpen(false)}
          aria-expanded
          aria-label="Cerrar menú"
          style={{ ...pillBtn, position: 'fixed', top: '16px', right: '16px', zIndex: 52, width: `${PILL_W}px`, justifyContent: 'center' }}
          onMouseEnter={(e) => { e.currentTarget.style.opacity = '0.8' }}
          onMouseLeave={(e) => { e.currentTarget.style.opacity = '1' }}
        >
          Cerrar
          <span aria-hidden style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor' }} />
        </button>
      ) : (
        <GoeyButton
          onClick={() => setMenuOpen(true)}
          aria-expanded={false}
          aria-label="Abrir menú"
          size="sm"
          style={{ width: `calc(${PILL_W}px + 2 * var(--i))`, height: 'calc(40px + 2 * var(--i))' }}
          wrapperStyle={{ position: 'fixed', top: '16px', right: '16px', zIndex: 52 }}
        >
          {navbarCopy.menu}
          <span aria-hidden style={{ width: '5px', height: '5px', borderRadius: '50%', background: 'currentColor' }} />
        </GoeyButton>
      )}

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
            {!isRoot && (
              <PanelLink own={!!categorySlug || inProject} onClick={() => { closeMenu(); handleBack() }}>{navbarCopy.back}</PanelLink>
            )}
            <PanelLink onClick={() => { closeMenu(); handleCategorias() }}>{navbarCopy.categorias}</PanelLink>
            <PanelLink href="/nosotros" active={pathname === '/nosotros'} onClick={closeMenu}>Nosotros</PanelLink>
            <PanelLink href="/proyectos" active={pathname.startsWith('/proyectos')} onClick={closeMenu}>Proyectos</PanelLink>
            <PanelLink href="/contacto" active={pathname === '/contacto'} onClick={closeMenu}>{'Contáctanos'}</PanelLink>
            <PanelLink href="/pricing" active={pathname.startsWith('/pricing')} onClick={closeMenu}>{navbarCopy.precios}</PanelLink>

            <div style={{ marginTop: '16px' }}>
              <SessionButton user={user} onSignIn={() => { handleSignIn(); closeMenu() }} />
            </div>
          </div>
        </>
      )}
    </>
  )
}

// ── PanelLink ─────────────────────────────────────────────────────────────────
// Fila grande en mayúsculas del panel; punto negro a la derecha en la página actual.

function PanelLink({ children, href, onClick, active, own }: { children: React.ReactNode; href?: string; onClick?: () => void; active?: boolean; own?: boolean }) {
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
  return <button onClick={onClick} data-sfx={own ? 'own' : undefined} style={style} onMouseEnter={enter} onMouseLeave={leave}>{children}{dot}</button>
}

// ── SessionButton ─────────────────────────────────────────────────────────────
// Pill blanco existente (sin cambios de estilo) — reutilizado en el pill de
// desktop y en el panel móvil.

function SessionButton({ user, onSignIn }: { user: User | null; onSignIn: () => void }) {
  if (user) {
    return (
      <GoeyButton href="/cuenta" mask="#ffffff" size="sm">
        Mi cuenta
      </GoeyButton>
    )
  }

  return (
    <GoeyButton onClick={onSignIn} aria-label="Iniciar sesión con Google" mask="#ffffff" size="sm">
      {navbarCopy.signIn}
      <span aria-hidden>→</span>
    </GoeyButton>
  )
}
