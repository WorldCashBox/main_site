import type { FaqItem } from '@/lib/seo/jsonld'

type FaqSectionProps = {
  items: FaqItem[]
  title?: string
  className?: string
}

export default function FaqSection({
  items,
  title = 'Частые вопросы',
  className = '',
}: FaqSectionProps) {
  if (!items.length) return null

  return (
    <section
      className={`py-16 bg-gradient-to-br from-gray-50 to-white border-t border-gray-100 ${className}`}
      aria-labelledby="faq-heading"
    >
      <div className="container mx-auto px-4 max-w-4xl">
        <h2 id="faq-heading" className="text-3xl md:text-4xl font-bold text-gray-900 mb-8 text-center">
          {title}
        </h2>
        <div className="space-y-3">
          {items.map((item, index) => (
            <details
              key={index}
              className="group bg-white rounded-xl border border-gray-200 shadow-sm open:shadow-md open:border-primary-200 transition-all"
            >
              <summary className="cursor-pointer list-none px-6 py-4 font-semibold text-gray-900 flex items-center justify-between gap-4">
                <span>{item.question}</span>
                <span
                  className="flex-shrink-0 text-primary-600 text-xl leading-none group-open:rotate-45 transition-transform"
                  aria-hidden
                >
                  +
                </span>
              </summary>
              <div className="px-6 pb-4 text-gray-700 leading-relaxed border-t border-gray-100 pt-3">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}
