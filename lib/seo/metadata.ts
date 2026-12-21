import type { Metadata } from 'next'
import { Product } from '@/data/products'
import { absoluteUrl, SITE_DESCRIPTION, SITE_NAME, truncate } from '@/lib/site'

const DEFAULT_OG_IMAGE = '/images/hero/WhatsApp Image 2025-11-24 at 15.39.06 (1).jpeg'

export function buildPageMetadata(options: {
  title: string
  description: string
  path: string
  ogImage?: string
  noIndex?: boolean
}): Metadata {
  const { title, description, path, ogImage = DEFAULT_OG_IMAGE, noIndex = false } = options
  const url = absoluteUrl(path)
  const imageUrl = ogImage.startsWith('http') ? ogImage : absoluteUrl(ogImage)

  return {
    title,
    description,
    alternates: { canonical: url },
    robots: noIndex ? { index: false, follow: false } : { index: true, follow: true },
    openGraph: {
      type: 'website',
      locale: 'ru_RU',
      url,
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: imageUrl, alt: title }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  }
}

export function buildArticleMetadata(article: {
  title: string
  description: string
  slug: string
  publishedAt: string
  updatedAt: string
  coverImage?: { src: string; alt?: string }
}): Metadata {
  const path = `/blog/${article.slug}`
  const url = absoluteUrl(path)
  const imageUrl = article.coverImage?.src?.startsWith('http')
    ? article.coverImage.src
    : article.coverImage?.src
      ? absoluteUrl(article.coverImage.src)
      : absoluteUrl(DEFAULT_OG_IMAGE)
  const imageAlt = article.coverImage?.alt || article.title

  return {
    title: article.title,
    description: article.description,
    alternates: { canonical: url },
    openGraph: {
      type: 'article',
      locale: 'ru_RU',
      url,
      siteName: SITE_NAME,
      title: article.title,
      description: article.description,
      publishedTime: article.publishedAt,
      modifiedTime: article.updatedAt,
      images: [{ url: imageUrl, alt: imageAlt }],
    },
    twitter: {
      card: 'summary_large_image',
      title: article.title,
      description: article.description,
      images: [imageUrl],
    },
  }
}

function buildProductDescription(product: Product): string {
  const raw = product.description.replace(/\s+/g, ' ').trim()
  const featureBits = (product.features || [])
    .map((f) => f.replace(/\s+/g, ' ').trim())
    .filter(Boolean)
    .slice(0, 3)
  const specBits = Object.entries(product.specifications || {})
    .slice(0, 3)
    .map(([k, v]) => `${k}: ${v}`)
  const categoryBits = [product.category, product.subcategory]
    .filter(Boolean)
    .join(' · ')

  const parts: string[] = []
  if (raw && raw !== product.name.trim()) {
    parts.push(raw)
  } else if (featureBits.length) {
    parts.push(featureBits.join('. '))
  } else if (specBits.length) {
    parts.push(specBits.join(', '))
  }

  if (categoryBits) {
    parts.push(`Категория: ${categoryBits}`)
  }

  if (!parts.length) {
    parts.push(
      `${product.name} — купить в WorldCashbox с доставкой и настройкой под ключ.`
    )
  } else if (!raw || raw === product.name.trim()) {
    parts.push('Купить в WorldCashbox с доставкой и настройкой.')
  }

  const joined = parts.join('. ').replace(/\.\./g, '.').replace(/\s+/g, ' ').trim()
  return truncate(joined, 160)
}

export function buildProductMetadata(product: Product): Metadata {
  const title = truncate(product.name, 60)
  const description = buildProductDescription(product)
  const image = product.image || product.images?.[0] || DEFAULT_OG_IMAGE
  const imageUrl = image.startsWith('http') ? image : absoluteUrl(image)

  return {
    title,
    description,
    alternates: { canonical: absoluteUrl(`/products/${product.id}`) },
    robots: { index: true, follow: true },
    openGraph: {
      type: 'website',
      locale: 'ru_RU',
      url: absoluteUrl(`/products/${product.id}`),
      siteName: SITE_NAME,
      title,
      description,
      images: [{ url: imageUrl, alt: product.name }],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: [imageUrl],
    },
  }
}

export const rootMetadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://worldcashbox.ru'),
  title: {
    default: 'Кассовое оборудование и онлайн-кассы во Владивостоке | WorldCashbox',
    template: '%s | WorldCashbox',
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  authors: [{ name: SITE_NAME, url: process.env.NEXT_PUBLIC_SITE_URL || 'https://worldcashbox.ru' }],
  creator: SITE_NAME,
  publisher: SITE_NAME,
  formatDetection: { email: false, address: false, telephone: false },
  robots: { index: true, follow: true },
  openGraph: {
    type: 'website',
    locale: 'ru_RU',
    siteName: SITE_NAME,
    title: 'Кассовое оборудование и онлайн-кассы во Владивостоке | WorldCashbox',
    description: SITE_DESCRIPTION,
    images: [{ url: absoluteUrl(DEFAULT_OG_IMAGE), alt: SITE_NAME }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Кассовое оборудование и онлайн-кассы во Владивостоке | WorldCashbox',
    description: SITE_DESCRIPTION,
    images: [absoluteUrl(DEFAULT_OG_IMAGE)],
  },
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: 'any' },
      { url: '/icon.png', type: 'image/png' },
      { url: '/favicon.png', type: 'image/png', sizes: '32x32' },
    ],
    apple: [{ url: '/icon.png', type: 'image/png' }],
    shortcut: ['/favicon.png'],
  },
  verification: {
    google: 'KbUZ9IFmepzouQh6tDMFUzUGZaSRKkBRflDH5HqUMQY',
    yandex: '383d797db1c95971',
  },
}
