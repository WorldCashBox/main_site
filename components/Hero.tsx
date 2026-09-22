'use client'

import { motion } from 'framer-motion'
import { ArrowRight, CheckCircle, Sparkles, Zap } from 'lucide-react'
import { useAssistant } from '@/contexts/AssistantContext'
import { DEFAULT_HERO_COPY, type HeroCopy } from '@/lib/cms-hero'
import type { PublicHeroModel } from '@/lib/cms-public'

const LEGACY_MEDIA = {
  left: {
    src: '/images/hero/WhatsApp Image 2025-11-24 at 15.39.06 (1).jpeg',
    alt: 'Кассовое оборудование и POS-системы WorldCashbox',
  },
  right: {
    src: '/images/hero/WhatsApp Image 2025-11-24 at 15.39.08 (2).jpeg',
    alt: 'Автоматизация бизнеса — WorldCashbox Владивосток',
  },
} as const

type HeroProps = {
  copy?: HeroCopy | PublicHeroModel
}

function resolveMedia(copy: HeroCopy | PublicHeroModel) {
  if ('media' in copy && copy.media?.left?.src && copy.media?.right?.src) {
    return copy.media
  }
  return LEGACY_MEDIA
}

export default function Hero({ copy = DEFAULT_HERO_COPY }: HeroProps) {
  const { openAssistant } = useAssistant()
  const media = resolveMedia(copy)

  return (
    <section className="relative min-h-0 md:min-h-screen flex items-center justify-center overflow-hidden text-white">
      {/* Background: one image on mobile, two columns on desktop */}
      <div className="absolute inset-0 flex">
        <div className="flex-1 relative">
          <img
            src={media.left.src}
            alt={media.left.alt}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/40"></div>
        </div>
        <div className="hidden md:block flex-1 relative">
          <img
            src={media.right.src}
            alt={media.right.alt}
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-black/40"></div>
        </div>
      </div>

      <div className="absolute inset-0 bg-gradient-to-b from-black/50 via-black/30 to-black/50"></div>

      {/* Particles — desktop only */}
      <div className="absolute inset-0 overflow-hidden hidden md:block" aria-hidden="true">
        {[...Array(20)].map((_, i) => {
          const randomX = Math.random() * 100
          const randomY = Math.random() * 100
          return (
            <motion.div
              key={i}
              className="absolute w-2 h-2 bg-white/30 rounded-full"
              style={{
                left: `${randomX}%`,
                top: `${randomY}%`,
              }}
              animate={{
                y: [0, -30, 0],
                opacity: [0.3, 0.7, 0.3],
              }}
              transition={{
                duration: Math.random() * 3 + 2,
                repeat: Infinity,
                delay: Math.random() * 2,
              }}
            />
          )
        })}
      </div>

      <div className="container mx-auto px-4 py-12 md:py-32 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="max-w-5xl mx-auto text-center"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.8 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
            className="inline-flex items-center space-x-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-full px-4 py-1.5 md:px-6 md:py-2 mb-4 md:mb-8"
          >
            <Sparkles className="w-4 h-4 text-yellow-300" />
            <span className="text-xs md:text-sm font-semibold">{copy.eyebrow}</span>
          </motion.div>

          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.3 }}
            className="text-3xl md:text-6xl lg:text-7xl font-extrabold mb-3 md:mb-6 leading-tight text-balance"
          >
            <span className="bg-gradient-to-r from-white via-primary-200 to-primary-300 bg-clip-text text-transparent">
              {copy.title_line_1}
            </span>
            <br />
            <span className="bg-gradient-to-r from-primary-200 via-primary-300 to-white bg-clip-text text-transparent">
              {copy.title_line_2}
            </span>
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="text-base md:text-2xl lg:text-3xl text-white/80 mb-6 md:mb-12 max-w-3xl mx-auto leading-relaxed"
          >
            {copy.lead}
            <span className="hidden md:block mt-2 text-lg md:text-xl text-white/60">
              {copy.supporting_line}
            </span>
          </motion.p>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="flex flex-col sm:flex-row gap-3 md:gap-4 justify-center items-stretch sm:items-center mb-6 md:mb-16 w-full max-w-lg sm:max-w-none mx-auto"
          >
            <motion.button
              onClick={() => openAssistant(true)}
              whileHover={{ scale: 1.05, boxShadow: '0 0 30px rgba(255,255,255,0.3)' }}
              whileTap={{ scale: 0.95 }}
              className="group relative w-full sm:w-auto bg-white text-primary-700 px-6 sm:px-10 py-3.5 sm:py-5 rounded-2xl font-bold text-base sm:text-lg flex items-center justify-center space-x-3 shadow-2xl overflow-hidden"
            >
              <span className="absolute inset-0 bg-gradient-to-r from-primary-400 to-primary-500 opacity-0 group-hover:opacity-100 transition-opacity"></span>
              <span className="relative z-10 flex items-center space-x-2">
                <Zap className="w-5 h-5 shrink-0" />
                <span>{copy.primary_cta_label}</span>
                <ArrowRight className="w-5 h-5 shrink-0" />
              </span>
            </motion.button>
            <motion.a
              href="/catalog"
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              className="group w-full sm:w-auto text-center glass border-2 border-white/30 text-white px-6 sm:px-10 py-3.5 sm:py-5 rounded-2xl font-bold text-base sm:text-lg hover:bg-white/20 transition-all backdrop-blur-md"
            >
              {copy.secondary_cta_label}
            </motion.a>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="hidden md:grid grid-cols-1 md:grid-cols-3 gap-6 mt-20"
          >
            {copy.benefits.map((item, index) => (
              <motion.div
                key={item.key}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: 0.7 + index * 0.1 }}
                whileHover={{ scale: 1.05, y: -5 }}
                className="glass backdrop-blur-md border border-white/20 rounded-2xl p-6 hover:bg-white/10 transition-all"
              >
                <div className="flex items-center space-x-3">
                  <CheckCircle className="w-6 h-6 text-green-300 flex-shrink-0" />
                  <span className="text-left font-medium">{item.text}</span>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </motion.div>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ delay: 1 }}
        className="hidden md:block absolute bottom-10 left-1/2 transform -translate-x-1/2"
        aria-hidden="true"
      >
        <motion.div
          animate={{ y: [0, 10, 0] }}
          transition={{ duration: 2, repeat: Infinity }}
          className="w-6 h-10 border-2 border-white/30 rounded-full flex justify-center"
        >
          <motion.div
            animate={{ y: [0, 12, 0] }}
            transition={{ duration: 2, repeat: Infinity }}
            className="w-1 h-3 bg-white/50 rounded-full mt-2"
          />
        </motion.div>
      </motion.div>
    </section>
  )
}
