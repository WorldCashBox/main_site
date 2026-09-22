import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminAuthenticated } from '@/lib/office-auth'
import {
  assertUniqueCategoryId,
  getCategoriesServer,
  nextCategoryOrder,
  saveCategoriesServer,
} from '@/lib/categories-server'
import { Category } from '@/lib/categories-types'
import { isCmsCatalogWriteRetired } from '@/lib/cms-catalog-public'

async function checkAuth() {
  return await isAdminAuthenticated()
}

const retiredResponse = () =>
  NextResponse.json(
    {
      error: 'legacy_catalog_read_only',
      message:
        'Public catalog is served from Sites CMS. Edit catalog data in Sites, then pin the new catalog release.',
    },
    { status: 409 },
  )

export async function GET() {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const categories = await getCategoriesServer()
    return NextResponse.json({ categories })
  } catch (error) {
    console.error('Error reading categories:', error)
    return NextResponse.json({ error: 'Failed to read categories' }, { status: 500 })
  }
}

export async function POST(request: NextRequest) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsCatalogWriteRetired()) {
    return retiredResponse()
  }

  try {
    const body = await request.json()
    const id = typeof body.id === 'string' ? body.id.trim().toLowerCase() : ''
    const name = typeof body.name === 'string' ? body.name.trim() : ''
    const icon = typeof body.icon === 'string' && body.icon.trim() ? body.icon.trim() : '📦'

    if (!id || !name) {
      return NextResponse.json({ error: 'id and name are required' }, { status: 400 })
    }

    const categories = await getCategoriesServer()
    try {
      assertUniqueCategoryId(categories, id)
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 400 })
    }

    const category: Category = {
      id,
      name,
      icon,
      order: typeof body.order === 'number' ? body.order : nextCategoryOrder(categories),
      subcategories: [],
    }

    categories.push(category)
    await saveCategoriesServer(categories)

    return NextResponse.json({ category }, { status: 201 })
  } catch (error) {
    console.error('Error creating category:', error)
    return NextResponse.json({ error: 'Failed to create category' }, { status: 500 })
  }
}
