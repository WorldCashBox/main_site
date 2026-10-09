import { NextRequest, NextResponse } from 'next/server'
import { createSabyLead } from '@/lib/saby'
import { trackLeadFormServer } from '@/lib/metrika-measurement'
import { isMailConfigured, sendLeadEmail } from '@/lib/contact-mail'

/**
 * API endpoint для создания сделки в Saby CRM.
 * Параллельно — письмо на CONTACT_TO (как digital), если SMTP настроен.
 * Уведомления менеджерам в CRM — штатно в СБИС; mail — дубль на почту.
 *
 * Ошибки CRM не маскируются success:true — иначе пользователь думает, что заявка ушла,
 * а лида нет (fallback /api/sbis/submit не доведён).
 *
 * После успешного лида цель Метрики `lead_form` бьётся с сервера (Measurement Protocol),
 * чтобы заявки не терялись из‑за блокировщиков в браузере.
 */
function cookieMetrikaUid(request: NextRequest): string | null {
  const raw = request.cookies.get('_ym_uid')?.value?.trim()
  return raw && /^\d{6,19}$/.test(raw) ? raw : null
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    if (!data.name || !data.phone || !data.email) {
      return NextResponse.json(
        { error: 'Обязательные поля не заполнены (имя, телефон, email)' },
        { status: 400 }
      )
    }

    const SABY_LOGIN = process.env.SABY_LOGIN
    const SABY_PASSWORD = process.env.SABY_PASSWORD
    const SABY_THEME_NAME = process.env.SABY_THEME_NAME
    const SABY_REGULAMENT_ID = process.env.SABY_REGULAMENT_ID

    if (!SABY_LOGIN || !SABY_PASSWORD || (!SABY_THEME_NAME && !SABY_REGULAMENT_ID)) {
      console.error('Saby CRM не настроен: нет SABY_LOGIN/PASSWORD или регламента/темы')
      return NextResponse.json(
        {
          success: false,
          error: 'CRM временно недоступна. Позвоните нам или напишите в мессенджер.',
        },
        { status: 503 }
      )
    }

    try {
      const result = await createSabyLead(data)
      const d = result?.d ?? result
      const leadId = d?.['@Документ'] || d?.ИдентификаторДокумента

      let mailSent = false
      if (isMailConfigured()) {
        try {
          mailSent = await sendLeadEmail({
            ...data,
            pageUrl: data.pageUrl || request.headers.get('referer') || undefined,
          })
        } catch (mailErr) {
          console.error('Lead email failed (Saby lead kept):', mailErr)
        }
      }

      const metrika = await trackLeadFormServer({
        clientId: data.metrikaClientId || cookieMetrikaUid(request),
        pageUrl: data.pageUrl || request.headers.get('referer'),
        referrer: data.pageReferrer || undefined,
        params: {
          source: 'server',
          lead_id: leadId ? String(leadId) : undefined,
          product: data.product || undefined,
          businessType: data.businessType || undefined,
        },
      })

      return NextResponse.json({
        success: true,
        message: 'Сделка успешно создана в Saby CRM',
        leadId,
        metrikaTracked: metrika.ok,
        mailSent,
      })
    } catch (sabyError: any) {
      console.error('Ошибка создания сделки в Saby CRM:', sabyError)
      return NextResponse.json(
        {
          success: false,
          error: 'Не удалось отправить заявку. Попробуйте позже или свяжитесь с нами напрямую.',
          details: sabyError?.message || 'Saby CRM error',
        },
        { status: 502 }
      )
    }
  } catch (error: any) {
    console.error('Критическая ошибка обработки заявки:', error)
    return NextResponse.json(
      {
        success: false,
        error: 'Произошла критическая ошибка при обработке заявки',
        details: error.message || 'Неизвестная ошибка',
      },
      { status: 500 }
    )
  }
}
