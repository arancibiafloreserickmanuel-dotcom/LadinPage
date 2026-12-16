import type { Metadata } from 'next'
import Link from 'next/link'
import { brandName, cuentaSuspendidaCopy } from '@/content/copy'
import GlassCard from '@/components/ui/GlassCard'
import PrimaryButton from '@/components/ui/PrimaryButton'

export const metadata: Metadata = {
  title: `Cuenta suspendida — ${brandName}`,
}

// Sin requireAuth: accesible sin sesión, por si el proxy ya cerró la
// sesión al momento de suspender. No muestra razones ni detalles técnicos
// de la suspensión — solo el CTA de soporte.
export default function CuentaSuspendidaPage() {
  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f0f1fa',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '8vh 6vw',
      }}
    >
      <GlassCard
        opacity={8}
        blur="md"
        style={{
          maxWidth: '440px',
          width: '100%',
          padding: '3rem 2.25rem',
          textAlign: 'center',
        }}
      >
        <svg
          width="40"
          height="40"
          viewBox="0 0 24 24"
          fill="none"
          stroke="#6b6f7b"
          strokeWidth="1.5"
          style={{ margin: '0 auto 1.5rem' }}
        >
          <rect x="5" y="11" width="14" height="10" rx="2" />
          <path d="M8 11V7a4 4 0 0 1 8 0v4" />
        </svg>

        <h1
          className="font-display"
          style={{
            color: '#000000',
            fontWeight: 400,
            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
            marginBottom: '0.75rem',
          }}
        >
          {cuentaSuspendidaCopy.title}
        </h1>

        <p
          style={{
            color: '#6b6f7b',
            fontSize: '0.95rem',
            lineHeight: 1.6,
            marginBottom: '2rem',
          }}
        >
          {cuentaSuspendidaCopy.subtitle}
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', alignItems: 'center' }}>
          <Link href="/contacto" style={{ width: '100%' }}>
            <PrimaryButton style={{ width: '100%' }}>{cuentaSuspendidaCopy.contactCta}</PrimaryButton>
          </Link>
          <Link
            href="/"
            style={{ color: '#6b6f7b', fontSize: '0.85rem' }}
          >
            {cuentaSuspendidaCopy.homeCta}
          </Link>
        </div>
      </GlassCard>
    </main>
  )
}
