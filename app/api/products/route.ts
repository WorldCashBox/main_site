import { NextResponse } from 'next/server'
import { getProductsServer } from '@/lib/products-server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

const noStoreHeaders = {
  'Cache-Control': 'no-store, no-cache, must-revalidate, proxy-revalidate',
  Pragma: 'no-cache',
  Expires: '0',
}

export async function GET() {
  try {
    const products = await getProductsServer()
    return NextResponse.json({ products }, { headers: noStoreHeaders })
  } catch (error) {
    console.error('Error reading products:', error)
    return NextResponse.json({ products: [] }, { headers: noStoreHeaders })
  }
}
