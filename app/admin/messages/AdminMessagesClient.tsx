'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { adminMessagesCopy } from '@/content/copy'
import AdminNav from '../AdminNav'

interface Message {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  status: 'unread' | 'read' | 'answered'
  created_at: string
}

interface Props {
  initialMessages: Message[]
}

const STATUS_LABEL: Record<Message['status'], string> = {
  unread: adminMessagesCopy.statusUnread,
  read: adminMessagesCopy.statusRead,
  answered: adminMessagesCopy.statusAnswered,
}

const STATUS_COLOR: Record<Message['status'], string> = {
  unread: '#ef4444',
  read: '#eab308',
  answered: '#22c55e',
}

export default function AdminMessagesClient({ initialMessages }: Props) {
  const [messages, setMessages] = useState(initialMessages)
  const [expandedId, setExpandedId] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  const updateStatus = async (id: string, status: 'read' | 'answered') => {
    setUpdatingId(id)
    setError(null)
    const supabase = createClient()
    const { error: updateError } = await supabase.from('contact_messages').update({ status }).eq('id', id)

    if (updateError) {
      setError(adminMessagesCopy.updateError)
    } else {
      setMessages((prev) => prev.map((m) => (m.id === id ? { ...m, status } : m)))
    }
    setUpdatingId(null)
  }

  return (
    <main
      style={{
        minHeight: '100vh',
        backgroundColor: '#0A0A0F',
        padding: '8vh 4vw',
        color: '#F5F7FA',
      }}
    >
      <AdminNav />

      <h1 className="font-display" style={{ fontWeight: 300, fontSize: '1.75rem', marginBottom: '1.5rem' }}>
        {adminMessagesCopy.title}
      </h1>

      {error && <p style={{ color: '#f87171', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

      {messages.length === 0 ? (
        <p style={{ color: '#94a3b8' }}>{adminMessagesCopy.empty}</p>
      ) : (
        <div
          style={{
            border: '1px solid rgba(255,255,255,0.08)',
            borderRadius: '12px',
            background: 'rgba(255,255,255,0.03)',
            overflow: 'hidden',
          }}
        >
          {messages.map((msg) => {
            const isExpanded = expandedId === msg.id
            return (
              <div key={msg.id} style={{ borderBottom: '1px solid rgba(255,255,255,0.05)' }}>
                <button
                  onClick={() => setExpandedId(isExpanded ? null : msg.id)}
                  style={{
                    width: '100%',
                    display: 'grid',
                    gridTemplateColumns: '120px 1fr 1fr 1fr 100px',
                    gap: '1rem',
                    padding: '0.85rem 1rem',
                    background: 'none',
                    border: 'none',
                    color: '#F5F7FA',
                    fontSize: '0.85rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ color: '#94a3b8' }}>{new Date(msg.created_at).toLocaleDateString('es-BO')}</span>
                  <span>{msg.name}</span>
                  <span style={{ color: '#94a3b8' }}>{msg.email}</span>
                  <span>{msg.subject}</span>
                  <span style={{ color: STATUS_COLOR[msg.status], fontWeight: 500 }}>
                    {STATUS_LABEL[msg.status]}
                  </span>
                </button>

                {isExpanded && (
                  <div style={{ padding: '0 1rem 1.25rem' }}>
                    {msg.phone && (
                      <p style={{ color: '#94a3b8', fontSize: '0.85rem', margin: '0 0 0.5rem' }}>
                        {adminMessagesCopy.phoneLabel}: {msg.phone}
                      </p>
                    )}
                    <p style={{ color: '#94a3b8', fontSize: '0.8rem', margin: '0 0 0.3rem' }}>
                      {adminMessagesCopy.messageLabel}
                    </p>
                    <p style={{ color: '#F5F7FA', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
                      {msg.message}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => updateStatus(msg.id, 'read')}
                        disabled={updatingId === msg.id || msg.status !== 'unread'}
                        style={{
                          background: 'rgba(234,179,8,0.15)',
                          color: '#eab308',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '0.4rem 0.75rem',
                          cursor: msg.status !== 'unread' ? 'default' : 'pointer',
                          fontSize: '0.8rem',
                          opacity: msg.status !== 'unread' ? 0.5 : 1,
                        }}
                      >
                        {adminMessagesCopy.markRead}
                      </button>
                      <button
                        onClick={() => updateStatus(msg.id, 'answered')}
                        disabled={updatingId === msg.id || msg.status === 'answered'}
                        style={{
                          background: 'rgba(34,197,94,0.15)',
                          color: '#22c55e',
                          border: 'none',
                          borderRadius: '6px',
                          padding: '0.4rem 0.75rem',
                          cursor: msg.status === 'answered' ? 'default' : 'pointer',
                          fontSize: '0.8rem',
                          opacity: msg.status === 'answered' ? 0.5 : 1,
                        }}
                      >
                        {adminMessagesCopy.markAnswered}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}
    </main>
  )
}
