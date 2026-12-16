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
      background:     '#f0f1fa',
      display:        'flex',
      alignItems:     'center',
      justifyContent: 'center',
    }}>
      <p style={{
        color:         '#6b6f7b',
        fontSize:      '0.8rem',
        letterSpacing: '-0.02em',
      }}>
        Cargando planes...
      </p>
    </div>
  )
}
