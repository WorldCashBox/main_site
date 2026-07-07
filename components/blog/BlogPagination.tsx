import Link from 'next/link'
import { ChevronLeft, ChevronRight } from 'lucide-react'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import { buildBlogPageHref } from '@/lib/blog-utils'

type BlogPaginationProps = {
  currentPage: number
  totalPages: number
  activeTag?: string
}

export default function BlogPagination({
  currentPage,
  totalPages,
  activeTag,
}: BlogPaginationProps) {
  if (totalPages <= 1) return null

  const linkClass = `inline-flex items-center gap-1 px-4 py-2 rounded-xl text-sm font-semibold border transition ${FOCUS_RING}`
  const inactive = `${linkClass} bg-white text-gray-700 border-gray-200 hover:border-primary-200`
  const disabled = `${linkClass} bg-gray-50 text-gray-400 border-gray-100 pointer-events-none`

  return (
    <nav
      aria-label="Пагинация блога"
      className="mt-10 flex flex-wrap items-center justify-between gap-4"
    >
      {currentPage > 1 ? (
        <Link href={buildBlogPageHref(currentPage - 1, activeTag)} className={inactive}>
          <ChevronLeft className="w-4 h-4" aria-hidden />
          Назад
        </Link>
      ) : (
        <span className={disabled}>
          <ChevronLeft className="w-4 h-4" aria-hidden />
          Назад
        </span>
      )}

      <span className="text-sm text-gray-500">
        Страница {currentPage} из {totalPages}
      </span>

      {currentPage < totalPages ? (
        <Link href={buildBlogPageHref(currentPage + 1, activeTag)} className={inactive}>
          Далее
          <ChevronRight className="w-4 h-4" aria-hidden />
        </Link>
      ) : (
        <span className={disabled}>
          Далее
          <ChevronRight className="w-4 h-4" aria-hidden />
        </span>
      )}
    </nav>
  )
}
