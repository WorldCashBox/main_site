import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import { isAdminAuthenticated } from '@/lib/office-auth'
import {
  assertUniqueCategoryId,
  countProductsByCategory,
  findCategory,
  getCategoriesServer,
  remapProductCategory,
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
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsCatalogWriteRetired()) {
    return retiredResponse()
  }

  try {
    const { id: currentId } = await params
    const body = await request.json()
    const categories = await getCategoriesServer()
    const category = findCategory(categories, currentId)

    if (!category) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const newId =
      typeof body.id === 'string' && body.id.trim()
        ? body.id.trim().toLowerCase()
        : currentId

    if (newId !== currentId) {
      try {
        assertUniqueCategoryId(categories, newId, currentId)
      } catch (e: any) {
        return NextResponse.json({ error: e.message }, { status: 400 })
      }
    }

    if (typeof body.name === 'string' && body.name.trim()) {
      category.name = body.name.trim()
    }
    if (typeof body.icon === 'string') {
      category.icon = body.icon.trim() || category.icon
    }
    if (typeof body.order === 'number') {
      category.order = body.order
    }

    if (newId !== currentId) {
      category.id = newId
      await remapProductCategory(currentId, newId)
    }

    await saveCategoriesServer(categories)
    return NextResponse.json({ category })
  } catch (error) {
    console.error('Error updating category:', error)
    return NextResponse.json({ error: 'Failed to update category' }, { status: 500 })
  }
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  if (!(await checkAuth())) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (isCmsCatalogWriteRetired()) {
    return retiredResponse()
  }

  try {
    const { id } = await params
    const categories = await getCategoriesServer()
    const index = categories.findIndex((c) => c.id === id)

    if (index === -1) {
      return NextResponse.json({ error: 'Category not found' }, { status: 404 })
    }

    const productCount = await countProductsByCategory(id)
    if (productCount > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete category: ${productCount} product(s) still use it`,
          productCount,
        },
        { status: 409 }
      )
    }

    categories.splice(index, 1)
    await saveCategoriesServer(categories)
    return NextResponse.json({ success: true })
  } catch (error) {
    console.error('Error deleting category:', error)
    return NextResponse.json({ error: 'Failed to delete category' }, { status: 500 })
  }
}
