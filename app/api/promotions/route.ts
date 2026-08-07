import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'

interface Promotion {
  id: number
  title: string
  description: string
  date: string
  validUntil: string
  badge?: string
  image: string
  productName?: string
}

// Admin edits live on the server — never bake this JSON into the build
export const dynamic = 'force-dynamic'
export const revalidate = 0

const promotionsFilePath = join(process.cwd(), 'data', 'promotions.json')

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

// Публичный endpoint для получения акций
export async function GET() {
  try {
    let promotions: Promotion[] = []
    try {
      const content = await readFile(promotionsFilePath, 'utf-8')
      promotions = JSON.parse(content)
      if (!Array.isArray(promotions)) {
        promotions = []
      }
    } catch {
      // Файл не существует, возвращаем пустой массив
    }
    return NextResponse.json({ promotions }, { headers: noStoreHeaders })
  } catch (error) {
    console.error('Error reading promotions:', error)
    return NextResponse.json({ promotions: [] }, { headers: noStoreHeaders })
  }
}
