import { insertMessage } from '@/lib/db'

const cut = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '')

export async function POST(req: Request) {
  let b: Record<string, unknown>
  try { b = await req.json() } catch { return Response.json({ ok: false }, { status: 400 }) }

  if (b.website) return Response.json({ ok: true }) // honeypot: bots

  const name = cut(b.name, 120)
  const subject = cut(b.subject, 200)
  const message = cut(b.message, 8000)
  if (!name || !subject || !message) return Response.json({ ok: false }, { status: 400 })

  try {
    await insertMessage({
      name,
      email: cut(b.email, 200),
      phone: cut(b.phone, 40) || null,
      subject,
      message,
    })
  } catch (e) {
    const rate = e instanceof Error && e.message === 'rate'
    return Response.json({ ok: false }, { status: rate ? 429 : 500 })
  }
  return Response.json({ ok: true })
}
