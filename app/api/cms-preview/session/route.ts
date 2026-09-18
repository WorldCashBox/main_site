import { NextRequest, NextResponse } from 'next/server'
import { readPreview } from '@/lib/cms-preview-receiver'
import { verifyPreviewToken } from '@/lib/cms-preview-token'
import { readBoundedBody } from '@/lib/cms-bounded-body'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function POST(request: NextRequest) {
  const secret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''
  const build = process.env.CMS_PREVIEW_RENDERER_BUILD || ''
  const storeDir = process.env.CMS_PREVIEW_STORE_DIR || ''
  const deny = () => NextResponse.json({ error: 'preview_unavailable' }, {
    status: 404, headers: { 'Cache-Control': 'private, no-store' },
  })
  if (!storeDir || secret.length < 32 || Number(request.headers.get('content-length') || 0) > 4096) {
    return deny()
  }
  let input: unknown
  try { input = JSON.parse((await readBoundedBody(request, 4096)).toString('utf8')) } catch { return deny() }
  if (!input || typeof input !== 'object' || Array.isArray(input)) return deny()
  const { preview_id: id, token } = input as Record<string, unknown>
  if (typeof id !== 'string' || typeof token !== 'string') return deny()
  const claims = verifyPreviewToken(token, id, build, secret)
  if (!claims) return deny()
  try {
    const snapshot = await readPreview(id, storeDir, build)
    if (claims.exp * 1000 > Date.parse(snapshot.expires_at)) return deny()
  } catch { return deny() }

  const response = NextResponse.json({ ok: true }, {
    headers: { 'Cache-Control': 'private, no-store', 'Referrer-Policy': 'no-referrer' },
  })
  response.cookies.set('wcb_cms_preview', token, {
    httpOnly: true, secure: process.env.NODE_ENV === 'production', sameSite: 'lax',
    path: `/cms-preview/${id}`, maxAge: Math.max(1, claims.exp - Math.floor(Date.now() / 1000)),
  })
  return response
}
