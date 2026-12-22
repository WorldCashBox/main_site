import { NextResponse } from 'next/server'
import { chatbotProfile, conversation, record } from '@/lib/sites'

export const dynamic = 'force-dynamic'

export async function GET() {
  const profile = await chatbotProfile()
  if (profile?.history_enabled) conversation(true)
  return NextResponse.json(profile, { headers: { 'Cache-Control': 'private, no-store' } })
}

// The local FAQ runs in the browser. Treat both parts of the transcript as visitor input.
const recent = new Map<string, number>()
export async function POST(request: Request) {
  const id = conversation()
  if (!id || request.headers.get('sec-fetch-site') !== 'same-origin' ||
      request.headers.get('content-type') !== 'application/json') {
    return new Response(null, { status: 403 })
  }
  const size = Number(request.headers.get('content-length'))
  if (!size || size > 82000) return new Response(null, { status: 413 })
  const data = await request.json().catch(() => null)
  if (typeof data?.message !== 'string' || typeof data?.answer !== 'string' ||
      !data.message.trim() || !data.answer.trim() ||
      data.message.length > 500 || data.answer.length > 20000) {
    return new Response(null, { status: 400 })
  }
  const now = Date.now()
  if (now - (recent.get(id) || 0) < 250) return new Response(null, { status: 429 })
  if (recent.size >= 4096) recent.delete(recent.keys().next().value!)
  recent.set(id, now)
  const ok = await record('turns', { conversationId: id, message: data.message, answer: data.answer })
  return new Response(null, { status: ok ? 204 : 503 })
}
