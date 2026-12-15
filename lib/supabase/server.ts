import { createServerClient } from '@supabase/ssr'
import { cookies } from 'next/headers'

// Cliente de Supabase para Server Components, Server Actions y Route Handlers.
// `cookies()` es async en Next.js 16 — hay que awaitearlo antes de pasarlo.
export async function createClient() {
  const cookieStore = await cookies()

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll()
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            )
          } catch {
            // setAll fue llamado desde un Server Component — se puede ignorar
            // porque el middleware ya refresca la sesión en cada request.
          }
        },
      },
    }
  )
}
