/**
 * Lead notification mail — same shape as digital.worldcashbox.ru (assistant-server/mail.mjs).
 *
 * TEMP: From is worldcashbox24@mail.ru until a proper product mailbox replaces it
 * everywhere (Office identity, digital forms, this site). See .worldcash/AGENTS.md.
 */

import nodemailer from 'nodemailer'

export type LeadMailPayload = {
  name: string
  phone: string
  email?: string
  company?: string
  message?: string
  product?: string
  businessType?: string
  pageUrl?: string
  additionalServices?: string[]
  cartItems?: Array<{ product?: { name?: string; price?: unknown }; quantity?: number }>
}

let transporter: nodemailer.Transporter | null = null
let transporterKey = ''

function getMailConfig() {
  const smtpUser = (process.env.SMTP_USER ?? '').trim()
  return {
    smtpHost: (process.env.SMTP_HOST ?? '').trim(),
    smtpPort: Number(process.env.SMTP_PORT ?? 465),
    smtpSecure: (process.env.SMTP_SECURE ?? 'true').toLowerCase() !== 'false',
    smtpUser,
    smtpPass: (process.env.SMTP_PASS ?? '').trim(),
    contactTo: (process.env.CONTACT_TO ?? 'vl@worldcashbox.ru').trim(),
    contactFrom: (process.env.CONTACT_FROM ?? smtpUser).trim(),
    contactSubject: (process.env.CONTACT_SUBJECT ?? 'Заявка с worldcashbox.ru').trim(),
  }
}

export function isMailConfigured(): boolean {
  const { smtpHost, smtpUser, smtpPass, contactTo } = getMailConfig()
  return Boolean(smtpHost && smtpUser && smtpPass && contactTo)
}

function getTransporter() {
  const { smtpHost, smtpPort, smtpSecure, smtpUser, smtpPass } = getMailConfig()
  const key = `${smtpHost}:${smtpPort}:${smtpUser}:${smtpPass}`
  if (!transporter || transporterKey !== key) {
    transporter = nodemailer.createTransport({
      host: smtpHost,
      port: smtpPort,
      secure: smtpSecure,
      auth: { user: smtpUser, pass: smtpPass },
    })
    transporterKey = key
  }
  return transporter
}

function buildPlainText(payload: LeadMailPayload): string {
  const lines = [
    'Новая заявка с сайта worldcashbox.ru',
    '',
    `Имя: ${payload.name}`,
    `Телефон: ${payload.phone}`,
  ]
  if (payload.email) lines.push(`Email: ${payload.email}`)
  if (payload.company) lines.push(`Компания: ${payload.company}`)
  if (payload.product) lines.push(`Товар / услуга: ${payload.product}`)
  if (payload.businessType) lines.push(`Тип бизнеса: ${payload.businessType}`)
  if (payload.additionalServices?.length) {
    lines.push(`Доп. услуги: ${payload.additionalServices.join(', ')}`)
  }
  if (payload.cartItems?.length) {
    lines.push('', 'Корзина:')
    for (const item of payload.cartItems) {
      const name = item.product?.name || 'позиция'
      const qty = item.quantity ?? 1
      lines.push(`- ${name} × ${qty}`)
    }
  }
  if (payload.pageUrl) lines.push(`Страница: ${payload.pageUrl}`)
  if (payload.message) lines.push('', 'Комментарий:', payload.message)
  lines.push('', `Время: ${new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Vladivostok' })}`)
  return lines.join('\n')
}

/** Fire-and-forget safe: returns false if SMTP unset; throws on send failure. */
export async function sendLeadEmail(payload: LeadMailPayload): Promise<boolean> {
  if (!isMailConfigured()) return false

  const { contactTo, contactFrom, contactSubject } = getMailConfig()
  const text = buildPlainText(payload)
  const html = text
    .split('\n')
    .map((line) =>
      line
        ? `<p>${line
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')}</p>`
        : '<br>',
    )
    .join('')

  await getTransporter().sendMail({
    from: contactFrom,
    to: contactTo,
    replyTo: payload.email || undefined,
    subject: (() => {
      const parts = [contactSubject]
      if (payload.product) parts.push(String(payload.product))
      else if (payload.pageUrl) parts.push(String(payload.pageUrl))
      return parts.join(' — ')
    })(),
    text,
    html,
  })
  return true
}
