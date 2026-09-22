import { NextRequest, NextResponse } from 'next/server'
import { readFile, writeFile } from 'fs/promises'
import { join } from 'path'
import { isAdminAuthenticated } from '@/lib/office-auth'
import { isCmsPublicWriteRetired, resolvePublicRenderSource } from '@/lib/cms-public'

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

async function checkAuth() {
  return await isAdminAuthenticated()
}

const promotionsFilePath = join(process.cwd(), 'data', 'promotions.json')

const retiredResponse = () =>
  NextResponse.json(
    {
      error: 'legacy_promotions_read_only',
      message:
        'Public promotions are served from Sites CMS. Edit and publish promotions in Sites, then pin the new release.',
    },
    { status: 409 },
  )

export async function GET() {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const source = await resolvePublicRenderSource()
    if (source.kind === 'cms') {
      const promotions = source.model.promotions.map(
        ({ order: _order, ...promotion }) => promotion,
      )
      return NextResponse.json({ promotions, source: 'cms' })
    }

    let promotions: Promotion[] = []
    try {
      const content = await readFile(promotionsFilePath, 'utf-8')
      promotions = JSON.parse(content)
    } catch {
      // missing file → empty
    }
    return NextResponse.json({ promotions, source: 'legacy' })
  } catch (error) {
    console.error('Error reading promotions:', error)
    return NextResponse.json({ error: 'Failed to read promotions' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsPublicWriteRetired()) {
    return retiredResponse()
  }

  try {
    const promotion: Promotion = await request.json()

    let promotions: Promotion[] = []
    try {
      const content = await readFile(promotionsFilePath, 'utf-8')
      promotions = JSON.parse(content)
    } catch {
      // missing file
    }

    if (!promotion.id) {
      promotion.id =
        promotions.length > 0 ? Math.max(...promotions.map((p) => p.id)) + 1 : 1
    }

    promotions.push(promotion)
    await writeFile(promotionsFilePath, JSON.stringify(promotions, null, 2), 'utf-8')

    return NextResponse.json({ success: true, promotion })
  } catch (error) {
    console.error('Error creating promotion:', error)
    return NextResponse.json({ error: 'Failed to create promotion' }, { status: 500 })
  }
}
