import Link from 'next/link'
import ArticleTag from '@/components/blog/ArticleTag'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import { buildBlogPageHref } from '@/lib/blog-utils'

type BlogTagFilterProps = {
  tags: string[]
  activeTag?: string
}

export default function BlogTagFilter({ tags, activeTag }: BlogTagFilterProps) {
  if (tags.length === 0) return null

  return (
    <div className="mb-8">
      <p className="text-sm font-medium text-gray-700 mb-3">Темы</p>
      <div className="flex flex-wrap gap-2">
        <Link
          href="/blog"
          className={`text-xs font-medium px-2.5 py-1 rounded-full border transition ${FOCUS_RING} ${
            !activeTag
              ? 'bg-primary-600 text-white border-primary-600'
              : 'bg-white text-gray-700 border-gray-200 hover:border-primary-200'
          }`}
        >
          Все темы
        </Link>
        {tags.map((tag) => (
          <ArticleTag key={tag} label={tag} active={activeTag?.toLowerCase() === tag.toLowerCase()} />
        ))}
      </div>
      {activeTag && (
        <p className="text-sm text-gray-500 mt-3">
          Фильтр:{' '}
          <span className="font-medium text-gray-700">{activeTag}</span>
          {' · '}
          <Link href={buildBlogPageHref(1)} className={`text-primary-600 hover:underline ${FOCUS_RING}`}>
            сбросить
          </Link>
        </p>
      )}
    </div>
  )
}
