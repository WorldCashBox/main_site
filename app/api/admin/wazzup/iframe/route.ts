import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { wazzupCreateIframe } from '@/lib/wazzup-client'

async function requireAdmin() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')
  return Boolean(token)
}

/**
 * POST — получить URL окна чатов Wazzup (iFrame).
 * Body optional: { chatType, chatId, channelId, name, scope }
 */
export async function POST(request: NextRequest) {
  if (!(await requireAdmin())) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
  }

  try {
    const body = (await request.json().catch(() => ({}))) as {
      scope?: 'global' | 'card'
      chatType?: string
      chatId?: string
      channelId?: string
      name?: string
    }

    const userId = process.env.WAZZUP_IFRAME_USER_ID || 'wcb-dima'
    const userName = process.env.WAZZUP_IFRAME_USER_NAME || 'Дима'

    const hasCard =
      Boolean(body.chatType?.trim()) && Boolean(body.chatId?.trim())
    const scope = body.scope || (hasCard ? 'card' : 'global')

    const url = await wazzupCreateIframe({
      userId,
      userName,
      scope,
      ...(hasCard
        ? {
            filter: [
              {
                chatType: body.chatType!.trim(),
                chatId: body.chatId!.trim(),
                ...(body.name ? { name: body.name } : {}),
              },
            ],
            activeChat: {
              chatType: body.chatType!.trim(),
              chatId: body.chatId!.trim(),
              ...(body.channelId ? { channelId: body.channelId } : {}),
            },
          }
        : {}),
    })

    return NextResponse.json({ ok: true, url })
  } catch (e: unknown) {
    const message = e instanceof Error ? e.message : 'iframe error'
    console.error('wazzup iframe:', message)
    return NextResponse.json({ error: message }, { status: 500 })
  }
}
