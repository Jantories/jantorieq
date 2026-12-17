import { desc } from 'drizzle-orm'
import { headers } from 'next/headers'
import { redirect } from 'next/navigation'
import { AdminDashboard } from '@/components/tickets/admin-dashboard'
import { getAdminSession } from '@/lib/admin-auth'
import { db } from '@/lib/db'
import { eventTickets } from '@/lib/db/schema'

export const dynamic = 'force-dynamic'

export default async function AdminPage() {
  const session = await getAdminSession(await headers())
  if (!session) redirect('/admin/login')

  const tickets = await db.select().from(eventTickets).orderBy(desc(eventTickets.createdAt))
  return <AdminDashboard tickets={tickets} />
}
