import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth/require-admin'
import { brandName } from '@/content/copy'
import AdminMessagesClient from './AdminMessagesClient'

export const metadata: Metadata = {
  title: `Mensajes — ${brandName}`,
}

export default async function AdminMessagesPage() {
  const { supabase } = await requireAdmin()

  const { data: messages } = await supabase
    .from('contact_messages')
    .select('id, name, email, phone, subject, message, status, created_at')
    .order('created_at', { ascending: false })

  return <AdminMessagesClient initialMessages={messages ?? []} />
}
