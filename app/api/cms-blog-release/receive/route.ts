import { NextRequest, NextResponse } from 'next/server'
import { BodyTooLarge, readBoundedBody } from '@/lib/cms-bounded-body'
import {
  CMS_BLOG_RELEASE_MAX_BYTES,
  ReleaseConfigError,
  ReleaseRejected,
  receiveBlogRelease,
  requireBlogReleaseConfig,
} from '@/lib/cms-blog-release/receiver.ts'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

const NO_STORE = { 'Cache-Control': 'no-store' }

export async function POST(request: NextRequest) {
  const secret = process.env.CMS_BLOG_RELEASE_DELIVERY_SECRET || ''
  const storageRoot = process.env.CMS_BLOG_RELEASE_STORAGE_ROOT || ''
  const contentSecret = process.env.CMS_RELEASE_DELIVERY_SECRET || ''
  const catalogSecret = process.env.CMS_CATALOG_RELEASE_DELIVERY_SECRET || ''
  const previewSecret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''
  const contentStorageRoot = process.env.CMS_RELEASE_STORAGE_ROOT || ''
  const catalogStorageRoot = process.env.CMS_CATALOG_RELEASE_STORAGE_ROOT || ''

  try {
    requireBlogReleaseConfig(
      secret,
      storageRoot,
      undefined,
      contentSecret,
      catalogSecret,
      previewSecret,
      contentStorageRoot,
      catalogStorageRoot,
    )
  } catch {
    return NextResponse.json(
      { error: 'release_unavailable' },
      { status: 503, headers: NO_STORE },
    )
  }

  try {
    const body = await readBoundedBody(request, CMS_BLOG_RELEASE_MAX_BYTES)
    const receipt = await receiveBlogRelease({
      body,
      signature: request.headers.get('x-wcb-release-signature'),
      secret,
      storageRoot,
      contentSecret,
      catalogSecret,
      previewSecret,
      contentStorageRoot,
      catalogStorageRoot,
    })
    return NextResponse.json(receipt, {
      status: receipt.replay ? 200 : 201,
      headers: NO_STORE,
    })
  } catch (error) {
    if (error instanceof BodyTooLarge) {
      return NextResponse.json(
        { error: 'snapshot_too_large' },
        { status: 413, headers: NO_STORE },
      )
    }
    if (error instanceof ReleaseConfigError) {
      return NextResponse.json(
        { error: 'release_unavailable' },
        { status: 503, headers: NO_STORE },
      )
    }
    if (error instanceof ReleaseRejected) {
      return NextResponse.json(
        { error: error.code },
        { status: error.status, headers: NO_STORE },
      )
    }
    return NextResponse.json(
      { error: 'storage_error' },
      { status: 500, headers: NO_STORE },
    )
  }
}
