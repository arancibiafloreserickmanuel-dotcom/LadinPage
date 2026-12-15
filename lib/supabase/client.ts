'use client'

import { createBrowserClient } from '@supabase/ssr'

// Cliente de Supabase para Client Components — una instancia por import,
// @supabase/ssr maneja la sincronización de sesión vía cookies.
export function createClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!
  )
}
