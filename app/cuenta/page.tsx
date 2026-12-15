import type { Metadata } from 'next'
import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { brandName } from '@/content/copy'
import CuentaPageClient from './CuentaPageClient'

export const metadata: Metadata = {
  title: `Mi cuenta — ${brandName}`,
}

export default async function CuentaPage() {
  const supabase = await createClient()
  const { data: { user } } = await supabase.auth.getUser()

  if (!user) redirect('/')

  const { data: profile } = await supabase
    .from('users')
    .select('name, email, avatar_url, plan')
    .eq('id', user.id)
    .single()

  const { data: orders } = await supabase
    .from('orders')
    .select('id, plan_id, amount, status, created_at')
    .eq('user_id', user.id)
    .order('created_at', { ascending: false })

  return (
    <CuentaPageClient
      userId={user.id}
      name={profile?.name ?? user.user_metadata?.full_name ?? null}
      email={profile?.email ?? user.email ?? ''}
      avatarUrl={profile?.avatar_url ?? user.user_metadata?.avatar_url ?? null}
      plan={profile?.plan ?? null}
      orders={orders ?? []}
    />
  )
}
