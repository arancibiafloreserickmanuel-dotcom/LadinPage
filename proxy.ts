import { NextResponse, type NextRequest } from 'next/server'
import { updateSession } from '@/lib/supabase/middleware'

// Next.js 16 renombró "middleware" a "proxy" (mismo mecanismo, nuevo nombre
// de archivo/función — ver node_modules/next/dist/docs/.../proxy.md).

const MAINTENANCE_TTL_MS = 60_000
let maintenanceCache: { data: MaintenanceConfig; expiresAt: number } | null = null

interface MaintenanceConfig {
  enabled: boolean
  message: string
}

// Cacheado 60s en memoria del proceso — evita pegarle a Supabase en cada
// request. Si la consulta falla, se asume enabled=false: un error de red
// nunca debe tumbar el sitio entero.
async function getMaintenanceConfig(): Promise<MaintenanceConfig> {
  const now = Date.now()
  if (maintenanceCache && maintenanceCache.expiresAt > now) {
    return maintenanceCache.data
  }

  const fallback: MaintenanceConfig = { enabled: false, message: '' }

  try {
    const res = await fetch(
      `${process.env.NEXT_PUBLIC_SUPABASE_URL}/rest/v1/site_config?key=eq.maintenance_mode&select=value&limit=1`,
      {
        headers: {
          apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          Authorization: `Bearer ${process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY}`,
        },
        cache: 'no-store',
      }
    )
    if (!res.ok) return fallback

    const rows: Array<{ value?: { enabled?: boolean; message?: string } }> = await res.json()
    const data: MaintenanceConfig = {
      enabled: rows[0]?.value?.enabled ?? false,
      message: rows[0]?.value?.message ?? '',
    }
    maintenanceCache = { data, expiresAt: now + MAINTENANCE_TTL_MS }
    return data
  } catch {
    return fallback
  }
}

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl

  // Modo mantenimiento: nunca bloquea /admin/* (el admin necesita poder
  // desactivarlo aunque el resto del sitio esté caído) ni la propia página
  // de mantenimiento (evita loop de rewrite).
  const isAdminRoute = pathname === '/admin' || pathname.startsWith('/admin/')
  const isMaintenancePage = pathname === '/mantenimiento'

  if (!isAdminRoute && !isMaintenancePage) {
    const { enabled } = await getMaintenanceConfig()
    if (enabled) {
      return NextResponse.rewrite(new URL('/mantenimiento', request.url))
    }
  }

  const { response, user, supabase } = await updateSession(request)

  // Bloqueo por suspensión: se revisa server-side en cada visita a /cuenta,
  // nunca solo en el cliente. /cuenta-suspendida queda afuera para no
  // redirigir en loop.
  const isCuentaRoute = pathname === '/cuenta' || pathname.startsWith('/cuenta/')
  const isSuspendedPage = pathname === '/cuenta-suspendida'

  if (isCuentaRoute && !isSuspendedPage && user) {
    const { data: profile } = await supabase
      .from('users')
      .select('status')
      .eq('id', user.id)
      .single()

    // status null se trata como 'active' por compatibilidad con filas
    // creadas antes de esta migración.
    if (profile?.status === 'suspended') {
      return NextResponse.redirect(new URL('/cuenta-suspendida', request.url))
    }
  }

  return response
}

export const config = {
  matcher: [
    // Excluir assets estáticos y frames del scroll-scrubbing — no necesitan sesión.
    '/((?!_next/static|_next/image|favicon.ico|frames/|imagenes/|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)',
  ],
}
