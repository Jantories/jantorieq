'use client'

import Image from 'next/image'
import { createPortal } from 'react-dom'
import { useEffect, useLayoutEffect, useRef, useState } from 'react'

const logoMs = 250
const firstStepMs = logoMs + 350
const secondStepMs = logoMs + 1500
const finalFillMs = 900
const finalStepMs = secondStepMs + 1000
const leaveMs = finalStepMs + finalFillMs
const entryDuration = 1500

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
    if (!shell || !sheet || !loading || !shell.animate || matchMedia('(prefers-reduced-motion: reduce)').matches) {
      onDone()
      return
    }
    const oldZ = shell.style.zIndex
    const oldInert = shell.inert
    shell.style.zIndex = '101'
    shell.inert = true
    const options: KeyframeAnimationOptions = { duration: entryDuration, fill: 'both' }
    const slide = loading.animate([
      { transform: 'translateX(0)' },
      { transform: 'translateX(-30%)', offset: 0.28 },
      { transform: 'translateX(-30%)' },
    ], options)
    const white = sheet.animate([
      { transform: 'translate(50%, 50%) scale(0)' },
      { transform: 'translate(0, 0) scale(0.92)', offset: 0.48, easing: 'ease-out' },
      { transform: 'translate(0, -18%) scale(1)' },
    ], options)
    const home = shell.animate([
      { transform: 'translateY(100dvh)', easing: 'cubic-bezier(.3,.1,.7,1)' },
      { transform: 'translateY(78dvh)', offset: 0.48, easing: 'cubic-bezier(.28,.6,.3,1)' },
      { transform: 'translateY(0)' },
    ], options)
    home.onfinish = onDone
    return () => {
      home.onfinish = null
      for (const animation of [slide, white, home]) animation.cancel()
      shell.style.zIndex = oldZ
      shell.inert = oldInert
    }
  }, [leaving, onDone])

  useEffect(() => {
    const timers = [
      window.setTimeout(() => setPhase('page'), logoMs),
      window.setTimeout(() => setProgress(15), firstStepMs),
      window.setTimeout(() => setProgress(50), secondStepMs),
      window.setTimeout(() => setProgress(88), finalStepMs),
      window.setTimeout(() => setLeaving(true), leaveMs),
    ]
    return () => timers.forEach((id) => window.clearTimeout(id))
  }, [onDone])

  const screen = (
    <div
      ref={splashRef}
      role="status"
      aria-live="polite"
      className="fixed inset-0 z-[100] overflow-hidden bg-[#23242f]"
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
              transitionDuration: progress === 88 ? `${finalFillMs}ms` : progress === 50 ? '1000ms' : '400ms',
              transitionTimingFunction: progress === 50 ? 'ease-in-out' : 'ease-out',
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
