import { COMPANY } from '@/lib/site'

const YANDEX_PROFILE_URL = 'https://yandex.ru/profile/-/CTEnm4~Y'

export default function YandexMap() {
  const { latitude, longitude } = COMPANY.geo
  const mapSrc = `https://yandex.ru/map-widget/v1/?ll=${longitude}%2C${latitude}&z=16&pt=${longitude}%2C${latitude}%2Cpm2rdm&l=map`

  return (
    <section className="mt-12">
      <h2 className="text-2xl font-bold text-gray-900 mb-4">Как нас найти</h2>
      <div className="rounded-2xl overflow-hidden border border-gray-200 shadow-lg">
        <iframe
          title="WorldCashbox на Яндекс.Картах"
          src={mapSrc}
          width="100%"
          height="400"
          allowFullScreen
          loading="lazy"
          className="border-0 w-full"
        />
      </div>
      <p className="mt-4 text-sm text-gray-600">
        <a
          href={YANDEX_PROFILE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="text-primary-600 font-semibold hover:underline"
        >
          Открыть профиль WorldCashbox на Яндекс.Картах →
        </a>
      </p>
    </section>
  )
}
