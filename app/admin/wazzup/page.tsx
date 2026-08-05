'use client'

import { useCallback, useEffect, useMemo, useState, Suspense } from 'react'
import { useSearchParams } from 'next/navigation'
import AdminSidebar from '@/components/admin/AdminSidebar'
import { MessageSquare } from 'lucide-react'

type ChatSummary = {
  key: string
  chatType: string
  chatId: string
  contactName?: string
  phone?: string
  leadId?: number | string
  updatedAt: string
  lastText?: string
  unanswered?: boolean
  messagesCount: number
}

type ChatDetail = ChatSummary & {
  channelId: string
  messages: Array<{
    messageId: string
    direction: 'inbound' | 'outbound'
    text: string
    at: string
  }>
}

type Mode = 'bridge' | 'wazzup'

function WazzupAdminInner() {
  const searchParams = useSearchParams()
  const initialKey = searchParams.get('chat') || ''
  const initialMode = searchParams.get('mode') === 'wazzup' ? 'wazzup' : 'bridge'

  const [mode, setMode] = useState<Mode>(initialMode)
  const [chats, setChats] = useState<ChatSummary[]>([])
  const [activeKey, setActiveKey] = useState(initialKey)
  const [detail, setDetail] = useState<ChatDetail | null>(null)
  const [text, setText] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [sending, setSending] = useState(false)

  const [iframeUrl, setIframeUrl] = useState('')
  const [iframeLoading, setIframeLoading] = useState(false)

  const loadList = useCallback(async () => {
    setLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/wazzup/chats')
      if (!res.ok) throw new Error('Не удалось загрузить чаты')
      const data = await res.json()
      setChats(data.chats || [])
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка')
    } finally {
      setLoading(false)
    }
  }, [])

  const loadDetail = useCallback(async (key: string) => {
    if (!key) {
      setDetail(null)
      return
    }
    const res = await fetch(`/api/admin/wazzup/chats?key=${encodeURIComponent(key)}`)
    if (!res.ok) {
      setError('Чат не найден')
      setDetail(null)
      return
    }
    const data = await res.json()
    setDetail(data.chat)
  }, [])

  const loadIframe = useCallback(async (opts?: {
    chatType?: string
    chatId?: string
    channelId?: string
    name?: string
  }) => {
    setIframeLoading(true)
    setError('')
    try {
      const res = await fetch('/api/admin/wazzup/iframe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(opts || {}),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Не удалось открыть окно Wazzup')
      setIframeUrl(data.url)
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка iframe')
      setIframeUrl('')
    } finally {
      setIframeLoading(false)
    }
  }, [])

  useEffect(() => {
    if (mode === 'bridge') loadList()
  }, [mode, loadList])

  useEffect(() => {
    if (mode === 'bridge' && activeKey) loadDetail(activeKey)
  }, [mode, activeKey, loadDetail])

  useEffect(() => {
    if (mode === 'wazzup' && !iframeUrl && !iframeLoading) {
      void loadIframe()
    }
  }, [mode, iframeUrl, iframeLoading, loadIframe])

  const unanswered = useMemo(
    () => chats.filter((c) => c.unanswered).length,
    [chats]
  )

  async function sendReply() {
    if (!activeKey || !text.trim()) return
    setSending(true)
    setError('')
    try {
      const res = await fetch('/api/admin/wazzup/reply', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: activeKey, text: text.trim() }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error || 'Ошибка отправки')
      setText('')
      await loadDetail(activeKey)
      await loadList()
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : 'Ошибка отправки')
    } finally {
      setSending(false)
    }
  }

  async function openChatInWazzup() {
    if (!detail) return
    setMode('wazzup')
    await loadIframe({
      chatType: detail.chatType,
      chatId: detail.chatId,
      channelId: detail.channelId,
      name: detail.contactName || detail.phone,
    })
  }

  return (
    <div className="flex min-h-screen bg-gray-50">
      <AdminSidebar />
      <div className="flex-1 p-6 md:p-8">
        <div className="mb-6 flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <MessageSquare className="w-7 h-7" />
              Мессенджеры
            </h1>
            <p className="text-gray-600 mt-1 text-sm">
              Мост → СБИС или полное окно чатов Wazzup (удобно для MAX и медиа).
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <div className="inline-flex rounded-lg border border-gray-300 bg-white p-0.5 text-sm">
              <button
                type="button"
                onClick={() => setMode('bridge')}
                className={`px-3 py-1.5 rounded-md ${
                  mode === 'bridge' ? 'bg-primary-600 text-white' : 'text-gray-700'
                }`}
              >
                Мост СБИС
              </button>
              <button
                type="button"
                onClick={() => setMode('wazzup')}
                className={`px-3 py-1.5 rounded-md ${
                  mode === 'wazzup' ? 'bg-primary-600 text-white' : 'text-gray-700'
                }`}
              >
                Окно Wazzup
              </button>
            </div>
            {mode === 'bridge' ? (
              <button
                type="button"
                onClick={loadList}
                className="px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
              >
                Обновить
              </button>
            ) : (
              <button
                type="button"
                onClick={() => loadIframe()}
                className="px-3 py-2 text-sm rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
              >
                Перезагрузить окно
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-4 p-3 rounded-lg bg-red-50 text-red-700 text-sm">{error}</div>
        )}

        {mode === 'wazzup' ? (
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden min-h-[75vh]">
            {iframeLoading && (
              <div className="p-8 text-sm text-gray-500">Открываем чаты Wazzup…</div>
            )}
            {!iframeLoading && iframeUrl && (
              <iframe
                title="Wazzup chats"
                src={iframeUrl}
                className="w-full min-h-[75vh] border-0"
                allow="microphone *; clipboard-write *"
              />
            )}
            {!iframeLoading && !iframeUrl && (
              <div className="p-8 text-sm text-gray-500">Нет ссылки на окно чатов.</div>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[70vh]">
            <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
              <div className="px-4 py-3 border-b text-sm font-medium text-gray-700">
                Чаты {loading ? '…' : `(${chats.length})`} · без ответа: {unanswered}
              </div>
              <div className="max-h-[70vh] overflow-y-auto divide-y">
                {chats.length === 0 && (
                  <p className="p-4 text-sm text-gray-500">
                    Пока пусто. После вебхука Wazzup сюда попадут диалоги.
                  </p>
                )}
                {chats.map((c) => (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => setActiveKey(c.key)}
                    className={`w-full text-left px-4 py-3 hover:bg-gray-50 ${
                      activeKey === c.key ? 'bg-primary-50' : ''
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-medium text-gray-900 truncate">
                        {c.contactName || c.phone || c.chatId}
                      </span>
                      {c.unanswered && (
                        <span className="text-[10px] uppercase tracking-wide bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded">
                          ждёт
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-gray-500 mt-0.5">
                      {c.chatType} · {c.phone || c.chatId}
                    </div>
                    <div className="text-xs text-gray-600 mt-1 truncate">{c.lastText}</div>
                  </button>
                ))}
              </div>
            </div>

            <div className="lg:col-span-2 bg-white rounded-xl border border-gray-200 flex flex-col min-h-[70vh]">
              {!detail ? (
                <div className="flex-1 flex items-center justify-center text-gray-500 text-sm p-6">
                  Выберите чат слева
                </div>
              ) : (
                <>
                  <div className="px-4 py-3 border-b flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <div className="font-semibold text-gray-900">
                        {detail.contactName || detail.phone || detail.chatId}
                      </div>
                      <div className="text-xs text-gray-500 mt-0.5">
                        {detail.chatType} · lead {detail.leadId || '—'} ·{' '}
                        {detail.phone || detail.chatId}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={openChatInWazzup}
                      className="px-3 py-1.5 text-xs rounded-lg border border-gray-300 bg-white hover:bg-gray-50"
                    >
                      Открыть в Wazzup
                    </button>
                  </div>
                  <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[55vh]">
                    {detail.messages.map((m) => (
                      <div
                        key={m.messageId}
                        className={`max-w-[85%] rounded-lg px-3 py-2 text-sm whitespace-pre-wrap ${
                          m.direction === 'outbound'
                            ? 'ml-auto bg-primary-600 text-white'
                            : 'bg-gray-100 text-gray-900'
                        }`}
                      >
                        {m.text}
                        <div
                          className={`text-[10px] mt-1 ${
                            m.direction === 'outbound'
                              ? 'text-primary-100'
                              : 'text-gray-500'
                          }`}
                        >
                          {m.at}
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="p-4 border-t flex gap-2">
                    <textarea
                      value={text}
                      onChange={(e) => setText(e.target.value)}
                      rows={2}
                      placeholder="Ответ клиенту…"
                      className="flex-1 border border-gray-300 rounded-lg px-3 py-2 text-sm"
                    />
                    <button
                      type="button"
                      disabled={sending || !text.trim()}
                      onClick={sendReply}
                      className="px-4 py-2 rounded-lg bg-primary-600 text-white text-sm font-medium disabled:opacity-50"
                    >
                      {sending ? '…' : 'Отправить'}
                    </button>
                  </div>
                </>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

export default function WazzupAdminPage() {
  return (
    <Suspense fallback={<div className="p-8">Загрузка…</div>}>
      <WazzupAdminInner />
    </Suspense>
  )
}
