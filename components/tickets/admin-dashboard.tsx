'use client'

import { useRef, useState, type ChangeEvent, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ImagePlus, LogOut, Pencil, Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import type { EventTicket } from '@/lib/db/schema'

type FormState = {
  name: string
  price: string
  quantity: string
  details: string
  isVisible: boolean
}

const emptyForm: FormState = { name: '', price: '', quantity: '', details: '', isVisible: true }

const inputClass =
  'h-11 rounded-lg border border-input bg-background px-3 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring'

const currency = new Intl.NumberFormat('th-TH', { style: 'currency', currency: 'THB' })

export function AdminDashboard({ tickets }: { tickets: EventTicket[] }) {
  const router = useRouter()
  const fileInput = useRef<HTMLInputElement>(null)
  const [editing, setEditing] = useState<EventTicket | null>(null)
  const [form, setForm] = useState<FormState>(emptyForm)
  const [file, setFile] = useState<File | null>(null)
  const [preview, setPreview] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  function resetForm() {
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
    setEditing(null)
    setForm(emptyForm)
    setFile(null)
    setPreview(null)
    setError('')
    if (fileInput.current) fileInput.current.value = ''
  }

  function startEdit(ticket: EventTicket) {
    resetForm()
    setEditing(ticket)
    setForm({
      name: ticket.name,
      price: String(ticket.price),
      quantity: String(ticket.quantity),
      details: ticket.details,
      isVisible: ticket.isVisible,
    })
    setPreview(ticket.imageUrl)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleFile(event: ChangeEvent<HTMLInputElement>) {
    const selected = event.target.files?.[0] ?? null
    if (preview?.startsWith('blob:')) URL.revokeObjectURL(preview)
    setFile(selected)
    setPreview(selected ? URL.createObjectURL(selected) : (editing?.imageUrl ?? null))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')

    if (!editing && !file) {
      setError('กรุณาเลือกรูปบัตร')
      return
    }

    setPending(true)
    let uploadedPath: string | null = null

    try {
      let imageUrl = editing?.imageUrl ?? ''
      let imagePath = editing?.imagePath ?? ''

      if (file) {
        const body = new FormData()
        body.append('file', file)
        const upload = await fetch('/api/ticket-image', { method: 'POST', body })
        const uploadResult = await upload.json().catch(() => null)
        if (!upload.ok || !uploadResult) {
          setError(uploadResult?.error ?? 'อัปโหลดรูปไม่สำเร็จ')
          return
        }
        imageUrl = uploadResult.imageUrl
        imagePath = uploadResult.imagePath
        uploadedPath = imagePath
      }

      const response = await fetch(editing ? `/api/tickets/${editing.id}` : '/api/tickets', {
        method: editing ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: form.name,
          price: Number(form.price),
          quantity: Number(form.quantity),
          details: form.details,
          isVisible: form.isVisible,
          imageUrl,
          imagePath,
        }),
      })

      if (!response.ok) {
        const result = await response.json().catch(() => null)
        if (uploadedPath) {
          await fetch('/api/ticket-image', {
            method: 'DELETE',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ imagePath: uploadedPath }),
          }).catch(() => undefined)
        }
        setError(result?.error ?? 'บันทึกไม่สำเร็จ')
        return
      }

      resetForm()
      router.refresh()
    } catch {
      setError('ไม่สามารถเชื่อมต่อได้ กรุณาลองอีกครั้ง')
    } finally {
      setPending(false)
    }
  }

  async function handleDelete(ticket: EventTicket) {
    if (!window.confirm(`ลบบัตร "${ticket.name}" ใช่หรือไม่?`)) return
    setError('')
    const response = await fetch(`/api/tickets/${ticket.id}`, { method: 'DELETE' })
    if (!response.ok) {
      setError('ลบบัตรไม่สำเร็จ')
      return
    }
    if (editing?.id === ticket.id) resetForm()
    router.refresh()
  }

  async function handleSignOut() {
    await fetch('/api/auth/sign-out', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    })
    router.replace('/admin/login')
    router.refresh()
  }

  return (
    <main className="min-h-dvh bg-background px-4 py-8 text-foreground">
      <div className="mx-auto flex w-full max-w-5xl flex-col gap-8">
        <header className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="text-2xl font-semibold">จัดการบัตร</h1>
            <Link href="/" className="text-sm text-muted-foreground underline-offset-4 hover:underline">
              กลับหน้าแรก
            </Link>
          </div>
          <Button variant="outline" onClick={handleSignOut}>
            <LogOut aria-hidden="true" size={16} /> ออกจากระบบ
          </Button>
        </header>

        <section className="rounded-2xl border border-border bg-card p-5 sm:p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-lg font-semibold">{editing ? 'แก้ไขบัตร' : 'เพิ่มบัตรใหม่'}</h2>
            {editing && (
              <Button variant="ghost" size="sm" onClick={resetForm} type="button">
                <X aria-hidden="true" size={16} /> ยกเลิกการแก้ไข
              </Button>
            )}
          </div>

          <form className="grid gap-4 md:grid-cols-2" onSubmit={handleSubmit}>
            <div className="flex flex-col gap-2 md:row-span-3">
              <span className="text-sm font-medium">รูปบัตร</span>
              <button
                className="relative flex aspect-[4/3] w-full items-center justify-center overflow-hidden rounded-xl border border-dashed border-input bg-secondary text-sm text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                onClick={() => fileInput.current?.click()}
                type="button"
              >
                {preview ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={preview} alt="ตัวอย่างรูปบัตร" className="size-full object-cover" />
                ) : (
                  <span className="flex flex-col items-center gap-2">
                    <ImagePlus aria-hidden="true" size={28} />
                    เลือกรูป JPG, PNG หรือ WebP (ไม่เกิน 4 MB)
                  </span>
                )}
              </button>
              <input
                ref={fileInput}
                accept="image/jpeg,image/png,image/webp"
                aria-label="เลือกไฟล์รูปบัตร"
                className="sr-only"
                onChange={handleFile}
                type="file"
              />
            </div>

            <label className="flex flex-col gap-2 text-sm font-medium">
              ชื่อบัตร
              <input
                className={inputClass}
                maxLength={120}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                required
                value={form.name}
              />
            </label>

            <div className="grid grid-cols-2 gap-4">
              <label className="flex flex-col gap-2 text-sm font-medium">
                ราคา (บาท)
                <input
                  className={inputClass}
                  inputMode="decimal"
                  min={0}
                  onChange={(event) => setForm({ ...form, price: event.target.value })}
                  required
                  step="0.01"
                  type="number"
                  value={form.price}
                />
              </label>
              <label className="flex flex-col gap-2 text-sm font-medium">
                จำนวน
                <input
                  className={inputClass}
                  inputMode="numeric"
                  min={0}
                  onChange={(event) => setForm({ ...form, quantity: event.target.value })}
                  required
                  step="1"
                  type="number"
                  value={form.quantity}
                />
              </label>
            </div>

            <label className="flex flex-col gap-2 text-sm font-medium">
              รายละเอียด
              <textarea
                className="min-h-28 rounded-lg border border-input bg-background px-3 py-2 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring"
                maxLength={4000}
                onChange={(event) => setForm({ ...form, details: event.target.value })}
                value={form.details}
              />
            </label>

            <label className="flex items-center gap-3 text-sm font-medium md:col-span-2">
              <input
                checked={form.isVisible}
                className="size-4 accent-primary"
                onChange={(event) => setForm({ ...form, isVisible: event.target.checked })}
                type="checkbox"
              />
              สถานะ: แสดงบัตรนี้
            </label>

            {error && (
              <p className="text-sm text-destructive md:col-span-2" role="alert">
                {error}
              </p>
            )}

            <div className="md:col-span-2">
              <Button className="h-11 rounded-lg px-6" disabled={pending} type="submit">
                {pending ? 'กำลังบันทึก…' : editing ? 'บันทึกการแก้ไข' : 'เพิ่มบัตร'}
              </Button>
            </div>
          </form>
        </section>

        <section aria-labelledby="ticket-list">
          <h2 id="ticket-list" className="mb-4 text-lg font-semibold">
            บัตรทั้งหมด ({tickets.length})
          </h2>
          {tickets.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
              ยังไม่มีบัตร เพิ่มบัตรแรกได้จากฟอร์มด้านบน
            </p>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {tickets.map((ticket) => (
                <li key={ticket.id} className="overflow-hidden rounded-2xl border border-border bg-card">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={ticket.imageUrl} alt={ticket.name} className="aspect-[4/3] w-full object-cover" />
                  <div className="flex flex-col gap-3 p-4">
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-semibold text-balance">{ticket.name}</h3>
                      <span
                        className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          ticket.isVisible
                            ? 'bg-primary text-primary-foreground'
                            : 'bg-secondary text-muted-foreground'
                        }`}
                      >
                        {ticket.isVisible ? 'แสดง' : 'ซ่อน'}
                      </span>
                    </div>
                    <p className="text-sm text-muted-foreground">
                      {currency.format(ticket.price)} · เหลือ {ticket.quantity.toLocaleString('th-TH')} ใบ
                    </p>
                    {ticket.details && (
                      <p className="line-clamp-2 text-sm leading-relaxed text-muted-foreground">{ticket.details}</p>
                    )}
                    <div className="flex gap-2">
                      <Button variant="outline" size="sm" onClick={() => startEdit(ticket)}>
                        <Pencil aria-hidden="true" size={14} /> แก้ไข
                      </Button>
                      <Button variant="outline" size="sm" onClick={() => handleDelete(ticket)}>
                        <Trash2 aria-hidden="true" size={14} /> ลบ
                      </Button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  )
}
