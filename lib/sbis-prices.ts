/**
 * Интеграция с СБИС API для получения актуальных цен
 * 
 * Документация: https://sbis.ru/help/integration/api
 */

export interface SBISPriceList {
  id: number
  name: string
}

export interface SBISPriceListResponse {
  priceLists: SBISPriceList[]
  outcome: {
    hasMore: boolean
  }
}

export interface SBISPriceItem {
  id: string | number
  name: string
  price: number
  currency?: string
  unit?: string
  code?: string // Код товара (nomNumber)
  article?: string // Артикул (nomNumber)
  balance?: string | number // Остаток товара (может быть string или number в зависимости от API)
  hierarchicalId?: number // Иерархический идентификатор для пагинации
  hierarchicalParent?: number // Идентификатор родителя в иерархии
  isParent?: boolean // Признак, является ли это папкой
  images?: string[] // Относительные пути /img?params=... из СБИС
}

/**
 * Получение токена доступа к СБИС API
 * Использует сервисный ключ как токен доступа
 */
export function getSBISAccessToken(): string {
  // Сервисный ключ используется как токен доступа
  const SBIS_SERVICE_KEY = process.env.SBIS_SERVICE_KEY
  
  if (!SBIS_SERVICE_KEY) {
    throw new Error('SBIS_SERVICE_KEY не настроен в переменных окружения')
  }
  
  return SBIS_SERVICE_KEY
}

/**
 * Получение списка прайс-листов из СБИС
 * 
 * @param pointId - Идентификатор точки продаж
 * @param actualDate - Дата и время для запроса прайс-листа (формат: "ДД.ММ.ГГГГ ЧЧ:ММ:СС")
 * @param searchString - Поиск по названию прайса (опционально)
 * @param page - Номер страницы (опционально)
 * @param pageSize - Количество записей на странице (опционально)
 */
export async function getSBISPriceLists(
  pointId: number,
  actualDate: string,
  searchString?: string,
  page?: number,
  pageSize?: number
): Promise<SBISPriceListResponse> {
  const accessToken = getSBISAccessToken()

  if (!pointId) {
    throw new Error('pointId обязателен для получения прайс-листов')
  }

  if (!actualDate) {
    throw new Error('actualDate обязателен для получения прайс-листов')
  }

  // Формируем параметры запроса
  const params = new URLSearchParams({
    pointId: pointId.toString(),
    actualDate: actualDate,
  })

  if (searchString) {
    params.append('searchString', searchString)
  }
  if (page !== undefined) {
    params.append('page', page.toString())
  }
  if (pageSize !== undefined) {
    params.append('pageSize', pageSize.toString())
  }

  const url = `https://api.sbis.ru/retail/nomenclature/price-list?${params.toString()}`

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-SBISAccessToken': accessToken,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      throw new Error(`СБИС API вернул ошибку (${response.status}): ${errorText}`)
    }

    const data: SBISPriceListResponse = await response.json()
    return data
  } catch (error) {
    console.error('Ошибка получения прайс-листов из СБИС:', error)
    throw error
  }
}

/**
 * Получение списка товаров из прайс-листа СБИС (API v2 для Saby Retail)
 * 
 * Документация: https://api.sbis.ru/retail/v2/nomenclature/list?
 * Пункт 8: "Получить список товаров по API для Saby Retail"
 * 
 * Возвращает информацию о товарах из прайс-листа или колонки цен, включая:
 * - id (идентификатор номенклатуры)
 * - name (название товара)
 * - cost (integer) - цена товара из прайса
 * - balance (string) - остаток товара на складе
 * - article (string) - артикул наименования
 * - nomNumber (string) - код товара
 * - externalId (string) - UUID идентификатор
 * - description (string) - описание
 * - images (array[string]) - изображения
 * 
 * @param priceListId - ID прайс-листа (обязательно)
 * @param pointId - Идентификатор точки продаж (обязательно)
 * @param actualDate - Не используется в этом методе, но оставляем для совместимости
 * @param searchString - Поиск по названию товара (опционально)
 * @param page - Не используется, используется position для пагинации
 * @param pageSize - Количество записей на странице (опционально, по умолчанию 1000, максимум 1000)
 */
export async function getSBISPrices(
  priceListId: number, // 0 = получить товары из каталога (без прайс-листа)
  pointId: number,
  actualDate?: string, // Не используется в этом методе, но оставляем для совместимости
  searchString?: string,
  page?: number,
  pageSize?: number,
  position?: number, // Иерархический идентификатор для пагинации
  hierarchicalParent?: number, // Идентификатор родительской папки для получения содержимого папки
  order?: 'before' | 'after' // Направление выборки: before - до position, after - после position
): Promise<{ items: SBISPriceItem[]; folders?: Array<{ id: number; name: string; hierarchicalId: number; hierarchicalParent?: number }>; hasMore: boolean; lastPosition?: number; currentPage?: number }> {
  const accessToken = getSBISAccessToken()

  // Формируем параметры запроса согласно документации пункта 8
  const params = new URLSearchParams({
    withBalance: 'true', // Получаем остатки вместе с ценами
  })
  
  // ВАЖНО: Согласно документации (пункт 8):
  // - Если priceListId указан: возвращает товары из прайс-листа
  // - Если priceListId НЕ указан: возвращает товары из КАТАЛОГА (все товары)
  // Для получения всех 10773 товаров нужно запрашивать БЕЗ priceListId
  if (priceListId && priceListId > 0) {
    params.append('priceListId', priceListId.toString())
  }
  
  // ВАЖНО: pointId - это идентификатор точки продаж, а не склада!
  // Если передать ID склада как pointId, API вернет ошибку "Точка продаж не найдена"
  // if (pointId && pointId > 0) {
  //   params.append('pointId', pointId.toString())
  // }

  if (searchString) {
    params.append('searchString', searchString)
  }
  if (pageSize !== undefined) {
    params.append('pageSize', Math.min(pageSize, 1000).toString()) // Максимум 1000
  } else {
    params.append('pageSize', '1000') // По умолчанию 1000 записей (максимум)
  }
  
  // hierarchicalParent НЕ поддерживается API - API игнорирует этот параметр
  // Вместо этого используем position для обхода иерархии
  // if (hierarchicalParent !== undefined && hierarchicalParent !== null) {
  //   params.append('hierarchicalParent', hierarchicalParent.toString())
  // }
  
  // Пагинация: используем position для обхода всей иерархии
  // position - иерархический идентификатор последней записи
  // order='after' - получить записи после указанной позиции (по умолчанию)
  // order='before' - получить записи до указанной позиции
  if (position !== undefined && position !== null) {
    params.append('position', position.toString())
    params.append('order', order || 'after')
  } else if (page !== undefined) {
    params.append('page', page.toString())
  }

  const url = `https://api.sbis.ru/retail/v2/nomenclature/list?${params.toString()}`
  
  console.log(`[SBIS] Запрос списка товаров (API v2): ${url}`)
  console.log(`[SBIS] Параметры: priceListId=${priceListId || 'каталог'}, page=${page}, position=${position}`)

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-SBISAccessToken': accessToken,
        'Content-Type': 'application/json',
      },
    })
    
    console.log(`[SBIS] Ответ API: статус ${response.status}, статус-текст: ${response.statusText}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[SBIS] Ошибка API (${response.status}):`, errorText)
      console.error(`[SBIS] URL запроса: ${url}`)
      throw new Error(`СБИС API вернул ошибку (${response.status}): ${errorText}`)
    }

    const data = await response.json()
    
    // Логируем структуру ответа для отладки
    console.log(`[SBIS] Структура ответа API:`, {
      hasNomenclatures: !!data.nomenclatures,
      nomenclaturesType: Array.isArray(data.nomenclatures) ? 'array' : typeof data.nomenclatures,
      nomenclaturesLength: Array.isArray(data.nomenclatures) ? data.nomenclatures.length : 'N/A',
      hasOutcome: !!data.outcome,
      outcome: data.outcome
    })
    
    // Логируем структуру первого товара для отладки
    if (data.nomenclatures && Array.isArray(data.nomenclatures) && data.nomenclatures.length > 0) {
      console.log('[SBIS] Пример структуры товара (API v2):', JSON.stringify(data.nomenclatures[0], null, 2))
    }
    
    // Структура ответа согласно документации пункта 8:
    // {
    //   "nomenclatures": [
    //     {
    //       "id": integer,
    //       "name": string,
    //       "cost": integer, // Цена товара из прайса
    //       "balance": string, // Остаток товара
    //       "article": string, // Артикул
    //       "nomNumber": string, // Код товара
    //       "externalId": string, // UUID
    //       ...
    //     }
    //   ],
    //   "outcome": {
    //     "hasMore": boolean
    //   }
    // }
    // Проверяем, что nomenclatures - это массив
    let nomenclatures: any[] = []
    if (Array.isArray(data.nomenclatures)) {
      nomenclatures = data.nomenclatures
    } else if (data.nomenclatures && typeof data.nomenclatures === 'object') {
      // Если это объект, проверяем, не пустой ли он
      const objKeys = Object.keys(data.nomenclatures)
      if (objKeys.length === 0) {
        // Пустой объект {} - значит, больше нет данных
        console.log('[SBIS] nomenclatures - пустой объект {}, больше нет данных')
        nomenclatures = []
      } else {
        // Если объект не пустой, преобразуем в массив
        console.log(`[SBIS] nomenclatures - объект с ${objKeys.length} ключами, преобразуем в массив`)
        nomenclatures = Object.values(data.nomenclatures)
      }
    } else {
      console.warn('[SBIS] nomenclatures не является массивом или объектом:', typeof data.nomenclatures, data.nomenclatures)
      nomenclatures = []
    }
    
    // Проверяем наличие outcome и hasMore
    // В API v2 outcome может быть boolean или объектом с hasMore
    let hasMore = false
    if (typeof data.outcome === 'boolean') {
      hasMore = data.outcome
    } else if (data.outcome && typeof data.outcome === 'object') {
      hasMore = data.outcome.hasMore || false
    }
    
    console.log(`[SBIS] outcome:`, data.outcome, `hasMore:`, hasMore)
    
    // Преобразуем в формат SBISPriceItem
    // ВАЖНО: Включаем ВСЕ товары, даже без цены и неопубликованные
    // Фильтруем только папки (isParent === true) - они не являются товарами
    // Но они важны для пагинации, так как товары находятся внутри папок
    // ВАЖНО: Товары находятся внутри папок, поэтому мы должны проходить по всем элементам (включая папки) для пагинации
    const items: SBISPriceItem[] = nomenclatures
      .filter((item: any) => {
        // Пропускаем только папки/категории (isParent === true) - они не являются товарами
        // ВСЕ остальное (товары с ценой, без цены, опубликованные, неопубликованные) - включаем
        if (item.isParent === true) {
          return false
        }
        // Включаем все товары, независимо от наличия цены или статуса публикации
        // Это позволяет получить все товары из папок, включая неопубликованные
        return true
      })
      .map((item: any) => ({
        id: item.id,
        name: item.name,
        price: typeof item.cost === 'number' ? item.cost : parseFloat(item.cost) || 0, // cost - integer в v2
        code: item.nomNumber ? String(item.nomNumber).trim() : undefined, // Код товара (убираем пробелы)
        article: item.article ? String(item.article).trim() : undefined, // Артикул (убираем пробелы)
        balance: item.balance !== null && item.balance !== undefined ? Number(item.balance) : undefined, // Остаток товара
        hierarchicalId: item.hierarchicalId, // Сохраняем для пагинации
        hierarchicalParent: item.hierarchicalParent,
        images: Array.isArray(item.images)
          ? item.images.filter((img: unknown) => typeof img === 'string' && img.trim() !== '')
          : undefined,
      }))
    
    // Получаем hierarchicalId последнего элемента ВСЕГО массива (включая папки) для следующей страницы
    // ВАЖНО: Это критически важно для правильной пагинации по иерархии
    // API возвращает товары в иерархическом порядке, включая папки и товары внутри них
    // Для прохода по всей иерархии нужно использовать hierarchicalId последнего элемента из ВСЕГО ответа
    let lastPosition: number | undefined = undefined
    if (nomenclatures.length > 0) {
      // ВАЖНО: Используем последний элемент из всего массива (включая папки)
      // Это позволяет правильно пройти по всей иерархии и получить все товары из всех папок
      // Даже если последний элемент - это папка, мы должны использовать её hierarchicalId для продолжения
      const lastItem = nomenclatures[nomenclatures.length - 1] as any
      lastPosition = lastItem?.hierarchicalId
      
      // Логируем для отладки
      if (lastPosition) {
        const isLastItemParent = lastItem?.isParent === true
        console.log(`[SBIS] lastPosition из последнего элемента: ${lastPosition} (всего элементов: ${nomenclatures.length}, последний - ${isLastItemParent ? 'папка' : 'товар'}, имя: ${lastItem?.name || 'N/A'})`)
        
        // ВАЖНО: Если последний элемент - папка, это нормально, мы должны продолжить загрузку
        // чтобы получить товары из этой папки и следующих папок
        if (isLastItemParent) {
          console.log(`[SBIS] ВНИМАНИЕ: Последний элемент - папка "${lastItem?.name}". Продолжаем загрузку для получения товаров из папок.`)
        }
      } else {
        console.warn(`[SBIS] Не удалось получить lastPosition из последнего элемента. Структура:`, {
          hasHierarchicalId: !!lastItem?.hierarchicalId,
          itemId: lastItem?.id,
          itemName: lastItem?.name,
          isParent: lastItem?.isParent
        })
      }
    } else {
      // Если массив пустой, значит больше нет данных
      console.log('[SBIS] nomenclatures пустой, больше нет данных для загрузки')
    }
    
    console.log(`[SBIS] Получено товаров: ${items.length}, hasMore: ${hasMore}, lastPosition: ${lastPosition}, page: ${page}`)
    
    if (items.length === 0) {
      console.warn('[SBIS] ВНИМАНИЕ: API вернул 0 товаров! Проверьте:')
      console.warn('[SBIS] 1. Правильность priceListId и pointId')
      console.warn('[SBIS] 2. Существует ли прайс-лист и содержит ли он товары')
      console.warn('[SBIS] 3. Структура ответа:', Object.keys(data))
    }
    
    // Также возвращаем папки для рекурсивного обхода
    const folders = nomenclatures
      .filter((item: any) => item.isParent === true)
      .map((item: any) => ({
        id: item.id,
        name: item.name,
        hierarchicalId: item.hierarchicalId,
        hierarchicalParent: item.hierarchicalParent,
        isParent: true
      }))
    
    return {
      items: items,
      folders: folders, // Папки для рекурсивного обхода
      hasMore: hasMore,
      lastPosition: lastPosition,
      currentPage: page,
    }
  } catch (error) {
    console.error('Ошибка получения списка товаров из СБИС:', error)
    throw error
  }
}

/**
 * Поиск товара по коду/артикулу через searchString в API v2
 * 
 * @param searchCode - Код товара для поиска (например, "ST520-5000П")
 * @param priceListId - ID прайс-листа
 * @param pointId - ID точки продаж (опционально)
 */
export async function searchSBISProductByCode(
  searchCode: string,
  priceListId: number | 0, // 0 означает поиск по всему каталогу
  pointId?: number
): Promise<SBISPriceItem | null> {
  const accessToken = getSBISAccessToken()

  // Формируем параметры запроса для API v2 с searchString
  const params = new URLSearchParams({
    withBalance: 'true',
    searchString: searchCode.trim(), // Ищем по коду товара
    pageSize: '100', // Ограничиваем результаты
  })

  // priceListId может быть необязательным - если 0 или не указан, ищем по всему каталогу
  if (priceListId && priceListId > 0) {
    params.append('priceListId', priceListId.toString())
  }

  // pointId может быть необязательным и вызывает ошибку, если неверный
  // Не добавляем pointId, если он вызывает ошибку "Точка продаж не найдена"
  // if (pointId) {
  //   params.append('pointId', pointId.toString())
  // }

  const url = `https://api.sbis.ru/retail/v2/nomenclature/list?${params.toString()}`
  
  console.log(`[SBIS] Поиск товара по коду "${searchCode}": ${url}`)

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-SBISAccessToken': accessToken,
        'Content-Type': 'application/json',
      },
    })

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[SBIS] Ошибка поиска товара (${response.status}):`, errorText)
      return null
    }

    const data = await response.json()
    const nomenclatures = data.nomenclatures || []
    
    console.log(`[SBIS] Найдено товаров по коду "${searchCode}": ${nomenclatures.length}`)
    
    if (nomenclatures.length === 0) {
      return null
    }

    // Фильтруем только товары (не папки) и ищем точное совпадение по коду
    const normalizedSearchCode = searchCode.trim().toUpperCase()
    
    for (const item of nomenclatures) {
      // Пропускаем папки
      if (item.isParent === true) {
        continue
      }

      // Проверяем точное совпадение по коду
      const itemCode = item.nomNumber ? String(item.nomNumber).trim().toUpperCase() : ''
      const itemArticle = item.article ? String(item.article).trim().toUpperCase() : ''
      
      if (itemCode === normalizedSearchCode || itemArticle === normalizedSearchCode) {
        console.log(`[SBIS] Товар найден по коду: ${item.name} (код: ${item.nomNumber}, артикул: ${item.article})`)
        return {
          id: item.id,
          name: item.name,
          price: typeof item.cost === 'number' ? item.cost : parseFloat(item.cost) || 0,
          code: item.nomNumber ? String(item.nomNumber).trim() : undefined,
          article: item.article ? String(item.article).trim() : undefined,
          balance: item.balance !== null && item.balance !== undefined ? Number(item.balance) : undefined,
        }
      }
    }

    // Если точного совпадения нет, возвращаем первый найденный товар (возможно, поиск по части кода сработал)
    const firstProduct = nomenclatures.find((item: any) => !item.isParent)
    if (firstProduct) {
      console.log(`[SBIS] Возвращаем первый найденный товар: ${firstProduct.name} (код: ${firstProduct.nomNumber})`)
      return {
        id: firstProduct.id,
        name: firstProduct.name,
        price: typeof firstProduct.cost === 'number' ? firstProduct.cost : parseFloat(firstProduct.cost) || 0,
        code: firstProduct.nomNumber ? String(firstProduct.nomNumber).trim() : undefined,
        article: firstProduct.article ? String(firstProduct.article).trim() : undefined,
        balance: firstProduct.balance !== null && firstProduct.balance !== undefined ? Number(firstProduct.balance) : undefined,
      }
    }

    return null
  } catch (error) {
    console.error(`Ошибка поиска товара по коду "${searchCode}":`, error)
    return null
  }
}

/**
 * Форматирование даты для СБИС API
 * Поддерживает два формата:
 * 1. "ДД.ММ.ГГГГ ЧЧ:ММ:СС" (из документации)
 * 2. "ГГГГ-ММ-ДД ЧЧ:ММ:СС" (из примера в документации)
 * 
 * По умолчанию используем формат из примера, так как он проще
 */
export function formatSBISDate(date: Date = new Date()): string {
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const year = date.getFullYear()
  const hours = String(date.getHours()).padStart(2, '0')
  const minutes = String(date.getMinutes()).padStart(2, '0')
  const seconds = String(date.getSeconds()).padStart(2, '0')
  
  // В документации указан формат "ДД.ММ.ГГГГ ЧЧ:ММ:СС", но в примере используется "ГГГГ-ММ-ДД ЧЧ:ММ:СС"
  // Используем формат из примера, так как он работает
  return `${year}-${month}-${day} ${hours}:${minutes}:${seconds}`
}

/**
 * Получение цены товара по его ID в СБИС
 * 
 * @param sbisId - ID товара в СБИС
 * @param priceListId - ID прайс-листа
 * @param pointId - Идентификатор точки продаж
 */
export async function getSBISProductPrice(
  sbisId: string | number,
  priceListId: number,
  pointId: number
): Promise<number | null> {
  try {
    const actualDate = formatSBISDate()
    const prices = await getSBISPrices(priceListId, pointId, actualDate)
    
    // Ищем товар по ID
    const product = prices.items.find(item => 
      String(item.id) === String(sbisId) || 
      item.name.toLowerCase().includes(String(sbisId).toLowerCase())
    )
    
    return product?.price || null
  } catch (error) {
    console.error(`Ошибка получения цены товара ${sbisId} из СБИС:`, error)
    return null
  }
}

/**
 * Получение списка товаров через API v1 (старый API)
 * 
 * Документация: https://api.sbis.ru/retail/nomenclature/list
 * Пункт 7: "Получить список товаров по API"
 * 
 * ВАЖНО: Этот API требует pointId (точку продаж) и priceListId
 * 
 * @param pointId - ID точки продаж (ОБЯЗАТЕЛЬНО!)
 * @param priceListId - ID прайс-листа (ОБЯЗАТЕЛЬНО!)
 * @param page - Номер страницы
 * @param pageSize - Количество записей на странице
 */
export async function getSBISPricesV1(
  pointId: number,
  priceListId: number,
  page?: number,
  pageSize?: number,
  searchString?: string
): Promise<{ items: SBISPriceItem[]; hasMore: boolean }> {
  const accessToken = getSBISAccessToken()

  if (!pointId) {
    throw new Error('pointId обязателен для API v1')
  }
  if (!priceListId) {
    throw new Error('priceListId обязателен для API v1')
  }

  const params = new URLSearchParams({
    pointId: pointId.toString(),
    priceListId: priceListId.toString(),
    withBalance: 'true',
  })

  if (page !== undefined) {
    params.append('page', page.toString())
  }
  if (pageSize !== undefined) {
    params.append('pageSize', Math.min(pageSize, 1000).toString())
  } else {
    params.append('pageSize', '1000')
  }
  if (searchString) {
    params.append('searchString', searchString)
  }

  const url = `https://api.sbis.ru/retail/nomenclature/list?${params.toString()}`
  
  console.log(`[SBIS] Запрос списка товаров (API v1): ${url}`)

  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'X-SBISAccessToken': accessToken,
        'Content-Type': 'application/json',
      },
    })
    
    console.log(`[SBIS v1] Ответ API: статус ${response.status}`)

    if (!response.ok) {
      const errorText = await response.text()
      console.error(`[SBIS v1] Ошибка API (${response.status}):`, errorText)
      throw new Error(`СБИС API v1 вернул ошибку (${response.status}): ${errorText}`)
    }

    const data = await response.json()
    
    console.log(`[SBIS v1] Структура ответа:`, {
      hasNomenclatures: !!data.nomenclatures,
      nomenclaturesType: typeof data.nomenclatures,
      nomenclaturesIsArray: Array.isArray(data.nomenclatures),
      nomenclaturesLength: Array.isArray(data.nomenclatures) ? data.nomenclatures.length : (typeof data.nomenclatures === 'object' && data.nomenclatures ? Object.keys(data.nomenclatures).length : 'N/A'),
      hasOutcome: !!data.outcome,
      dataKeys: Object.keys(data)
    })
    
    // Логируем полный ответ для отладки (первые 500 символов)
    const dataStr = JSON.stringify(data)
    console.log(`[SBIS v1] Полный ответ (первые 500 символов):`, dataStr.substring(0, 500))
    
    let nomenclatures: any[] = []
    if (Array.isArray(data.nomenclatures)) {
      nomenclatures = data.nomenclatures
    } else if (data.nomenclatures && typeof data.nomenclatures === 'object') {
      // Если это объект, преобразуем в массив
      const objKeys = Object.keys(data.nomenclatures)
      if (objKeys.length === 0) {
        console.log('[SBIS v1] nomenclatures - пустой объект {}')
        nomenclatures = []
      } else {
        console.log(`[SBIS v1] nomenclatures - объект с ${objKeys.length} ключами, преобразуем в массив`)
        nomenclatures = Object.values(data.nomenclatures)
      }
    } else {
      console.warn('[SBIS v1] nomenclatures не является массивом или объектом:', typeof data.nomenclatures)
    }
    
    // Преобразуем в формат SBISPriceItem
    const items: SBISPriceItem[] = nomenclatures
      .filter((item: any) => item.isParent !== true)
      .map((item: any) => ({
        id: item.id,
        name: item.name,
        price: typeof item.cost === 'number' ? item.cost : parseFloat(item.cost) || 0,
        code: item.nomNumber ? String(item.nomNumber).trim() : undefined,
        article: item.article ? String(item.article).trim() : undefined,
        balance: item.balance !== null && item.balance !== undefined ? Number(item.balance) : undefined,
        hierarchicalId: item.hierarchicalId,
        hierarchicalParent: item.hierarchicalParent,
      }))
    
    let hasMore = false
    if (typeof data.outcome === 'boolean') {
      hasMore = data.outcome
    } else if (data.outcome && typeof data.outcome === 'object') {
      hasMore = data.outcome.hasMore || false
    }
    
    console.log(`[SBIS v1] Получено товаров: ${items.length}, hasMore: ${hasMore}`)
    
    return {
      items: items,
      hasMore: hasMore,
    }
  } catch (error) {
    console.error('Ошибка получения списка товаров через API v1:', error)
    throw error
  }
}
