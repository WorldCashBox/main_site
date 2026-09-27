import type { Metadata } from 'next'
import { cookies } from 'next/headers'
import { notFound } from 'next/navigation'
import HomeContent from '@/components/HomeContent'
import PreviewGate from '@/components/PreviewGate'
import { readPreview } from '@/lib/cms-preview-receiver'
import { verifyPreviewToken } from '@/lib/cms-preview-token'
import type { HeroCopy } from '@/lib/cms-hero'
import type { PublicHeroModel } from '@/lib/cms-public'
import { getProductsServer } from '@/lib/products-server'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Предпросмотр — WorldCashbox',
  robots: { index: false, follow: false, nocache: true },
  alternates: { canonical: null },
}

function toHeroCopy(
  hero: Record<string, unknown>,
  contract: 'worldcashbox@1' | 'worldcashbox@2',
): HeroCopy | PublicHeroModel {
  const copy = hero as unknown as HeroCopy
  if (contract !== 'worldcashbox@2') return copy
  return hero as unknown as PublicHeroModel
}

export default async function CmsPreview({ params }: { params: { id: string } }) {
  const token = cookies().get('wcb_cms_preview')?.value || ''
  const secret = process.env.CMS_PREVIEW_DELIVERY_SECRET || ''
  const build = process.env.CMS_PREVIEW_RENDERER_BUILD || ''
  const storeDir = process.env.CMS_PREVIEW_STORE_DIR || ''
  if (!verifyPreviewToken(token, params.id, build, secret)) {
    return <PreviewGate previewId={params.id} />
  }
  if (!storeDir) notFound()
  let snapshot
  try { snapshot = await readPreview(params.id, storeDir, build) } catch { notFound() }
  const products = await getProductsServer()
  return (
    <>
      <aside className="sticky top-0 z-50 bg-lime-200 px-4 py-3 text-center text-sm font-semibold text-gray-950 shadow-sm"
        aria-label="Режим предпросмотра">
        Предпросмотр · ревизия {snapshot.revision_id.slice(0, 8)} · до{' '}
        <time dateTime={snapshot.expires_at}>{new Date(snapshot.expires_at).toLocaleTimeString('ru-RU', { timeZone: 'Asia/Yekaterinburg', hour: '2-digit', minute: '2-digit' })} ЕКБ</time>
      </aside>
      <HomeContent
        products={products}
        heroCopy={toHeroCopy(snapshot.payload.hero, snapshot.renderer_contract)}
      />
    </>
  )
}
