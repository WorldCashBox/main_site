import { NextRequest, NextResponse } from 'next/server'
import { submitToSBIS } from '@/lib/sbis'
import { trackLeadFormServer } from '@/lib/metrika-measurement'

/**
 * API endpoint для отправки заявок в СБИС
 *
 * Этот endpoint должен быть защищен и настроен для работы с реальным API СБИС
 */
function cookieMetrikaUid(request: NextRequest): string | null {
  const raw = request.cookies.get('_ym_uid')?.value?.trim()
  return raw && /^\d{6,19}$/.test(raw) ? raw : null
}

export async function POST(request: NextRequest) {
  try {
    const data = await request.json()

    // Валидация данных
    if (!data.name || !data.phone || !data.email) {
      return NextResponse.json(
        { error: 'Обязательные поля не заполнены' },
        { status: 400 }
      )
    }

    // Отправка в СБИС
    await submitToSBIS(data)

    await trackLeadFormServer({
      clientId: data.metrikaClientId || cookieMetrikaUid(request),
      pageUrl: data.pageUrl || request.headers.get('referer'),
      referrer: data.pageReferrer || undefined,
      params: {
        source: 'server-sbis',
        product: data.product || undefined,
        businessType: data.businessType || undefined,
      },
    })

    return NextResponse.json({ success: true, message: 'Заявка успешно отправлена' })
  } catch (error) {
    console.error('Ошибка обработки заявки:', error)
    return NextResponse.json(
      { error: 'Произошла ошибка при обработке заявки' },
      { status: 500 }
    )
  }
}
