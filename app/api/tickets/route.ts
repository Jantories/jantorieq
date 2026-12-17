import { desc, eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { eventTickets } from '@/lib/db/schema'
import { getAdminSession, isTrustedAppOrigin } from '@/lib/admin-auth'
import { parseTicketInput } from '@/lib/ticket-input'

export const dynamic = 'force-dynamic'

export async function GET() {
  const tickets = await db
    .select()
    .from(eventTickets)
    .where(eq(eventTickets.isVisible, true))
    .orderBy(desc(eventTickets.createdAt))

  return NextResponse.json(tickets, {
    headers: { 'Cache-Control': 'public, max-age=30, stale-while-revalidate=60' },
  })
}

export async function POST(request: Request) {
  if (!(await getAdminSession(request.headers))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!(await isTrustedAppOrigin(request))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  let body: unknown
  try {
    body = await request.json()
  } catch {
    return NextResponse.json({ error: 'Invalid request' }, { status: 400 })
  }

  const ticket = parseTicketInput(body)
  if (!ticket) {
    return NextResponse.json({ error: 'กรุณาตรวจสอบข้อมูลบัตรอีกครั้ง' }, { status: 400 })
  }

  const [created] = await db.insert(eventTickets).values(ticket).returning()
  return NextResponse.json(created, { status: 201 })
}
