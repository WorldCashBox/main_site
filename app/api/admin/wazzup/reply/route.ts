import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminAuthenticated } from '@/lib/office-auth'
import { randomUUID } from 'crypto'
import { getBridgeChat, upsertBridgeMessage } from '@/lib/wazzup-bridge-store'
import { wazzupSendMessage } from '@/lib/wazzup-client'
import { addSabyCrmEvent } from '@/lib/saby-crm-bridge'

async function requireAdmin() {
  return await isAdminAuthenticated()
}

export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const body = await request.json()
  const key = String(body.key || '')
  const text = String(body.text || '').trim()
  if (!key || !text) {
    return NextResponse.json(
      { error: 'key и text обязательны' },
      { status: 400 }
    )
  }

  const chat = await getBridgeChat(key)
  if (!chat) {
    return NextResponse.json({ error: 'чат не найден' }, { status: 404 })
  }

  const crmMessageId = randomUUID()
  const result = await wazzupSendMessage({
    channelId: chat.channelId,
    chatType: chat.chatType,
    chatId: chat.chatId,
    text,
    crmMessageId,
  })

  const messageId =
    (result as any)?.messageId ||
    (result as any)?.id ||
    crmMessageId

  await upsertBridgeMessage({
    channelId: chat.channelId,
    chatType: chat.chatType,
    chatId: chat.chatId,
    contactName: chat.contactName,
    phone: chat.phone,
    leadId: chat.leadId,
    message: {
      messageId: String(messageId),
      direction: 'outbound',
      text,
      at: new Date().toISOString(),
    },
  })

  if (chat.leadId && process.env.WAZZUP_BRIDGE_SABY !== 'false') {
    try {
      await addSabyCrmEvent({
        leadId: chat.leadId,
        comment: `[Wazzup] → менеджер\n${text}`,
      })
    } catch (err) {
      console.error('Saby event on reply failed:', err)
    }
  }

  return NextResponse.json({ success: true, messageId, result })
}
