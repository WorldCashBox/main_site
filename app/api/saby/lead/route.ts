import { NextRequest, NextResponse } from 'next/server'
import { createSabyLead } from '@/lib/saby'

/**
 * API endpoint для создания сделки в Saby CRM.
 * Уведомления менеджерам — штатно в СБИС (ответственный + настройки уведомлений CRM),
 * не через сторонние Telegram-боты.
 *
 * Ошибки CRM не маскируются success:true — иначе пользователь думает, что заявка ушла,
 * а лида нет (fallback /api/sbis/submit не доведён).
 */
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

      return NextResponse.json({
        success: true,
        message: 'Сделка успешно создана в Saby CRM',
        leadId,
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
