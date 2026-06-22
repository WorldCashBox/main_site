import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProductPageClient from '@/components/ProductPageClient'
import JsonLd from '@/components/seo/JsonLd'
import { getProductByIdServer } from '@/lib/products-server'
import {
  buildProductBreadcrumbJsonLd,
  buildProductJsonLd,
} from '@/lib/seo/jsonld'
import { buildProductMetadata } from '@/lib/seo/metadata'

type ProductPageProps = {
  params: { id: string }
}

export async function generateMetadata({ params }: ProductPageProps): Promise<Metadata> {
  const product = await getProductByIdServer(params.id)

  if (!product) {
    return {
      title: 'Товар не найден',
      robots: { index: false, follow: false },
    }
  }

  return buildProductMetadata(product)
}

export default async function ProductPage({ params }: ProductPageProps) {
  const product = await getProductByIdServer(params.id)

  if (!product) {
    notFound()
  }

  return (
    <>
      <JsonLd data={buildProductJsonLd(product)} />
      <JsonLd data={buildProductBreadcrumbJsonLd(product)} />
      <ProductPageClient product={product} />
    </>
  )
}
