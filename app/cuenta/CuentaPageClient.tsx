'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import Image from 'next/image'
import { createClient } from '@/lib/supabase/client'
import { cuentaCopy, contactoCopy, realtimeCopy } from '@/content/copy'
import { getPricingPlans } from '@/content/pricing'
import { getDeliveryInfo, type DeliveryInfo } from '@/lib/delivery'
import PrimaryButton from '@/components/ui/PrimaryButton'
import GlassCard from '@/components/ui/GlassCard'

interface Order {
  id: string
  plan_id: string
  amount: number | null
  status: 'pending' | 'confirmed' | 'rejected'
  created_at: string
}

interface Props {
  userId: string
  name: string | null
  email: string
  avatarUrl: string | null
  plan: string | null
  orders: Order[]
}

// plan_id llega como `${branch}-${plan.id}` — branch nunca tiene guiones,
// plan.id sí puede tenerlos (ej. 'profesional-ia'), por eso se separa solo
// en el primer guion.
function planDisplayName(planId: string): string {
  const dash = planId.indexOf('-')
  if (dash === -1) return planId
  const branch = planId.slice(0, dash) as 'empresas' | 'personal'
  const bareId = planId.slice(dash + 1)
  const plan = getPricingPlans(branch).find((p) => p.id === bareId)
  return plan?.name ?? planId
}

const STATUS_STYLE: Record<Order['status'], { label: string; bg: string; color: string }> = {
  pending:   { label: cuentaCopy.statusPending,   bg: '#e4e6ef', color: '#000000' },
  confirmed: { label: cuentaCopy.statusConfirmed, bg: '#e4e6ef', color: '#000000' },
  rejected:  { label: cuentaCopy.statusRejected,  bg: '#e4e6ef', color: '#000000' },
}

export default function CuentaPageClient({ userId, name, email, avatarUrl, plan, orders: initialOrders }: Props) {
  const router = useRouter()
  const [orders, setOrders] = useState(initialOrders)
  const [toast, setToast] = useState<string | null>(null)

  const handleSignOut = async () => {
    const supabase = createClient()
    await supabase.auth.signOut()
    router.push('/')
    router.refresh()
  }

  // Cuando el admin confirma un pago (orders.status -> 'confirmed'), esta
  // suscripción entrega el producto sin que el usuario recargue la página.
  useEffect(() => {
    const supabase = createClient()
    let channel: ReturnType<typeof supabase.channel> | undefined
    let cancelled = false

    // realtime.setAuth() debe llamarse ANTES de suscribirse: si el canal se
    // une (phx_join) antes de que el socket tenga el JWT de la sesión, la
    // verificación de RLS en el servidor de Realtime queda anónima para todo
    // el ciclo de vida de ese canal (no se re-evalúa después). Sin esto, un
    // usuario que ya tenía sesión abierta al cargar /cuenta (el caso normal)
    // nunca recibiría sus propios eventos.
    supabase.auth.getSession().then(async ({ data }) => {
      if (cancelled) return
      await supabase.realtime.setAuth(data.session?.access_token)
      if (cancelled) return

      channel = supabase
        .channel('my-orders')
        .on(
          'postgres_changes',
          { event: 'UPDATE', schema: 'public', table: 'orders', filter: `user_id=eq.${userId}` },
          async (payload) => {
            const updated = payload.new as Order

            if (updated.status === 'confirmed') {
              setToast(`${realtimeCopy.paymentConfirmedTitle} ${realtimeCopy.paymentConfirmedBody}`)
            }

            const { data: refreshed } = await supabase
              .from('orders')
              .select('id, plan_id, amount, status, created_at')
              .eq('user_id', userId)
              .order('created_at', { ascending: false })

            if (refreshed) setOrders(refreshed)
          }
        )
        .subscribe()
    })

    return () => {
      cancelled = true
      if (channel) supabase.removeChannel(channel)
    }
  }, [userId])

  useEffect(() => {
    if (!toast) return
    const timer = setTimeout(() => setToast(null), 5000)
    return () => clearTimeout(timer)
  }, [toast])

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#f0f1fa',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '10vh 8vw 6vh',
        textAlign: 'center',
      }}
    >
      {toast && (
        <div
          role="status"
          style={{
            position: 'fixed',
            top: '24px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 100,
            background: '#e4e6ef',
            border: '1px solid #2b2e3a',
            color: '#000000',
            padding: '0.85rem 1.5rem',
            borderRadius: '18px',
            fontSize: '0.9rem',
            maxWidth: '90vw',
          }}
        >
          {toast}
        </div>
      )}

      {avatarUrl && (
        <Image
          src={avatarUrl}
          alt={name ?? email}
          width={72}
          height={72}
          style={{ borderRadius: '87.5px', marginBottom: '24px' }}
          unoptimized
        />
      )}

      <p style={{ color: '#6b6f7b', fontSize: '0.85rem', marginBottom: '4px' }}>
        {cuentaCopy.title}
      </p>
      <h1
        className="font-display"
        style={{ color: '#000000', fontWeight: 400, fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', marginBottom: '8px' }}
      >
        {name ?? email}
      </h1>
      {name && (
        <p style={{ color: '#6b6f7b', fontSize: '0.85rem', marginBottom: '48px' }}>{email}</p>
      )}

      {orders.length === 0 ? (
        <div
          style={{
            border: '1px solid #e4e6ef',
            borderRadius: '15px',
            padding: '40px 32px',
            maxWidth: '440px',
            width: '100%',
            background: '#ffffff',
            marginBottom: '32px',
          }}
        >
          {plan ? (
            <p style={{ color: '#000000', fontSize: '1rem' }}>Plan actual: {plan}</p>
          ) : (
            <>
              <p style={{ color: '#000000', fontWeight: 400, fontSize: '1.1rem', marginBottom: '10px' }}>
                {cuentaCopy.noPurchasesTitle}
              </p>
              <p style={{ color: '#6b6f7b', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '28px' }}>
                {cuentaCopy.noPurchasesBody}
              </p>
              <Link href="/#categories-section">
                <PrimaryButton>{cuentaCopy.exploreCta}</PrimaryButton>
              </Link>
            </>
          )}
        </div>
      ) : (
        <div style={{ maxWidth: '560px', width: '100%', marginBottom: '32px' }}>
          <p style={{ color: '#6b6f7b', fontSize: '0.8rem', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '-0.02em', textAlign: 'left' }}>
            {cuentaCopy.ordersTitle}
          </p>
          <div style={{ display: 'grid', gap: '16px' }}>
            {orders.map((order) => (
              <OrderCard key={order.id} order={order} />
            ))}
          </div>
        </div>
      )}

      <button
        onClick={handleSignOut}
        style={{
          background: 'transparent',
          border: 'none',
          color: '#6b6f7b',
          fontSize: '0.85rem',
          cursor: 'pointer',
        }}
      >
        {cuentaCopy.signOut}
      </button>
    </main>
  )
}

function OrderCard({ order }: { order: Order }) {
  const [delivery, setDelivery] = useState<DeliveryInfo | null>(null)
  const statusStyle = STATUS_STYLE[order.status]
  const planName = planDisplayName(order.plan_id)
  const date = new Date(order.created_at).toLocaleDateString('es-BO', { year: 'numeric', month: 'short', day: 'numeric' })

  useEffect(() => {
    if (order.status !== 'confirmed') return
    getDeliveryInfo(order.plan_id, order.id).then(setDelivery)
  }, [order.status, order.plan_id, order.id])

  return (
    <GlassCard opacity={8} blur="md" style={{ padding: '1.5rem', textAlign: 'left' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: '1rem' }}>
        <div>
          <p style={{ color: '#000000', fontSize: '1.05rem', margin: 0 }}>{planName}</p>
          <p style={{ color: '#6b6f7b', fontSize: '0.8rem', marginTop: '0.35rem' }}>
            {order.amount !== null ? `Bs. ${order.amount}` : cuentaCopy.orderAmountLabel + ': —'} · {date}
          </p>
        </div>
        <span
          style={{
            background: statusStyle.bg,
            color: statusStyle.color,
            fontSize: '0.75rem',
            fontWeight: 500,
            padding: '0.3rem 0.75rem',
            borderRadius: '87.5px',
            whiteSpace: 'nowrap',
          }}
        >
          {statusStyle.label}
        </span>
      </div>

      {order.status === 'pending' && (
        <p style={{ color: '#6b6f7b', fontSize: '0.85rem', marginTop: '1rem' }}>
          {cuentaCopy.pendingMessage}
        </p>
      )}

      {order.status === 'confirmed' && delivery?.type === 'web' && (
        <div style={{ marginTop: '1rem', borderTop: '1px solid #e4e6ef', paddingTop: '1rem' }}>
          <p style={{ color: '#000000', fontSize: '0.95rem', marginBottom: '0.4rem' }}>{cuentaCopy.webActiveTitle}</p>
          <p style={{ color: '#6b6f7b', fontSize: '0.85rem' }}>
            {cuentaCopy.webAccessLabel}: [{cuentaCopy.webAccessPlaceholder}]
          </p>
        </div>
      )}

      {order.status === 'confirmed' && delivery?.type === 'exe' && (
        <div style={{ marginTop: '1rem', borderTop: '1px solid #e4e6ef', paddingTop: '1rem' }}>
          <p style={{ color: '#000000', fontSize: '0.95rem', marginBottom: '0.75rem' }}>{cuentaCopy.exeDownloadTitle}</p>
          {/* TODO: enlace real al .exe cuando esté listo */}
          <a href={delivery.downloadUrl ?? '#'}>
            <PrimaryButton size="sm">{cuentaCopy.exeDownloadCta}</PrimaryButton>
          </a>
          <p style={{ color: '#6b6f7b', fontSize: '0.8rem', marginTop: '0.75rem' }}>{cuentaCopy.exeVideoIncluded}</p>
          <div
            style={{
              marginTop: '0.75rem',
              padding: '2rem 1rem',
              borderRadius: '15px',
              background: '#ffffff',
              border: '1px solid #e4e6ef',
              color: '#6b6f7b',
              fontSize: '0.85rem',
              textAlign: 'center',
            }}
          >
            {/* TODO: reemplazar por el video tutorial real */}
            {cuentaCopy.exeVideoPlaceholder}
          </div>
        </div>
      )}

      {order.status === 'confirmed' && (delivery?.type === 'agent' || delivery?.type === 'generic') && (
        <p style={{ color: '#6b6f7b', fontSize: '0.85rem', marginTop: '1rem' }}>
          {cuentaCopy.agentBeingConfigured}
        </p>
      )}

      {(order.status === 'pending' || order.status === 'rejected') && (
        <Link
          href="/contacto"
          style={{ color: '#000000', fontSize: '0.8rem', marginTop: '0.75rem', display: 'inline-block' }}
        >
          {contactoCopy.accountSupportLink}
        </Link>
      )}
    </GlassCard>
  )
}
