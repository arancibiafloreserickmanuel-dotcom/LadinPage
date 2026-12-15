'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'

export default function PricingOverview() {
  const router = useRouter()

  useEffect(() => {
    window.scrollTo(0, 0)
    // Doble aseguramiento tras el primer paint
    requestAnimationFrame(() => {
      window.scrollTo(0, 0)
    })
    router.push('/#pricing-overview', { scroll: false })
  }, [])

  return (
    <div style={{
      height:         '100vh',
      background:     '#0A0A0F',
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'center',
    }}>
      <p style={{
        color:         '#B8C1CC',
        fontSize:      '0.8rem',
        letterSpacing: '0.2em',
      }}>
        Cargando planes...
      </p>
    </div>
  )
}
