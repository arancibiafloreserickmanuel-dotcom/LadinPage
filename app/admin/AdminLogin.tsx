'use client'

import { useState, type FormEvent } from 'react'

export default function AdminLogin() {
  const [pw, setPw] = useState('')
  const [err, setErr] = useState(false)

  const submit = async (e: FormEvent) => {
    e.preventDefault()
    setErr(false)
    const res = await fetch('/api/admin/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ password: pw }),
    }).catch(() => null)
    if (res?.ok) window.location.reload()
    else setErr(true)
  }

  return (
    <main style={{ minHeight: '100vh', background: '#f0f1fa', display: 'grid', placeItems: 'center', padding: '4vw' }}>
      <form onSubmit={submit} style={{ display: 'flex', gap: 12, flexDirection: 'column', width: 'min(320px, 100%)' }}>
        <input
          type="password"
          value={pw}
          onChange={(e) => setPw(e.target.value)}
          placeholder="Contraseña"
          autoFocus
          style={{ padding: '14px 18px', borderRadius: 999, border: '1px solid #d9dbe8', background: '#fff', font: 'inherit' }}
        />
        <button type="submit" style={{ padding: '14px 18px', borderRadius: 999, border: 0, background: '#000', color: '#fff', font: 'inherit', cursor: 'pointer' }}>
          Entrar
        </button>
        {err && <p style={{ color: '#6b6f7b', fontSize: '0.85rem', textAlign: 'center' }}>Contraseña incorrecta</p>}
      </form>
    </main>
  )
}
