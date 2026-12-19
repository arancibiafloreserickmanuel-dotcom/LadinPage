import { COOKIE, checkPassword, makeToken } from '@/lib/admin-auth'

export async function POST(req: Request) {
  const { password } = (await req.json().catch(() => ({}))) as { password?: string }
  await new Promise((r) => setTimeout(r, 400)) // frena fuerza bruta
  if (typeof password !== 'string' || !(await checkPassword(password))) {
    return Response.json({ ok: false }, { status: 401 })
  }
  const res = Response.json({ ok: true })
  res.headers.append('Set-Cookie', `${COOKIE}=${await makeToken()}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=2592000`)
  return res
}

export async function DELETE() {
  const res = Response.json({ ok: true })
  res.headers.append('Set-Cookie', `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0`)
  return res
}
