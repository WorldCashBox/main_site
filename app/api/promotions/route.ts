import { NextResponse } from 'next/server'
import { readFile } from 'fs/promises'
import { join } from 'path'
import { resolvePublicRenderSource } from '@/lib/cms-public'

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

export const dynamic = 'force-dynamic'
export const revalidate = 0

const promotionsFilePath = join(process.cwd(), 'data', 'promotions.json')

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

async function readLegacyPromotions(): Promise<Promotion[]> {
  try {
    const content = await readFile(promotionsFilePath, 'utf-8')
    const promotions = JSON.parse(content)
    return Array.isArray(promotions) ? promotions : []
  } catch {
    return []
  }
}

export async function GET() {
  try {
    const source = await resolvePublicRenderSource()
    if (source.kind === 'cms') {
      const promotions = source.model.promotions.map(
        ({ order: _order, ...promotion }) => promotion,
      )
      return NextResponse.json({ promotions }, { headers: noStoreHeaders })
    }

    const promotions = await readLegacyPromotions()
    return NextResponse.json({ promotions }, { headers: noStoreHeaders })
  } catch (error) {
    console.error('Error reading promotions:', error)
    return NextResponse.json({ promotions: [] }, { headers: noStoreHeaders })
  }
}
