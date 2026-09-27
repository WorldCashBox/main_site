import type { Article, ArticleSection } from '../articles.ts'
import { ReleaseRejected } from '../cms-release/errors.ts'
import type {
  BlogArticlePayload,
  BlogReleaseEnvelope,
} from '../cms-blog-release/validate.ts'
import type { CmsBlogPublicModel } from './model.ts'

function mapSection(section: Record<string, unknown>): ArticleSection {
  if (section.type === 'ul') {
    return {
      type: 'ul',
      content: (section.content as unknown[]).map((item) => String(item)),
    }
  }
  if (section.type === 'image') {
    return {
      type: 'image',
      src: String(section.src),
      alt: String(section.alt),
      ...(typeof section.caption === 'string' ? { caption: section.caption } : {}),
    }
  }
  return {
    type: section.type as 'p' | 'h2' | 'h3',
    content: String(section.content),
  }
}

export function mapArticle(payload: BlogArticlePayload): Article {
  const article: Article = {
    slug: payload.slug,
    title: payload.title,
    description: payload.description,
    publishedAt: payload.publishedAt,
    updatedAt: payload.updatedAt,
    keywords: [...payload.keywords],
    sections: payload.sections.map(mapSection),
    ...(payload.faq ? { faq: payload.faq.map((item) => ({ ...item })) } : {}),
  }
  if (payload.coverImage) {
    article.coverImage = {
      src: payload.coverImage,
      alt: payload.title,
      ...(
        payload.coverImageFocusX !== undefined ||
        payload.coverImageFocusY !== undefined
          ? {
              focus: {
                x: payload.coverImageFocusX ?? 50,
                y: payload.coverImageFocusY ?? 50,
              },
            }
          : {}
      ),
    }
  }
  return article
}

export function mapBlogReleaseToPublicModel(
  envelope: BlogReleaseEnvelope,
): CmsBlogPublicModel {
  if (envelope.renderer_contract !== 'worldcashbox-blog@1') {
    throw new ReleaseRejected(503, 'deployment_corrupt')
  }
  const articles = envelope.entries
    .filter((entry) => entry.content_type === 'article')
    .map((entry) => mapArticle(entry.payload))
    .sort(
      (a, b) =>
        new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime() ||
        a.slug.localeCompare(b.slug),
    )

  return {
    release_id: envelope.release_id,
    manifest_checksum: envelope.manifest_checksum,
    release_number: envelope.release_number,
    articles,
  }
}
