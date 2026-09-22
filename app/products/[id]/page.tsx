import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import ProductPageClient from '@/components/ProductPageClient'
import JsonLd from '@/components/seo/JsonLd'
import { getProductByIdServer, getProductsServer } from '@/lib/products-server'
import { getCategoriesServer } from '@/lib/categories-server'
import {
  buildProductBreadcrumbJsonLd,
  buildProductJsonLd,
} from '@/lib/seo/jsonld'
import { buildProductMetadata } from '@/lib/seo/metadata'
import { getVariantSiblings } from '@/lib/product-variants'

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
  const [products, categories] = await Promise.all([
    getProductsServer(),
    getCategoriesServer(),
  ])
  const product = products.find((item) => item.id === params.id) ?? null

  if (!product) {
    notFound()
  }

  const variants = product.variantGroupId
    ? getVariantSiblings(products, product)
    : []

  return (
    <>
      <JsonLd data={buildProductJsonLd(product)} />
      <JsonLd data={buildProductBreadcrumbJsonLd(product, categories)} />
      <ProductPageClient
        product={product}
        variants={variants}
        categories={categories}
      />
    </>
  )
}
