'use client'

import { useCallback, useEffect, useState } from 'react'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { Category, CategorySubcategory } from '@/lib/categories-types'
import {
  Plus,
  Edit,
  Trash2,
  ChevronDown,
  ChevronRight,
  FolderTree,
  X,
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'

type ModalMode =
  | { type: 'category-create' }
  | { type: 'category-edit'; category: Category }
  | { type: 'sub-create'; category: Category }
  | { type: 'sub-edit'; category: Category; subcategory: CategorySubcategory }

function slugify(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9_]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 48)
}

export default function AdminCategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [expanded, setExpanded] = useState<Record<string, boolean>>({})
  const [modal, setModal] = useState<ModalMode | null>(null)
  const [formId, setFormId] = useState('')
  const [formName, setFormName] = useState('')
  const [formIcon, setFormIcon] = useState('📦')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  const loadCategories = useCallback(async () => {
    try {
      const response = await fetch('/api/admin/categories')
      const data = await response.json()
      setCategories(data.categories || [])
      setExpanded((prev) => {
        const next = { ...prev }
        for (const cat of data.categories || []) {
          if (next[cat.id] === undefined) next[cat.id] = cat.id === 'software'
        }
        return next
      })
    } catch (err) {
      console.error('Error loading categories:', err)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadCategories()
  }, [loadCategories])

  const openCreateCategory = () => {
    setFormId('')
    setFormName('')
    setFormIcon('📦')
    setError('')
    setModal({ type: 'category-create' })
  }

  const openEditCategory = (category: Category) => {
    setFormId(category.id)
    setFormName(category.name)
    setFormIcon(category.icon || '📦')
    setError('')
    setModal({ type: 'category-edit', category })
  }

  const openCreateSub = (category: Category) => {
    setFormId('')
    setFormName('')
    setFormIcon('')
    setError('')
    setModal({ type: 'sub-create', category })
  }

  const openEditSub = (category: Category, subcategory: CategorySubcategory) => {
    setFormId(subcategory.id)
    setFormName(subcategory.name)
    setFormIcon('')
    setError('')
    setModal({ type: 'sub-edit', category, subcategory })
  }

  const closeModal = () => {
    setModal(null)
    setError('')
  }

  const handleSave = async () => {
    if (!modal) return
    const name = formName.trim()
    let id = formId.trim().toLowerCase()
    if (!id && name) id = slugify(name)
    if (!name || !id) {
      setError('Укажите название и slug (латиница, цифры, _)')
      return
    }

    setSaving(true)
    setError('')

    try {
      let response: Response

      if (modal.type === 'category-create') {
        response = await fetch('/api/admin/categories', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, name, icon: formIcon.trim() || '📦' }),
        })
      } else if (modal.type === 'category-edit') {
        response = await fetch(`/api/admin/categories/${modal.category.id}`, {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ id, name, icon: formIcon.trim() || '📦' }),
        })
      } else if (modal.type === 'sub-create') {
        response = await fetch(
          `/api/admin/categories/${modal.category.id}/subcategories`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, name }),
          }
        )
      } else {
        response = await fetch(
          `/api/admin/categories/${modal.category.id}/subcategories/${modal.subcategory.id}`,
          {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ id, name }),
          }
        )
      }

      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        setError(data.error || 'Ошибка сохранения')
        return
      }

      closeModal()
      await loadCategories()
    } catch (err) {
      console.error(err)
      setError('Ошибка сети')
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteCategory = async (category: Category) => {
    if (
      !confirm(
        `Удалить категорию «${category.name}»? Удаление возможно только если нет товаров.`
      )
    ) {
      return
    }

    try {
      const response = await fetch(`/api/admin/categories/${category.id}`, {
        method: 'DELETE',
      })
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        alert(data.error || 'Не удалось удалить категорию')
        return
      }
      await loadCategories()
    } catch (err) {
      console.error(err)
      alert('Ошибка удаления')
    }
  }

  const handleDeleteSub = async (
    category: Category,
    subcategory: CategorySubcategory
  ) => {
    if (
      !confirm(
        `Удалить подкатегорию «${subcategory.name}»? Удаление возможно только если нет товаров.`
      )
    ) {
      return
    }

    try {
      const response = await fetch(
        `/api/admin/categories/${category.id}/subcategories/${subcategory.id}`,
        { method: 'DELETE' }
      )
      const data = await response.json().catch(() => ({}))
      if (!response.ok) {
        alert(data.error || 'Не удалось удалить подкатегорию')
        return
      }
      await loadCategories()
    } catch (err) {
      console.error(err)
      alert('Ошибка удаления')
    }
  }

  const modalTitle =
    modal?.type === 'category-create'
      ? 'Новая категория'
      : modal?.type === 'category-edit'
        ? 'Редактировать категорию'
        : modal?.type === 'sub-create'
          ? `Подкатегория: ${modal.category.name}`
          : modal?.type === 'sub-edit'
            ? `Подкатегория: ${modal.category.name}`
            : ''

  const showIconField =
    modal?.type === 'category-create' || modal?.type === 'category-edit'

  return (
    <div className="flex min-h-screen bg-gray-50">
      <AdminSidebar />
      <div className="flex-1 p-8">
        <div className="mb-8 flex justify-between items-center">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Категории</h1>
            <p className="text-gray-600 mt-2">
              Управление категориями и подкатегориями каталога
            </p>
          </div>
          <button
            onClick={openCreateCategory}
            className="bg-primary-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-primary-700 transition-colors flex items-center space-x-2"
          >
            <Plus className="w-5 h-5" />
            <span>Добавить категорию</span>
          </button>
        </div>

        {loading ? (
          <div className="flex justify-center py-20">
            <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-primary-600" />
          </div>
        ) : categories.length === 0 ? (
          <div className="bg-white rounded-xl border border-gray-200 p-12 text-center text-gray-500">
            <FolderTree className="w-12 h-12 mx-auto mb-4 text-gray-300" />
            Категорий пока нет
          </div>
        ) : (
          <div className="space-y-4">
            {categories.map((category) => {
              const isOpen = !!expanded[category.id]
              return (
                <div
                  key={category.id}
                  className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden"
                >
                  <div className="flex items-center gap-3 px-5 py-4">
                    <button
                      type="button"
                      onClick={() =>
                        setExpanded((prev) => ({
                          ...prev,
                          [category.id]: !prev[category.id],
                        }))
                      }
                      className="text-gray-500 hover:text-gray-800"
                      aria-label={isOpen ? 'Свернуть' : 'Развернуть'}
                    >
                      {isOpen ? (
                        <ChevronDown className="w-5 h-5" />
                      ) : (
                        <ChevronRight className="w-5 h-5" />
                      )}
                    </button>
                    <span className="text-2xl" aria-hidden>
                      {category.icon}
                    </span>
                    <div className="flex-1 min-w-0">
                      <div className="font-semibold text-gray-900">
                        {category.name}
                      </div>
                      <div className="text-sm text-gray-500">
                        slug: {category.id} · подкатегорий:{' '}
                        {category.subcategories.length}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => openCreateSub(category)}
                      className="px-3 py-2 text-sm rounded-lg border border-gray-200 hover:bg-gray-50 text-gray-700 flex items-center gap-1"
                    >
                      <Plus className="w-4 h-4" />
                      Подкатегория
                    </button>
                    <button
                      type="button"
                      onClick={() => openEditCategory(category)}
                      className="p-2 text-gray-500 hover:text-primary-600"
                      title="Редактировать"
                    >
                      <Edit className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDeleteCategory(category)}
                      className="p-2 text-gray-500 hover:text-red-600"
                      title="Удалить"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>

                  <AnimatePresence initial={false}>
                    {isOpen && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden border-t border-gray-100"
                      >
                        {category.subcategories.length === 0 ? (
                          <div className="px-5 py-4 text-sm text-gray-500">
                            Подкатегорий нет
                          </div>
                        ) : (
                          <ul className="divide-y divide-gray-100">
                            {category.subcategories.map((sub) => (
                              <li
                                key={sub.id}
                                className="flex items-center gap-3 px-5 py-3 pl-14"
                              >
                                <div className="flex-1 min-w-0">
                                  <div className="text-gray-900">{sub.name}</div>
                                  <div className="text-xs text-gray-500">
                                    slug: {sub.id}
                                  </div>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => openEditSub(category, sub)}
                                  className="p-2 text-gray-500 hover:text-primary-600"
                                >
                                  <Edit className="w-4 h-4" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => handleDeleteSub(category, sub)}
                                  className="p-2 text-gray-500 hover:text-red-600"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </li>
                            ))}
                          </ul>
                        )}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              )
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {modal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 p-4"
            onClick={closeModal}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-xl shadow-xl w-full max-w-md p-6"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-4">
                <h2 className="text-xl font-bold text-gray-900">{modalTitle}</h2>
                <button
                  type="button"
                  onClick={closeModal}
                  className="p-1 text-gray-400 hover:text-gray-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Название
                  </label>
                  <input
                    type="text"
                    value={formName}
                    onChange={(e) => {
                      const name = e.target.value
                      setFormName(name)
                      if (
                        modal.type === 'category-create' ||
                        modal.type === 'sub-create'
                      ) {
                        if (!formId || formId === slugify(formName)) {
                          setFormId(slugify(name))
                        }
                      }
                    }}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                    placeholder="Saby (СБИС)"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Slug (id)
                  </label>
                  <input
                    type="text"
                    value={formId}
                    onChange={(e) =>
                      setFormId(e.target.value.toLowerCase().replace(/\s+/g, '_'))
                    }
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500 font-mono text-sm"
                    placeholder="saby"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Только латиница, цифры и _. При смене slug товары обновятся
                    автоматически.
                  </p>
                </div>

                {showIconField && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Иконка
                    </label>
                    <input
                      type="text"
                      value={formIcon}
                      onChange={(e) => setFormIcon(e.target.value)}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary-500"
                      placeholder="💾"
                    />
                  </div>
                )}

                {error && (
                  <div className="text-sm text-red-600 bg-red-50 border border-red-100 rounded-lg px-3 py-2">
                    {error}
                  </div>
                )}

                <div className="flex justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={closeModal}
                    className="px-4 py-2 rounded-lg border border-gray-200 text-gray-700 hover:bg-gray-50"
                  >
                    Отмена
                  </button>
                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="px-4 py-2 rounded-lg bg-primary-600 text-white font-semibold hover:bg-primary-700 disabled:opacity-60"
                  >
                    {saving ? 'Сохранение…' : 'Сохранить'}
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}
