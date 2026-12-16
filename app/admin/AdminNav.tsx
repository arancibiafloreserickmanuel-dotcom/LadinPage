'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { adminNavCopy } from '@/content/copy'

export default function AdminNav() {
  const pathname = usePathname()
  const [unreadCount, setUnreadCount] = useState(0)

  useEffect(() => {
    const supabase = createClient()
    supabase
      .from('contact_messages')
      .select('*', { count: 'exact', head: true })
      .eq('status', 'unread')
      .then(({ count }) => setUnreadCount(count ?? 0))
  }, [pathname])

  const linkStyle = (active: boolean) => ({
    color: active ? '#000000' : '#6b6f7b',
    fontSize: '0.9rem',
    textDecoration: 'none',
    fontWeight: active ? 500 : 400,
  })

  return (
    <nav style={{ display: 'flex', gap: '1.5rem', marginBottom: '2rem' }}>
      <Link href="/admin/orders" style={linkStyle(pathname === '/admin/orders')}>
        {adminNavCopy.orders}
      </Link>
      <Link href="/admin/messages" style={linkStyle(pathname === '/admin/messages')}>
        {adminNavCopy.messages}
        {unreadCount > 0 && (
          <span
            style={{
              marginLeft: '0.4rem',
              background: '#e4e6ef',
              color: '#000000',
              fontSize: '0.7rem',
              fontWeight: 500,
              padding: '0.1rem 0.45rem',
              borderRadius: '87.5px',
            }}
          >
            {unreadCount}
          </span>
        )}
      </Link>
    </nav>
  )
}
