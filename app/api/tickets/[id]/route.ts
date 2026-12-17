import { del } from '@vercel/blob'
import { eq } from 'drizzle-orm'
import { NextResponse } from 'next/server'
import { db } from '@/lib/db'
import { eventTickets } from '@/lib/db/schema'
import { getAdminSession, isTrustedAppOrigin } from '@/lib/admin-auth'
import { parseTicketInput } from '@/lib/ticket-input'

const uuidPattern = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i

type RouteContext = { params: Promise<{ id: string }> }

export async function PATCH(request: Request, { params }: RouteContext) {
  if (!(await getAdminSession(request.headers))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!(await isTrustedAppOrigin(request))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  if (!uuidPattern.test(id)) {
    return NextResponse.json({ error: 'ไม่พบบัตรนี้' }, { status: 404 })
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

  const [previous] = await db
    .select({ imagePath: eventTickets.imagePath })
    .from(eventTickets)
    .where(eq(eventTickets.id, id))
    .limit(1)

  if (!previous) return NextResponse.json({ error: 'ไม่พบบัตรนี้' }, { status: 404 })

  const [updated] = await db
    .update(eventTickets)
    .set({ ...ticket, updatedAt: new Date() })
    .where(eq(eventTickets.id, id))
    .returning()

  if (previous.imagePath !== updated.imagePath) {
    try {
      await del(previous.imagePath)
    } catch {
      // The database now points to the replacement image; a failed cleanup is non-blocking.
    }
  }

  return NextResponse.json(updated)
}

export async function DELETE(request: Request, { params }: RouteContext) {
  if (!(await getAdminSession(request.headers))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!(await isTrustedAppOrigin(request))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const { id } = await params
  if (!uuidPattern.test(id)) {
    return NextResponse.json({ error: 'ไม่พบบัตรนี้' }, { status: 404 })
  }

  const [removed] = await db
    .delete(eventTickets)
    .where(eq(eventTickets.id, id))
    .returning({ imagePath: eventTickets.imagePath })

  if (!removed) return NextResponse.json({ error: 'ไม่พบบัตรนี้' }, { status: 404 })

  try {
    await del(removed.imagePath)
  } catch {
    // The ticket is already deleted; a failed blob cleanup must not misreport the result.
  }

  return NextResponse.json({ success: true })
}
