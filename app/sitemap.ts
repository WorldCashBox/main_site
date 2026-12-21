import type { MetadataRoute } from 'next'
import { getArticlesServer } from '@/lib/articles-server'
import { getProductsServer } from '@/lib/products-server'
import { PAGE_SEO } from '@/lib/seo/pages'
import { getAllEvotorModelPaths } from '@/lib/seo/evotor-models'
import { getAllKassyEvotorPaths } from '@/lib/seo/kassy-evotor'
import { getAllKupitPaths } from '@/lib/seo/kupit'
import {
  getAllCityHubPaths,
  getAllRegionPaths,
} from '@/lib/seo/regions/build-landing'
import { absoluteUrl } from '@/lib/site'

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, articles] = await Promise.all([
    getProductsServer(),
    getArticlesServer(),
  ])
  const now = new Date()

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: absoluteUrl('/'), lastModified: now, changeFrequency: 'weekly', priority: 1 },
    {
      url: absoluteUrl('/regions'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    {
      url: absoluteUrl('/kassy-evotor'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.95,
    },
    {
      url: absoluteUrl('/kupit'),
      lastModified: now,
      changeFrequency: 'weekly',
      priority: 0.9,
    },
    ...Object.values(PAGE_SEO)
      .filter((config) => {
        const robots = config.metadata.robots
        if (
          typeof robots === 'object' &&
          robots !== null &&
          'index' in robots &&
          robots.index === false
        ) {
          return false
        }
        const canonical = config.metadata.alternates?.canonical
        if (canonical === absoluteUrl('/')) return false
        return true
      })
      .map((config) => {
        const canonical = config.metadata.alternates?.canonical
        const url = typeof canonical === 'string' ? canonical : absoluteUrl('/')
        return {
          url,
          lastModified: now,
          changeFrequency: 'weekly' as const,
          priority: url.endsWith('/catalog') || url.endsWith('/blog') ? 0.9 : 0.8,
        }
      }),
  ]

  const kassyEvotorRoutes: MetadataRoute.Sitemap = getAllKassyEvotorPaths()
    .filter((path) => path !== '/kassy-evotor')
    .map((path) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: path.endsWith('/vladivostok') ? 0.95 : 0.85,
    }))

  const kupitRoutes: MetadataRoute.Sitemap = getAllKupitPaths()
    .filter((path) => path !== '/kupit')
    .map((path) => ({
      url: absoluteUrl(path),
      lastModified: now,
      changeFrequency: 'weekly' as const,
      priority: path.includes('kassu-evotor') || path.includes('onlajn-kassu') ? 0.9 : 0.8,
    }))

  const evotorModelRoutes: MetadataRoute.Sitemap = getAllEvotorModelPaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: 0.85,
  }))

  const cityHubRoutes: MetadataRoute.Sitemap = getAllCityHubPaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: path.includes('vladivostok') || path.includes('primorskiy') ? 0.85 : 0.75,
  }))

  const regionLandingRoutes: MetadataRoute.Sitemap = getAllRegionPaths().map((path) => ({
    url: absoluteUrl(path),
    lastModified: now,
    changeFrequency: 'weekly' as const,
    priority: path.includes('/vladivostok/') ? 0.8 : 0.7,
  }))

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

  const articleRoutes: MetadataRoute.Sitemap = articles.map((article) => ({
    url: absoluteUrl(`/blog/${article.slug}`),
    lastModified: new Date(article.updatedAt),
    changeFrequency: 'monthly',
    priority: 0.75,
  }))

  const seen = new Set<string>()
  return [
    ...staticRoutes,
    ...kassyEvotorRoutes,
    ...kupitRoutes,
    ...evotorModelRoutes,
    ...cityHubRoutes,
    ...regionLandingRoutes,
    ...productRoutes,
    ...articleRoutes,
  ].filter((entry) => {
    if (seen.has(entry.url)) return false
    seen.add(entry.url)
    return true
  })
}
