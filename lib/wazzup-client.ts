/**
 * Клиент Wazzup API v3 (серверный).
 */
const API_BASE = 'https://api.wazzup24.com/v3'

function apiKey(): string {
  const key = (process.env.WAZZUP_API_KEY || '').trim()
  if (!key) throw new Error('WAZZUP_API_KEY не задан')
  return key
}

async function wazzupFetch(
  path: string,
  init?: RequestInit
): Promise<{ ok: boolean; status: number; json: unknown; text: string }> {
  const res = await fetch(`${API_BASE}/${path.replace(/^\//, '')}`, {
    ...init,
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      Accept: 'application/json',
      'Content-Type': 'application/json',
      ...(init?.headers || {}),
    },
  })
  const text = await res.text()
  let json: unknown = null
  if (text.trim()) {
    try {
      json = JSON.parse(text)
    } catch {
      json = { raw: text }
    }
  }
  return { ok: res.ok, status: res.status, json, text }
}

export async function wazzupSendMessage(body: {
  channelId: string
  chatType: string
  chatId: string
  text: string
  crmMessageId?: string
}): Promise<unknown> {
  const { ok, status, text, json } = await wazzupFetch('message', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  if (!ok) {
    throw new Error(`Wazzup HTTP ${status}: ${text.slice(0, 500)}`)
  }
  return json
}

/** CRM-пользователь для iframe (идемпотентно: create/update по id). */
export async function wazzupEnsureUser(user: {
  id: string
  name: string
  phone?: string
}): Promise<void> {
  const body = [
    {
      id: user.id,
      name: user.name,
      ...(user.phone ? { phone: user.phone } : {}),
    },
  ]
  const { ok, status, text } = await wazzupFetch('users', {
    method: 'POST',
    body: JSON.stringify(body),
  })
  if (!ok) {
    throw new Error(`Wazzup users HTTP ${status}: ${text.slice(0, 500)}`)
  }
}

/**
 * Ссылка на окно чатов Wazzup (iFrame).
 * scope=global — все чаты пользователя; card — чат из карточки.
 */
export async function wazzupCreateIframe(params: {
  userId: string
  userName: string
  scope?: 'global' | 'card'
  filter?: Array<{ chatType: string; chatId: string; name?: string }>
  activeChat?: { channelId?: string; chatType: string; chatId: string }
}): Promise<string> {
  await wazzupEnsureUser({ id: params.userId, name: params.userName })

  const scope = params.scope || 'global'
  const payload: Record<string, unknown> = {
    user: { id: params.userId, name: params.userName },
    scope,
    options: { clientType: 'worldcashbox' },
  }
  if (scope === 'card' && params.filter?.length) {
    payload.filter = params.filter
  }
  if (params.activeChat) {
    payload.activeChat = params.activeChat
  }

  const { ok, status, text, json } = await wazzupFetch('iframe', {
    method: 'POST',
    body: JSON.stringify(payload),
  })
  if (!ok) {
    throw new Error(`Wazzup iframe HTTP ${status}: ${text.slice(0, 500)}`)
  }
  const url =
    json && typeof json === 'object' && 'url' in json
      ? String((json as { url: string }).url || '')
      : ''
  if (!url) {
    throw new Error('Wazzup iframe: в ответе нет url')
  }
  return url
}

export function normalizeWazzupPhone(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('8') && digits.length === 11) {
    digits = '7' + digits.slice(1)
  }
  return digits
}
