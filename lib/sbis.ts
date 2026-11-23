export interface SBISRequest {
  name: string
  phone: string
  email: string
  company?: string
  message?: string
  businessType?: string
  product?: string
  additionalServices?: string[]
  cartItems?: Array<{
    product: {
      name: string
      price?: number
    }
    quantity: number
  }>
}

/**
 * Отправка заявки в СБИС
 * 
 * Для работы требуется:
 * 1. API ключ СБИС
 * 2. Настроенный вебхук или API endpoint
 * 
 * Документация СБИС API: https://sbis.ru/help/integration/api
 */
export class SbisIntegrationUnavailableError extends Error {
  constructor() {
    super('Legacy SBIS submission is disabled; use the configured Saby CRM endpoint.')
    this.name = 'SbisIntegrationUnavailableError'
  }
}

export async function submitToSBIS(_data: SBISRequest): Promise<void> {
  throw new SbisIntegrationUnavailableError()
}

