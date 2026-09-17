'use client'

import { useEffect, useState } from 'react'

export default function PreviewGate({ previewId }: { previewId: string }) {
  const [error, setError] = useState(false)

  useEffect(() => {
    const token = window.location.hash.slice(1)
    window.history.replaceState(null, '', window.location.pathname)
    if (!token) { setError(true); return }
    const controller = new AbortController()
    fetch('/api/cms-preview/session', {
      method: 'POST', credentials: 'same-origin', signal: controller.signal,
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ preview_id: previewId, token }),
      cache: 'no-store', referrerPolicy: 'no-referrer',
    }).then((response) => {
      if (!response.ok) throw new Error('Preview token rejected')
      window.location.reload()
    }).catch(() => { if (!controller.signal.aborted) setError(true) })
    return () => controller.abort()
  }, [previewId])

  return (
    <div className="mx-auto max-w-xl px-4 py-16 text-center" role="status" aria-live="polite">
      <h1 className="text-2xl font-bold text-gray-900">Предпросмотр</h1>
      <p className="mt-4 text-base text-gray-700">
        {error
          ? 'Ссылка недействительна или срок её действия истёк. Откройте предпросмотр заново из редактора Sites.'
          : 'Открываем сохранённую версию страницы…'}
      </p>
    </div>
  )
}
