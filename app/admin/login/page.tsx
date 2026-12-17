import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AdminAuthForm } from '@/components/tickets/admin-auth-form'
import { getAdminSession } from '@/lib/admin-auth'

export const dynamic = 'force-dynamic'

export default async function AdminLoginPage() {
  const session = await getAdminSession(await headers())
  if (session) redirect('/admin')

  return <AdminAuthForm />
}
