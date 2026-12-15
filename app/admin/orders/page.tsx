import type { Metadata } from 'next'
import { requireAdmin } from '@/lib/auth/require-admin'
import { brandName } from '@/content/copy'
import AdminOrdersClient from './AdminOrdersClient'

export const metadata: Metadata = {
  title: `Órdenes — ${brandName}`,
}

// B1-F8 Pendiente 1: comprobante_url guarda el PATH del objeto en Storage,
// no una signed URL — las signed URLs expiran y una guardada en la fila se
// volvería un link roto con el tiempo. Acá se genera una signed URL fresca
// (1h) por request, con el cliente autenticado del propio admin (la policy
// "Admins can read all comprobantes" en storage.objects es la que permite
// esto, no service role).
export default async function AdminOrdersPage() {
  const { supabase } = await requireAdmin()

  const { data: orders } = await supabase
    .from('orders')
    .select('id, plan_id, amount, status, comprobante, comprobante_url, customer_name, customer_email, created_at')
    .order('created_at', { ascending: false })

  const ordersWithSignedUrls = await Promise.all(
    (orders ?? []).map(async (order) => {
      if (!order.comprobante_url) return { ...order, comprobanteSignedUrl: null }

      const { data } = await supabase.storage
        .from('comprobantes')
        .createSignedUrl(order.comprobante_url, 3600)

      return { ...order, comprobanteSignedUrl: data?.signedUrl ?? null }
    })
  )

  return <AdminOrdersClient initialOrders={ordersWithSignedUrls} />
}
