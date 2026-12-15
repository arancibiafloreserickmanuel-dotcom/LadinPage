import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { brandName } from '@/content/copy'
import CheckoutPageClient from './CheckoutPageClient'

export const metadata: Metadata = {
  title: `Checkout — ${brandName}`,
}

// Protegida igual que /cuenta: sin sesión, no hay nada que "retomar" acá.
export default async function CheckoutPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  // Mismo fallback que /contacto y /cuenta (profile.name puede venir del
  // trigger con el 'name' de Google si 'full_name' no vino) — B1-F8
  // Pendiente 3: antes esto se leía solo de user_metadata.full_name en el
  // cliente, así que una cuenta de Google sin ese campo específico llegaba
  // al checkout con el nombre vacío pese a tener sesión.
  const { data: profile } = await supabase
    .from('users')
    .select('name, email')
    .eq('id', user.id)
    .single()

  return (
    <CheckoutPageClient
      userId={user.id}
      defaultName={profile?.name ?? user.user_metadata?.full_name ?? ''}
      defaultEmail={profile?.email ?? user.email ?? ''}
    />
  )
}
