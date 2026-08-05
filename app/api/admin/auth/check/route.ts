import { NextResponse } from 'next/server'
import { isAdminAuthenticated } from '@/lib/office-auth'

export async function GET() {
  try {
    if (await isAdminAuthenticated()) {
      return NextResponse.json({ authenticated: true })
    }
    return NextResponse.json({ authenticated: false }, { status: 401 })
  } catch {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
