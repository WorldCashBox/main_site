import { NextResponse } from "next/server"
import { officeDecision, officeBotRequest } from "@/lib/sites"

const recent = new Map<string, { start: number; count: number }>()

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") !== "same-origin" ||
      request.headers.get("content-type") !== "application/json") return new Response(null, {status:403})
  const size = Number(request.headers.get("content-length"))
  if (!size || size > 20000) return new Response(null, {status:413})
  const ip = request.headers.get("x-real-ip") || "unknown"
  const now = Date.now()
  const prev = recent.get(ip)
  const bucket = prev && now - prev.start < 60000 ? prev : {start:now,count:0}
  if (++bucket.count > 60) return new Response(null, {status:429})
  if (recent.size >= 4096) recent.delete(recent.keys().next().value!)
  recent.set(ip,bucket)
  const data = await request.json().catch(() => null)
  if (data?.selection) {
    const {businessType,needs,size,budget} = data.selection
    const plan = await officeBotRequest("recommend", {businessType,needs,size,budget})
    if (!Array.isArray(plan?.ids)) return new Response(null, {status:503})
    return NextResponse.json({ids:plan.ids,ceiling:plan.ceiling})
  }
  if (typeof data?.message !== "string" || !data.message.trim() || data.message.length > 500 ||
      !Array.isArray(data.history) || data.history.length > 6) return new Response(null, {status:400})
  const plan = await officeDecision({ message:data.message, history:data.history })
  if (plan?.kind !== "answer") return new Response(null, {status:503})
  return NextResponse.json({answer:plan.reply.answer,category:plan.reply.category},
    {headers:{"Cache-Control":"private, no-store"}})
}
