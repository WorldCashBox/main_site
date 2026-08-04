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
    instagram: 'Instagram',
    vk: 'VK',
    avito: 'Avito',
  }
  return map[chatType] || chatType
}

function resolvePhone(msg: WazzupIncomingMessage): string {
  const fromContact = msg.contact?.phone
  if (fromContact) return normalizeWazzupPhone(fromContact)
  // chatId как телефон — только у каналов, где id = номер. Не для Telegram/tgapi
  // (там numeric id выглядит как телефон и плодил лишние сделки).
  if (
    msg.chatType === 'whatsapp' ||
    msg.chatType === 'wapi' ||
    msg.chatType === 'viber' ||
    msg.chatType === 'max'
  ) {
    return normalizeWazzupPhone(msg.chatId || '')
  }
  return ''
}

/** Для каких chatType мост создаёт сделки в Saby. По умолчанию только MAX — WA/TG уже в Контакт-центре. */
function shouldCreateSabyLead(chatType: string): boolean {
  const raw = (process.env.WAZZUP_BRIDGE_SABY_CHANNELS || 'max').toLowerCase()
  const allowed = raw
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean)
  if (allowed.includes('*') || allowed.includes('all')) return true
  return allowed.includes(chatType.toLowerCase())
}

function messageText(msg: WazzupIncomingMessage): string {
  if (msg.text?.trim()) return msg.text.trim()
  if (msg.contentUri) return `[медиа] ${msg.contentUri}`
  return '(без текста)'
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
    const contactName =
      msg.contact?.name ||
      msg.contact?.username ||
      msg.authorName ||
      (phone ? `Клиент ${phone}` : `Чат ${msg.chatId}`)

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
    // Не создаём сделки на echo исходящих (ответ из Saby/админки) и не на WA/TG
    // по умолчанию — иначе каждый ответ плодит новую сделку рядом с Контакт-центром.
    const createLead =
      enableSaby &&
      phone &&
      dir === 'inbound' &&
      shouldCreateSabyLead(msg.chatType)

    if (enableSaby && (createLead || chat.leadId)) {
      try {
        let leadId = chat.leadId
        if (!leadId && createLead) {
          leadId = await ensureSabyLeadForChat({
            name: contactName,
            phone,
            channelLabel: channelLabel(msg.chatType),
            firstMessage: text,
          })
          await setBridgeLeadId(chat.key, leadId)
        }

        if (leadId) {
          const arrow = dir === 'inbound' ? '← клиент' : '→ менеджер'
          const comment = `[Wazzup ${channelLabel(msg.chatType)}] ${arrow}\n${text}\n\nОтветить: /admin/wazzup?chat=${encodeURIComponent(chat.key)}`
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
