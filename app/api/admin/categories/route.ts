import { NextRequest, NextResponse } from 'next/server'
import { cookies } from 'next/headers'
import {
  assertUniqueCategoryId,
  getCategoriesServer,
  nextCategoryOrder,
  saveCategoriesServer,
} from '@/lib/categories-server'
import { Category } from '@/lib/categories-types'

async function checkAuth() {
  const cookieStore = await cookies()
  const token = cookieStore.get('admin_token')
  return !!token
}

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
