'use client'

import { useEffect, useRef } from 'react'
import { FIRST_CARD_FIELDS } from './first-card-front-data'
import './first-card-front.css'

type HoloItem = { kind: 'seal' | 'txt'; left: number; top: number; width: number; rotate: number }

const HOLO_ITEMS: readonly HoloItem[] = [
  { kind: 'seal', left: -1.6, top: 19, width: 12.8, rotate: 0 },
  { kind: 'seal', left: 22.2123, top: 25.5574, width: 14.7, rotate: 270 },
  { kind: 'seal', left: 45, top: 21.3897, width: 13.7, rotate: 180 },
  { kind: 'seal', left: 74.0891, top: 17.217, width: 14.8, rotate: 270 },
  { kind: 'seal', left: 63.6, top: 44.2, width: 15.1, rotate: 90 },
  { kind: 'seal', left: 42.1, top: 64.6, width: 14.5, rotate: 90 },
  { kind: 'seal', left: 14.7, top: 75.4, width: 12.9, rotate: 180 },
  { kind: 'seal', left: 60.6, top: 85.2, width: 14, rotate: 0 },
  { kind: 'txt', left: 30.9674, top: 25.5097, width: 13.5, rotate: 270 },
  { kind: 'txt', left: 83.3012, top: 17.5373, width: 14.2, rotate: 270 },
  { kind: 'txt', left: 54.2, top: 44.4, width: 14.6, rotate: 90 },
  { kind: 'txt', left: 33.2, top: 64.2, width: 13.8, rotate: 90 },
  { kind: 'txt', left: 14.6, top: 61.9, width: 12.8, rotate: 180 },
  { kind: 'txt', left: -1.1, top: 31.8, width: 11.76, rotate: 0 },
  { kind: 'txt', left: 60.8661, top: 98.9784, width: 13.7, rotate: 0 },
  { kind: 'txt', left: 45.63, top: 7.09, width: 13.45, rotate: 180 },
]

// Same motion as the supplied HTML: the colour wave drifts steadily and leans toward the pointer / device tilt.
const DRIFT_CQW_PER_SECOND = 10 * 0.3
const AIM_RANGE_CQW = 52.5 * 1.5

type Props = { className?: string }

export function FirstCardFront({ className = '' }: Props) {
  const rootRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = rootRef.current
    if (!root) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    let aim = 0
    let cur = 0
    let tilt = 0
    let drift = 0
    let last = performance.now()
    let raf = 0

    const onPointer = (e: PointerEvent) => {
      aim = ((e.clientX / innerWidth) * 0.6 + (e.clientY / innerHeight) * 0.4) * AIM_RANGE_CQW
    }
    const onTilt = (e: DeviceOrientationEvent) => {
      if (e.gamma == null) return
      tilt = (e.gamma / 45) * 26 + ((e.beta || 0) / 45) * 13
    }
    window.addEventListener('pointermove', onPointer, { passive: true })
    window.addEventListener('deviceorientation', onTilt, { passive: true })

    const loop = (now: number) => {
      const dt = Math.min(0.1, (now - last) / 1000)
      last = now
      // While the card is being pinched or panned, keep the main thread free for the gesture.
      if (!document.hidden && !root.closest('[data-gesture]')) {
        cur += (aim - cur) * 0.08
        if (!reduce) drift += dt * DRIFT_CQW_PER_SECOND
        root.style.setProperty('--o', (cur + tilt + drift).toFixed(3) + 'cqw')
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)

    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('pointermove', onPointer)
      window.removeEventListener('deviceorientation', onTilt)
    }
  }, [])

  return (
    <div ref={rootRef} role="img" aria-label="บัตรประจำตัวประชาชน" className={`fc-card ${className}`}>
      <svg className="fc-overlay" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 810 500" preserveAspectRatio="none" aria-hidden="true">
        <image x="15.8" y="174.67" width="54.4" height="297.67" preserveAspectRatio="none" href="/cards/first/barcode.svg" />
        <image x="624" y="240" width="162" height="202" preserveAspectRatio="xMidYMid slice" href="/cards/first/portrait.png" />
        {FIRST_CARD_FIELDS.map((f) => (
          <text key={f.id} className="fc-field" x={f.x} y={f.y} fontSize={f.size} fill={f.fill} stroke={f.fill} strokeWidth={f.stroke}>
            {f.text}
          </text>
        ))}
      </svg>
      {HOLO_ITEMS.map((item, i) => (
        <div
          key={i}
          className={item.kind === 'seal' ? 'fc-seal' : 'fc-txt'}
          style={{
            left: `${item.left}%`,
            top: `${item.top}%`,
            width: `${item.width}%`,
            transform: `translate(-50%, -50%) rotate(${item.rotate}deg)`,
          }}
        >
          <i className="fc-holo" />
        </div>
      ))}
      <div className="fc-bg-text" aria-hidden="true" />
    </div>
  )
}
