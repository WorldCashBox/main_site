import Link from 'next/link'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'

export default function BlogArticleNotFound() {
  return (
    <div className="min-h-screen pt-20 flex items-center justify-center">
      <div className="text-center">
        <h1 className="text-4xl font-bold text-gray-900 mb-4">Статья не найдена</h1>
        <Link
          href="/blog"
          className={`text-primary-600 hover:underline font-semibold ${FOCUS_RING}`}
        >
          ← Вернуться к материалам
        </Link>
      </div>
    </div>
  )
}
