/**
 * Локальный стор моста Wazzup ↔ Saby CRM (маппинг чатов и лента для админки).
 * Файл на диске сервера — не в git.
 */
import { promises as fs } from 'fs'
import path from 'path'

export type BridgeMessage = {
  messageId: string
  direction: 'inbound' | 'outbound'
  text: string
  at: string
  status?: string
  authorName?: string
}

export type BridgeChat = {
  key: string
  channelId: string
  chatType: string
  chatId: string
  contactName?: string
  phone?: string
  leadId?: number | string
  sabyUrlHint?: string
  updatedAt: string
  createdAt: string
  lastText?: string
  unanswered?: boolean
  messages: BridgeMessage[]
}

type Store = {
  chats: Record<string, BridgeChat>
}

const STORE_PATH = path.join(process.cwd(), 'data', 'wazzup-bridge.json')
const MAX_MESSAGES = 100

function chatKey(channelId: string, chatType: string, chatId: string): string {
  return `${channelId}:${chatType}:${chatId}`
}

async function readStore(): Promise<Store> {
  try {
    const raw = await fs.readFile(STORE_PATH, 'utf-8')
    const parsed = JSON.parse(raw) as Store
    if (!parsed.chats) return { chats: {} }
    return parsed
  } catch {
    return { chats: {} }
  }
}

async function writeStore(store: Store): Promise<void> {
  await fs.mkdir(path.dirname(STORE_PATH), { recursive: true })
  await fs.writeFile(STORE_PATH, JSON.stringify(store, null, 2) + '\n', 'utf-8')
}

export async function listBridgeChats(): Promise<BridgeChat[]> {
  const store = await readStore()
  return Object.values(store.chats).sort((a, b) =>
    (b.updatedAt || '').localeCompare(a.updatedAt || '')
  )
}

export async function getBridgeChat(key: string): Promise<BridgeChat | null> {
  const store = await readStore()
  return store.chats[key] || null
}

export async function upsertBridgeMessage(input: {
  channelId: string
  chatType: string
  chatId: string
  contactName?: string
  phone?: string
  message: BridgeMessage
  leadId?: number | string
}): Promise<BridgeChat> {
  const store = await readStore()
  const key = chatKey(input.channelId, input.chatType, input.chatId)
  const now = new Date().toISOString()
  const existing = store.chats[key]
  const messages = existing?.messages ? [...existing.messages] : []
  if (!messages.some((m) => m.messageId === input.message.messageId)) {
    messages.push(input.message)
    while (messages.length > MAX_MESSAGES) messages.shift()
  }

  const chat: BridgeChat = {
    key,
    channelId: input.channelId,
    chatType: input.chatType,
    chatId: input.chatId,
    contactName: input.contactName || existing?.contactName,
    phone: input.phone || existing?.phone,
    leadId: input.leadId ?? existing?.leadId,
    updatedAt: now,
    createdAt: existing?.createdAt || now,
    lastText: input.message.text,
    unanswered:
      input.message.direction === 'inbound'
        ? true
        : input.message.direction === 'outbound'
          ? false
          : existing?.unanswered,
    messages,
  }
  store.chats[key] = chat
  await writeStore(store)
  return chat
}

export async function setBridgeLeadId(
  key: string,
  leadId: number | string
): Promise<void> {
  const store = await readStore()
  if (!store.chats[key]) return
  store.chats[key].leadId = leadId
  store.chats[key].updatedAt = new Date().toISOString()
  await writeStore(store)
}

export { chatKey }
