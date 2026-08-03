'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  ArrowRight,
  ShieldCheck,
  ScanLine,
  Store,
  Ban,
  CheckCircle2,
  Laptop,
  Settings,
  FileCheck,
} from 'lucide-react'
import GeoDefinition from '@/components/seo/GeoDefinition'
import { GEO_DEFINITIONS } from '@/lib/seo/geo-definitions'
import RequestForm from '@/components/RequestForm'
import { useAssistant } from '@/contexts/AssistantContext'

const whoNeeds = [
  'Офлайн-магазины, лавки, киоски и павильоны',
  'Торговые сети и интернет-магазины с собственной кассой',
  'Селлеры маркетплейсов, которые сами пробивают чеки',
  'Салоны, ветклиники и услуги с розничной продажей маркировки',
]

const whoExempt = [
  'Точки, где ещё не действует разрешительный режим по товарной группе',
  'Вендинг / торговые автоматы',
  'Общепит при списании кодов по УПД (не в чеке)',
  'Схемы FBO/FF на маркетплейсе — проверку делает площадка',
]

const steps = [
  {
    icon: FileCheck,
    title: 'Подбор и лицензия',
    text: 'Проверяем модель кассы в реестре «Честного знака» и оформляем лицензию ТС ПИоТ на каждую ККТ.',
  },
  {
    icon: Laptop,
    title: 'Обновление кассы',
    text: 'Обновляем прошивку или ПО до версии с поддержкой модуля.',
  },
  {
    icon: Settings,
    title: 'Установка и проверка',
    text: 'Ставим модуль, настраиваем связь с ГИС МТ и проверяем продажу маркированного товара.',
  },
]

export default function TsPiotPage() {
  const [showForm, setShowForm] = useState(false)
  const { openAssistant } = useAssistant()
  const geo = GEO_DEFINITIONS['ts-piot']

  return (
    <div className="min-h-screen pt-20 bg-gradient-to-br from-white via-primary-50/20 to-slate-50">
      <section className="relative py-16 md:py-24 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 text-white overflow-hidden">
        <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
        <div className="container mx-auto px-4 relative z-10">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="max-w-4xl mx-auto text-center"
          >
            <p className="text-primary-200 text-sm font-semibold tracking-wide uppercase mb-4">
              Маркировка · Владивосток и Приморье
            </p>
            <h1 className="text-4xl md:text-6xl font-extrabold mb-6 text-balance">
              ТС ПИоТ для онлайн-касс
            </h1>
            {geo && (
              <GeoDefinition term={geo.term} definition={geo.definition} className="mb-8" />
            )}
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <button
                type="button"
                onClick={() => openAssistant(true)}
                className="inline-flex items-center justify-center gap-2 bg-white text-primary-800 px-6 py-3.5 rounded-xl font-bold hover:bg-primary-50 transition"
              >
                Заказать подключение
                <ArrowRight className="w-5 h-5" aria-hidden />
              </button>
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition"
              >
                Оставить заявку
              </button>
            </div>
          </motion.div>
        </div>
      </section>

      <section className="container mx-auto px-4 py-14 md:py-20">
        <div className="max-w-3xl mx-auto mb-14">
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-4 text-balance">
            Что такое ТС ПИоТ простыми словами
          </h2>
          <p className="text-lg text-gray-700 leading-relaxed text-pretty mb-4">
            ТС ПИоТ (техническое средство получения информации о товаре) — модуль
            на кассе или на компьютере с кассой. При сканировании Data Matrix он
            запрашивает проверку в «Честном знаке» и только после положительного
            ответа позволяет добавить код в чек.
          </p>
          <p className="text-lg text-gray-700 leading-relaxed text-pretty">
            Без модуля, если для вашей модели ККТ есть версия в реестре, система
            маркировки может фиксировать отклонения — это риск проверки и штрафа.
            Требования опираются на постановления Правительства РФ №&nbsp;303 и
            №&nbsp;515 и актуальные разъяснения ЦРПТ / «Честного знака».
          </p>
        </div>

        <div className="grid md:grid-cols-2 gap-8 mb-16">
          <div className="bg-white rounded-2xl border border-gray-100 shadow-lg p-8">
            <div className="flex items-center gap-3 mb-5">
              <Store className="w-8 h-8 text-primary-600" aria-hidden />
              <h2 className="text-2xl font-bold text-gray-900">Кому нужен модуль</h2>
            </div>
            <ul className="space-y-3">
              {whoNeeds.map((item) => (
                <li key={item} className="flex gap-3 text-gray-700">
                  <CheckCircle2 className="w-5 h-5 text-primary-600 mt-0.5 shrink-0" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </div>
          <div className="bg-white rounded-2xl border border-gray-100 shadow-lg p-8">
            <div className="flex items-center gap-3 mb-5">
              <Ban className="w-8 h-8 text-gray-500" aria-hidden />
              <h2 className="text-2xl font-bold text-gray-900">Кто может работать без него</h2>
            </div>
            <ul className="space-y-3">
              {whoExempt.map((item) => (
                <li key={item} className="flex gap-3 text-gray-700">
                  <span className="text-gray-400 mt-1 shrink-0" aria-hidden>
                    —
                  </span>
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-gray-500 mt-5">
              Исключения зависят от товарной группы и схемы продаж — уточняйте у
              менеджера WorldCashbox под ваш кейс.
            </p>
          </div>
        </div>

        <div className="mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-8 text-center text-balance">
            Как проходит продажа с ТС ПИоТ
          </h2>
          <ol className="grid md:grid-cols-4 gap-4 max-w-5xl mx-auto">
            {[
              'Кассир сканирует Data Matrix',
              'Кассовое ПО передаёт код в ТС ПИоТ',
              'Модуль проверяет код в «Честном знаке»',
              'При ОК — чек, при ошибке — блокировка',
            ].map((step, i) => (
              <li
                key={step}
                className="bg-primary-50 border border-primary-100 rounded-2xl p-5 text-center"
              >
                <span className="inline-flex w-8 h-8 items-center justify-center rounded-full bg-primary-600 text-white font-bold text-sm mb-3 tabular-nums">
                  {i + 1}
                </span>
                <p className="text-gray-800 font-medium leading-snug">{step}</p>
              </li>
            ))}
          </ol>
          <p className="text-center text-gray-600 mt-6 max-w-2xl mx-auto">
            <ScanLine className="inline w-5 h-5 text-primary-600 mr-1 align-text-bottom" aria-hidden />
            Проверка занимает секунды; кассиру не нужно вручную заходить в личный
            кабинет маркировки.
          </p>
        </div>

        <div className="mb-16 bg-slate-900 text-white rounded-3xl p-8 md:p-12 overflow-hidden relative">
          <div className="absolute right-0 top-0 w-64 h-64 bg-primary-500/20 blur-3xl rounded-full" aria-hidden />
          <div className="relative z-10 max-w-3xl">
            <h2 className="text-3xl font-extrabold mb-4 text-balance">
              Что важно с 1 июля 2026 года
            </h2>
            <p className="text-primary-100 text-lg leading-relaxed mb-4 text-pretty">
              Если для вашей модели кассы в реестре «Честного знака» уже есть
              версия ТС ПИоТ, продавать маркировку без модуля рискованно:
              отклонения уходят в контролирующие органы. Если версии ещё нет —
              отклонения по отсутствию модуля обычно не фиксируют до появления
              решения в реестре.
            </p>
            <p className="text-primary-100/90 leading-relaxed">
              WorldCashbox проверит вашу модель ККТ, подскажет статус в реестре и
              поставит модуль до усиления контроля.
            </p>
          </div>
        </div>

        <div className="mb-16">
          <h2 className="text-3xl md:text-4xl font-extrabold text-gray-900 mb-8 text-center text-balance">
            Как мы подключаем ТС ПИоТ
          </h2>
          <div className="grid md:grid-cols-3 gap-6">
            {steps.map((step, index) => (
              <motion.div
                key={step.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white rounded-2xl border border-gray-100 shadow-lg p-7"
              >
                <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-primary-500 to-primary-600 flex items-center justify-center mb-5 shadow-md">
                  <step.icon className="w-7 h-7 text-white" aria-hidden />
                </div>
                <h3 className="text-xl font-bold text-gray-900 mb-2">{step.title}</h3>
                <p className="text-gray-600 leading-relaxed">{step.text}</p>
              </motion.div>
            ))}
          </div>
        </div>

        <div className="bg-gradient-to-br from-primary-600 to-primary-800 rounded-3xl p-8 md:p-12 text-center text-white">
          <ShieldCheck className="w-12 h-12 mx-auto mb-4 text-primary-200" aria-hidden />
          <h2 className="text-3xl font-extrabold mb-3 text-balance">
            Нужна установка ТС ПИоТ во Владивостоке?
          </h2>
          <p className="text-primary-100 text-lg mb-6 max-w-2xl mx-auto text-pretty">
            Оставьте заявку — подберём модуль под вашу кассу (Эвотор, АТОЛ и др.),
            посчитаем лицензии и согласуем выезд инженера.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              type="button"
              onClick={() => openAssistant(true)}
              className="inline-flex items-center justify-center gap-2 bg-white text-primary-800 px-6 py-3.5 rounded-xl font-bold hover:bg-primary-50 transition"
            >
              Написать менеджеру
            </button>
            <Link
              href="/promotions"
              className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition"
            >
              Смотреть акции на кассы
            </Link>
          </div>
        </div>
      </section>

      {showForm && (
        <RequestForm
          businessType="ТС ПИоТ — подключение модуля маркировки"
          onClose={() => setShowForm(false)}
        />
      )}
    </div>
  )
}
