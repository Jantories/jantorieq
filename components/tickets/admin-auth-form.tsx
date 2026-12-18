'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { ArrowLeft, KeyRound, LockKeyhole } from 'lucide-react'
import { Button } from '@/components/ui/button'

type AuthMode = 'sign-in' | 'setup'

const inputClass =
  'h-11 rounded-lg border border-input bg-background px-3 font-normal outline-none transition focus-visible:ring-2 focus-visible:ring-ring'

export function AdminAuthForm() {
  const [mode, setMode] = useState<AuthMode>('sign-in')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [setupToken, setSetupToken] = useState('')
  const [error, setError] = useState('')
  const [pending, setPending] = useState(false)

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    setPending(true)

    try {
      const response = await fetch(`/api/auth/${mode === 'setup' ? 'sign-up/email' : 'sign-in/email'}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(mode === 'setup' ? { 'x-admin-setup-token': setupToken } : {}),
        },
        body: JSON.stringify({
          email: email.trim(),
          password,
          ...(mode === 'setup' ? { name: name.trim() } : {}),
        }),
      })

      if (!response.ok) {
        setError(
          response.status === 403
            ? 'โดเมนนี้ไม่ได้รับอนุญาตให้เข้าสู่ระบบ กรุณาเปิดจากลิงก์หลักของเว็บ'
            : 'เข้าสู่ระบบหรือสร้างบัญชีไม่สำเร็จ กรุณาตรวจสอบข้อมูลแล้วลองอีกครั้ง',
        )
        return
      }

      // Confirm the browser actually stored the session cookie (some in-app mobile
      // browsers block it) before navigating, so we never bounce back silently.
      const sessionResponse = await fetch('/api/auth/get-session', {
        cache: 'no-store',
        credentials: 'same-origin',
      })
      const sessionData = sessionResponse.ok ? await sessionResponse.json().catch(() => null) : null
      if (!sessionData?.session) {
        setError('เบราว์เซอร์นี้ไม่ยอมเก็บคุกกี้เข้าสู่ระบบ กรุณาเปิดด้วย Safari หรือ Chrome แล้วลองอีกครั้ง')
        return
      }

      // Full navigation so mobile browsers send the freshly stored session cookie
      // instead of reusing a cached client-side router payload for /admin.
      window.location.replace('/admin')
    } catch {
      setError('ไม่สามารถเชื่อมต่อได้ กรุณาลองอีกครั้ง')
    } finally {
      setPending(false)
    }
  }

  return (
    <main className="flex min-h-dvh items-center justify-center bg-background px-4 py-10 text-foreground">
      <div className="w-full max-w-sm">
        <Link
          href="/"
          className="mb-6 flex w-fit items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft aria-hidden="true" size={16} /> กลับหน้าแรก
        </Link>

        <div className="mb-8 flex items-start gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-xl bg-secondary text-primary">
            {mode === 'sign-in' ? (
              <LockKeyhole aria-hidden="true" size={20} />
            ) : (
              <KeyRound aria-hidden="true" size={20} />
            )}
          </span>
          <div>
            <h1 className="text-2xl font-semibold">
              {mode === 'sign-in' ? 'เข้าสู่ระบบแอดมิน' : 'ตั้งค่าบัญชีแอดมิน'}
            </h1>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">
              {mode === 'sign-in'
                ? 'ใช้บัญชีอีเมลที่ผู้จัดงานกำหนด'
                : 'สร้างบัญชีครั้งแรกด้วย setup token ที่ตั้งไว้ในโปรเจกต์'}
            </p>
          </div>
        </div>

        <form className="flex flex-col gap-4" onSubmit={handleSubmit}>
          {mode === 'setup' && (
            <label className="flex flex-col gap-2 text-sm font-medium">
              ชื่อผู้ดูแล
              <input
                autoComplete="name"
                className={inputClass}
                maxLength={80}
                onChange={(event) => setName(event.target.value)}
                required
                value={name}
              />
            </label>
          )}
          <label className="flex flex-col gap-2 text-sm font-medium">
            อีเมลแอดมิน
            <input
              autoComplete="email"
              className={inputClass}
              onChange={(event) => setEmail(event.target.value)}
              required
              type="email"
              value={email}
            />
          </label>
          <label className="flex flex-col gap-2 text-sm font-medium">
            รหัสผ่าน
            <input
              autoComplete={mode === 'setup' ? 'new-password' : 'current-password'}
              className={inputClass}
              minLength={12}
              onChange={(event) => setPassword(event.target.value)}
              required
              type="password"
              value={password}
            />
            {mode === 'setup' && (
              <span className="text-xs font-normal text-muted-foreground">อย่างน้อย 12 ตัวอักษร</span>
            )}
          </label>
          {mode === 'setup' && (
            <label className="flex flex-col gap-2 text-sm font-medium">
              Setup token
              <input
                autoComplete="off"
                className={inputClass}
                onChange={(event) => setSetupToken(event.target.value)}
                required
                type="password"
                value={setupToken}
              />
            </label>
          )}

          {error && (
            <p className="text-sm text-destructive" role="alert">
              {error}
            </p>
          )}
          <Button className="mt-2 h-11 w-full rounded-lg" disabled={pending} type="submit">
            {pending ? 'กำลังดำเนินการ…' : mode === 'sign-in' ? 'เข้าสู่ระบบ' : 'สร้างบัญชีแอดมิน'}
          </Button>
        </form>

        <button
          className="mt-5 w-full rounded-md py-2 text-sm font-medium text-primary underline-offset-4 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          onClick={() => {
            setMode(mode === 'sign-in' ? 'setup' : 'sign-in')
            setError('')
          }}
          type="button"
        >
          {mode === 'sign-in' ? 'ตั้งค่าบัญชีครั้งแรก' : 'มีบัญชีแล้ว? เข้าสู่ระบบ'}
        </button>
        <p className="mt-6 text-center text-xs leading-relaxed text-muted-foreground">
          อนุญาตเฉพาะอีเมลที่ตรงกับค่า{' '}
          <code className="rounded bg-secondary px-1.5 py-0.5">ADMIN_EMAIL</code>
        </p>
      </div>
    </main>
  )
}
