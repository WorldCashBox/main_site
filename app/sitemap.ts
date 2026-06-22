import type { MetadataRoute } from 'next'
import { getProductsServer } from '@/lib/products-server'
import { PAGE_SEO } from '@/lib/seo/pages'
import { absoluteUrl } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const products = await getProductsServer()
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    ...Object.values(PAGE_SEO)
      .filter((config) => {
        const robots = config.metadata.robots
        return !(
          typeof robots === 'object' &&
          robots !== null &&
          'index' in robots &&
          robots.index === false
        )
      })
      .map((config) => {
      const canonical = config.metadata.alternates?.canonical
      const url = typeof canonical === 'string' ? canonical : absoluteUrl('/')
      return {
        url,
        lastModified: now,
        changeFrequency: 'weekly' as const,
        priority: url.endsWith('/catalog') ? 0.9 : 0.8,
      }
    }),
  ]

  const productRoutes: MetadataRoute.Sitemap = products.map((product) => ({
    url: absoluteUrl(`/products/${product.id}`),
    lastModified: product.priceUpdatedAt
      ? new Date(product.priceUpdatedAt)
      : product.stockUpdatedAt
        ? new Date(product.stockUpdatedAt)
        : now,
    changeFrequency: 'weekly',
    priority: 0.7,
  }))

  const seen = new Set<string>()
  return [...staticRoutes, ...productRoutes].filter((entry) => {
    if (seen.has(entry.url)) return false
    seen.add(entry.url)
    return true
  })
}
