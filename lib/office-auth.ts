import { createHmac, timingSafeEqual } from 'crypto'
import { cookies } from 'next/headers'

export const OFFICE_ACCESS_COOKIE = 'wcb_access'

export type OfficeClaims = {
  sub: string
  email: string
  name: string
  role: string
  modules: string[]
}

function b64urlToBuffer(input: string): Buffer {
  const pad = input.length % 4 === 0 ? '' : '='.repeat(4 - (input.length % 4))
  const b64 = input.replace(/-/g, '+').replace(/_/g, '/') + pad
  return Buffer.from(b64, 'base64')
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a)
  const bb = Buffer.from(b)
  if (ab.length !== bb.length) return false
  return timingSafeEqual(ab, bb)
}

/** Verify Office HS256 access JWT; requires aud=site and modules includes site. */
export function verifyOfficeAccessToken(token: string): OfficeClaims | null {
  const secret = process.env.OFFICE_JWT_SECRET
  if (!secret) return null
  const parts = token.split('.')
  if (parts.length !== 3) return null
  const [headerB64, payloadB64, sigB64] = parts
  const expected = createHmac('sha256', secret)
    .update(`${headerB64}.${payloadB64}`)
    .digest('base64url')
  if (!safeEqual(expected, sigB64)) return null

  let payload: Record<string, unknown>
  try {
    payload = JSON.parse(b64urlToBuffer(payloadB64).toString('utf8'))
  } catch {
    return null
  }

  if (payload.type !== 'access') return null
  const exp = typeof payload.exp === 'number' ? payload.exp : 0
  if (exp && exp * 1000 < Date.now()) return null

  const aud = payload.aud
  const audiences = Array.isArray(aud) ? aud.map(String) : aud ? [String(aud)] : []
  if (audiences.length > 0 && !audiences.includes('site')) return null

  const modules = Array.isArray(payload.modules) ? (payload.modules as string[]) : []
  if (modules.length > 0 && !modules.includes('site')) return null

  const sub = payload.sub
  const email = payload.email
  const name = payload.name
  const role = payload.role
  if (
    typeof sub !== 'string' ||
    typeof email !== 'string' ||
    typeof name !== 'string' ||
    typeof role !== 'string'
  ) {
    return null
  }

  return { sub, email, name, role, modules }
}

export function officeLoginUrl(returnUrl: string): string {
  const base = (process.env.OFFICE_URL || 'https://office.worldcashbox.ru').replace(/\/$/, '')
  return `${base}/login?next=${encodeURIComponent(returnUrl)}`
}

export function allowLegacyAdminLogin(): boolean {
  return process.env.ALLOW_LEGACY_ADMIN_LOGIN !== '0'
}

/** True if Office SSO cookie is valid OR legacy admin_token (while fallback enabled). */
export async function isAdminAuthenticated(): Promise<boolean> {
  const cookieStore = await cookies()
  const officeToken = cookieStore.get(OFFICE_ACCESS_COOKIE)?.value
  if (officeToken && verifyOfficeAccessToken(officeToken)) {
    return true
  }
  if (allowLegacyAdminLogin() && cookieStore.get('admin_token')?.value) {
    return true
  }
  return false
}

export async function getOfficeAdminClaims(): Promise<OfficeClaims | null> {
  const cookieStore = await cookies()
  const officeToken = cookieStore.get(OFFICE_ACCESS_COOKIE)?.value
  if (!officeToken) return null
  return verifyOfficeAccessToken(officeToken)
}
