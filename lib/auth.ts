import { redirect } from 'next/navigation'
import { isAdminAuthenticated, officeLoginUrl } from '@/lib/office-auth'

export async function requireAuth() {
  if (await isAdminAuthenticated()) return
  redirect(officeLoginUrl('https://worldcashbox.ru/admin'))
}
