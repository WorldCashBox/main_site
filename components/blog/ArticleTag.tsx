type ArticleTagProps = {
  label: string
  className?: string
}

export default function ArticleTag({ label, className = '' }: ArticleTagProps) {
  return (
    <span
      className={`text-xs font-medium px-2.5 py-1 rounded-full bg-primary-50 text-primary-700 border border-primary-100 ${className}`}
    >
      {label}
    </span>
  )
}
