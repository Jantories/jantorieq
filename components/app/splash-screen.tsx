'use client'

import Image from 'next/image'
import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const logoMs = 250
const firstStepMs = logoMs + 350
const secondStepMs = logoMs + 1500
const leaveMs = logoMs + 2800
const loadingSlideDuration = 600 // หน้าดำเลื่อนไปซ้าย (เลื่อนเสร็จที่ 28% = 168 ms)
const entryDuration = 670 // ก้อนพื้นขาว + หน้าแอป: ตั้งแต่เริ่มจนหน้าแอปเต็มจอ
const appRiseStart = 0.2 // หน้าแอปเริ่มเลื่อนขึ้นในกรอบขาว (0.2 x 670 = 134 ms)
const motionBlur = 6 // ความแรงของ motion blur (px) ตั้งเป็น 0 เพื่อปิด

type Phase = 'logo' | 'page'

export function SplashScreen({ onDone }: { onDone: () => void }) {
  const [phase, setPhase] = useState<Phase>('logo')
  const [progress, setProgress] = useState(0)
  const [leaving, setLeaving] = useState(false)

  const splashRef = useRef<HTMLDivElement>(null)
  const shellRef = useRef<HTMLElement | null>(null)

  useLayoutEffect(() => {
    shellRef.current = splashRef.current?.parentElement ?? null
  }, [])

  useLayoutEffect(() => {
    if (!leaving) return
    const shell = shellRef.current
    const splash = splashRef.current
    const loading = splash?.querySelector<HTMLElement>('[data-loading]')
    const sheet = splash?.querySelector<HTMLElement>('[data-sheet]')
    if (
      !shell || !sheet || !loading || !shell.animate ||
      !CSS.supports('translate', '0px') ||
      matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      onDone()
      return
    }
    const oldZ = shell.style.zIndex
    const oldInert = shell.inert
    const oldOrigin = shell.style.transformOrigin
    // กรอบขาว (เต็มจอ) และหน้าแอป วัดก่อนเริ่มเคลื่อน
    const frame = sheet.getBoundingClientRect()
    const app = shell.getBoundingClientRect()
    shell.style.zIndex = '101'
    shell.inert = true
    // จุดหมุนของหน้าแอป = จุดกลางกรอบขาว ทั้งก้อนจึงขยายจากจุดเดียวกัน
    shell.style.transformOrigin = `${frame.left + frame.width / 2 - app.left}px ${frame.top + frame.height / 2 - app.top}px`

    const loadingOptions: KeyframeAnimationOptions = { duration: loadingSlideDuration, fill: 'both' }
    const options: KeyframeAnimationOptions = { duration: entryDuration, fill: 'both' }

    // 1) หน้าดำเลื่อนไปทางซ้าย
    const slide = loading.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-30%)', offset: 0.28 },
      { transform: 'translateX(-30%)' },
    ], loadingOptions)

    // 2) Precompose (พื้นขาว + หน้าแอป) เลื่อนจากมุมขวาล่าง ขยายขึ้นจนเต็มจอ
    //    ใช้ keyframes ชุดเดียวกันทั้งพื้นขาวและหน้าแอป จึงเคลื่อนเป็นก้อนเดียวกันเป๊ะๆ
    const group: Keyframe[] = [
      { translate: `${frame.width / 2}px ${frame.height / 2}px`, scale: '0' },
      { translate: '0px 0px', scale: '0.92', offset: 0.48, easing: 'ease-out' },
      { translate: '0px 0px', scale: '1' },
    ]
    const white = sheet.animate(group, options)
    const appGroup = shell.animate(group, options)

    // 3) หน้าแอปเลื่อนจากล่างขึ้นบนภายในกรอบขาว (ส่วนที่อยู่นอกกรอบถูกซ่อน)
    const clip = (y: number) => {
      const top = Math.max(0, frame.top - app.top - y)
      const right = Math.max(0, app.right - frame.right)
      const bottom = Math.max(0, app.bottom - frame.bottom + y)
      const left = Math.max(0, frame.left - app.left)
      return `inset(${top}px ${right}px ${bottom}px ${left}px)`
    }
    const rise = shell.animate([
      { transform: `translateY(${frame.height}px)`, clipPath: clip(frame.height) },
      { transform: `translateY(${frame.height}px)`, clipPath: clip(frame.height), offset: appRiseStart, easing: 'cubic-bezier(.24,.62,.3,1)' },
      { transform: 'translateY(0px)', clipPath: clip(0) },
    ], options)
    rise.onfinish = onDone

    // 4) Motion blur: เบลอตามความเร็ว เร็วมากเบลอมาก แล้วกลับมาคมตอนหยุด
    const blur = (k: number) => `blur(${motionBlur * k}px)`
    const blurs = motionBlur > 0 ? [
      loading.animate([
        { filter: blur(0) },
        { filter: blur(0.7), offset: 0.06 },
        { filter: blur(0), offset: 0.28 },
        { filter: blur(0) },
      ], loadingOptions),
      sheet.animate([
        { filter: blur(0) },
        { filter: blur(1), offset: 0.08 },
        { filter: blur(1), offset: 0.4 },
        { filter: blur(0), offset: 0.7 },
        { filter: blur(0) },
      ], options),
      shell.animate([
        { filter: blur(0) },
        { filter: blur(0), offset: appRiseStart },
        { filter: blur(1.5), offset: appRiseStart + (1 - appRiseStart) * 0.08, easing: 'ease-out' },
        { filter: blur(0), offset: appRiseStart + (1 - appRiseStart) * 0.8 },
        { filter: blur(0) },
      ], options),
    ] : []

    return () => {
      rise.onfinish = null
      for (const animation of [slide, white, appGroup, rise, ...blurs]) animation.cancel()
      shell.style.zIndex = oldZ
      shell.inert = oldInert
      shell.style.transformOrigin = oldOrigin
    }
  }, [leaving, onDone])

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setPhase('page'), logoMs),
      window.setTimeout(() => setProgress(15), firstStepMs),
      window.setTimeout(() => setProgress(90), secondStepMs),
      window.setTimeout(() => setLeaving(true), leaveMs),
    ]
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [onDone])

  const screen = (
    <div
      ref={splashRef}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] overflow-hidden bg-[#000000]"
    >
      <div data-loading className={`absolute inset-0 flex items-center justify-center ${phase === 'logo' ? 'bg-white' : 'bg-[#23242f]'}`}>
      <span className="sr-only">กำลังโหลด</span>

      <div
        className={`relative aspect-[846/1848] [container-type:inline-size] ${phase === 'logo' ? 'invisible' : ''}`}
        style={{ width: 'min(100vw, calc(100dvh * 0.4578))' }}
      >
        <Image
          src="/splash/background.webp"
          alt=""
          fill
          priority
          sizes="(min-width: 500px) 430px, 100vw"
          className="object-cover"
        />

        <div
          className="absolute left-[29.2cqw] top-[122.7cqw] h-[1.45cqw] w-[41.8cqw] overflow-hidden rounded-full bg-black"
          aria-hidden
        >
          <div
            className="h-full rounded-full bg-[#c1c3de]"
            style={{
              width: `${progress}%`,
              transitionProperty: 'width',
              transitionDuration: progress === 90 ? '1000ms' : '400ms',
              transitionTimingFunction: progress === 90 ? 'ease-in-out' : 'ease-out',
            }}
          />
        </div>
      </div>

      {phase === 'logo' && (
        <Image
          src="/app-icon/icon-512.png"
          alt="ThaID"
          width={512}
          height={512}
          priority
          className="absolute w-[min(32vw,calc(100dvh*0.15))]"
        />
      )}
      </div>
      {leaving && <div data-sheet aria-hidden="true" className="absolute inset-0 bg-white" />}
    </div>
  )
  return leaving ? createPortal(screen, document.body) : screen
}
