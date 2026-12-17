import { Star } from 'lucide-react'

const TWO_GIS_URL = 'https://2gis.ru/vladivostok/firm/70000001030029102'
const TWO_GIS_REVIEW_URL = `${TWO_GIS_URL}/tab/reviews`
const YANDEX_URL = 'https://yandex.ru/profile/-/CTEnm4~Y'

const FEATURED_REVIEWS = [
  {
    author: 'Елена П',
    source: '2ГИС',
    date: '1 декабря',
    rating: 5,
    text: 'Обратились в компанию с запросом по кассе, все сделали быстро, профессионально. Рекомендую от души',
  },
  {
    author: 'Анастасия Новоселова',
    source: '2ГИС',
    date: '17 ноября',
    rating: 5,
    text: 'Осталась довольна работой ребят,всё предельно ясно объяснили,решили 🤝 Спасибо.',
  },
] as const

function Stars({ count, size = 'md' }: { count: number; size?: 'sm' | 'md' }) {
  const cls = size === 'sm' ? 'w-3.5 h-3.5' : 'w-4 h-4'
  return (
    <span className="inline-flex gap-0.5 text-amber-400" aria-label={`${count} из 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`${cls} ${i < count ? 'fill-amber-400 text-amber-400' : 'fill-transparent text-gray-300'}`}
          aria-hidden
        />
      ))}
    </span>
  )
}

function TwoGisLogo({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#2DBE60] text-white text-xs font-black tracking-tight ${className}`}
      aria-hidden
    >
      2ГИС
    </span>
  )
}

function YandexPin({ className = '' }: { className?: string }) {
  return (
    <span
      className={`inline-flex h-8 w-8 items-center justify-center rounded-full bg-[#FC3F1D] text-white ${className}`}
      aria-hidden
    >
      <svg viewBox="0 0 24 24" className="h-4 w-4 fill-current" aria-hidden>
        <path d="M12 2C8.13 2 5 5.13 5 9c0 5.25 7 13 7 13s7-7.75 7-13c0-3.87-3.13-7-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z" />
      </svg>
    </span>
  )
}

export default function ReviewsBadges() {
  return (
    <section className="py-12 md:py-16 bg-white" aria-labelledby="reviews-badges-heading">
      <div className="container mx-auto px-4">
        <div className="mx-auto max-w-3xl flex flex-col items-center">
          <h2 id="reviews-badges-heading" className="sr-only">
            Отзывы о WorldCashbox
          </h2>

          {/* Два компактных бейджа по центру */}
          <div className="flex flex-col sm:flex-row items-stretch justify-center gap-3 w-full mb-8">
            <div className="flex-1 rounded-xl bg-gray-100 px-4 py-3">
              <div className="flex items-center justify-between gap-2 mb-2">
                <p className="text-xs text-gray-500">Оценка в 2ГИС</p>
                <a
                  href={TWO_GIS_REVIEW_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs font-medium text-[#2DBE60] hover:underline"
                >
                  Оставить отзыв
                </a>
              </div>
              <a
                href={TWO_GIS_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center gap-3"
              >
                <TwoGisLogo />
                <span className="text-2xl font-bold text-gray-900">4,9</span>
                <Stars count={5} />
              </a>
            </div>

            <a
              href={YANDEX_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="flex-1 rounded-xl bg-gray-100 px-4 py-3 hover:bg-gray-50 transition"
            >
              <p className="text-xs text-gray-500 mb-2">Рейтинг организации в Яндексе</p>
              <div className="flex items-center gap-3">
                <YandexPin />
                <span className="text-2xl font-bold text-gray-900">4,0</span>
                <Stars count={4} />
              </div>
            </a>
          </div>

          {/* Две карточки отзывов */}
          <div className="grid md:grid-cols-2 gap-4 w-full mb-6">
            {FEATURED_REVIEWS.map((review) => (
              <article
                key={review.author}
                className="rounded-xl border border-gray-200 bg-gray-50 px-4 py-4 text-left"
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div>
                    <p className="font-semibold text-gray-900">{review.author}</p>
                    <p className="text-xs text-gray-500 mt-0.5">
                      {review.source} · {review.date}
                    </p>
                  </div>
                  <Stars count={review.rating} size="sm" />
                </div>
                <p className="text-sm text-gray-700 leading-relaxed">{review.text}</p>
              </article>
            ))}
          </div>

          <a
            href={TWO_GIS_REVIEW_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="text-sm text-gray-600 hover:text-gray-900 underline underline-offset-2"
          >
            Все отзывы в 2ГИС
          </a>
        </div>
      </div>
    </section>
  )
}
