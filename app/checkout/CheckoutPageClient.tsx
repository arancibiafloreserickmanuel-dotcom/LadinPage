'use client'

import { useEffect, useState, type FormEvent } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { checkoutCopy, contactPlaceholders, contactoCopy } from '@/content/copy'
import { getPricingPlans, type PricingBranch, type PricingPlan } from '@/content/pricing'
import { getPaymentQR, type PaymentQR } from '@/lib/payment'
import { createClient } from '@/lib/supabase/client'
import { useMotionPreferences } from '@/lib/motion'
import GlassCard from '@/components/ui/GlassCard'
import PrimaryButton from '@/components/ui/PrimaryButton'

interface SelectedPlan {
  planId: string
  planName: string
  branch: PricingBranch
  categorySlug: string
}

interface Props {
  userId: string
  defaultName: string
  defaultEmail: string
}

type Status = 'loading' | 'no-plan' | 'ready' | 'submitting' | 'success' | 'error'

const ALLOWED_FILE_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']
const MAX_FILE_SIZE = 5 * 1024 * 1024

export default function CheckoutPageClient({ userId, defaultName, defaultEmail }: Props) {
  const { reduceMotion } = useMotionPreferences()
  const [status, setStatus] = useState<Status>('loading')
  const [plan, setPlan] = useState<PricingPlan | null>(null)
  const [selectedPlan, setSelectedPlan] = useState<SelectedPlan | null>(null)
  const [qr, setQr] = useState<PaymentQR | null>(null)

  const [comprobante, setComprobante] = useState('')
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [comprobanteFile, setComprobanteFile] = useState<File | null>(null)
  const [fileError, setFileError] = useState<string | null>(null)

  useEffect(() => {
    const raw = sessionStorage.getItem('selectedPlan')
    let parsed: SelectedPlan | null = null
    try {
      parsed = raw ? JSON.parse(raw) : null
    } catch {
      parsed = null
    }

    if (!parsed) {
      setStatus('no-plan')
      return
    }

    const foundPlan = getPricingPlans(parsed.branch).find((p) => p.id === parsed.planId) ?? null
    if (!foundPlan) {
      setStatus('no-plan')
      return
    }

    setSelectedPlan(parsed)
    setPlan(foundPlan)

    if (foundPlan.price !== null) {
      getPaymentQR(foundPlan.price, `${parsed.branch}-${foundPlan.id}`).then(setQr)
    }

    setStatus('ready')
  }, [])

  const handleFileChange = (file: File | null) => {
    setFileError(null)
    if (!file) {
      setComprobanteFile(null)
      return
    }
    if (!ALLOWED_FILE_TYPES.includes(file.type)) {
      setFileError(checkoutCopy.comprobanteFileTypeError)
      return
    }
    if (file.size > MAX_FILE_SIZE) {
      setFileError(checkoutCopy.comprobanteFileSizeError)
      return
    }
    setComprobanteFile(file)
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!plan || !selectedPlan) return

    setStatus('submitting')
    const supabase = createClient()

    let comprobanteUrl: string | null = null
    if (comprobanteFile) {
      const ext = comprobanteFile.name.split('.').pop()
      const path = `${userId}/${Date.now()}.${ext}`
      const { error: uploadError } = await supabase.storage
        .from('comprobantes')
        .upload(path, comprobanteFile, { contentType: comprobanteFile.type })

      if (uploadError) {
        setFileError(checkoutCopy.comprobanteFileUploadError)
        setStatus('ready')
        return
      }
      comprobanteUrl = path
    }

    const { error } = await supabase.from('orders').insert({
      user_id: userId,
      plan_id: `${selectedPlan.branch}-${plan.id}`,
      amount: plan.price,
      status: 'pending',
      comprobante,
      comprobante_url: comprobanteUrl,
      customer_name: name,
      customer_email: email,
    })

    if (error) {
      setStatus('error')
      return
    }

    sessionStorage.removeItem('selectedPlan')
    setStatus('success')
  }

  if (status === 'loading') return null

  if (status === 'no-plan') {
    return (
      <CenteredMain>
        <h1 className="font-display" style={{ color: '#F5F7FA', fontWeight: 300, fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', margin: 0 }}>
          {checkoutCopy.noPlanTitle}
        </h1>
        <Link href="/pricing" style={{ marginTop: '2rem', display: 'inline-block' }}>
          <PrimaryButton>{checkoutCopy.noPlanCta}</PrimaryButton>
        </Link>
      </CenteredMain>
    )
  }

  if (status === 'success') {
    return (
      <CenteredMain>
        <CheckIcon animate={!reduceMotion} />
        <h1
          className="font-display"
          style={{ color: '#F5F7FA', fontWeight: 300, fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', margin: '1.5rem 0 0' }}
        >
          {checkoutCopy.successTitle}
        </h1>
        <p style={{ color: '#94a3b8', marginTop: '1rem', fontSize: '1rem', maxWidth: '420px' }}>
          {checkoutCopy.successBody}
        </p>
      </CenteredMain>
    )
  }

  if (!plan || !selectedPlan) return null

  const billingLabel = plan.period === 'pago único' ? checkoutCopy.billingOneTime : checkoutCopy.billingMonthly

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#0A0A0F',
        padding: '12vh 8vw 10vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        gap: '4rem',
      }}
    >
      {/* ── Resumen del pedido ─────────────────────────────────────────── */}
      <GlassCard opacity={8} blur="md" style={{ maxWidth: '480px', width: '100%', padding: '2rem 2.25rem' }}>
        <p style={{ color: '#94a3b8', fontSize: '0.8rem', marginBottom: '1rem', textTransform: 'uppercase', letterSpacing: '0.08em' }}>
          {checkoutCopy.orderSummaryTitle}
        </p>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline' }}>
          <span style={{ color: '#F5F7FA', fontSize: '1.1rem' }}>{plan.name}</span>
          <span style={{ color: '#94a3b8', fontSize: '0.85rem' }}>{billingLabel}</span>
        </div>
        <div style={{ marginTop: '0.75rem', color: '#F5F7FA', fontSize: '1.5rem', fontWeight: 300 }} className="font-display">
          {plan.price === null ? checkoutCopy.priceLabel + ': —' : `Bs. ${plan.price}`}
        </div>
      </GlassCard>

      {plan.price === null ? (
        <GlassCard opacity={8} blur="md" style={{ maxWidth: '480px', width: '100%', padding: '2.5rem', textAlign: 'center' }}>
          <h2 className="font-display" style={{ color: '#F5F7FA', fontWeight: 300, fontSize: '1.3rem', margin: 0 }}>
            {checkoutCopy.noPriceTitle}
          </h2>
          <p style={{ color: '#94a3b8', marginTop: '0.75rem', fontSize: '0.95rem' }}>
            {checkoutCopy.noPriceBody}
          </p>
          <a href={contactPlaceholders.whatsappHref} style={{ marginTop: '1.5rem', display: 'inline-block' }}>
            <PrimaryButton>{checkoutCopy.noPriceCta}</PrimaryButton>
          </a>
        </GlassCard>
      ) : (
        <>
          {/* ── Instrucciones de pago ──────────────────────────────────── */}
          <div style={{ textAlign: 'center', maxWidth: '480px', width: '100%' }}>
            <p style={{ color: '#F5F7FA', fontSize: '1.05rem', marginBottom: '2rem' }}>
              {checkoutCopy.paymentTitle}
            </p>

            <GlassCard
              opacity={12}
              blur="lg"
              style={{
                display: 'inline-flex',
                padding: '1.5rem',
                boxShadow: '0 0 40px rgba(248,250,252,0.08), 0 0 80px rgba(248,250,252,0.04)',
              }}
            >
              {qr && (
                <Image
                  src={qr.qrImagePath}
                  alt="Código QR para pago"
                  width={320}
                  height={320}
                  style={{ borderRadius: '12px', width: '100%', maxWidth: '320px', height: 'auto' }}
                  priority
                />
              )}
            </GlassCard>

            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '1.5rem' }}>
              {checkoutCopy.paymentAmountLabel}
            </p>
            <p className="font-display" style={{ color: '#F5F7FA', fontWeight: 300, fontSize: 'clamp(2.5rem, 5vw, 3.5rem)', margin: '0.25rem 0' }}>
              Bs. {plan.price}
            </p>
            <p style={{ color: '#94a3b8', fontSize: '0.85rem', marginTop: '1rem' }}>
              {checkoutCopy.paymentCompatible}
            </p>
          </div>

          {/* ── Formulario de confirmación ─────────────────────────────── */}
          <GlassCard opacity={8} blur="md" style={{ maxWidth: '480px', width: '100%', padding: '2.25rem' }}>
            <h2 className="font-display" style={{ color: '#F5F7FA', fontWeight: 300, fontSize: '1.3rem', margin: '0 0 1.75rem' }}>
              {checkoutCopy.formTitle}
            </h2>
            <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
              <Field
                label={checkoutCopy.comprobanteLabel}
                value={comprobante}
                onChange={setComprobante}
                placeholder={checkoutCopy.comprobantePlaceholder}
                required
              />

              <div style={{ display: 'grid', gap: '0.5rem' }}>
                <span style={{ color: '#F5F7FA', fontSize: '0.85rem' }}>{checkoutCopy.comprobanteFileLabel}</span>
                {comprobanteFile ? (
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      gap: '0.75rem',
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '10px',
                      padding: '0.7rem 1rem',
                    }}
                  >
                    <span style={{ color: '#94a3b8', fontSize: '0.85rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {checkoutCopy.comprobanteFileSelected}: {comprobanteFile.name}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleFileChange(null)}
                      style={{ background: 'transparent', border: 'none', color: '#7BAAFF', fontSize: '0.8rem', cursor: 'pointer', flexShrink: 0 }}
                    >
                      {checkoutCopy.comprobanteFileRemove}
                    </button>
                  </div>
                ) : (
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp,application/pdf"
                    onChange={(e) => handleFileChange(e.target.files?.[0] ?? null)}
                    style={{
                      background: 'rgba(255,255,255,0.05)',
                      border: '1px solid rgba(255,255,255,0.15)',
                      borderRadius: '10px',
                      padding: '0.7rem 1rem',
                      color: '#94a3b8',
                      fontSize: '0.85rem',
                    }}
                  />
                )}
                <span style={{ color: '#64748b', fontSize: '0.75rem' }}>{checkoutCopy.comprobanteFileHint}</span>
                {fileError && (
                  <span style={{ color: '#f87171', fontSize: '0.8rem' }}>{fileError}</span>
                )}
              </div>

              <Field label={checkoutCopy.nameLabel} value={name} onChange={setName} required />
              <Field label={checkoutCopy.emailLabel} value={email} onChange={setEmail} type="email" required />

              {status === 'error' && (
                <p style={{ color: '#f87171', fontSize: '0.85rem', margin: 0 }}>{checkoutCopy.submitError}</p>
              )}

              <PrimaryButton type="submit" disabled={status === 'submitting'} style={{ width: '100%', justifyContent: 'center' }}>
                {status === 'submitting' ? checkoutCopy.submitting : checkoutCopy.submitButton}
              </PrimaryButton>
            </form>
          </GlassCard>

          <Link href="/contacto" style={{ color: '#94a3b8', fontSize: '0.85rem' }}>
            {contactoCopy.checkoutHelpLink}
          </Link>
        </>
      )}
    </main>
  )
}

function CenteredMain({ children }: { children: React.ReactNode }) {
  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#0A0A0F',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10vh 8vw',
        textAlign: 'center',
      }}
    >
      {children}
    </main>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  placeholder?: string
  type?: string
  required?: boolean
}

function Field({ label, value, onChange, placeholder, type = 'text', required }: FieldProps) {
  return (
    <label style={{ display: 'grid', gap: '0.5rem', textAlign: 'left' }}>
      <span style={{ color: '#F5F7FA', fontSize: '0.85rem' }}>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        required={required}
        style={{
          background: 'rgba(255,255,255,0.05)',
          border: '1px solid rgba(255,255,255,0.15)',
          borderRadius: '10px',
          padding: '0.7rem 1rem',
          color: '#F5F7FA',
          fontSize: '0.9rem',
        }}
      />
    </label>
  )
}

function CheckIcon({ animate }: { animate: boolean }) {
  return (
    <svg width="72" height="72" viewBox="0 0 72 72" fill="none" aria-hidden>
      <circle cx="36" cy="36" r="34" stroke="#1d6fee" strokeWidth="2" opacity={0.4} />
      <path
        d="M20 37 L31 48 L52 24"
        stroke="#1d6fee"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
        fill="none"
        style={
          animate
            ? {
                strokeDasharray: 48,
                strokeDashoffset: 48,
                animation: 'checkmark-draw 0.6s ease-out 0.15s forwards',
              }
            : undefined
        }
      />
      <style>{`
        @keyframes checkmark-draw {
          to { stroke-dashoffset: 0; }
        }
      `}</style>
    </svg>
  )
}
