import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { listBridgeChats, getBridgeChat } from '@/lib/wazzup-bridge-store'

async function requireAdmin() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')
  return Boolean(token)
}

export async function GET(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  const key = request.nextUrl.searchParams.get('key')
  if (key) {
    const chat = await getBridgeChat(key)
    if (!chat) {
      return NextResponse.json({ error: 'not found' }, { status: 404 })
    }
    return NextResponse.json({ chat })
  }

  const chats = await listBridgeChats()
  return NextResponse.json({
    chats: chats.map((c) => ({
      key: c.key,
      chatType: c.chatType,
      chatId: c.chatId,
      contactName: c.contactName,
      phone: c.phone,
      leadId: c.leadId,
      updatedAt: c.updatedAt,
      lastText: c.lastText,
      unanswered: c.unanswered,
      messagesCount: c.messages.length,
    })),
  })
}
