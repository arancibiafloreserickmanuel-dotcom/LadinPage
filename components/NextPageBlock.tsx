'use client'
import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'

interface NextPageBlockProps {
  nextSlug: string
  nextName: string
  basePath: string
}

export default function NextPageBlock({
  nextSlug, nextName, basePath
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

            const SCROLL_NEEDED = window.innerHeight * 3.5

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
                  router.push(`${basePath}/${nextSlug}`) // sin scroll:false aquí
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
  }, [nextSlug, basePath, router])

  return (
    <>
      {/* Bloque visible sticky */}
      <div id={`next-block-${nextSlug}`} style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        background: '#F5F7FA',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 10,
      }}>
        {/* Label */}
        <p style={{
          color: 'rgba(10,10,15,0.35)',
          fontSize: '0.65rem',
          letterSpacing: '0.3em',
          textTransform: 'uppercase',
          marginBottom: '28px',
          fontFamily: 'var(--font-body)',
        }}>
          Siguiente
        </p>

        {/* Nombre grande */}
        <h2 style={{
          fontFamily: 'var(--font-display)',
          color: '#0A0A0F',
          fontSize: 'clamp(2.5rem, 6vw, 6.5rem)',
          fontWeight: 200,
          letterSpacing: '0.06em',
          textAlign: 'center',
          marginBottom: '64px',
          padding: '0 8vw',
          lineHeight: 1.1,
        }}>
          {nextName}
        </h2>

        {/* Barra de progreso — más visible */}
        <div style={{
          width: '240px',
          height: '2px',
          background: 'rgba(10,10,15,0.12)',
          borderRadius: '999px',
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
              rgba(10,10,15,0.15) 50%,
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
              background: '#0A0A0F',
              borderRadius: '999px',
              boxShadow: '0 0 8px rgba(10,10,15,0.5)',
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
            color: 'rgba(10,10,15,0.3)',
            fontSize: '0.65rem',
            letterSpacing: '0.2em',
            textTransform: 'uppercase',
          }}>
            Scroll para continuar
          </p>
          {/* Flecha que rebota para indicar scroll */}
          <div style={{
            color: 'rgba(10,10,15,0.25)',
            fontSize: '1.2rem',
            animation: 'bounceArrow 1.2s ease-in-out infinite',
          }}>
            ↓
          </div>
        </div>
      </div>

      {/* Spacer que permite el scroll adicional — debe ser MAYOR que
          SCROLL_NEEDED (window.innerHeight * 3.5 ≈ 350vh) o el usuario
          llega al final físico del documento antes de que la barra
          complete. Si SCROLL_NEEDED cambia, ajustar esta altura también. */}
      <div style={{
        height: '400vh',
        background: '#F5F7FA',
        pointerEvents: 'none',
      }} />

      {/* Animaciones CSS */}
      <style>{`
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
