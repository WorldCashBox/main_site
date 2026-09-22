import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'
import { revalidatePath } from 'next/cache'
import { NextRequest, NextResponse } from 'next/server'
import type { Article } from '@/lib/articles'
import { isCmsBlogWriteRetired } from '@/lib/cms-blog-public'

function checkAuth(request: NextRequest): boolean {
  const expected = process.env.CONTENT_HUB_API_KEY
  if (!expected) {
    return process.env.NODE_ENV === 'development'
  }
  const header = request.headers.get('authorization')
  if (!header?.startsWith('Bearer ')) return false
  return header.slice(7) === expected
}

function validateArticle(data: unknown): data is Article {
  if (!data || typeof data !== 'object') return false
  const article = data as Record<string, unknown>
  return (
    typeof article.slug === 'string' &&
    article.slug.length > 0 &&
    typeof article.title === 'string' &&
    article.title.length > 0 &&
    typeof article.description === 'string' &&
    Array.isArray(article.sections)
  )
}

export async function POST(request: NextRequest) {
  if (!checkAuth(request)) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsBlogWriteRetired()) {
    return NextResponse.json(
      { error: 'legacy_articles_read_only' },
      { status: 409 }
    )
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid JSON' }, { status: 400 })
  }

  if (!validateArticle(body)) {
    return NextResponse.json(
      { error: 'Invalid article payload. Required: slug, title, description, sections' },
      { status: 400 }
    )
  }

  const article = body as Article
  const today = new Date().toISOString().slice(0, 10)
  const payload: Article = {
    ...article,
    publishedAt: article.publishedAt || today,
    updatedAt: article.updatedAt || today,
    keywords: article.keywords || [],
    sections: article.sections,
    faq: article.faq ?? [],
    ...(article.coverImage?.src
      ? {
          coverImage: {
            src: article.coverImage.src,
            alt: article.coverImage.alt || article.title,
            ...(article.coverImage.focus ? { focus: article.coverImage.focus } : {}),
          },
        }
      : {}),
  }

  try {
    const articlesDir = join(process.cwd(), 'data', 'articles')
    await mkdir(articlesDir, { recursive: true })
    const filePath = join(articlesDir, `${payload.slug}.json`)
    await writeFile(filePath, JSON.stringify(payload, null, 2), 'utf-8')

    revalidatePath('/blog')
    revalidatePath(`/blog/${payload.slug}`)
    revalidatePath('/')

    return NextResponse.json({
      ok: true,
      url: `/blog/${payload.slug}`,
    })
  } catch (error) {
    console.error('Content publish error:', error)
    return NextResponse.json({ error: 'Failed to write article' }, { status: 500 })
  }
}
