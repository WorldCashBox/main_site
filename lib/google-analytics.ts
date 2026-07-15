/** Google Analytics 4 measurement ID (build-time env). */
export function getGaMeasurementId(): string | null {
  const raw = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim()
  if (raw && /^G-[A-Z0-9]+$/i.test(raw)) return raw
  return null
}
