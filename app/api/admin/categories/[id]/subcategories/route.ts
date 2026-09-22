import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminAuthenticated } from '@/lib/office-auth'
import {
  assertUniqueSubcategoryId,
  findCategory,
  getCategoriesServer,
  nextSubcategoryOrder,
  saveCategoriesServer,
} from '@/lib/categories-server'
import { CategorySubcategory } from '@/lib/categories-types'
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

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsCatalogWriteRetired()) {
    return retiredResponse()
  }

  try {
    const { id: categoryId } = await params
    const body = await request.json()
    const subId = typeof body.id === 'string' ? body.id.trim().toLowerCase() : ''
    const name = typeof body.name === 'string' ? body.name.trim() : ''

    if (!subId || !name) {
      return NextResponse.json({ error: 'id and name are required' }, { status: 400 })
    }

    const categories = await getCategoriesServer()
    const category = findCategory(categories, categoryId)

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    try {
      assertUniqueSubcategoryId(category, subId)
    } catch (e: any) {
      return NextResponse.json({ error: e.message }, { status: 400 })
    }

    const subcategory: CategorySubcategory = {
      id: subId,
      name,
      order:
        typeof body.order === 'number' ? body.order : nextSubcategoryOrder(category),
    }

    category.subcategories.push(subcategory)
    await saveCategoriesServer(categories)

    return NextResponse.json({ subcategory }, { status: 201 })
  } catch (error) {
    console.error('Error creating subcategory:', error)
    return NextResponse.json({ error: 'Failed to create subcategory' }, { status: 500 })
  }
}
