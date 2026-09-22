import { NextResponse } from 'next/server'
import {
  ReleaseConfigError,
  ReleaseRejected,
  getCatalogDeploymentStatus,
  requireCatalogReleaseConfig,
} from '@/lib/cms-catalog-release/receiver.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function GET() {
  const secret = process.env.CMS_CATALOG_RELEASE_DELIVERY_SECRET || ''
  const storageRoot = process.env.CMS_CATALOG_RELEASE_STORAGE_ROOT || ''
  const contentSecret = process.env.CMS_RELEASE_DELIVERY_SECRET || ''
  const previewSecret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''
  const contentStorageRoot = process.env.CMS_RELEASE_STORAGE_ROOT || ''

  try {
    requireCatalogReleaseConfig(
      secret,
      storageRoot,
      undefined,
      contentSecret,
      previewSecret,
      contentStorageRoot,
    )
    const status = await getCatalogDeploymentStatus({ storageRoot })
    return NextResponse.json(status, { headers: NO_STORE })
  } catch (error) {
    if (error instanceof ReleaseConfigError) {
      return NextResponse.json({ error: 'release_unavailable' }, { status: 503, headers: NO_STORE })
    }
    if (error instanceof ReleaseRejected) {
      return NextResponse.json({ error: error.code }, { status: error.status, headers: NO_STORE })
    }
    return NextResponse.json({ error: 'release_unavailable' }, { status: 503, headers: NO_STORE })
  }
}
