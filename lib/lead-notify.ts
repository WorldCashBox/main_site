/**
 * Заметные уведомления о заявках с сайта (Telegram Bot API).
 * Chat IDs: LEAD_NOTIFY_TELEGRAM_CHAT_IDS=id1,id2 (Дима, Саша, …)
 * Токен: LEAD_NOTIFY_TELEGRAM_BOT_TOKEN или из NOTIFY / personal bot.
 */
export async function notifySiteLead(params: {
  name: string
  phone: string
  email?: string
  company?: string
  message?: string
  product?: string
  leadId?: string | number | null
  source?: string
}): Promise<{ sent: number; errors: string[] }> {
  const token =
    process.env.LEAD_NOTIFY_TELEGRAM_BOT_TOKEN ||
    process.env.TELEGRAM_BOT_TOKEN ||
    ''
  const rawIds =
    process.env.LEAD_NOTIFY_TELEGRAM_CHAT_IDS ||
    process.env.LEAD_NOTIFY_CHAT_IDS ||
    ''
  const chatIds = rawIds
    .split(/[,;\s]+/)
    .map((s) => s.trim())
    .filter(Boolean)

  if (!token || chatIds.length === 0) {
    console.warn(
      'Lead notify skipped: set LEAD_NOTIFY_TELEGRAM_BOT_TOKEN and LEAD_NOTIFY_TELEGRAM_CHAT_IDS'
    )
    return { sent: 0, errors: ['not_configured'] }
  }

  const lines = [
    '🆕 Заявка с сайта worldcashbox.ru',
    `Имя: ${params.name}`,
    `Телефон: ${params.phone}`,
  ]
  if (params.email) lines.push(`Email: ${params.email}`)
  if (params.company) lines.push(`Компания: ${params.company}`)
  if (params.product) lines.push(`Товар/услуга: ${params.product}`)
  if (params.message) lines.push(`Сообщение: ${params.message.slice(0, 500)}`)
  if (params.leadId) lines.push(`Сделка СБИС: ${params.leadId}`)
  if (params.source) lines.push(`Источник: ${params.source}`)
  lines.push(`Время: ${new Date().toLocaleString('ru-RU', { timeZone: 'Asia/Vladivostok' })}`)

  const text = lines.join('\n')
  const errors: string[] = []
  let sent = 0

  await Promise.all(
    chatIds.map(async (chatId) => {
      try {
        const res = await fetch(`https://api.telegram.org/bot${token}/sendMessage`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            chat_id: chatId,
            text,
            disable_web_page_preview: true,
          }),
        })
        const data = (await res.json()) as { ok?: boolean; description?: string }
        if (!res.ok || !data.ok) {
          errors.push(`${chatId}: ${data.description || res.statusText}`)
        } else {
          sent += 1
        }
      } catch (err: any) {
        errors.push(`${chatId}: ${err?.message || 'error'}`)
      }
    })
  )

  if (errors.length) {
    console.error('Lead notify errors:', errors)
  }
  return { sent, errors }
}
