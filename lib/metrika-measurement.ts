/**
 * Server-side Yandex Metrika Measurement Protocol.
 * Used when browser tag / reachGoal is blocked (adblock, etc.).
 *
 * Docs: https://yandex.com/dev/metrika/en/data-import/measurement-upload
 */

const COLLECT_URL = 'https://mc.yandex.ru/collect'
const DEFAULT_COUNTER_ID = 49121116
const LEAD_FORM_GOAL = 'lead_form'

export type MetrikaGoalHitInput = {
  goal?: string
  clientId?: string | null
  pageUrl?: string | null
  referrer?: string | null
  title?: string | null
  params?: Record<string, unknown>
}

function getCounterId(): number {
  const raw = process.env.YANDEX_METRIKA_COUNTER_ID || process.env.NEXT_PUBLIC_YANDEX_METRIKA_ID
  if (raw && /^\d+$/.test(raw)) return Number(raw)
  return DEFAULT_COUNTER_ID
}

function getMeasurementToken(): string | null {
  const token = (
    process.env.METRIKA_MEASUREMENT_TOKEN ||
    process.env.YANDEX_METRIKA_MEASUREMENT_TOKEN ||
    ''
  ).trim()
  return token || null
}

/**
 * Prefer browser `_ym_uid`. Synthetic ids must fit uint64 (~19 digits) —
 * longer values get `Invalid format of cid` from Metrika.
 */
export function resolveMetrikaClientId(raw?: string | null): string {
  const fromClient = String(raw || '').trim()
  if (/^\d{6,19}$/.test(fromClient)) return fromClient
  return `${Date.now()}${Math.floor(100000 + Math.random() * 900000)}`
}

function buildQuery(params: Record<string, string>): string {
  return new URLSearchParams(params).toString()
}

async function postCollect(params: Record<string, string>): Promise<boolean> {
  const res = await fetch(COLLECT_URL, {
    method: 'POST',
    cache: 'no-store',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded',
      'User-Agent': 'WorldCashboxLeadTracker/1.0',
    },
    body: buildQuery(params),
  })
  return res.ok
}

/**
 * Send pageview + JS goal so the hit is attributed even without an open web session.
 * Never throws — lead flow must not depend on analytics.
 */
export async function trackMetrikaGoalServer(
  input: MetrikaGoalHitInput
): Promise<{ ok: boolean; reason?: string }> {
  const ms = getMeasurementToken()
  if (!ms) {
    return { ok: false, reason: 'METRIKA_MEASUREMENT_TOKEN missing' }
  }

  const tid = String(getCounterId())
  const cid = resolveMetrikaClientId(input.clientId)
  const goal = input.goal || LEAD_FORM_GOAL
  const dl =
    (input.pageUrl && input.pageUrl.startsWith('http')
      ? input.pageUrl
      : null) || 'https://worldcashbox.ru/'
  const dr =
    input.referrer && input.referrer.startsWith('http')
      ? input.referrer
      : 'https://worldcashbox.ru/'
  const dt = input.title?.trim() || 'WorldCashbox lead'
  const et = String(Math.floor(Date.now() / 1000))

  try {
    const pageOk = await postCollect({
      tid,
      cid,
      t: 'pageview',
      dr,
      dl,
      dt,
      et,
      ms,
    })
    if (!pageOk) {
      console.warn('[metrika-mp] pageview failed', { tid, cid })
      return { ok: false, reason: 'pageview request failed' }
    }

    const eventParams: Record<string, string> = {
      tid,
      cid,
      t: 'event',
      ea: goal,
      dl,
      et: String(Math.floor(Date.now() / 1000)),
      ms,
    }
    if (input.params && Object.keys(input.params).length > 0) {
      eventParams.params = JSON.stringify(input.params)
    }

    const eventOk = await postCollect(eventParams)
    if (!eventOk) {
      console.warn('[metrika-mp] event failed', { tid, cid, goal })
      return { ok: false, reason: 'event request failed' }
    }

    console.log('[metrika-mp] goal sent', { goal, cid: `${cid.slice(0, 8)}…` })
    return { ok: true }
  } catch (err) {
    console.warn('[metrika-mp] error', err)
    return { ok: false, reason: err instanceof Error ? err.message : 'unknown error' }
  }
}

export async function trackLeadFormServer(
  input: Omit<MetrikaGoalHitInput, 'goal'>
): Promise<{ ok: boolean; reason?: string }> {
  return trackMetrikaGoalServer({ ...input, goal: LEAD_FORM_GOAL })
}
