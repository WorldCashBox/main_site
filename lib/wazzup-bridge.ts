/**
 * Обработка входящих вебхуков Wazzup → Saby CRM + локальный стор.
 */
import {
  addSabyCrmEvent,
  ensureSabyLeadForChat,
} from '@/lib/saby-crm-bridge'
import {
  upsertBridgeMessage,
  setBridgeLeadId,
  type BridgeMessage,
} from '@/lib/wazzup-bridge-store'
import { normalizeWazzupPhone } from '@/lib/wazzup-client'

type WazzupIncomingMessage = {
  messageId?: string
  channelId?: string
  chatType?: string
  chatId?: string
  text?: string
  contentUri?: string
  status?: string
  dateTime?: string
  isEcho?: boolean
  contact?: {
    name?: string
    phone?: string
    username?: string
  }
  authorName?: string
}

function channelLabel(chatType: string): string {
  const map: Record<string, string> = {
    whatsapp: 'WhatsApp',
    wapi: 'WABA',
    telegram: 'Telegram',
    tgapi: 'Telegram',
    max: 'MAX',
    maxgroup: 'MAX',
    instagram: 'Instagram',
    vk: 'VK',
    avito: 'Avito',
  }
  return map[chatType] || chatType
}

function chatKind(chatType: string): 'личный' | 'группа' {
  return chatType === 'maxgroup' ? 'группа' : 'личный'
}

/** Российский мобильный/городской в цифрах: 7XXXXXXXXXX. */
function looksLikeRuPhone(digits: string): boolean {
  return /^7\d{10}$/.test(digits)
}

/**
 * Телефон для CRM. MAX chatId часто не телефон (короткий numeric id) —
 * его не подставляем как номер, иначе в сделке «странный ID».
 */
function resolvePhone(msg: WazzupIncomingMessage): string {
  const fromContact = msg.contact?.phone
  if (fromContact) {
    const n = normalizeWazzupPhone(fromContact)
    if (n) return n
  }
  // chatId как телефон — только у каналов, где id = номер. Не для Telegram/tgapi.
  if (
    msg.chatType === 'whatsapp' ||
    msg.chatType === 'wapi' ||
    msg.chatType === 'viber'
  ) {
    return normalizeWazzupPhone(msg.chatId || '')
  }
  if (msg.chatType === 'max' || msg.chatType === 'maxgroup') {
    const asPhone = normalizeWazzupPhone(msg.chatId || '')
    return looksLikeRuPhone(asPhone) ? asPhone : ''
  }
  return ''
}

/**
 * Примечание в сделку, когда нет нормального телефона (MAX / Telegram).
 * WhatsApp chatId = телефон — note не нужен.
 */
function chatIdNote(msg: WazzupIncomingMessage): string {
  if (!msg.chatId) return ''
  if (msg.chatType === 'max' || msg.chatType === 'maxgroup') {
    const asPhone = normalizeWazzupPhone(msg.chatId)
    if (looksLikeRuPhone(asPhone) && msg.contact?.phone) return ''
    const kind = chatKind(msg.chatType)
    return kind === 'группа'
      ? `Служебный ID группы MAX: ${msg.chatId}`
      : `Служебный ID чата MAX: ${msg.chatId}`
  }
  if (msg.chatType === 'telegram' || msg.chatType === 'tgapi') {
    const uname = msg.contact?.username?.replace(/^@/, '')
    const lines = [`Служебный ID чата Telegram: ${msg.chatId}`]
    if (uname) lines.push(`Ник: @${uname}`)
    return lines.join('\n')
  }
  return ''
}

/**
 * Каналы, для которых мост создаёт сделку на первое входящее.
 * По умолчанию: личный MAX + WhatsApp + Telegram. Группы MAX (maxgroup) — нет.
 * Ответы (echo) сделок не плодят.
 */
function shouldCreateSabyLead(chatType: string): boolean {
  const raw = (
    process.env.WAZZUP_BRIDGE_SABY_CHANNELS ||
    'max,whatsapp,wapi,telegram,tgapi'
  ).toLowerCase()
  const allowed = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (allowed.includes('*') || allowed.includes('all')) return true
  return allowed.includes(chatType.toLowerCase())
}

function messageText(msg: WazzupIncomingMessage): string {
  if (msg.text?.trim()) return msg.text.trim()
  if (msg.contentUri) return 'Фото или файл (без текста)'
  return '(без текста)'
}

function resolveContactName(
  msg: WazzupIncomingMessage,
  phone: string
): string {
  const fromContact =
    msg.contact?.name || msg.contact?.username || msg.authorName
  if (fromContact?.trim()) return fromContact.trim()
  if (phone) return `Клиент ${phone}`
  if (msg.chatType === 'maxgroup') return 'Группа в MAX'
  return `Клиент ${channelLabel(msg.chatType || '')}`
}

function replyAdminUrl(chatKey: string): string {
  const base = (
    process.env.WAZZUP_BRIDGE_PUBLIC_URL ||
    process.env.NEXT_PUBLIC_SITE_URL ||
    'https://worldcashbox.ru'
  ).replace(/\/$/, '')
  return `${base}/admin/wazzup?chat=${encodeURIComponent(chatKey)}`
}

export async function processWazzupWebhookPayload(
  payload: Record<string, unknown>
): Promise<{ ok: true; processed: number } | { ok: true; test: true }> {
  if (payload.test === true) {
    return { ok: true, test: true }
  }

  const messages = (payload.messages || []) as WazzupIncomingMessage[]
  let processed = 0

  for (const msg of messages) {
    if (!msg.channelId || !msg.chatType || !msg.chatId || !msg.messageId) continue

    // Чистые status-update без тела — пропускаем
    if (!msg.text && !msg.contentUri) continue

    const dir: BridgeMessage['direction'] = msg.isEcho ? 'outbound' : 'inbound'
    const text = messageText(msg)
    const phone = resolvePhone(msg)
    const contactName = resolveContactName(msg, phone)

    const bridgeMsg: BridgeMessage = {
      messageId: msg.messageId,
      direction: dir,
      text,
      at: msg.dateTime || new Date().toISOString(),
      status: msg.status,
      authorName: msg.authorName,
    }

    const chat = await upsertBridgeMessage({
      channelId: msg.channelId,
      chatType: msg.chatType,
      chatId: msg.chatId,
      contactName,
      phone: phone || undefined,
      message: bridgeMsg,
    })

    const enableSaby = process.env.WAZZUP_BRIDGE_SABY !== 'false'
    const idNote = chatIdNote(msg)
    const channelOk = shouldCreateSabyLead(msg.chatType)
    // Сделка только на первое входящее по каналам из WAZZUP_BRIDGE_SABY_CHANNELS.
    // Повторные сообщения того же чата → события в ту же сделку (leadId в сторе).
    // maxgroup по умолчанию выключен.
    const createLead =
      enableSaby &&
      channelOk &&
      dir === 'inbound' &&
      !chat.leadId &&
      (Boolean(phone) || Boolean(idNote))

    if (enableSaby && channelOk && (createLead || chat.leadId)) {
      try {
        let leadId = chat.leadId
        if (!leadId && createLead) {
          // idNote только через externalId — иначе ID дублируется в тексте сделки
          leadId = await ensureSabyLeadForChat({
            name: contactName,
            phone: phone || undefined,
            externalId: idNote || undefined,
            chatId: msg.chatId,
            channelLabel: channelLabel(msg.chatType),
            chatKind: chatKind(msg.chatType),
            firstMessage: text,
            replyUrl: replyAdminUrl(chat.key),
          })
          await setBridgeLeadId(chat.key, leadId)
        }

        if (leadId) {
          const arrow = dir === 'inbound' ? 'Клиент' : 'Менеджер'
          const channel = channelLabel(msg.chatType)
          const kind = chatKind(msg.chatType)
          const comment = [
            `${channel} (${kind}) · ${arrow}`,
            text,
            '',
            `Ответить: ${replyAdminUrl(chat.key)}`,
          ].join('\n')
          await addSabyCrmEvent({
            leadId,
            comment,
            dateTime: msg.dateTime ? new Date(msg.dateTime) : new Date(),
          })
        }
      } catch (err) {
        console.error('Wazzup→Saby bridge error:', err)
      }
    }

    processed += 1
  }

  return { ok: true, processed }
}
