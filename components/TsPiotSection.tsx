'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import {
  ArrowRight,
  ShieldCheck,
  ScanLine,
  CalendarClock,
  CheckCircle2,
} from 'lucide-react'
import { useAssistant } from '@/contexts/AssistantContext'

const points = [
  {
    icon: ScanLine,
    title: 'Проверка марок на кассе',
    text: 'Код Data Matrix проверяется через модуль ТС ПИоТ до пробития чека — продажа нелегального товара блокируется.',
  },
  {
    icon: CalendarClock,
    title: 'Сроки 2025–2026',
    text: 'С 28 декабря 2025 модуль обязателен при разрешительном режиме. С 1 июля 2026 контроль усиливается для моделей с версией в реестре.',
  },
  {
    icon: ShieldCheck,
    title: 'Установка под ключ',
    text: 'Подберём аккредитованный модуль из реестра «Честного знака», обновим кассу и настроим работу с маркировкой.',
  },
]

export default function TsPiotSection() {
  const { openAssistant } = useAssistant()

  return (
    <section
      className="py-10 md:py-20 bg-gradient-to-br from-slate-900 via-primary-900 to-primary-800 relative overflow-hidden"
      aria-labelledby="ts-piot-heading"
    >
      <div className="absolute inset-0 bg-[url('/grid.svg')] opacity-10" aria-hidden />
      <div
        className="absolute -top-24 right-0 w-[28rem] h-[28rem] bg-primary-400/20 rounded-full blur-3xl"
        aria-hidden
      />
      <div
        className="absolute -bottom-24 left-0 w-[22rem] h-[22rem] bg-cyan-400/10 rounded-full blur-3xl"
        aria-hidden
      />

      <div className="container mx-auto px-4 relative z-10">
        <div className="grid lg:grid-cols-[1.1fr_0.9fr] gap-10 lg:gap-14 items-center">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-primary-200 text-sm font-semibold tracking-wide uppercase mb-3">
              Маркировка · Честный знак
            </p>
            <h2
              id="ts-piot-heading"
              className="text-3xl md:text-5xl font-extrabold text-white mb-5 text-balance"
            >
              ТС ПИоТ на кассе — без штрафов за маркировку
            </h2>
            <p className="text-lg md:text-xl text-primary-100/95 leading-relaxed mb-6 max-w-2xl text-pretty">
              <strong className="text-white font-semibold">ТС ПИоТ</strong>
              {' — '}
              техническое средство получения информации о товаре: модуль, через
              который касса проверяет коды маркировки в «Честном знаке» при
              разрешительном режиме.
            </p>

            <ul className="space-y-3 mb-8">
              {[
                'Нужен магазинам и точкам с маркированными товарами',
                'Лицензия оформляется на каждую кассу',
                'WorldCashbox подключает и проверяет продажу маркировки',
              ].map((item) => (
                <li key={item} className="flex items-start gap-3 text-primary-50">
                  <CheckCircle2 className="w-5 h-5 text-primary-300 mt-0.5 shrink-0" aria-hidden />
                  <span>{item}</span>
                </li>
              ))}
            </ul>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                type="button"
                onClick={() => openAssistant(true)}
                className="inline-flex items-center justify-center gap-2 bg-white text-primary-800 px-6 py-3.5 rounded-xl font-bold hover:bg-primary-50 transition shadow-lg focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Подключить ТС ПИоТ
                <ArrowRight className="w-5 h-5" aria-hidden />
              </button>
              <Link
                href="/ts-piot"
                className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
              >
                Подробнее о модуле
              </Link>
            </div>
          </motion.div>

          <div className="grid gap-4">
            {points.map((point, index) => (
              <motion.div
                key={point.title}
                initial={{ opacity: 0, x: 24 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true }}
                transition={{ delay: index * 0.1 }}
                className="bg-white/10 backdrop-blur-sm border border-white/15 rounded-2xl p-5 md:p-6"
              >
                <div className="flex items-start gap-4">
                  <div className="w-12 h-12 rounded-xl bg-primary-500/80 flex items-center justify-center shrink-0">
                    <point.icon className="w-6 h-6 text-white" aria-hidden />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-white mb-1">{point.title}</h3>
                    <p className="text-primary-100/90 leading-relaxed text-sm md:text-base">
                      {point.text}
                    </p>
                  </div>
                </div>
              </motion.div>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}
