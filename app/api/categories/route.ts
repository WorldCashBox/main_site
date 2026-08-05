import { NextResponse } from 'next/server'
import { getCategoriesServer } from '@/lib/categories-server'

export async function GET() {
  try {
    const categories = await getCategoriesServer()
    return NextResponse.json({ categories })
  } catch (error) {
    console.error('Error reading categories:', error)
    return NextResponse.json({ error: 'Failed to read categories' }, { status: 500 })
  }
}
