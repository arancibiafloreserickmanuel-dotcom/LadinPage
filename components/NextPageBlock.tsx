'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import LiquidBackground from '@/components/ui/LiquidBackground'
import { COMPACT } from '@/lib/compact'

interface NextPageBlockProps {
  nextSlug: string
  nextName: string
  basePath?: string
  /** Ruta completa (si se da, ignora basePath/nextSlug para navegar) */
  href?: string
}

export default function NextPageBlock({
  nextSlug, nextName, basePath = '', href
}: NextPageBlockProps) {
  const router = useRouter()
  const progressRef = useRef<HTMLDivElement>(null)
  const navigated = useRef(false)
  const startScrollY = useRef<number | null>(null)
  const [progress, setProgress] = useState(0)

  useEffect(() => {
    navigated.current = false
    startScrollY.current = null
    setProgress(0)
    if (progressRef.current) progressRef.current.style.width = '0%'

    const blockEl = document.getElementById(`next-block-${nextSlug}`)
    if (!blockEl) return

    let scrollListenerActive = false
    let handleScroll: (() => void) | null = null

    // PASO 1: observar cuándo el bloque entra al viewport
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting && !scrollListenerActive) {
            // El bloque acaba de aparecer — AHORA capturamos el punto de partida
            startScrollY.current = window.scrollY
            scrollListenerActive = true

            // con el dedo cuesta más: en celular alcanza con la mitad
            const SCROLL_NEEDED = window.innerHeight * (window.matchMedia(COMPACT).matches ? 1.6 : 3.5)

            handleScroll = () => {
              if (startScrollY.current === null) return
              const scrolledSinceBlock = window.scrollY - startScrollY.current
              const p = Math.max(0, Math.min(1,
                scrolledSinceBlock / SCROLL_NEEDED
              ))

              setProgress(p)
              if (progressRef.current) {
                progressRef.current.style.width = `${p * 100}%`
              }

              if (p >= 0.98 && !navigated.current) {
                navigated.current = true

                document.body.style.transition = 'opacity 0.4s ease'
                document.body.style.opacity = '0'

                setTimeout(() => {
                  router.push(href ?? `${basePath}/${nextSlug}`) // sin scroll:false aquí
                  // Restaurar opacity DESPUÉS de que la navegación se dispare,
                  // con un pequeño delay para no interferir
                  setTimeout(() => {
                    document.body.style.opacity = '1'
                    document.body.style.transition = ''
                  }, 100)
                }, 400)
              }
            }

            window.addEventListener('scroll', handleScroll, { passive: true })
          }

          // Si el bloque sale de vista hacia ARRIBA (usuario retrocede),
          // resetear para que pueda volver a intentarlo
          if (!entry.isIntersecting && scrollListenerActive &&
              entry.boundingClientRect.top > 0) {
            scrollListenerActive = false
            startScrollY.current = null
            setProgress(0)
            if (progressRef.current) progressRef.current.style.width = '0%'
            if (handleScroll) {
              window.removeEventListener('scroll', handleScroll)
              handleScroll = null
            }
          }
        })
      },
      { threshold: 0.3 } // dispara cuando 30% del bloque es visible
    )

    io.observe(blockEl)

    return () => {
      io.disconnect()
      if (handleScroll) window.removeEventListener('scroll', handleScroll)
    }
  }, [nextSlug, basePath, href, router])

  return (
    <>
      {/* Desvanecido: el negro sube suavemente desde la sección anterior (sin línea de corte arriba) */}
      <div aria-hidden="true" style={{
        height: '22vh',
        marginTop: '-22vh',
        position: 'relative',
        zIndex: 9,
        pointerEvents: 'none',
        background: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.02) 15%, rgba(0,0,0,0.08) 30%, rgba(0,0,0,0.22) 48%, rgba(0,0,0,0.46) 64%, rgba(0,0,0,0.74) 80%, rgba(0,0,0,0.93) 92%, #000000 100%)',
      }} />

      {/* Bloque visible sticky */}
      <div id={`next-block-${nextSlug}`} style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        background: '#000000',
        overflow: 'hidden',
        zIndex: 10,
      }}>
        <LiquidBackground />
        {/* difumina el borde superior de la imagen para que no se vea su línea */}
        <div aria-hidden="true" style={{
          position: 'absolute', top: 0, left: 0, right: 0, height: '38vh', zIndex: 1, pointerEvents: 'none',
          background: 'linear-gradient(to bottom, #000000 0%, rgba(0,0,0,0.93) 12%, rgba(0,0,0,0.74) 28%, rgba(0,0,0,0.46) 46%, rgba(0,0,0,0.22) 64%, rgba(0,0,0,0.08) 80%, rgba(0,0,0,0) 100%)',
        }} />
        <div style={{
          position: 'relative',
          zIndex: 1,
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          pointerEvents: 'none',
        }}>
        {/* Label */}
        <p style={{
          color: '#ffffff',
          fontSize: '0.65rem',
          letterSpacing: '-0.02em',
          textTransform: 'uppercase',
          marginBottom: '28px',
          fontFamily: 'var(--font-body)',
        }}>
          Página siguiente
        </p>

        {/* Nombre grande */}
        <h2 style={{
          fontFamily: 'var(--font-display)',
          color: '#ffffff',
          fontSize: 'clamp(2.5rem, 6vw, 6.5rem)',
          fontWeight: 400,
          letterSpacing: '-0.02em',
          textAlign: 'center',
          marginBottom: '64px',
          padding: '0 8vw',
          lineHeight: 1.1,
        }}>
          <Link href={href ?? `${basePath}/${nextSlug}`} style={{ color: 'inherit', textDecoration: 'none', pointerEvents: 'auto' }}>{nextName}</Link>
        </h2>

        {/* Barra de progreso — más visible */}
        <div style={{
          width: '240px',
          height: '2px',
          background: 'rgba(255,255,255,0.22)',
          borderRadius: '87.5px',
          overflow: 'hidden',
          marginBottom: '20px',
          position: 'relative',
        }}>
          {/* Brillo animado que va y viene para indicar "scrollea" */}
          <div style={{
            position: 'absolute',
            inset: 0,
            background: `linear-gradient(
              90deg,
              transparent 0%,
              rgba(255,255,255,0.8) 50%,
              transparent 100%
            )`,
            animation: progress < 0.05
              ? 'shimmer 1.5s ease-in-out infinite'
              : 'none',
          }} />
          {/* Barra de progreso real */}
          <div
            ref={progressRef}
            style={{
              height: '100%',
              width: '0%',
              background: '#ffffff',
              borderRadius: '87.5px',
              
              position: 'relative',
              zIndex: 1,
            }}
          />
        </div>

        {/* Instrucción con flecha animada */}
        <div style={{
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '6px',
        }}>
          <p style={{
            color: '#ffffff',
            fontSize: '0.65rem',
            letterSpacing: '-0.02em',
            textTransform: 'uppercase',
          }}>
            <span className="next-far">Scroll para continuar</span>
            <span className="next-near">Toca o sigue bajando</span>
          </p>
          {/* Flecha que rebota para indicar scroll */}
          <div style={{
            color: '#ffffff',
            fontSize: '1.2rem',
            animation: 'bounceArrow 1.2s ease-in-out infinite',
          }}>
            ↓
          </div>
        </div>
        </div>
      </div>

      {/* Spacer que permite el scroll adicional — debe ser MAYOR que
          SCROLL_NEEDED (window.innerHeight * 3.5 ≈ 350vh) o el usuario
          llega al final físico del documento antes de que la barra
          complete. Si SCROLL_NEEDED cambia, ajustar esta altura también. */}
      <div className="next-room" style={{
        background: '#000000',
        pointerEvents: 'none',
      }} />

      {/* Animaciones CSS */}
      <style>{`
        .next-room { height: 400vh; }
        .next-near { display: none; }
        @media ${COMPACT} {
          .next-room { height: 200vh; }
          .next-far { display: none; }
          .next-near { display: inline; }
        }
        @keyframes shimmer {
          0%, 100% { transform: translateX(-100%); }
          50% { transform: translateX(100%); }
        }
        @keyframes bounceArrow {
          0%, 100% { transform: translateY(0); opacity: 0.25; }
          50% { transform: translateY(6px); opacity: 0.5; }
        }
      `}</style>
    </>
  )
}
