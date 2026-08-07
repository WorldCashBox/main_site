/** Parse promotion date strings: `YYYY-MM-DD` or full ISO. */
export function parsePromotionDate(value: string, endOfDay = false): Date {
  const raw = (value || '').trim()
  if (!raw) return new Date(NaN)

  // Already ISO / datetime
  if (raw.includes('T')) {
    const d = new Date(raw)
    if (Number.isNaN(d.getTime())) return d
    if (endOfDay) {
      // Keep calendar day in local time, set end of that day
      return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 23, 59, 59, 999)
    }
    return d
  }

  // Plain calendar date
  const d = new Date(endOfDay ? `${raw}T23:59:59` : `${raw}T12:00:00`)
  return d
}

export function formatPromotionDate(value: string): string {
  const d = parsePromotionDate(value)
  if (Number.isNaN(d.getTime())) return value || '—'
  return d.toLocaleDateString('ru-RU', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  })
}

export function isPromotionActive(validUntil: string, now = new Date()): boolean {
  const until = parsePromotionDate(validUntil, true)
  return !Number.isNaN(until.getTime()) && until >= now
}

export function promotionDaysRemaining(validUntil: string, now = new Date()): number {
  const until = parsePromotionDate(validUntil, true)
  if (Number.isNaN(until.getTime())) return 0
  const diff = Math.ceil((until.getTime() - now.getTime()) / (1000 * 60 * 60 * 24))
  return diff > 0 ? diff : 0
}
