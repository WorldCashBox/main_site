import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminAuthenticated } from '@/lib/office-auth'
import {
  assertUniqueSubcategoryId,
  countProductsBySubcategory,
  findCategory,
  findSubcategory,
  getCategoriesServer,
  remapProductSubcategory,
  saveCategoriesServer,
} from '@/lib/categories-server'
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

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string; subId: string }> }
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsCatalogWriteRetired()) {
    return retiredResponse()
  }

  try {
    const { id: categoryId, subId: currentSubId } = await params
    const body = await request.json()
    const categories = await getCategoriesServer()
    const category = findCategory(categories, categoryId)

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const subcategory = findSubcategory(category, currentSubId)
    if (!subcategory) {
      return NextResponse.json({ error: 'Subcategory not found' }, { status: 404 })
    }

    const newId =
      typeof body.id === 'string' && body.id.trim()
        ? body.id.trim().toLowerCase()
        : currentSubId

    if (newId !== currentSubId) {
      try {
        assertUniqueSubcategoryId(category, newId, currentSubId)
      } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 400 })
      }
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      subcategory.name = body.name.trim()
    }
    if (typeof body.order === 'number') {
      subcategory.order = body.order
    }

    if (newId !== currentSubId) {
      subcategory.id = newId
      await remapProductSubcategory(categoryId, currentSubId, newId)
    }

    await saveCategoriesServer(categories)
    return NextResponse.json({ subcategory })
  } catch (error) {
    console.error('Error updating subcategory:', error)
    return NextResponse.json({ error: 'Failed to update subcategory' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string; subId: string }> }
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsCatalogWriteRetired()) {
    return retiredResponse()
  }

  try {
    const { id: categoryId, subId } = await params
    const categories = await getCategoriesServer()
    const category = findCategory(categories, categoryId)

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const index = category.subcategories.findIndex((s) => s.id === subId)
    if (index === -1) {
      return NextResponse.json({ error: 'Subcategory not found' }, { status: 404 })
    }

    const productCount = await countProductsBySubcategory(categoryId, subId)
    if (productCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete subcategory: ${productCount} product(s) still use it`,
          productCount,
        },
        { status: 409 }
      )
    }

    category.subcategories.splice(index, 1)
    await saveCategoriesServer(categories)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting subcategory:', error)
    return NextResponse.json({ error: 'Failed to delete subcategory' }, { status: 500 })
  }
}
