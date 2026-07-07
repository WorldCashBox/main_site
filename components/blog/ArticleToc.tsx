import Link from 'next/link'
import { List } from 'lucide-react'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'

type TocItem = {
  id: string
  title: string
}

type ArticleTocProps = {
  items: TocItem[]
}

export default function ArticleToc({ items }: ArticleTocProps) {
  if (items.length < 3) return null

  return (
    <nav
      aria-label="Содержание статьи"
      className="mb-10 rounded-2xl border border-primary-100 bg-primary-50/60 p-6"
    >
      <div className="flex items-center gap-2 text-sm font-semibold text-primary-800 mb-4">
        <List className="w-4 h-4" aria-hidden />
        Содержание
      </div>
      <ol className="space-y-2">
        {items.map((item, index) => (
          <li key={item.id}>
            <Link
              href={`#${item.id}`}
              className={`text-sm text-gray-700 hover:text-primary-700 transition leading-snug block ${FOCUS_RING}`}
            >
              <span className="text-primary-500 font-medium mr-2">{index + 1}.</span>
              {item.title}
            </Link>
          </li>
        ))}
      </ol>
    </nav>
  )
}
