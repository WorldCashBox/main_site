import Link from 'next/link'

const FOCUS_RING =
  'rounded-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 focus-visible:ring-offset-2'

type Crumb = {
  label: string
  href?: string
}

type BlogBreadcrumbsProps = {
  items: Crumb[]
}

export default function BlogBreadcrumbs({ items }: BlogBreadcrumbsProps) {
  return (
    <nav aria-label="Хлебные крошки" className="text-sm text-gray-500 mb-6">
      <ol className="flex flex-wrap items-center gap-x-2 gap-y-1">
        {items.map((item, index) => {
          const isLast = index === items.length - 1
          return (
            <li key={`${item.label}-${index}`} className="flex items-center gap-2 min-w-0">
              {index > 0 && (
                <span aria-hidden className="text-gray-300">
                  /
                </span>
              )}
              {isLast || !item.href ? (
                <span
                  className="text-gray-900 truncate max-w-[min(100%,20rem)] sm:max-w-md"
                  aria-current="page"
                >
                  {item.label}
                </span>
              ) : (
                <Link href={item.href} className={`hover:text-primary-600 transition ${FOCUS_RING}`}>
                  {item.label}
                </Link>
              )}
            </li>
          )
        })}
      </ol>
    </nav>
  )
}

export { FOCUS_RING }
