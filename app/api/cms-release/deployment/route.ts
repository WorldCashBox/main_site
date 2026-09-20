import { NextResponse } from 'next/server'
import {
  ReleaseConfigError,
  ReleaseRejected,
  getDeploymentStatus,
} from '@/lib/cms-release/receiver.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET() {
  const storageRoot = process.env.CMS_RELEASE_STORAGE_ROOT || ''
  const releaseSecret = process.env.CMS_RELEASE_DELIVERY_SECRET || ''
  const previewSecret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''

  if (!storageRoot) {
    return NextResponse.json({ error: 'release_unavailable' }, { status: 503, headers: NO_STORE })
  }
  if (releaseSecret.length > 0 && previewSecret.length > 0 && releaseSecret === previewSecret) {
    return NextResponse.json({ error: 'release_unavailable' }, { status: 503, headers: NO_STORE })
  }

  try {
    const status = await getDeploymentStatus({ storageRoot })
    return NextResponse.json(status, { headers: NO_STORE })
  } catch (error) {
    if (error instanceof ReleaseConfigError) {
      return NextResponse.json({ error: 'release_unavailable' }, { status: 503, headers: NO_STORE })
    }
    if (error instanceof ReleaseRejected) {
      return NextResponse.json({ error: error.code }, { status: error.status, headers: NO_STORE })
    }
    return NextResponse.json({ error: 'storage_error' }, { status: 500, headers: NO_STORE })
  }
}
