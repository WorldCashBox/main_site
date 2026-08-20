'use client'

import { X } from 'lucide-react'
import type { SbisImportStatus } from '@/lib/sbis-import-types'

type SbisImportProgressModalProps = {
  status: SbisImportStatus
  onClose: () => void
}

export default function SbisImportProgressModal({
  status,
  onClose,
}: SbisImportProgressModalProps) {
  const isRunning = status.status === 'running'
  const isDone = status.status === 'done'
  const isError = status.status === 'error'
  const canClose = !isRunning

  const stats = status.stats || {}
  const categories = (stats.categories || {}) as Record<string, number>

  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center bg-black/40 p-4">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="sbis-import-title"
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl"
      >
        <div className="flex items-start justify-between gap-4 border-b border-gray-100 px-6 py-4">
          <div>
            <h2 id="sbis-import-title" className="text-xl font-bold text-gray-900">
              Импорт из СБИС
            </h2>
            <p className="mt-1 text-sm text-gray-500">
              {isRunning
                ? 'Идёт на сервере — закрытие вкладки его не остановит'
                : isDone
                  ? 'Импорт завершён'
                  : 'Импорт завершился с ошибкой'}
            </p>
          </div>
          {canClose && (
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg p-2 text-gray-400 hover:bg-gray-100 hover:text-gray-700"
              aria-label="Закрыть"
            >
              <X className="h-5 w-5" />
            </button>
          )}
        </div>

        <div className="space-y-4 px-6 py-5">
          {isRunning && (
            <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
              Не обновляйте страницу без нужды — так вы не потеряете прогресс на экране.
              Сам импорт при закрытии вкладки продолжит работу на сервере.
            </div>
          )}

          <div>
            <div className="mb-2 flex items-center justify-between text-sm">
              <span className="font-medium text-gray-800">{status.message}</span>
              <span className="tabular-nums text-gray-500">{status.percent}%</span>
            </div>
            <div className="h-3 overflow-hidden rounded-full bg-gray-100">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  isError
                    ? 'bg-red-500'
                    : isDone
                      ? 'bg-green-500'
                      : 'bg-purple-600'
                }`}
                style={{ width: `${Math.max(status.percent, isRunning ? 4 : 0)}%` }}
              />
            </div>
            <p className="mt-2 text-xs uppercase tracking-wide text-gray-400">
              этап: {status.phase}
            </p>
          </div>

          {isDone && (
            <div className="rounded-xl bg-gray-50 px-4 py-3 text-sm text-gray-700 space-y-1">
              <p>Создано: <strong>{Number(stats.created) || 0}</strong></p>
              <p>Обновлено: <strong>{Number(stats.updated) || 0}</strong></p>
              <p>Всего из СБИС: <strong>{Number(stats.unique) || Number(stats.total) || 0}</strong></p>
              {Object.keys(categories).length > 0 && (
                <div className="pt-2 border-t border-gray-200 mt-2">
                  <p className="font-medium mb-1">Категории:</p>
                  {Object.entries(categories).map(([cat, count]) => (
                    <p key={cat} className="text-gray-600">
                      {cat}: {count}
                    </p>
                  ))}
                </div>
              )}
            </div>
          )}

          {isError && status.error && (
            <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">
              {status.error}
            </div>
          )}
        </div>

        <div className="flex justify-end gap-3 border-t border-gray-100 px-6 py-4">
          <button
            type="button"
            onClick={onClose}
            disabled={!canClose}
            className="rounded-lg bg-primary-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-primary-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isRunning ? 'Идёт импорт…' : 'Закрыть'}
          </button>
        </div>
      </div>
    </div>
  )
}
