'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { adminOrdersCopy } from '@/content/copy'
import AdminNav from '../AdminNav'

interface Order {
  id: string
  plan_id: string
  amount: number | null
  status: 'pending' | 'confirmed' | 'rejected'
  comprobante: string
  comprobante_url: string | null
  comprobanteSignedUrl: string | null
  customer_name: string
  customer_email: string
  created_at: string
}

interface Props {
  initialOrders: Order[]
}

const STATUS_COLOR: Record<Order['status'], string> = {
  pending: '#000000',
  confirmed: '#000000',
  rejected: '#000000',
}

export default function AdminOrdersClient({ initialOrders }: Props) {
  const [orders, setOrders] = useState(initialOrders)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const updateStatus = async (orderId: string, status: 'confirmed' | 'rejected') => {
    setUpdatingId(orderId)
    setError(null)
    const supabase = createClient()
    const { error: updateError } = await supabase.from('orders').update({ status }).eq('id', orderId)

    if (updateError) {
      setError(adminOrdersCopy.updateError)
    } else {
      setOrders((prev) => prev.map((o) => (o.id === orderId ? { ...o, status } : o)))
    }
    setUpdatingId(null)
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f0f1fa',
        padding: '8vh 4vw',
        color: '#000000',
      }}
    >
      <AdminNav />

      <h1 className="font-display" style={{ fontWeight: 400, fontSize: '1.75rem', marginBottom: '1.5rem' }}>
        {adminOrdersCopy.title}
      </h1>

      {error && <p style={{ color: '#000000', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

      {orders.length === 0 ? (
        <p style={{ color: '#6b6f7b' }}>{adminOrdersCopy.empty}</p>
      ) : (
        <div
          style={{
            overflowX: 'auto',
            border: '1px solid #e4e6ef',
            borderRadius: '18px',
            background: '#ffffff',
          }}
        >
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ borderBottom: '1px solid #e4e6ef', textAlign: 'left' }}>
                {[
                  adminOrdersCopy.columnDate,
                  adminOrdersCopy.columnCustomer,
                  adminOrdersCopy.columnPlan,
                  adminOrdersCopy.columnAmount,
                  adminOrdersCopy.columnComprobante,
                  adminOrdersCopy.columnStatus,
                  adminOrdersCopy.columnActions,
                ].map((h) => (
                  <th key={h} style={{ padding: '0.85rem 1rem', color: '#6b6f7b', fontWeight: 500, whiteSpace: 'nowrap' }}>
                    {h}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} style={{ borderBottom: '1px solid #e4e6ef' }}>
                  <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                    {new Date(order.created_at).toLocaleDateString('es-BO')}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div>{order.customer_name}</div>
                    <div style={{ color: '#6b6f7b', fontSize: '0.78rem' }}>{order.customer_email}</div>
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>{order.plan_id}</td>
                  <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                    {order.amount !== null ? `Bs. ${order.amount}` : '—'}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <div>{order.comprobante}</div>
                    {order.comprobanteSignedUrl && (
                      <a
                        href={order.comprobanteSignedUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        style={{ color: '#000000', fontSize: '0.78rem', display: 'inline-block', marginTop: '0.25rem' }}
                      >
                        {adminOrdersCopy.viewPhotoLink}
                      </a>
                    )}
                  </td>
                  <td style={{ padding: '0.85rem 1rem' }}>
                    <span style={{ color: STATUS_COLOR[order.status], fontWeight: 500 }}>{order.status}</span>
                  </td>
                  <td style={{ padding: '0.85rem 1rem', whiteSpace: 'nowrap' }}>
                    {order.status === 'pending' ? (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => updateStatus(order.id, 'confirmed')}
                          disabled={updatingId === order.id}
                          style={{
                            background: '#e4e6ef',
                            color: '#000000',
                            border: 'none',
                            borderRadius: '18px',
                            padding: '0.4rem 0.75rem',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                          }}
                        >
                          {adminOrdersCopy.confirmAction}
                        </button>
                        <button
                          onClick={() => updateStatus(order.id, 'rejected')}
                          disabled={updatingId === order.id}
                          style={{
                            background: '#e4e6ef',
                            color: '#000000',
                            border: 'none',
                            borderRadius: '18px',
                            padding: '0.4rem 0.75rem',
                            cursor: 'pointer',
                            fontSize: '0.8rem',
                          }}
                        >
                          {adminOrdersCopy.rejectAction}
                        </button>
                      </div>
                    ) : (
                      <span style={{ color: '#6b6f7b' }}>—</span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </main>
  )
}
