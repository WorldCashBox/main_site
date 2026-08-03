/**
 * Клиент Wazzup API v3 (серверный).
 */
const API_BASE = 'https://api.wazzup24.com/v3'

function apiKey(): string {
  const key = (process.env.WAZZUP_API_KEY || '').trim()
  if (!key) throw new Error('WAZZUP_API_KEY не задан')
  return key
}

export async function wazzupSendMessage(body: {
  channelId: string
  chatType: string
  chatId: string
  text: string
  crmMessageId?: string
}): Promise<unknown> {
  const res = await fetch(`${API_BASE}/message`, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${apiKey()}`,
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify(body),
  })
  const text = await res.text()
  let json: unknown = null
  try {
    json = text ? JSON.parse(text) : null
  } catch {
    json = { raw: text }
  }
  if (!res.ok) {
    throw new Error(`Wazzup HTTP ${res.status}: ${text.slice(0, 500)}`)
  }
  return json
}

export function normalizeWazzupPhone(value: string): string {
  let digits = value.replace(/\D/g, '')
  if (digits.startsWith('8') && digits.length === 11) {
    digits = '7' + digits.slice(1)
  }
  return digits
}
