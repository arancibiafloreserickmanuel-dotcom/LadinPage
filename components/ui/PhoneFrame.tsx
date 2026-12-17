import type { ReactNode } from 'react'

// Marco de celular reutilizable (CSS puro, sin foto). La pantalla recibe `children`
// (una <img>, un <video>, etc.). Sin children se ve como un celular apagado.
export default function PhoneFrame({ children, width = 'min(280px, 60vw)' }: { children?: ReactNode; width?: string }) {
  return (
    <div style={{
      width, aspectRatio: '9 / 19.3', position: 'relative', borderRadius: '13% / 6%', padding: '2.6%',
      background: 'linear-gradient(145deg, #3a3b42, #0c0c0f 55%, #2b2c33)',
      boxShadow: '0 30px 60px -20px rgba(20,10,60,0.45), inset 0 0 0 1.5px rgba(255,255,255,0.18)',
    }}>
      <div style={{ position: 'relative', width: '100%', height: '100%', borderRadius: '11% / 5.1%', overflow: 'hidden', background: '#000' }}>
        {children}
        <div style={{ position: 'absolute', top: '1.8%', left: '50%', transform: 'translateX(-50%)', width: '28%', height: '3.2%', borderRadius: '999px', background: '#000', zIndex: 2 }} />
      </div>
    </div>
  )
}
