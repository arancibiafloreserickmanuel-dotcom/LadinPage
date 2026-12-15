import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'

// Usado por cada página bajo /admin — sin sesión, a home; con sesión pero
// sin is_admin, a /cuenta. Evita repetir la misma consulta en cada página.
export async function requireAdmin() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  const { data: profile } = await supabase
    .from('users')
    .select('is_admin')
    .eq('id', user.id)
    .single()

  if (!profile?.is_admin) redirect('/cuenta')

  return { supabase, user }
}
