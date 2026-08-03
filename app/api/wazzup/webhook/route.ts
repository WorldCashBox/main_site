import { NextRequest, NextResponse } from 'next/server'
import { processWazzupWebhookPayload } from '@/lib/wazzup-bridge'

export const runtime = 'nodejs'
export const dynamic = 'force-dynamic'

/**
 * Wazzup webhooks → Saby CRM + локальный стор.
 * Должен отвечать 200 быстро (в т.ч. на { "test": true }).
 */
export async function POST(request: NextRequest) {
  try {
    const secret = process.env.WAZZUP_WEBHOOK_SECRET
    if (secret) {
      const header =
        request.headers.get('x-wazzup-secret') ||
        request.nextUrl.searchParams.get('secret')
      if (header !== secret) {
        return NextResponse.json({ error: 'unauthorized' }, { status: 401 })
      }
    }

    const payload = (await request.json()) as Record<string, unknown>
    const result = await processWazzupWebhookPayload(payload)
    return NextResponse.json(result, { status: 200 })
  } catch (error: any) {
    console.error('wazzup webhook error:', error)
    // Wazzup требует 200 при подключении; для теста лучше 200
    // но при реальных ошибках тоже стараемся не ронять ретраи бесконечно
    return NextResponse.json(
      { ok: false, error: error?.message || 'error' },
      { status: 200 }
    )
  }
}

export async function GET() {
  return NextResponse.json({
    service: 'wazzup-webhook',
    ok: true,
    hint: 'POST from Wazzup API webhooks',
  })
}
