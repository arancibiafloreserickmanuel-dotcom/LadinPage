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
  unread: '#000000',
  read: '#000000',
  answered: '#000000',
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
        backgroundColor: '#f0f1fa',
        padding: '8vh 4vw',
        color: '#000000',
      }}
    >
      <AdminNav />

      <h1 className="font-display" style={{ fontWeight: 400, fontSize: '1.75rem', marginBottom: '1.5rem' }}>
        {adminMessagesCopy.title}
      </h1>

      {error && <p style={{ color: '#000000', fontSize: '0.85rem', marginBottom: '1rem' }}>{error}</p>}

      {messages.length === 0 ? (
        <p style={{ color: '#6b6f7b' }}>{adminMessagesCopy.empty}</p>
      ) : (
        <div
          style={{
            border: '1px solid #e4e6ef',
            borderRadius: '18px',
            background: '#ffffff',
            overflow: 'hidden',
          }}
        >
          {messages.map((msg) => {
            const isExpanded = expandedId === msg.id
            return (
              <div key={msg.id} style={{ borderBottom: '1px solid #e4e6ef' }}>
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
                    color: '#000000',
                    fontSize: '0.85rem',
                    textAlign: 'left',
                    cursor: 'pointer',
                  }}
                >
                  <span style={{ color: '#6b6f7b' }}>{new Date(msg.created_at).toLocaleDateString('es-BO')}</span>
                  <span>{msg.name}</span>
                  <span style={{ color: '#6b6f7b' }}>{msg.email}</span>
                  <span>{msg.subject}</span>
                  <span style={{ color: STATUS_COLOR[msg.status], fontWeight: 500 }}>
                    {STATUS_LABEL[msg.status]}
                  </span>
                </button>

                {isExpanded && (
                  <div style={{ padding: '0 1rem 1.25rem' }}>
                    {msg.phone && (
                      <p style={{ color: '#6b6f7b', fontSize: '0.85rem', margin: '0 0 0.5rem' }}>
                        {adminMessagesCopy.phoneLabel}: {msg.phone}
                      </p>
                    )}
                    <p style={{ color: '#6b6f7b', fontSize: '0.8rem', margin: '0 0 0.3rem' }}>
                      {adminMessagesCopy.messageLabel}
                    </p>
                    <p style={{ color: '#000000', fontSize: '0.9rem', lineHeight: 1.6, marginBottom: '1rem', whiteSpace: 'pre-wrap' }}>
                      {msg.message}
                    </p>
                    <div style={{ display: 'flex', gap: '0.5rem' }}>
                      <button
                        onClick={() => updateStatus(msg.id, 'read')}
                        disabled={updatingId === msg.id || msg.status !== 'unread'}
                        style={{
                          background: '#e4e6ef',
                          color: '#000000',
                          border: 'none',
                          borderRadius: '18px',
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
                          background: '#e4e6ef',
                          color: '#000000',
                          border: 'none',
                          borderRadius: '18px',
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
