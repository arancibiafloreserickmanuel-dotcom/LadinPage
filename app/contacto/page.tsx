import type { Metadata } from 'next'
import { createClient } from '@/lib/supabase/server'
import { brandName } from '@/content/copy'
import ContactoPageClient from './ContactoPageClient'
import NextPageBlock from '@/components/NextPageBlock'

export const metadata: Metadata = {
  title: `Contáctanos — ${brandName}`,
}

// Accesible sin sesión — preguntas antes de comprar no requieren cuenta.
// Si hay sesión, se pre-llenan nombre/email.
export default async function ContactoPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  let defaultName = ''
  let defaultEmail = ''

  if (user) {
    const { data: profile } = await supabase
      .from('users')
      .select('name, email')
      .eq('id', user.id)
      .single()
    defaultName = profile?.name ?? user.user_metadata?.full_name ?? ''
    defaultEmail = profile?.email ?? user.email ?? ''
  }

  return (
    <>
      <ContactoPageClient
        userId={user?.id ?? null}
        defaultName={defaultName}
        defaultEmail={defaultEmail}
      />
      <NextPageBlock nextSlug="precios" nextName="Precios" href="/pricing" />
    </>
  )
}
