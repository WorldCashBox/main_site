type GeoDefinitionProps = {
  term: string
  definition: string
  className?: string
  variant?: 'hero' | 'inline'
}

export default function GeoDefinition({
  term,
  definition,
  className = '',
  variant = 'hero',
}: GeoDefinitionProps) {
  if (variant === 'inline') {
    return (
      <p className={`text-lg text-gray-600 leading-relaxed max-w-3xl mx-auto ${className}`}>
        <strong className="text-gray-900 font-semibold">{term}</strong>
        {' — '}
        {definition}
      </p>
    )
  }

  return (
    <p className={`text-lg text-primary-100/95 leading-relaxed max-w-3xl mx-auto ${className}`}>
      <strong className="text-white font-semibold">{term}</strong>
      {' — '}
      {definition}
    </p>
  )
}
