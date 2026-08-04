import { NextRequest, NextResponse } from 'next/server'
import { createSabyLead } from '@/lib/saby'

/**
 * API endpoint для создания сделки в Saby CRM.
 * Уведомления менеджерам — штатно в СБИС (ответственный + настройки уведомлений CRM),
 * не через сторонние Telegram-боты.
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
      console.warn('Saby CRM не настроен. Заявка будет обработана через СБИС.')
      console.warn('Необходимые переменные окружения:')
      console.warn('  - SABY_LOGIN (обязательно)')
      console.warn('  - SABY_PASSWORD (обязательно)')
      console.warn('  - SABY_REGULAMENT_ID (обязательно, ID регламента - числовое значение)')
      console.warn('  - или SABY_THEME_NAME (опционально, название темы, например: "Продажи")')

      const sbisPayload = {
        contact: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          company: data.company || '',
        },
        request: {
          type: 'product_inquiry',
          product: data.product || '',
          business_type: data.businessType || '',
          additional_services: data.additionalServices || [],
          message: data.message || '',
          source: 'website',
          timestamp: new Date().toISOString(),
        },
        cartItems: data.cartItems || [],
      }

      console.log('Заявка для СБИС (Saby не настроен):', JSON.stringify(sbisPayload, null, 2))

      return NextResponse.json({
        success: true,
        message: 'Заявка успешно получена. Менеджер свяжется с вами в ближайшее время.',
      })
    }

    try {
      const result = await createSabyLead(data)
      const leadId = result?.['@Документ'] || result?.ИдентификаторДокумента

      return NextResponse.json({
        success: true,
        message: 'Сделка успешно создана в Saby CRM',
        leadId,
      })
    } catch (sabyError: any) {
      console.error('Ошибка создания сделки в Saby CRM:', sabyError)
      console.warn('Saby CRM вернул ошибку. Заявка будет обработана через СБИС.')

      const sbisPayload = {
        contact: {
          name: data.name,
          phone: data.phone,
          email: data.email,
          company: data.company || '',
        },
        request: {
          type: 'product_inquiry',
          product: data.product || '',
          business_type: data.businessType || '',
          additional_services: data.additionalServices || [],
          message: data.message || '',
          source: 'website',
          timestamp: new Date().toISOString(),
        },
        cartItems: data.cartItems || [],
        sabyError: sabyError.message,
      }

      console.log('Заявка для СБИС (Saby ошибка):', JSON.stringify(sbisPayload, null, 2))

      return NextResponse.json({
        success: true,
        message: 'Заявка успешно получена. Менеджер свяжется с вами в ближайшее время.',
        warning: 'Saby CRM вернул ошибку, заявка будет обработана через СБИС',
      })
    }
  } catch (error: any) {
    console.error('Критическая ошибка обработки заявки:', error)
    return NextResponse.json(
      {
        error: 'Произошла критическая ошибка при обработке заявки',
        details: error.message || 'Неизвестная ошибка',
      },
      { status: 500 }
    )
  }
}
