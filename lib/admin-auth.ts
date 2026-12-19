// Acceso al panel: contraseña única (secret ADMIN_PASSWORD) → cookie firmada.
import { cookies } from 'next/headers'
import { getCloudflareContext } from '@opennextjs/cloudflare'

export const COOKIE = 'ladin_admin'

async function password(): Promise<string> {
  try {
    const { env } = await getCloudflareContext({ async: true })
    const v = (env as unknown as { ADMIN_PASSWORD?: string }).ADMIN_PASSWORD
    if (v) return v
  } catch {}
  return process.env.ADMIN_PASSWORD ?? ''
}

async function sign(pw: string): Promise<string> {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(pw), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode('ladin-admin-v1'))
  return Array.from(new Uint8Array(sig), (b) => b.toString(16).padStart(2, '0')).join('')
}

function same(a: string, b: string) {
  if (a.length !== b.length) return false
  let d = 0
  for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i)
  return d === 0
}

export async function checkPassword(input: string) {
  const pw = await password()
  return pw.length > 0 && same(await sign(input), await sign(pw))
}

export async function makeToken() {
  return sign(await password())
}

export async function isAdmin() {
  const pw = await password()
  if (!pw) return false
  const c = (await cookies()).get(COOKIE)?.value
  return !!c && same(c, await sign(pw))
}
