'use client'
import { useLayoutEffect } from 'react'
import { usePathname } from 'next/navigation'
import { getLenis } from '@/lib/lenis'
import { ScrollTrigger } from '@/lib/gsap-setup'

/** Cada vez que cambia la ruta, la nueva página empieza arriba (también con Lenis). */
export default function ScrollToTop() {
  const pathname = usePathname()
  useLayoutEffect(() => {
    if ('scrollRestoration' in history) history.scrollRestoration = 'manual'
    // si venimos del zoom de categorías, PageContent restaura su propia posición
    if (sessionStorage.getItem('zoomScrollY') !== null) return
    const reset = () => {
      const lenis = getLenis()
      if (lenis) lenis.scrollTo(0, { immediate: true, force: true })
      window.scrollTo(0, 0)
    }
    reset()
    const t1 = setTimeout(reset, 60)
    const t2 = setTimeout(() => { reset(); ScrollTrigger.refresh() }, 300)
    return () => { clearTimeout(t1); clearTimeout(t2) }
  }, [pathname])
  return null
}
