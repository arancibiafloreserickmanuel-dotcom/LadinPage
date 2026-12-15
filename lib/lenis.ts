import Lenis from 'lenis'
import { gsap } from './gsap-setup'
import { ScrollTrigger } from './gsap-setup'

let lenisInstance: Lenis | null = null
let tickerCallback: ((time: number) => void) | null = null

export function initLenis(): Lenis {
  if (lenisInstance) return lenisInstance
  if (typeof window === 'undefined') throw new Error('Lenis must be initialized client-side')

  lenisInstance = new Lenis({
    duration: 1.2,
    easing: (t: number) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
    touchMultiplier: 2,
  })

  // Sync Lenis scroll events with GSAP ScrollTrigger
  lenisInstance.on('scroll', ScrollTrigger.update)

  // Single unified ticker: Lenis raf driven by GSAP ticker
  tickerCallback = (time: number) => {
    lenisInstance!.raf(time * 1000)
  }
  gsap.ticker.add(tickerCallback)
  gsap.ticker.lagSmoothing(0)

  return lenisInstance
}

export function getLenis(): Lenis | null {
  return lenisInstance
}

export function destroyLenis(): void {
  if (tickerCallback) {
    gsap.ticker.remove(tickerCallback)
    tickerCallback = null
  }
  if (lenisInstance) {
    lenisInstance.destroy()
    lenisInstance = null
  }
}
