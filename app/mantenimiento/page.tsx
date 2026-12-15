import type { Metadata } from 'next'
import { brandName, mantenimientoCopy } from '@/content/copy'
import { createClient } from '@/lib/supabase/server'
import GlassCard from '@/components/ui/GlassCard'

export const metadata: Metadata = {
  title: `En mantenimiento — ${brandName}`,
}

// El proxy ya decidió mostrar esta página (site_config.maintenance_mode
// habilitado) — acá solo se lee el mensaje para no hardcodearlo. Si la
// consulta falla, se usa el mensaje por defecto (nunca un error visible).
export default async function MantenimientoPage() {
  const supabase = await createClient()
  const { data } = await supabase
    .from('site_config')
    .select('value')
    .eq('key', 'maintenance_mode')
    .single()

  const value = data?.value as { message?: string } | null
  const message = value?.message || mantenimientoCopy.defaultMessage

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#0A0A0F',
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
          stroke="#94a3b8"
          strokeWidth="1.5"
          style={{ margin: '0 auto 1.5rem' }}
        >
          <circle cx="12" cy="12" r="9" />
          <path d="M12 7v5l3.5 2" />
        </svg>

        <h1
          className="font-display"
          style={{
            color: '#F5F7FA',
            fontWeight: 300,
            fontSize: 'clamp(1.5rem, 3vw, 2rem)',
            marginBottom: '0.75rem',
          }}
        >
          {mantenimientoCopy.title}
        </h1>

        <p style={{ color: '#94a3b8', fontSize: '0.95rem', lineHeight: 1.6 }}>{message}</p>
      </GlassCard>
    </main>
  )
}
