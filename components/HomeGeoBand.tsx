import Link from 'next/link'
import { COMPANY } from '@/lib/site'

const LINKS = [
  { href: '/kassy-evotor/vladivostok', label: 'Купить кассу Эвотор во Владивостоке' },
  { href: '/kupit/kassu-evotor', label: 'Купить кассу Эвотор' },
  { href: '/kupit/onlajn-kassu', label: 'Купить онлайн-кассу' },
  { href: '/catalog/evotor-6', label: 'Эвотор 6' },
  { href: '/catalog/evotor-7-3', label: 'Эвотор 7.3' },
  { href: '/kupit/zamena-fn', label: 'Замена ФН' },
  { href: '/kupit/tehpodderzhka', label: 'Техподдержка Эвотор' },
  { href: '/regions', label: 'Кассы в городах ДФО' },
]

export default function HomeGeoBand() {
  return (
    <section className="bg-white border-y border-gray-100">
      <div className="container mx-auto px-4 py-10 md:py-14 max-w-5xl">
        <h2 className="text-2xl md:text-3xl font-bold text-gray-900 mb-3">
          Где купить Эвотор во Владивостоке
        </h2>
        <p className="text-gray-600 leading-relaxed mb-6">
          WorldCashbox — поставка и запуск касс Эвотор во Владивостоке. Офис:{' '}
          {COMPANY.streetAddress}, {COMPANY.addressLocality}. Подбираем смарт-терминал, фискальный
          накопитель, регистрируем ККТ и подключаем ОФД. По Приморью и Дальнему Востоку доставляем
          комплект и запускаем кассу удалённо.
        </p>
        <div className="flex flex-wrap gap-2">
          {LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="rounded-full border border-gray-200 bg-slate-50 px-4 py-2 text-sm text-gray-800 hover:border-primary-300 hover:bg-white transition"
            >
              {link.label}
            </Link>
          ))}
        </div>
      </div>
    </section>
  )
}
