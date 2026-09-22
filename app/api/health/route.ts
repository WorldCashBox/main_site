import { NextResponse } from 'next/server'
import { getPublicRenderHealthStatus } from '@/lib/cms-public'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  let renderer: 'legacy' | 'cms' | 'legacy_fallback' = 'legacy'
  try {
    renderer = await getPublicRenderHealthStatus()
  } catch {
    renderer = 'legacy_fallback'
  }
  return NextResponse.json({
    status: 'ok',
    service: 'worldcashbox-site',
    renderer,
  })
}
