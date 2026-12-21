import { Product } from '@/data/products'
import type { Category } from '@/lib/categories-types'
import { absoluteUrl, COMPANY, SAME_AS_LINKS, SITE_NAME, SITE_URL } from '@/lib/site'
import type { Article } from '@/lib/articles'

export interface FaqItem {
  question: string
  answer: string
}

export function buildOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: COMPANY.name,
        url: SITE_URL,
        email: COMPANY.email,
        telephone: COMPANY.phoneTel,
        logo: absoluteUrl('/icon.png'),
        sameAs: SAME_AS_LINKS.map((link) => link.url),
        foundingDate: String(COMPANY.foundedYear),
      },
      {
        '@type': 'LocalBusiness',
        '@id': `${SITE_URL}/#localbusiness`,
        name: COMPANY.name,
        url: SITE_URL,
        telephone: COMPANY.phoneTel,
        email: COMPANY.email,
        image: absoluteUrl('/icon.png'),
        description:
          'Купить Эвотор и онлайн-кассы во Владивостоке: поставка, регистрация ККТ, ОФД, маркировка и техподдержка.',
        priceRange: '₽₽',
        areaServed: [
          { '@type': 'City', name: 'Владивосток' },
          { '@type': 'AdministrativeArea', name: 'Приморский край' },
          { '@type': 'AdministrativeArea', name: 'Дальний Восток' },
        ],
        openingHoursSpecification: {
          '@type': 'OpeningHoursSpecification',
          dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'],
          opens: '09:00',
          closes: '18:00',
        },
        address: {
          '@type': 'PostalAddress',
          streetAddress: COMPANY.streetAddress,
          addressLocality: COMPANY.addressLocality,
          addressRegion: COMPANY.addressRegion,
          postalCode: COMPANY.postalCode,
          addressCountry: COMPANY.addressCountry,
        },
        geo: {
          '@type': 'GeoCoordinates',
          latitude: COMPANY.geo.latitude,
          longitude: COMPANY.geo.longitude,
        },
        parentOrganization: { '@id': `${SITE_URL}/#organization` },
      },
    ],
  }
}

export function buildProductJsonLd(product: Product) {
  const image = product.image || product.images?.[0]
  const availability =
    product.inStock === false
      ? 'https://schema.org/OutOfStock'
      : 'https://schema.org/InStock'

  return {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: product.name,
    description: product.description,
    sku: product.id,
    image: image ? [absoluteUrl(image)] : undefined,
    brand: {
      '@type': 'Brand',
      name: SITE_NAME,
    },
    offers: product.price
      ? {
          '@type': 'Offer',
          url: absoluteUrl(`/products/${product.id}`),
          priceCurrency: 'RUB',
          price: product.price,
          availability,
          seller: {
            '@type': 'Organization',
            name: COMPANY.name,
          },
        }
      : undefined,
  }
}

export function buildProductBreadcrumbJsonLd(
  product: Product,
  categories: Array<Pick<Category, 'id' | 'name'>> = [],
) {
  const category = categories.find((item) => item.id === product.category)
  const items = [
    { name: 'Главная', path: '/' },
    { name: 'Каталог', path: '/catalog' },
  ]

  if (category) {
    items.push({ name: category.name, path: '/catalog' })
  }

  items.push({ name: product.name, path: `/products/${product.id}` })

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function buildFaqJsonLd(items: FaqItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: items.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  }
}

export function buildBreadcrumbJsonLd(
  items: Array<{ name: string; path: string }>
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  }
}

export function buildArticleJsonLd(article: Article) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: article.title,
    description: article.description,
    datePublished: article.publishedAt,
    dateModified: article.updatedAt,
    author: {
      '@type': 'Organization',
      name: COMPANY.name,
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: COMPANY.name,
      url: SITE_URL,
      logo: {
        '@type': 'ImageObject',
        url: absoluteUrl('/icon.png'),
      },
    },
    mainEntityOfPage: absoluteUrl(`/blog/${article.slug}`),
    keywords: article.keywords.join(', '),
  }
}
