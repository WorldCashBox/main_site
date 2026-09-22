import { NextResponse } from 'next/server'
import { getPublicRenderHealthStatus } from '@/lib/cms-public'
import { getCatalogPublicRenderHealthStatus } from '@/lib/cms-catalog-public'
import { getBlogPublicRenderHealthStatus } from '@/lib/cms-blog-public'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET() {
  let renderer: 'legacy' | 'cms' | 'legacy_fallback' = 'legacy'
  let catalog_renderer: 'legacy' | 'cms' | 'legacy_fallback' = 'legacy'
  let blog_renderer: 'legacy' | 'cms' | 'legacy_fallback' = 'legacy'
  try {
    renderer = await getPublicRenderHealthStatus()
  } catch {
    renderer = 'legacy_fallback'
  }
  try {
    catalog_renderer = await getCatalogPublicRenderHealthStatus()
  } catch {
    catalog_renderer = 'legacy_fallback'
  }
  try {
    blog_renderer = await getBlogPublicRenderHealthStatus()
  } catch {
    blog_renderer = 'legacy_fallback'
  }
  return NextResponse.json({
    status: 'ok',
    service: 'worldcashbox-site',
    renderer,
    catalog_renderer,
    blog_renderer,
  })
}
