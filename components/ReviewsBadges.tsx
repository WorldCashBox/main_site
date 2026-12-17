'use client'

import { useEffect, useId, useRef } from 'react'
import { ExternalLink, Star } from 'lucide-react'

const TWO_GIS_URL = 'https://2gis.ru/vladivostok/firm/70000001030029102'
const YANDEX_URL = 'https://yandex.ru/profile/-/CTEnm4~Y'

/** Официальный виджет 2ГИС (branch 70000001030029102, theme light, size big) */
const TWO_GIS_WIDGET_B64 =
  'PGhlYWQ+PHNjcmlwdCB0eXBlPSJ0ZXh0L2phdmFzY3JpcHQiPgogICAgd2luZG93Ll9fc2l6ZV9fPSdiaWcnOwogICAgd2luZG93Ll9fdGhlbWVfXz0nbGlnaHQnOwogICAgd2luZG93Ll9fYnJhbmNoSWRfXz0nNzAwMDAwMDEwMzAwMjkxMDInCiAgICB3aW5kb3cuX19vcmdJZF9fPSc3MDAwMDAwMTAzMDAyOTEwMScKICAgPC9zY3JpcHQ+PHNjcmlwdCBjcm9zc29yaWdpbj0iYW5vbnltb3VzIiB0eXBlPSJtb2R1bGUiIHNyYz0iaHR0cHM6Ly9kaXNrLjJnaXMuY29tL3dpZGdldC1jb25zdHJ1Y3Rvci9hc3NldHMvaWZyYW1lLmpzIj48L3NjcmlwdD48bGluayByZWw9Im1vZHVsZXByZWxvYWQiIGNyb3Nzb3JpZ2luPSJhbm9ueW1vdXMiIGhyZWY9Imh0dHBzOi8vZGlzay4yZ2lzLmNvbS93aWRnZXQtY29uc3RydWN0b3IvYXNzZXRzL2RlZmF1bHRzLmpzIj48bGluayByZWw9InN0eWxlc2hlZXQiIGNyb3Nzb3JpZ2luPSJhbm9ueW1vdXMiIGhyZWY9Imh0dHBzOi8vZGlzay4yZ2lzLmNvbS93aWRnZXQtY29uc3RydWN0b3IvYXNzZXRzL2RlZmF1bHRzLmNzcyI+PC9oZWFkPjxib2R5PjxkaXYgaWQ9ImlmcmFtZSI+PC9kaXY+PC9ib2R5Pg=='

const FEATURED_REVIEWS = [
  {
    author: 'Наталья Антипова',
    source: 'Яндекс Карты',
    rating: 5,
    text: 'Отличная компания, много лет сотрудничаем, быстро, качественно.',
  },
  {
    author: 'Алина Иванова',
    source: 'Яндекс Карты',
    rating: 5,
    text: 'Покупала смарт-терминал Эвотор 7.3 для новой точки. Помогли подобрать комплект без навязывания, сразу зарегистрировали кассу в налоговой. Менеджер всё показал — отличный сервис, всегда на связи.',
  },
] as const

function Stars({ count }: { count: number }) {
  return (
    <span className="inline-flex gap-0.5 text-amber-400" aria-label={`${count} из 5`}>
      {Array.from({ length: 5 }, (_, i) => (
        <Star
          key={i}
          className={`w-4 h-4 ${i < count ? 'fill-amber-400' : 'fill-transparent text-gray-300'}`}
          aria-hidden
        />
      ))}
    </span>
  )
}

function TwoGisWidget() {
  const reactId = useId().replace(/:/g, '')
  const iframeId = `big_light_70000001030029102_${reactId}`
  const mounted = useRef(false)

  useEffect(() => {
    if (mounted.current) return
    mounted.current = true

    const frame = document.getElementById(iframeId) as HTMLIFrameElement | null
    const win = frame?.contentWindow
    if (!win) return

    try {
      const html = decodeURIComponent(escape(atob(TWO_GIS_WIDGET_B64)))
      win.document.open()
      win.document.write(html)
      win.document.close()
    } catch (error) {
      console.error('2GIS widget failed to mount', error)
    }
  }, [iframeId])

  return (
    <div className="w-full flex flex-col items-center">
      <iframe
        id={iframeId}
        title="Отзывы WorldCashbox в 2ГИС"
        className="rounded-2xl border border-gray-200 bg-white shadow-sm"
        style={{ width: '100%', maxWidth: 528, height: 640, border: 0 }}
        sandbox="allow-modals allow-forms allow-scripts allow-same-origin allow-popups allow-top-navigation-by-user-activation"
      />
      <a
        href={TWO_GIS_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="mt-3 inline-flex items-center gap-1.5 text-sm font-medium text-[#2DBE60] hover:underline"
      >
        Открыть в 2ГИС
        <ExternalLink className="w-3.5 h-3.5" aria-hidden />
      </a>
    </div>
  )
}

export default function ReviewsBadges() {
  return (
    <section className="py-12 md:py-16 bg-white" aria-labelledby="reviews-badges-heading">
      <div className="container mx-auto px-4">
        <div className="max-w-6xl mx-auto">
          <h2 id="reviews-badges-heading" className="sr-only">
            Отзывы о WorldCashbox в 2ГИС и Яндекс Картах
          </h2>

          <div className="flex flex-col lg:flex-row items-start justify-center gap-8 lg:gap-10">
            {/* Бейдж / виджет 2ГИС */}
            <div className="w-full lg:w-[528px] flex justify-center mx-auto lg:mx-0">
              <TwoGisWidget />
            </div>

            {/* Бейдж Яндекс + пара отзывов */}
            <div className="w-full max-w-md mx-auto lg:mx-0 flex flex-col gap-4">
              <a
                href={YANDEX_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-2xl border border-gray-200 bg-white px-5 py-5 shadow-sm hover:border-primary-300 hover:shadow-md transition"
              >
                <div className="flex items-center justify-between gap-3 mb-3">
                  <span className="text-sm font-bold tracking-wide text-[#FC3F1D]">Яндекс Карты</span>
                  <ExternalLink className="w-4 h-4 text-gray-400" aria-hidden />
                </div>
                <div className="flex items-center gap-3">
                  <p className="text-3xl font-extrabold text-gray-900">4,0</p>
                  <div>
                    <Stars count={4} />
                    <p className="text-sm text-gray-500 mt-1">36 оценок · 17 отзывов</p>
                  </div>
                </div>
                <p className="text-sm text-primary-700 font-medium mt-3">Смотреть все отзывы →</p>
              </a>

              {FEATURED_REVIEWS.map((review) => (
                <article
                  key={review.author}
                  className="rounded-2xl border border-gray-100 bg-gradient-to-br from-gray-50 to-white p-5 shadow-sm text-left"
                >
                  <div className="flex items-center justify-between gap-3 mb-3">
                    <div>
                      <p className="font-semibold text-gray-900">{review.author}</p>
                      <p className="text-xs text-gray-500">{review.source}</p>
                    </div>
                    <Stars count={review.rating} />
                  </div>
                  <p className="text-gray-700 leading-relaxed text-sm">«{review.text}»</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
