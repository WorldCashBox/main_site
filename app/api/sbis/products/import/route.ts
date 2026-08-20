import { NextRequest, NextResponse } from 'next/server'
import { readFile, writeFile } from 'fs/promises'
import { join } from 'path'
import { Product } from '@/data/products'
import { getSBISPrices, getSBISPricesV1 } from '@/lib/sbis-prices'
import {
  getSBISStock,
  getSBISCompanies,
  getSBISCompanyWarehouses,
  getSBISPoints
} from '@/lib/sbis-stock'
import {
  detectCategory,
  detectSubcategory,
  generateProductId,
  generateDescription,
  generateFeatures
} from '@/lib/product-categorizer'
import {
  isAllowedFolderName,
  isAllowedProductName,
  shouldImportSbisItem,
} from '@/lib/sbis-import-filter'
import { downloadFirstSbisImage } from '@/lib/sbis-images'
import {
  isImportJobRunning,
  readImportStatus,
  setImportJob,
  writeImportStatus,
} from '@/lib/sbis-import-status'

export const dynamic = 'force-dynamic'
export const runtime = 'nodejs'
export const maxDuration = 1800 // Увеличиваем таймаут до 30 минут (1800 секунд) для длительного импорта

const productsJsonPath = join(process.cwd(), 'data', 'products.json')

/**
 * API endpoint для загрузки товаров из СБИС (allowlist-группы).
 *
 * GET  /api/sbis/products/import — статус импорта (для прогресс-бара)
 * POST /api/sbis/products/import — запуск в фоне (не рвётся при закрытии вкладки)
 *
 * Body (опционально для POST):
 * {
 *   "priceListId": 15,
 *   "force": false
 * }
 */

export async function GET() {
  return NextResponse.json(await readImportStatus())
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({}))
  const current = await readImportStatus()

  if (isImportJobRunning()) {
    return NextResponse.json(
      {
        error: 'Импорт уже выполняется',
        status: current,
      },
      { status: 409 }
    )
  }

  // Статус "running" без живой задачи после рестарта — разрешаем новый запуск
  if (current.status === 'running') {
    const ageMs = current.startedAt ? Date.now() - Date.parse(current.startedAt) : Infinity
    if (Number.isFinite(ageMs) && ageMs < 60_000) {
      return NextResponse.json(
        {
          error: 'Импорт уже выполняется',
          status: current,
        },
        { status: 409 }
      )
    }
  }

  await writeImportStatus({
    status: 'running',
    phase: 'start',
    percent: 1,
    message: 'Импорт запущен…',
    startedAt: new Date().toISOString(),
    finishedAt: undefined,
    error: undefined,
    stats: undefined,
  })

  const job = handleImport(body).finally(() => {
    setImportJob(undefined)
  })
  setImportJob(job)

  return NextResponse.json({
    started: true,
    status: await readImportStatus(),
  })
}

async function handleImport(body: { priceListId?: number; warehouseName?: string; force?: boolean }) {
  let backupPath: string | null = null // Для восстановления при ошибке

  const progress = async (percent: number, phase: string, message: string) => {
    await writeImportStatus({
      status: 'running',
      percent: Math.max(0, Math.min(99, Math.round(percent))),
      phase,
      message,
    })
  }
  
  try {
    
    const SBIS_PRICE_LIST_ID = parseInt(
      process.env.SBIS_PRICE_LIST_ID || 
      (body.priceListId ? String(body.priceListId) : '') || 
      '15'
    )
    const force = body.force || false

    console.log('[SBIS Import] ==========================================')
    console.log('[SBIS Import] ====== НАЧАЛО ИМПОРТА ТОВАРОВ ======')
    console.log('[SBIS Import] ==========================================')
    console.log('[SBIS Import] Начало автоматической загрузки товаров...')
    console.log(`[SBIS Import] Прайс-лист: ${SBIS_PRICE_LIST_ID}`)
    console.log(`[SBIS Import] Ищем склады: "Филиал в г. Владивосток" и "Инженерный"`)

    await progress(3, 'companies', 'Получение компаний из СБИС…')

    // 1. Получаем список компаний
    console.log('[SBIS Import] Получение списка компаний...')
    const companies = await getSBISCompanies()
    if (companies.length === 0) {
      throw new Error('Не найдено компаний в СБИС')
    }
    
    const companyId = companies[0].id
    console.log(`[SBIS Import] Используется компания: ${companies[0].name} (ID: ${companyId})`)
    
    // 2. Получаем список складов компании
    console.log(`[SBIS Import] Получение списка складов компании ${companyId}...`)
    await progress(8, 'warehouses', 'Получение складов…')
    const warehouses = await getSBISCompanyWarehouses(companyId)
    
    // Ищем конкретные склады по названию: "Филиал в г. Владивосток" и "Инженерный"
    const targetWarehouseNames = ['Филиал в г. Владивосток', 'Инженерный']
    const targetWarehouses = warehouses.filter(w => {
      // Точное совпадение по названию
      return targetWarehouseNames.includes(w.name)
    })
    
    if (targetWarehouses.length === 0) {
      throw new Error(`Склады "${targetWarehouseNames.join('" и "')}" не найдены. Доступные склады: ${warehouses.map(w => w.name).join(', ')}`)
    }
    
    console.log(`[SBIS Import] Найдено складов: ${targetWarehouses.length}`)
    for (const wh of targetWarehouses) {
      console.log(`[SBIS Import] - ${wh.name} (ID: ${wh.id}, адрес: ${(wh as any).address || 'не указан'})`)
    }
    
    // ВАЖНО: pointId - это ID точки продаж, а не склада!
    // Для получения товаров не используем pointId (получаем все товары из прайс-листа)
    // Для получения остатков используем ID складов в отдельном запросе
    const warehouseIds = targetWarehouses.map(w => w.id) // ID всех складов для получения остатков
    const primaryWarehouse = targetWarehouses[0] // Первый склад для сохранения в sbisWarehouseId
    
    console.log(`[SBIS Import] Склады для получения остатков: ${targetWarehouses.map(w => `${w.name} (${w.id})`).join(', ')}`)
    
    // 2.5. Получаем точки продаж (pointId нужен для API v1)
    console.log(`[SBIS Import] Получение списка точек продаж...`)
    let pointId: number | undefined = undefined
    try {
      const points = await getSBISPoints()
      if (points.length > 0) {
        pointId = points[0].id
        console.log(`[SBIS Import] Найдено точек продаж: ${points.length}`)
        for (const point of points) {
          console.log(`[SBIS Import] - ${point.name} (ID: ${point.id}, адрес: ${point.address || 'не указан'})`)
        }
      } else {
        console.log(`[SBIS Import] Точки продаж не найдены, продолжаем без pointId`)
      }
    } catch (error) {
      console.warn(`[SBIS Import] Не удалось получить точки продаж:`, error)
    }
    
    // 3. СНАЧАЛА получаем остатки со складов, чтобы знать, какие товары есть на складах
    console.log(`[SBIS Import] ====== НАЧАЛО ФИЛЬТРАЦИИ ПО СКЛАДУ ======`)
    console.log(`[SBIS Import] Получение остатков товаров со складов для фильтрации: ${targetWarehouses.map(w => w.name).join(', ')}...`)
    await progress(15, 'stock', 'Загрузка остатков со складов…')
    console.log(`[SBIS Import] ID складов (числовые): ${warehouseIds.join(', ')}`)
    console.log(`[SBIS Import] Тип ID складов: ${warehouseIds.map(id => typeof id).join(', ')}`)
    console.log(`[SBIS Import] Прайс-лист ID: ${SBIS_PRICE_LIST_ID}`)
    console.log(`[SBIS Import] Компания ID: ${companyId}`)
    
    let productsOnWarehouses: Set<number> = new Set() // ID товаров, которые есть на складах
    try {
      console.log(`[SBIS Import] Вызов getSBISStock с параметрами: priceListIds=[${SBIS_PRICE_LIST_ID}], warehouses=[${warehouseIds.join(', ')}], companies=[${companyId}]`)
      const stockResponse = await getSBISStock(
        [SBIS_PRICE_LIST_ID], // priceListIds
        undefined, // nomenclatures
        warehouseIds, // warehouses - все склады (числовые ID)
        [companyId] // companies
      )
      
      console.log(`[SBIS Import] getSBISStock вернул ${stockResponse.items.length} товаров с остатками`)
      
      // Собираем ID всех товаров, которые есть на складах (даже с остатком 0)
      for (const item of stockResponse.items) {
        const productId = Number(item.id)
        if (!isNaN(productId)) {
          productsOnWarehouses.add(productId)
        } else {
          console.warn(`[SBIS Import] Пропущен товар с невалидным ID: ${item.id}`)
        }
      }
      
      console.log(`[SBIS Import] ====== ФИЛЬТРАЦИЯ ПО СКЛАДУ ======`)
      console.log(`[SBIS Import] Найдено товаров на складах: ${productsOnWarehouses.size}`)
      console.log(`[SBIS Import] Будем загружать только эти товары из прайс-листа`)
      if (productsOnWarehouses.size > 0) {
        const sampleIds = Array.from(productsOnWarehouses).slice(0, 5)
        console.log(`[SBIS Import] Примеры ID товаров на складах: ${sampleIds.join(', ')}`)
      }
    } catch (error) {
      console.error(`[SBIS Import] ====== ОШИБКА ПОЛУЧЕНИЯ ОСТАТКОВ ДЛЯ ФИЛЬТРАЦИИ ======`)
      console.error(`[SBIS Import] Ошибка:`, error)
      console.warn(`[SBIS Import] Продолжаем загрузку всех товаров из прайс-листа (без фильтрации по складу)`)
    }
    
    // 4. Загружаем товары из прайс-листа, но фильтруем только те, что есть на складах
    // Пробуем разные методы:
    // - API v1 с pointId (если есть точка продаж) - должен работать для иерархии
    // - API v2 каталог
    // - API v2 прайс-лист
    console.log(`[SBIS Import] Загрузка товаров из прайс-листа (pointId=${pointId || 'нет'})...`)
    await progress(22, 'catalog', 'Обход каталога СБИС (согласованные группы)…')
    if (productsOnWarehouses.size > 0) {
      console.log(`[SBIS Import] Фильтруем товары: загружаем только те, что есть на складах (${productsOnWarehouses.size} товаров)`)
    }
    
    let allProducts: Array<{ id: string | number; name: string; price: number; code?: string; article?: string; balance?: string | number; images?: string[] }> = []
    let totalApiCalls = 0
    let skippedByAllowlist = 0
    const matchedAllowlistFolders = new Set<string>()
    const allowedFolderIds = new Set<number>()
    
    // Общие переменные для пагинации (определяем ДО всех методов)
    const maxPages = 500 // Для 10773 товаров нужно ~11 страниц по 1000
    
    // Метод 0: API v1 с pointId (если есть точка продаж)
    // Этот API должен возвращать ВСЕ товары из прайс-листа, включая вложенные в папки
    if (pointId) {
      console.log(`[SBIS Import] Метод 0: Загрузка через API v1 с pointId=${pointId}, priceListId=${SBIS_PRICE_LIST_ID}...`)
      let page = 0
      let hasMore = true
      
      while (hasMore && page < maxPages) {
        try {
          totalApiCalls++
          const response = await getSBISPricesV1(
            pointId,
            SBIS_PRICE_LIST_ID,
            page,
            1000
          )
          
          // Фильтруем товары по складу (если есть фильтр)
          let filteredItems = response.items
          if (productsOnWarehouses.size > 0) {
            const beforeFilter = filteredItems.length
            filteredItems = response.items.filter(item => {
              const productId = Number(item.id)
              const hasProduct = productsOnWarehouses.has(productId)
              if (!hasProduct && page === 0) {
                // Логируем первые несколько пропущенных товаров для отладки
                console.log(`[SBIS Import] API v1: товар ${productId} (${item.name?.substring(0, 30)}) не найден на складах`)
              }
              return hasProduct
            })
            if (beforeFilter > filteredItems.length && page === 0) {
              console.log(`[SBIS Import] API v1 стр.${page + 1}: отфильтровано по складу: ${beforeFilter - filteredItems.length} из ${beforeFilter} товаров`)
            }
          }

          // API v1 не отдаёт папки — из плоского списка берём только точечный allowlist (Рутокен и т.п.)
          const beforeAllowlist = filteredItems.length
          filteredItems = filteredItems.filter(item => isAllowedProductName(item.name))
          skippedByAllowlist += beforeAllowlist - filteredItems.length
          if (page === 0) {
            console.log(`[SBIS Import] API v1: группы фильтруем по папкам (метод 1). Здесь оставляем только точечные позиции: ${filteredItems.length} из ${beforeAllowlist}`)
          }
          
          // Дедупликация при добавлении
          const existingIds = new Set(allProducts.map(p => String(p.id)))
          const newItems = filteredItems.filter(item => !existingIds.has(String(item.id)))
          allProducts = [...allProducts, ...newItems]
          
          console.log(`[SBIS Import] API v1 стр.${page + 1}: получено=${response.items.length}, отфильтровано по складу=${filteredItems.length}, новых=${newItems.length}, всего=${allProducts.length}, hasMore=${response.hasMore}`)
          
          hasMore = response.hasMore || response.items.length === 1000
          if (hasMore && response.items.length > 0) {
            page++
            await new Promise(resolve => setTimeout(resolve, 300))
          } else {
            hasMore = false
          }
        } catch (error) {
          console.warn(`[SBIS Import] Ошибка API v1 на странице ${page}:`, error)
          break
        }
      }
      
      console.log(`[SBIS Import] API v1 завершён: ${allProducts.length} товаров`)
    }
    
    // Метод 1: Рекурсивный обход папок через position
    // Запускаем всегда, так как API v1 может не вернуть все товары из вложенных папок
    // Если API v1 уже загрузил товары, дополняем их товарами из папок
    const productsBeforeMethod1 = allProducts.length
    if (productsBeforeMethod1 > 0) {
      console.log(`[SBIS Import] Метод 1: Дополняем товары из папок (уже загружено: ${productsBeforeMethod1})...`)
    } else {
      console.log(`[SBIS Import] Метод 1: Рекурсивный обход папок через position...`)
    }
      
      const processedFolders = new Set<number>()
      const queuedFolderIds = new Set<number>()
      const folderQueue: Array<{ hierarchicalId: number; name: string; depth: number; allowed: boolean; parentId?: number }> = []
      
      // Функция для рекурсивной загрузки из папки (используем стрелочную функцию для совместимости с ES5)
      const loadFromFolder = async (
        folderId: number | undefined,
        folderName: string,
        depth: number = 0,
        allowed: boolean = false,
        parentId?: number
      ): Promise<void> => {
        // Пропускаем папку АРХИВ (в любом регистре)
        const folderNameUpper = folderName.toUpperCase()
        if (folderNameUpper.includes('АРХИВ') || folderNameUpper.includes('ARCHIVE')) {
          console.log(`[SBIS Import] Пропущена папка "${folderName}" (АРХИВ)`)
          return
        }
        
        if (folderId !== undefined && processedFolders.has(folderId)) {
          return // Уже обработали эту папку
        }
        if (folderId !== undefined) {
          processedFolders.add(folderId)
        }

        const folderAllowed = allowed || isAllowedFolderName(folderName)
        if (folderId !== undefined && folderAllowed) {
          allowedFolderIds.add(folderId)
        }
        if (folderAllowed && folderName !== 'Корень') {
          matchedAllowlistFolders.add(folderName)
        }
        
        const indent = '  '.repeat(Math.min(depth, 3))
        console.log(`${indent}[SBIS Import] Загрузка из "${folderName}" (id=${folderId || 'root'}, глубина=${depth}, allowlist=${folderAllowed ? 'да' : 'нет'})...`)
        
        let lastPosition: number | undefined = folderId // Начинаем с ID папки
        let hasMore = true
        let pageCount = 0
        const maxPagesPerFolder = 200 // Увеличиваем для больших папок
        
        while (hasMore && pageCount < maxPagesPerFolder) {
          let response
          let retryCount = 0
          const maxRetries = 3
          
          while (retryCount < maxRetries) {
            try {
              totalApiCalls++
              response = await getSBISPrices(
                SBIS_PRICE_LIST_ID, // Используем прайс-лист
                0,
                undefined,
                undefined,
                undefined,
                1000,
                lastPosition
              )
              break
            } catch (error: any) {
              retryCount++
              if (retryCount >= maxRetries) {
                console.error(`${indent}[SBIS Import] Ошибка после ${maxRetries} попыток:`, error)
                return
              }
              await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 1000))
            }
          }
          
          if (!response) break
          
          // Фильтруем товары (не папки)
          let productsOnPage = response.items.filter(item => !('isParent' in item && (item as any).isParent))
          
          // Фильтруем по складу (если есть фильтр)
          if (productsOnWarehouses.size > 0) {
            const beforeFilter = productsOnPage.length
            productsOnPage = productsOnPage.filter(item => {
              const productId = Number(item.id)
              return productsOnWarehouses.has(productId)
            })
            if (beforeFilter > productsOnPage.length) {
              console.log(`${indent}[SBIS Import] Отфильтровано по складу: ${beforeFilter - productsOnPage.length} товаров`)
            }
          }

          // Сначала регистрируем папки по имени и по родителю — не по «текущему визиту»,
          // иначе пагинация после allowed-папки пометит весь хвост каталога.
          if (response.folders && response.folders.length > 0) {
            const incomingFolders = response.folders.filter((folder) => {
              const folderNameUpper = folder.name.toUpperCase()
              if (folderNameUpper.includes('АРХИВ') || folderNameUpper.includes('ARCHIVE')) {
                console.log(`${indent}[SBIS Import] Пропущена папка "${folder.name}" (АРХИВ)`)
                return false
              }
              return true
            })

            for (const folder of incomingFolders) {
              if (isAllowedFolderName(folder.name)) {
                allowedFolderIds.add(folder.hierarchicalId)
                matchedAllowlistFolders.add(folder.name)
              }
            }

            let grew = true
            while (grew) {
              grew = false
              for (const folder of incomingFolders) {
                if (allowedFolderIds.has(folder.hierarchicalId)) continue
                if (folder.hierarchicalParent != null && allowedFolderIds.has(folder.hierarchicalParent)) {
                  allowedFolderIds.add(folder.hierarchicalId)
                  matchedAllowlistFolders.add(folder.name)
                  grew = true
                }
              }
            }

            for (const folder of incomingFolders) {
              const isDirectChild = folderId === undefined || folder.hierarchicalParent === folderId
              const childAllowed = allowedFolderIds.has(folder.hierarchicalId)
              if (!isDirectChild && !childAllowed) continue
              if (processedFolders.has(folder.hierarchicalId) || queuedFolderIds.has(folder.hierarchicalId)) continue
              queuedFolderIds.add(folder.hierarchicalId)
              folderQueue.push({
                hierarchicalId: folder.hierarchicalId,
                name: folder.name,
                depth: depth + 1,
                allowed: childAllowed,
                parentId: folder.hierarchicalParent
              })
            }
          }

          const beforeAllowlist = productsOnPage.length
          productsOnPage = productsOnPage.filter(item =>
            shouldImportSbisItem(item.name, item.hierarchicalParent, allowedFolderIds)
          )
          const skippedHere = beforeAllowlist - productsOnPage.length
          skippedByAllowlist += skippedHere
          if (skippedHere > 0) {
            console.log(`${indent}[SBIS Import] Вне allowlist, пропущено: ${skippedHere}`)
          }
          
          // Добавляем товары, избегая дубликатов по ID
          const existingIds = new Set(allProducts.map(p => String(p.id)))
          const newProducts = productsOnPage.filter(p => !existingIds.has(String(p.id)))
          allProducts = [...allProducts, ...newProducts]
          
          if (newProducts.length < productsOnPage.length) {
            console.log(`${indent}[SBIS Import] Пропущено дубликатов: ${productsOnPage.length - newProducts.length}`)
          }
          
          console.log(`${indent}[SBIS Import] Стр.${pageCount + 1}: товаров=${productsOnPage.length}, папок=${response.folders?.length || 0}, всего=${allProducts.length}`)
          
          // СБИС пагинирует «после position» по всему каталогу — останавливаемся на соседней папке.
          const sawSibling = parentId != null && (
            (response.folders || []).some((folder) =>
              folder.hierarchicalParent === parentId && folder.hierarchicalId !== folderId
            ) ||
            response.items.some((item) => item.hierarchicalParent === parentId)
          )

          if (sawSibling) {
            hasMore = false
          } else if (response.lastPosition && response.lastPosition !== lastPosition) {
            lastPosition = response.lastPosition
            hasMore = true
            pageCount++
            await new Promise(resolve => setTimeout(resolve, 200))
          } else {
            hasMore = false
          }
        }
      }
      
    // Начинаем с корня
    await loadFromFolder(undefined, 'Корень', 0, false)
      
    // Обрабатываем очередь папок
    console.log(`[SBIS Import] В очереди папок для обработки: ${folderQueue.length}`)
    let foldersProcessed = 0
    while (folderQueue.length > 0 && allProducts.length < 50000) {
      const folder = folderQueue.shift()!
      await loadFromFolder(folder.hierarchicalId, folder.name, folder.depth, folder.allowed, folder.parentId)
      foldersProcessed++
      if (foldersProcessed % 10 === 0) {
        console.log(`[SBIS Import] Обработано папок: ${foldersProcessed}, товаров: ${allProducts.length}, в очереди: ${folderQueue.length}`)
        const folderProgress = 22 + Math.min(45, Math.round((foldersProcessed / Math.max(foldersProcessed + folderQueue.length, 1)) * 45))
        await progress(
          folderProgress,
          'catalog',
          `Обход папок СБИС: ${foldersProcessed} готово, в очереди ${folderQueue.length}, товаров ${allProducts.length}…`
        )
      }
      await new Promise(resolve => setTimeout(resolve, 100)) // Небольшая задержка между папками
    }
    
    const productsAfterMethod1 = allProducts.length
    const addedByMethod1 = productsAfterMethod1 - productsBeforeMethod1
    console.log(`[SBIS Import] Рекурсивный обход завершён: ${productsAfterMethod1} товаров (добавлено методом 1: ${addedByMethod1}), обработано папок: ${processedFolders.size}, в очереди осталось: ${folderQueue.length}`)
    
    if (folderQueue.length > 0) {
      console.warn(`[SBIS Import] ВНИМАНИЕ: Осталось ${folderQueue.length} необработанных папок! Возможно, достигнут лимит товаров.`)
    }
    
    // Методы 2/3 (полный каталог без папок) отключены: иначе allowlist легко обойти при <100 позициях.
    console.log(`[SBIS Import] Загрузка завершена:`)
    console.log(`[SBIS Import] - Товаров после allowlist: ${allProducts.length}`)
    console.log(`[SBIS Import] - Пропущено вне групп: ${skippedByAllowlist}`)
    console.log(`[SBIS Import] - API вызовов: ${totalApiCalls}`)
    
    // 5. Получаем остатки товаров со всех складов "Толстого 32А"
    // Если уже получили остатки для фильтрации, используем их, иначе получаем заново
    let stockMap = new Map<number, number>()
    let stockResponse: any = null
    
    if (productsOnWarehouses.size > 0) {
      // Используем уже полученные остатки для фильтрации
      console.log(`[SBIS Import] Используем уже полученные остатки для сохранения (${productsOnWarehouses.size} товаров)`)
      // Получаем остатки еще раз для точных значений (на случай, если они изменились)
      stockResponse = await getSBISStock(
        [SBIS_PRICE_LIST_ID], // priceListIds
        undefined, // nomenclatures
        warehouseIds, // warehouses - все склады "Толстого 32А"
        [companyId] // companies
      )
    } else {
      // Если не получили остатки для фильтрации, получаем их сейчас
      console.log(`[SBIS Import] Получение остатков товаров со складов: ${targetWarehouses.map(w => w.name).join(', ')}...`)
      console.log(`[SBIS Import] ID складов для остатков: ${warehouseIds.join(', ')}`)
      
      stockResponse = await getSBISStock(
        [SBIS_PRICE_LIST_ID], // priceListIds
        undefined, // nomenclatures
        warehouseIds, // warehouses - все склады "Толстого 32А"
        [companyId] // companies
      )
    }
    
    // Суммируем остатки по всем складам для каждого товара
    for (const item of stockResponse.items) {
      const productId = Number(item.id)
      const currentStock = stockMap.get(productId) || 0
      stockMap.set(productId, currentStock + item.stock)
    }
    
    console.log(`[SBIS Import] Получено остатков (сумма по всем складам): ${stockMap.size}`)
    
    // 5. Загружаем существующие товары и создаем бэкап
    let existingProducts: Product[] = []
    try {
      const content = await readFile(productsJsonPath, 'utf-8')
      existingProducts = JSON.parse(content)
      
      // Создаем бэкап перед импортом
      backupPath = productsJsonPath + '.backup.' + Date.now()
      try {
        await writeFile(backupPath, content, 'utf-8')
        console.log(`[SBIS Import] Создан бэкап: ${backupPath}`)
      } catch (backupError) {
        console.warn(`[SBIS Import] Не удалось создать бэкап:`, backupError)
        backupPath = null
      }
    } catch {
      existingProducts = []
      console.log(`[SBIS Import] Файл products.json не найден, создаем новый`)
    }
    
    console.log(`[SBIS Import] Существующих товаров: ${existingProducts.length}`)
    
    // 6. Создаем/обновляем товары
    const now = new Date().toISOString()
    const createdProducts: Product[] = []
    const updatedProducts: Product[] = []
    const skippedProducts: string[] = []
    
    console.log(`[SBIS Import] Начинаем обработку ${allProducts.length} товаров из СБИС...`)
    await progress(70, 'process', `Обработка товаров: 0 / ${allProducts.length}…`)
    let processedCount = 0
    let skippedNoPrice = 0
    
    // ВАЖНО: Удаляем дубликаты из allProducts перед обработкой
    // Используем Set для отслеживания уникальных товаров по ID или коду
    const uniqueProducts = new Map<string | number, typeof allProducts[0]>()
    for (const sbisProduct of allProducts) {
      // Используем ID или код как ключ для уникальности
      const key = sbisProduct.code || sbisProduct.id
      if (!uniqueProducts.has(key)) {
        uniqueProducts.set(key, sbisProduct)
      }
    }
    const deduplicatedProducts = Array.from(uniqueProducts.values())
    console.log(`[SBIS Import] После удаления дубликатов: ${deduplicatedProducts.length} уникальных товаров (было: ${allProducts.length})`)
    
    for (const sbisProduct of deduplicatedProducts) {
      processedCount++
      
      // Пропускаем папки/категории (товары без цены)
      if (!sbisProduct.price || sbisProduct.price <= 0) {
        skippedNoPrice++
        if (processedCount <= 10 || processedCount % 50 === 0) {
          console.log(`[SBIS Import] Пропущен товар без цены: ${sbisProduct.name} (цена: ${sbisProduct.price}, ${processedCount}/${deduplicatedProducts.length})`)
        }
        continue
      }
      
      // Определяем категорию и подкатегорию
      const category = detectCategory(sbisProduct.name)
      const subcategory = detectSubcategory(sbisProduct.name, category)
      
      // Логируем товары, которые могут быть неправильно категоризированы
      // (попали в equipment по умолчанию, но название не содержит явных признаков оборудования)
      if (category === 'equipment' && processedCount <= 100) {
        const nameLower = sbisProduct.name.toLowerCase()
        const hasEquipmentKeywords = ['касса', 'принтер', 'сканер', 'весы', 'терминал', 'регистратор', 
          'фискальный', 'pos', 'тсд', 'эквайринг', 'ящик', 'drawer', 'printer', 'scanner', 
          'equipment', 'hardware', 'оборудование'].some(kw => nameLower.includes(kw))
        
        if (!hasEquipmentKeywords && processedCount % 20 === 0) {
          console.log(`[SBIS Import] ВНИМАНИЕ: Товар "${sbisProduct.name}" попал в категорию "equipment" по умолчанию. Возможно, нужна ручная проверка категории.`)
        }
      }
      
      // Генерируем ID товара
      const productId = generateProductId(sbisProduct.name, sbisProduct.code)
      
      // Проверяем, существует ли товар
      const existingProduct = existingProducts.find(p => 
        p.id === productId || 
        p.sbisId === String(sbisProduct.id) || 
        (sbisProduct.code && p.sbisId === sbisProduct.code) ||
        (sbisProduct.code && p.sbisId === String(sbisProduct.id))
      )
      
      // Получаем остаток (только для товаров, не для услуг)
      const stock = category !== 'services' ? (stockMap.get(Number(sbisProduct.id)) || 0) : undefined

      let image = existingProduct?.image
      let images = existingProduct?.images
      if (!image && sbisProduct.images && sbisProduct.images.length > 0) {
        const downloaded = await downloadFirstSbisImage(sbisProduct.images, productId)
        if (downloaded) {
          image = downloaded
          images = existingProduct?.images?.length ? existingProduct.images : [downloaded]
        }
      }
      
      const productData: Product = {
        id: productId,
        name: sbisProduct.name,
        category,
        subcategory,
        price: sbisProduct.price,
        description: existingProduct?.description || generateDescription(sbisProduct.name, category),
        features: existingProduct?.features || generateFeatures(sbisProduct.name, category),
        specifications: existingProduct?.specifications || {},
        // СБИС данные
        sbisId: sbisProduct.code || String(sbisProduct.id),
        sbisPriceListId: SBIS_PRICE_LIST_ID,
        priceUpdatedAt: now,
        // Для услуг не устанавливаем stock и inStock
        ...(category !== 'services' ? {
          stock: stock,
          inStock: stock !== undefined && stock > 0,
          stockUpdatedAt: now,
        } : {}),
        sbisWarehouseId: primaryWarehouse.uuid || String(primaryWarehouse.id), // Сохраняем ID основного склада
        image,
        images,
        createdAt: existingProduct?.createdAt || now,
      }
      
      if (existingProduct) {
        // Обновляем существующий товар
        const index = existingProducts.findIndex(p => p.id === productId)
        if (index === -1) {
          console.error(`[SBIS Import] ОШИБКА: Товар найден, но индекс не найден: ${productId}`)
          // Если индекс не найден, создаем новый товар
          existingProducts.push(productData)
          createdProducts.push(productData)
        } else {
          if (force) {
            // Обновляем существующий товар полностью
            existingProducts[index] = productData
            updatedProducts.push(productData)
          } else {
            // Обновляем только цены и остатки (для услуг не обновляем stock/inStock)
            const updateData: Partial<Product> = {
              price: productData.price,
              priceUpdatedAt: productData.priceUpdatedAt,
              sbisId: productData.sbisId,
              sbisPriceListId: productData.sbisPriceListId,
              sbisWarehouseId: productData.sbisWarehouseId
            }

            if (!existingProducts[index].image && image) {
              updateData.image = image
              updateData.images = images
            }
            
            // Для услуг не обновляем stock и inStock
            if (category !== 'services') {
              updateData.stock = productData.stock
              updateData.inStock = productData.inStock
              updateData.stockUpdatedAt = productData.stockUpdatedAt
            }
            
            existingProducts[index] = {
              ...existingProducts[index],
              ...updateData
            }
            updatedProducts.push(existingProducts[index])
          }
        }
      } else {
        // Создаем новый товар
        existingProducts.push(productData)
        createdProducts.push(productData)
        if (createdProducts.length <= 10 || createdProducts.length % 10 === 0) {
          console.log(`[SBIS Import] Создан новый товар #${createdProducts.length}: ${productData.name} (ID: ${productId}, цена: ${productData.price}, категория: ${category})`)
        }
      }
      
      // Логируем каждые 50 обработанных товаров
      if (processedCount % 50 === 0) {
        console.log(`[SBIS Import] Обработано: ${processedCount}/${deduplicatedProducts.length}, создано: ${createdProducts.length}, обновлено: ${updatedProducts.length}, пропущено без цены: ${skippedNoPrice}`)
        const processProgress = 70 + Math.round((processedCount / Math.max(deduplicatedProducts.length, 1)) * 25)
        await progress(
          processProgress,
          'process',
          `Обработка: ${processedCount}/${deduplicatedProducts.length} (новых ${createdProducts.length}, обновлено ${updatedProducts.length})…`
        )
      }
    }
    
    // 7. Сохраняем товары
    console.log(`[SBIS Import] Сохранение товаров в файл: ${productsJsonPath}`)
    await progress(97, 'save', 'Сохранение каталога…')
    console.log(`[SBIS Import] Всего товаров для сохранения: ${existingProducts.length}`)
    console.log(`[SBIS Import] - Создано новых: ${createdProducts.length}`)
    console.log(`[SBIS Import] - Обновлено существующих: ${updatedProducts.length}`)
    console.log(`[SBIS Import] - Пропущено без цены: ${skippedNoPrice}`)
    
    try {
      await writeFile(productsJsonPath, JSON.stringify(existingProducts, null, 2), 'utf-8')
      console.log(`[SBIS Import] Файл успешно сохранен: ${productsJsonPath}`)
      console.log(`[SBIS Import] Размер файла: ${JSON.stringify(existingProducts).length} байт`)
    } catch (error) {
      console.error(`[SBIS Import] ОШИБКА при сохранении файла:`, error)
      throw error
    }
    
    console.log(`[SBIS Import] Импорт завершен:`)
    console.log(`[SBIS Import] - Создано товаров: ${createdProducts.length}`)
    console.log(`[SBIS Import] - Обновлено товаров: ${updatedProducts.length}`)
    
    // Статистика по категориям
    const categoryStats: Record<string, number> = {}
    for (const product of [...createdProducts, ...updatedProducts]) {
      categoryStats[product.category] = (categoryStats[product.category] || 0) + 1
    }

    const stats = {
      total: allProducts.length,
      unique: deduplicatedProducts.length,
      created: createdProducts.length,
      updated: updatedProducts.length,
      skipped: skippedNoPrice,
      skippedNoPrice: skippedNoPrice,
      skippedByAllowlist,
      allowlistFolders: Array.from(matchedAllowlistFolders),
      categories: categoryStats,
      warehouses: targetWarehouses.map(w => ({
        id: w.id,
        name: w.name,
        uuid: w.uuid,
        address: (w as any).address
      })),
      priceListId: SBIS_PRICE_LIST_ID,
      importedAt: now
    }

    await writeImportStatus({
      status: 'done',
      phase: 'done',
      percent: 100,
      message: `Готово: создано ${createdProducts.length}, обновлено ${updatedProducts.length}`,
      finishedAt: new Date().toISOString(),
      stats,
      error: undefined,
    })
  } catch (error) {
    console.error('[SBIS Import] Ошибка импорта товаров:', error)
    
    // Пытаемся восстановить из бэкапа, если он был создан
    if (backupPath) {
      try {
        const backupContent = await readFile(backupPath, 'utf-8')
        await writeFile(productsJsonPath, backupContent, 'utf-8')
        console.log(`[SBIS Import] Данные восстановлены из бэкапа: ${backupPath}`)
      } catch (restoreError) {
        console.error(`[SBIS Import] Не удалось восстановить из бэкапа:`, restoreError)
      }
    }

    await writeImportStatus({
      status: 'error',
      phase: 'error',
      percent: 100,
      message: backupPath
        ? 'Ошибка импорта. Данные восстановлены из бэкапа.'
        : 'Ошибка импорта. Данные не были изменены.',
      finishedAt: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Неизвестная ошибка',
    })
  }
}
