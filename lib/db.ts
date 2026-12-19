// Base de datos: Cloudflare D1 (binding "DB"). En `next dev` no hay binding →
// se usa una lista en memoria para poder probar el flujo sin Cloudflare.
import { getCloudflareContext } from '@opennextjs/cloudflare'

export interface Message {
  id: string
  name: string
  email: string
  phone: string | null
  subject: string
  message: string
  status: 'unread' | 'read' | 'answered'
  created_at: string
}

interface D1Stmt {
  bind(...v: unknown[]): D1Stmt
  run(): Promise<unknown>
  all<T>(): Promise<{ results: T[] }>
  first<T>(): Promise<T | null>
}
interface D1 { prepare(sql: string): D1Stmt }

const SCHEMA = `CREATE TABLE IF NOT EXISTS contact_messages (
  id TEXT PRIMARY KEY, name TEXT NOT NULL, email TEXT NOT NULL DEFAULT '', phone TEXT,
  subject TEXT NOT NULL, message TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'unread', created_at TEXT NOT NULL DEFAULT (datetime('now')))`

let ready: Promise<D1 | null> | null = null

async function open(): Promise<D1 | null> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const db = (env as unknown as { DB?: D1 }).DB
    if (!db) return null
    await db.prepare(SCHEMA).run()
    return db
  } catch {
    return null
  }
}

const memory: Message[] = []

export async function insertMessage(m: Omit<Message, 'id' | 'status' | 'created_at'>) {
  ready ??= open()
  const db = await ready
  const id = crypto.randomUUID()
  if (!db) {
    memory.unshift({ ...m, id, status: 'unread', created_at: new Date().toISOString() })
    return
  }
  // Freno anti-spam global: máx. 40 mensajes por minuto.
  const recent = await db
    .prepare("SELECT COUNT(*) AS n FROM contact_messages WHERE created_at > datetime('now','-1 minute')")
    .first<{ n: number }>()
  if ((recent?.n ?? 0) >= 40) throw new Error('rate')
  await db
    .prepare('INSERT INTO contact_messages (id,name,email,phone,subject,message) VALUES (?,?,?,?,?,?)')
    .bind(id, m.name, m.email, m.phone, m.subject, m.message)
    .run()
}

export async function listMessages(): Promise<Message[]> {
  ready ??= open()
  const db = await ready
  if (!db) return memory
  const { results } = await db
    .prepare('SELECT id,name,email,phone,subject,message,status,created_at FROM contact_messages ORDER BY created_at DESC LIMIT 500')
    .all<Message>()
  return results
}

export async function setStatus(id: string, status: Message['status']) {
  ready ??= open()
  const db = await ready
  if (!db) {
    const m = memory.find((x) => x.id === id)
    if (m) m.status = status
    return
  }
  await db.prepare('UPDATE contact_messages SET status=? WHERE id=?').bind(status, id).run()
}
