'use client'

import { useState } from 'react'
import { ArrowRight, Phone } from 'lucide-react'
import RequestForm from '@/components/RequestForm'
import { useAssistant } from '@/contexts/AssistantContext'
import { COMPANY } from '@/lib/site'

type RegionLandingCtaProps = {
  cityName: string
  intentName: string
  compact?: boolean
}

export default function RegionLandingCta({
  cityName,
  intentName,
  compact = false,
}: RegionLandingCtaProps) {
  const [showForm, setShowForm] = useState(false)
  const { openAssistant } = useAssistant()

  return (
    <>
      <div
        className={
          compact
            ? 'flex flex-col sm:flex-row gap-3'
            : 'flex flex-col sm:flex-row gap-3 justify-center'
        }
      >
        <button
          type="button"
          onClick={() => openAssistant(true)}
          className="inline-flex items-center justify-center gap-2 bg-white text-primary-800 px-6 py-3.5 rounded-xl font-bold hover:bg-primary-50 transition"
        >
          Получить подбор
          <ArrowRight className="w-5 h-5" aria-hidden />
        </button>
        <button
          type="button"
          onClick={() => setShowForm(true)}
          className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition"
        >
          Оставить заявку
        </button>
        <a
          href={`tel:${COMPANY.phoneTel}`}
          className="inline-flex items-center justify-center gap-2 border border-white/30 text-white px-6 py-3.5 rounded-xl font-semibold hover:bg-white/10 transition"
        >
          <Phone className="w-4 h-4" aria-hidden />
          {COMPANY.phone}
        </a>
      </div>
      {showForm && (
        <RequestForm
          onClose={() => setShowForm(false)}
          businessType={`${intentName} · ${cityName}`}
          assistantData={{ needs: [intentName, cityName] }}
        />
      )}
    </>
  )
}
