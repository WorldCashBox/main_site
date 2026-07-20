'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import { EQUIPMENT_SUBCATEGORIES } from '@/lib/equipment-subcategories'

type EquipmentSubcategoryGridProps = {
  title?: string
  className?: string
}

export default function EquipmentSubcategoryGrid({
  title = 'Категории оборудования:',
  className = '',
}: EquipmentSubcategoryGridProps) {
  return (
    <div className={`bg-white rounded-2xl shadow-xl p-6 ${className}`}>
      <h2 className="text-xl font-bold text-gray-900 mb-4">{title}</h2>
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
        {EQUIPMENT_SUBCATEGORIES.map((subcat) => (
          <Link key={subcat.href} href={subcat.href}>
            <motion.div
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.98 }}
              className="bg-primary-50 border-2 border-primary-200 rounded-xl p-4 text-center font-semibold text-primary-700 hover:bg-primary-100 transition cursor-pointer h-full flex items-center justify-center"
            >
              {subcat.name}
            </motion.div>
          </Link>
        ))}
      </div>
    </div>
  )
}
