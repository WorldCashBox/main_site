import Link from 'next/link'
import { FOCUS_RING } from '@/components/blog/BlogBreadcrumbs'
import { buildBlogTagHref } from '@/lib/blog-utils'

type ArticleTagProps = {
  label: string
  /** null = plain text (e.g. inside a card link); undefined = link to blog filter */
  href?: string | null
  active?: boolean
  className?: string
}

export default function ArticleTag({ label, href, active = false, className = '' }: ArticleTagProps) {
  const base = `text-xs font-medium px-2.5 py-1 rounded-full border transition ${className}`
  const styles = active
    ? `${base} bg-primary-600 text-white border-primary-600`
    : `${base} bg-primary-50 text-primary-700 border-primary-100 hover:bg-primary-100`

  if (href === null) {
    return <span className={styles}>{label}</span>
  }

  const tagHref = href ?? buildBlogTagHref(label)

  return (
    <Link href={tagHref} className={`inline-block ${styles} ${FOCUS_RING}`}>
      {label}
    </Link>
  )
}
