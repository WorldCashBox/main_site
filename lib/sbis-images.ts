import { mkdir, writeFile } from 'fs/promises'
import { join } from 'path'
import { getSBISAccessToken } from '@/lib/sbis-prices'

function resolveSbisImageUrl(imageRef: string): string | null {
  const ref = imageRef.trim()
  if (!ref) return null
  if (ref.startsWith('http://') || ref.startsWith('https://')) return ref
  const path = ref.startsWith('/') ? ref : `/${ref}`
  return `https://api.sbis.ru/retail${path}`
}

function extensionFromContentType(contentType: string | null): string {
  if (!contentType) return 'jpg'
  if (contentType.includes('png')) return 'png'
  if (contentType.includes('webp')) return 'webp'
  if (contentType.includes('gif')) return 'gif'
  if (contentType.includes('jpeg') || contentType.includes('jpg')) return 'jpg'
  return 'jpg'
}

function safeFileStem(productId: string): string {
  return productId.replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 80) || 'product'
}

/**
 * Скачивает первое доступное фото из СБИС. Ошибки не роняют импорт.
 */
export async function downloadFirstSbisImage(
  imageRefs: string[] | undefined,
  productId: string
): Promise<string | undefined> {
  if (!imageRefs || imageRefs.length === 0) return undefined

  const accessToken = getSBISAccessToken()
  const uploadDir = join(process.cwd(), 'public', 'images', 'products', 'sbis')
  await mkdir(uploadDir, { recursive: true })

  for (const imageRef of imageRefs.slice(0, 3)) {
    const url = resolveSbisImageUrl(imageRef)
    if (!url) continue

    try {
      const controller = new AbortController()
      const timeout = setTimeout(() => controller.abort(), 15000)
      const response = await fetch(url, {
        method: 'GET',
        headers: { 'X-SBISAccessToken': accessToken },
        signal: controller.signal,
      })
      clearTimeout(timeout)

      if (!response.ok) {
        console.warn(`[SBIS Import] Фото не скачалось (${response.status}): ${productId}`)
        continue
      }

      const contentType = response.headers.get('content-type')
      if (contentType && !contentType.startsWith('image/')) {
        continue
      }

      const buffer = Buffer.from(await response.arrayBuffer())
      if (buffer.length < 100) continue

      const ext = extensionFromContentType(contentType)
      const fileName = `${Date.now()}_${safeFileStem(productId)}.${ext}`
      await writeFile(join(uploadDir, fileName), buffer)
      return `/images/products/sbis/${fileName}`
    } catch (error) {
      console.warn(`[SBIS Import] Не удалось скачать фото для ${productId}:`, error)
    }
  }

  return undefined
}
