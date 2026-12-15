import { NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'

// Intercambia el código OAuth de Google por una sesión de Supabase.
// La fila en public.users se crea sola vía trigger en auth.users
// (ver supabase/migrations/20260703_create_users_table.sql) — no hace
// falta insertarla acá.
export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url)
  const code = searchParams.get('code')
  const next = searchParams.get('next') ?? '/cuenta'

  if (code) {
    const supabase = await createClient()
    const { error } = await supabase.auth.exchangeCodeForSession(code)
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`)
    }
  }

  return NextResponse.redirect(`${origin}/?auth_error=1`)
}
