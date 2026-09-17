import { NextRequest, NextResponse } from 'next/server'
import { PreviewRejected, receivePreview } from '@/lib/cms-preview-receiver'
import { BodyTooLarge, readBoundedBody } from '@/lib/cms-bounded-body'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

export async function GET() {
  const build = process.env.CMS_PREVIEW_RENDERER_BUILD || ''
  if (!/^[0-9a-f]{40}$/i.test(build)) {
    return NextResponse.json({ error: 'preview_unavailable' }, { status: 503 })
  }
  return NextResponse.json({ renderer_build: build }, {
    headers: { 'Cache-Control': 'private, no-store' },
  })
}

export async function POST(request: NextRequest) {
  const secret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''
  const storeDir = process.env.CMS_PREVIEW_STORE_DIR || ''
  const build = process.env.CMS_PREVIEW_RENDERER_BUILD || ''
  if (secret.length < 32 || !storeDir || !/^[0-9a-f]{40}$/i.test(build)) {
    return NextResponse.json({ error: 'preview_unavailable' }, { status: 503 })
  }
  try {
    const body = await readBoundedBody(request, 16_384)
    const receipt = await receivePreview(
      body, request.headers.get('x-wcb-preview-signature'), secret, storeDir, build,
    )
    return NextResponse.json(receipt, { status: receipt.replay ? 200 : 201,
      headers: { 'Cache-Control': 'private, no-store' } })
  } catch (error) {
    if (error instanceof BodyTooLarge) {
      return NextResponse.json({ error: 'snapshot_too_large' }, { status: 413,
        headers: { 'Cache-Control': 'private, no-store' } })
    }
    if (error instanceof PreviewRejected) {
      return NextResponse.json({ error: error.code }, { status: error.status,
        headers: { 'Cache-Control': 'private, no-store' } })
    }
    return NextResponse.json({ error: 'preview_unavailable' }, { status: 503,
      headers: { 'Cache-Control': 'private, no-store' } })
  }
}
