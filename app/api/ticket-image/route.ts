import { del, put } from '@vercel/blob'
import { randomUUID } from 'node:crypto'
import { NextResponse } from 'next/server'
import { getAdminSession, isTrustedAppOrigin } from '@/lib/admin-auth'
import { isTicketImagePath } from '@/lib/ticket-input'

const maxImageBytes = 4 * 1024 * 1024
const imageTypes = {
  'image/jpeg': { extension: 'jpg', signature: (bytes: Uint8Array) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff },
  'image/png': { extension: 'png', signature: (bytes: Uint8Array) => bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 },
  'image/webp': { extension: 'webp', signature: (bytes: Uint8Array) => String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' && String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP' },
} satisfies Record<string, { extension: string; signature: (bytes: Uint8Array) => boolean }>

export async function POST(request: Request) {
  if (!(await getAdminSession(request.headers))) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }
  if (!(await isTrustedAppOrigin(request))) {
    return NextResponse.json({ error: 'Forbidden' }, { status: 403 })
  }

  const contentLength = Number(request.headers.get('content-length') ?? 0)
  if (contentLength > maxImageBytes + 64 * 1024) {
    return NextResponse.json({ error: 'รูปต้องมีขนาดไม่เกิน 4 MB' }, { status: 413 })
  }

  let formData: FormData
  try {
    formData = await request.formData()
  } catch {
    return NextResponse.json({ error: 'ไม่สามารถอ่านไฟล์ได้' }, { status: 400 })
  }

  const file = formData.get('file')
  if (!(file instanceof File) || file.size === 0 || file.size > maxImageBytes) {
    return NextResponse.json({ error: 'เลือกรูป JPG, PNG หรือ WebP ขนาดไม่เกิน 4 MB' }, { status: 400 })
  }

  const imageType = imageTypes[file.type as keyof typeof imageTypes]
  if (!imageType) {
    return NextResponse.json({ error: 'รองรับเฉพาะรูป JPG, PNG หรือ WebP' }, { status: 400 })
  }

  const signature = new Uint8Array(await file.slice(0, 12).arrayBuffer())
  if (!imageType.signature(signature)) {
    return NextResponse.json({ error: 'ไฟล์รูปไม่ถูกต้อง' }, { status: 400 })
  }

  const pathname = `ticket-images/${randomUUID()}.${imageType.extension}`
  const blob = await put(pathname, file, {
    access: 'public',
    contentType: file.type,
    addRandomSuffix: false,
    allowOverwrite: false,
  })

  return NextResponse.json({ imageUrl: blob.url, imagePath: blob.pathname }, { status: 201 })
}

export async function DELETE(request: Request) {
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

  const pathname = (body as { imagePath?: unknown } | null)?.imagePath
  if (!isTicketImagePath(pathname)) {
    return NextResponse.json({ error: 'Invalid image path' }, { status: 400 })
  }

  await del(pathname)
  return NextResponse.json({ success: true })
}
