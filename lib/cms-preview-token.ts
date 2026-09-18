import { createHmac, timingSafeEqual } from 'node:crypto'

type Claims = {
  aud: 'worldcashbox-preview'
  org_id: 'wcb'
  site_key: 'worldcashbox'
  preview_id: string
  renderer_build: string
  exp: number
}

export function verifyPreviewToken(
  token: string, previewId: string, rendererBuild: string, secret: string,
  now = Date.now(),
): Claims | null {
  if (secret.length < 32 || token.length > 2048 || !token.includes('.')) return null
  const parts = token.split('.')
  if (parts.length !== 2 || !/^[A-Za-z0-9_-]+$/.test(parts[0]) ||
      !/^[A-Za-z0-9_-]+$/.test(parts[1])) return null
  const key = createHmac('sha256', secret).update('preview-url:v1').digest()
  const expected = createHmac('sha256', key).update(parts[0]).digest()
  const actual = Buffer.from(parts[1], 'base64url')
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null
  let claims: unknown
  try { claims = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8')) } catch {
    return null
  }
  if (!claims || typeof claims !== 'object' || Array.isArray(claims)) return null
  const value = claims as Record<string, unknown>
  if (Object.keys(value).sort().join(',') !==
      ['aud', 'org_id', 'site_key', 'preview_id', 'renderer_build', 'exp'].sort().join(',')) return null
  if (value.aud !== 'worldcashbox-preview' || value.org_id !== 'wcb' ||
      value.site_key !== 'worldcashbox' || value.preview_id !== previewId ||
      value.renderer_build !== rendererBuild || typeof value.exp !== 'number' ||
      !Number.isInteger(value.exp) || value.exp * 1000 <= now ||
      value.exp * 1000 > now + 10 * 60_000 + 5_000) return null
  return value as Claims
}
