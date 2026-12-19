import { isAdmin } from '@/lib/admin-auth'
import { setStatus, type Message } from '@/lib/db'

export async function PATCH(req: Request) {
  if (!(await isAdmin())) return Response.json({ ok: false }, { status: 401 })
  const { id, status } = (await req.json().catch(() => ({}))) as { id?: string; status?: Message['status'] }
  if (typeof id !== 'string' || !['unread', 'read', 'answered'].includes(status ?? '')) {
    return Response.json({ ok: false }, { status: 400 })
  }
  await setStatus(id, status as Message['status'])
  return Response.json({ ok: true })
}
