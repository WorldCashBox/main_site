/**
 * Дополнения к Saby CRM для моста мессенджеров: событие на сделке.
 * Базовая авторизация/создание лида — в lib/saby.ts
 */
import { createSabyLead } from '@/lib/saby'

async function authenticate(): Promise<string> {
  const SABY_LOGIN = process.env.SABY_LOGIN
  const SABY_PASSWORD = process.env.SABY_PASSWORD
  if (!SABY_LOGIN || !SABY_PASSWORD) {
    throw new Error('SABY_LOGIN / SABY_PASSWORD не заданы')
  }

  const authPayload = {
    jsonrpc: '2.0',
    method: 'СБИС.Аутентифицировать',
    params: {
      Параметр: {
        Логин: SABY_LOGIN,
        Пароль: SABY_PASSWORD,
      },
    },
    protocol: 2,
    id: 0,
  }

  const authResponse = await fetch('https://online.sbis.ru/auth/service/', {
    method: 'POST',
    headers: {
      Host: 'online.sbis.ru',
      'Content-Type': 'application/json-rpc; charset=utf-8',
      Accept: 'application/json-rpc',
    },
    body: JSON.stringify(authPayload),
  })

  const authData = await authResponse.json()
  if (!authResponse.ok || authData.error) {
    throw new Error(
      `Saby auth failed: ${authData?.error?.message || authResponse.statusText}`
    )
  }
  const token =
    authData.result?.sessionId || authData.result?.token || authData.result
  if (!token) throw new Error('Saby: нет sessionId')
  return typeof token === 'string' ? token : JSON.stringify(token)
}

function sessionHeader(token: string): string {
  if (token.startsWith('{')) {
    const obj = JSON.parse(token)
    return obj.sessionId || obj.token || token
  }
  return token
}

function formatSabyDateTime(d = new Date()): string {
  const pad = (n: number) => String(n).padStart(2, '0')
  return `${d.getFullYear()}.${pad(d.getMonth() + 1)}.${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

/**
 * CRMEvent.AddEvent — комментарий/событие в ленте сделки.
 * ContactType: 1 = письмо (ближайший аналог переписки).
 */
export async function addSabyCrmEvent(params: {
  leadId: number | string
  comment: string
  dateTime?: Date
}): Promise<number> {
  const sessionId = sessionHeader(await authenticate())
  const leadIdNum =
    typeof params.leadId === 'string'
      ? parseInt(params.leadId, 10)
      : params.leadId

  const body = {
    jsonrpc: '2.0',
    method: 'CRMEvent.AddEvent',
    params: {
      EventType: 3,
      LeadID: leadIdNum,
      KindOfContact: 0,
      ContactType: 1,
      Comment: params.comment.slice(0, 4000),
      DateTime: formatSabyDateTime(params.dateTime || new Date()),
      ...(process.env.SABY_RESPONSIBLE_ID &&
      /^\d+$/.test(process.env.SABY_RESPONSIBLE_ID)
        ? { RespID: parseInt(process.env.SABY_RESPONSIBLE_ID, 10) }
        : {}),
    },
    protocol: 2,
    id: 0,
  }

  const response = await fetch('https://online.sbis.ru/service/', {
    method: 'POST',
    headers: {
      Host: 'online.sbis.ru',
      'Content-Type': 'application/json-rpc; charset=utf-8',
      Accept: 'application/json-rpc',
      'X-SBISSessionID': sessionId,
    },
    body: JSON.stringify(body),
  })

  const result = await response.json()
  if (!response.ok || result.error) {
    throw new Error(
      `CRMEvent.AddEvent: ${result?.error?.message || response.statusText}`
    )
  }
  return result.result as number
}

export async function ensureSabyLeadForChat(input: {
  name: string
  phone?: string
  /** Когда телефона нет (типичный MAX/TG) — пишем в примечание явно */
  externalId?: string
  /** Сырой chatId канала — для стабильного email без дубля текста ID */
  chatId?: string
  channelLabel: string
  /** Личный чат / группа — для понятного текста менеджеру */
  chatKind?: 'личный' | 'группа'
  firstMessage: string
  /** Абсолютная ссылка ответить в админке */
  replyUrl?: string
}): Promise<number | string> {
  const phone =
    input.phone?.trim() ||
    process.env.WAZZUP_BRIDGE_PLACEHOLDER_PHONE ||
    '79000000000'
  const chatDigits = String(input.chatId || '')
    .replace(/\D/g, '')
    .slice(0, 20)
  const channelSlug = input.channelLabel
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '')
    .slice(0, 12) || 'chat'
  const email =
    process.env.WAZZUP_BRIDGE_PLACEHOLDER_EMAIL ||
    `wazzup.${channelSlug}.${chatDigits || 'unknown'}@worldcashbox.ru`

  const kind = input.chatKind || 'личный'
  const who =
    input.name ||
    (input.phone
      ? `Клиент ${input.phone}`
      : kind === 'группа'
        ? `Группа ${input.channelLabel}`
        : `Клиент ${input.channelLabel}`)

  const lines: string[] = [
    `Канал: ${input.channelLabel} (${kind})`,
    `Кто: ${who}`,
  ]
  if (input.phone?.trim()) {
    lines.push(`Телефон: ${input.phone.trim()}`)
  } else {
    lines.push('Телефон: не указан')
  }
  if (input.externalId) {
    lines.push(input.externalId)
  }
  lines.push('', 'Первое сообщение:', input.firstMessage || '(без текста)')
  if (input.replyUrl) {
    lines.push('', `Ответить: ${input.replyUrl}`)
  }

  const result = await createSabyLead({
    name: who,
    phone,
    email,
    sourceLabel: 'Источник: мессенджер (Wazzup)',
    message: lines.join('\n'),
  })

  const leadId =
    result?.d?.['@Документ'] ||
    result?.d?.ИдентификаторДокумента ||
    result?.['@Документ'] ||
    result?.ИдентификаторДокумента

  if (!leadId) {
    throw new Error('Saby: сделка создана без ID')
  }
  return leadId
}
