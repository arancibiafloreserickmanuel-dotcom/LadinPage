'use client'

import { useEffect } from 'react'
import { registerGSAPPlugins } from '@/lib/gsap-setup'
import { initLenis, destroyLenis } from '@/lib/lenis'

export default function SmoothScrollProvider({ children }: { children: React.ReactNode }) {
  useEffect(() => {
    registerGSAPPlugins()
    initLenis()
    return () => destroyLenis()
  }, [])

  return <>{children}</>
}
