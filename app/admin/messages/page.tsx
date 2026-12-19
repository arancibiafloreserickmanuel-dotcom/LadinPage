import type { Metadata } from 'next'
import { isAdmin } from '@/lib/admin-auth'
import { listMessages } from '@/lib/db'
import { brandName } from '@/content/copy'
import AdminMessagesClient from './AdminMessagesClient'
import AdminLogin from '../AdminLogin'

export const metadata: Metadata = {
  title: `Mensajes — ${brandName}`,
  robots: { index: false, follow: false },
}

export const dynamic = 'force-dynamic'

export default async function AdminMessagesPage() {
  if (!(await isAdmin())) return <AdminLogin />
  return <AdminMessagesClient initialMessages={await listMessages()} />
}
