'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { contactoCopy } from '@/content/copy'
import { createClient } from '@/lib/supabase/client'
import GlassCard from '@/components/ui/GlassCard'
import PrimaryButton from '@/components/ui/PrimaryButton'

interface Props {
  userId: string | null
  defaultName: string
  defaultEmail: string
}

type Status = 'idle' | 'submitting' | 'success' | 'error'

export default function ContactoPageClient({ userId, defaultName, defaultEmail }: Props) {
  const [name, setName] = useState(defaultName)
  const [email, setEmail] = useState(defaultEmail)
  const [phone, setPhone] = useState('')
  const [subject, setSubject] = useState('')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<Status>('idle')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setStatus('submitting')

    const supabase = createClient()
    const { error } = await supabase.from('contact_messages').insert({
      user_id: userId,
      name,
      email,
      phone: phone || null,
      subject,
      message,
      status: 'unread',
    })

    if (error) {
      setStatus('error')
      return
    }
    setStatus('success')
  }

  if (status === 'success') {
    return (
      <main
        style={{
          minHeight: '100vh',
          background: '#0A0A0F',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          padding: '10vh 8vw',
          textAlign: 'center',
        }}
      >
        <h1 className="font-display" style={{ color: '#F5F7FA', fontWeight: 300, fontSize: 'clamp(1.75rem, 3vw, 2.5rem)', margin: 0 }}>
          {contactoCopy.successTitle}
        </h1>
        <p style={{ color: '#94a3b8', marginTop: '1rem', fontSize: '1rem', maxWidth: '420px' }}>
          {contactoCopy.successBody}
        </p>
        <Link href="/" style={{ marginTop: '2.5rem', display: 'inline-block' }}>
          <PrimaryButton>{contactoCopy.successCta}</PrimaryButton>
        </Link>
      </main>
    )
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        background: '#0A0A0F',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '10vh 6vw',
      }}
    >
      <GlassCard opacity={8} blur="lg" style={{ maxWidth: '520px', width: '100%', padding: '3rem 2.5rem' }}>
        <h1
          className="font-display"
          style={{ color: '#F5F7FA', fontWeight: 300, fontSize: 'clamp(1.5rem, 3vw, 2.25rem)', textAlign: 'center', margin: '0 0 0.75rem' }}
        >
          {contactoCopy.title}
        </h1>
        <p style={{ color: '#94a3b8', fontSize: '0.9rem', textAlign: 'center', margin: '0 0 2.5rem' }}>
          {contactoCopy.subtitle}
        </p>

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '1.25rem' }}>
          <Field label={contactoCopy.nameLabel} value={name} onChange={setName} required />
          <Field label={contactoCopy.emailLabel} value={email} onChange={setEmail} type="email" required />
          <Field label={contactoCopy.phoneLabel} value={phone} onChange={setPhone} type="tel" />

          <label style={{ display: 'grid', gap: '0.5rem', textAlign: 'left' }}>
            <span style={{ color: '#F5F7FA', fontSize: '0.85rem' }}>{contactoCopy.subjectLabel}</span>
            <select
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              required
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '10px',
                padding: '0.7rem 1rem',
                color: '#F5F7FA',
                fontSize: '0.9rem',
              }}
            >
              <option value="" disabled style={{ color: '#0A0A0F' }}>
                {contactoCopy.subjectLabel}
              </option>
              {contactoCopy.subjectOptions.map((opt) => (
                <option key={opt} value={opt} style={{ color: '#0A0A0F' }}>
                  {opt}
                </option>
              ))}
            </select>
          </label>

          <label style={{ display: 'grid', gap: '0.5rem', textAlign: 'left' }}>
            <span style={{ color: '#F5F7FA', fontSize: '0.85rem' }}>{contactoCopy.messageLabel}</span>
            <textarea
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={contactoCopy.messagePlaceholder}
              required
              rows={5}
              style={{
                background: 'rgba(255,255,255,0.05)',
                border: '1px solid rgba(255,255,255,0.15)',
                borderRadius: '10px',
                padding: '0.7rem 1rem',
                color: '#F5F7FA',
                fontSize: '0.9rem',
                resize: 'vertical',
                fontFamily: 'inherit',
              }}
            />
          </label>

          {status === 'error' && (
            <p style={{ color: '#f87171', fontSize: '0.85rem', margin: 0 }}>{contactoCopy.submitError}</p>
          )}

          <PrimaryButton type="submit" disabled={status === 'submitting'} style={{ width: '100%', justifyContent: 'center' }}>
            {status === 'submitting' ? contactoCopy.submitting : contactoCopy.submitButton}
          </PrimaryButton>
        </form>
      </GlassCard>
    </main>
  )
}

interface FieldProps {
  label: string
  value: string
  onChange: (v: string) => void
  type?: string
  required?: boolean
}

function Field({ label, value, onChange, type = 'text', required }: FieldProps) {
  return (
    <label style={{ display: 'grid', gap: '0.5rem', textAlign: 'left' }}>
      <span style={{ color: '#F5F7FA', fontSize: '0.85rem' }}>{label}</span>
      <input
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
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
