import type { Metadata } from 'next'
import Link from 'next/link'
import VisibleSeoLanding from '@/components/seo/VisibleSeoLanding'
import { buildPageMetadata } from '@/lib/seo/metadata'
import { KUPIT_LANDINGS } from '@/lib/seo/kupit'

export const metadata: Metadata = buildPageMetadata({
  title: 'Купить кассу и услуги во Владивостоке',
  description:
    'Купить онлайн-кассу, Эвотор, фискальный накопитель и заказать регистрацию ККТ во Владивостоке. Коммерческие страницы WorldCashbox.',
  path: '/kupit',
})

export default function KupitIndexPage() {
  return (
    <>
      <VisibleSeoLanding
        path="/kupit"
        eyebrow="Владивосток"
        h1="Купить кассу и заказать запуск во Владивостоке"
        lead="Коммерческие страницы WorldCashbox: покупка Эвотор и онлайн-касс, ФН, ОФД, маркировка, регистрация и техподдержка."
        benefits={[
          'Кассы Эвотор и другие онлайн-кассы',
          'Решения для магазина, кафе, ИП и курьеров',
          'ФН, ОФД, маркировка и 54-ФЗ',
          'Настройка, обучение и техподдержка',
        ]}
        faq={[
          {
            question: 'С чего начать покупку кассы?',
            answer:
              'Опишите формат точки и город. Подскажем модель, нужен ли сканер и какой ФН ставить.',
          },
        ]}
        breadcrumbs={[
          { name: 'Главная', path: '/' },
          { name: 'Купить', path: '/kupit' },
        ]}
        relatedLinks={[
          { name: 'Кассы Эвотор', path: '/kassy-evotor' },
          { name: 'Каталог', path: '/catalog' },
        ]}
        areaServed="Владивосток"
        ctaIntent="покупка кассы"
        ctaCity="Владивосток"
      />
      <section className="container mx-auto px-4 pb-16 max-w-5xl">
        <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {KUPIT_LANDINGS.map((item) => (
            <Link
              key={item.slug}
              href={item.path}
              className="rounded-xl border border-gray-200 bg-white px-4 py-4 hover:border-primary-300 transition"
            >
              <span className="font-semibold text-gray-900">{item.h1}</span>
              <span className="mt-2 block text-sm text-gray-600">{item.description}</span>
            </Link>
          ))}
        </div>
      </section>
    </>
  )
}
