'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { banners } from '@/lib/app-content'

const SLIDE_GAP = 22
const AUTO_SLIDE_MS = 5000
const SLIDE_DURATION_MS = 1600
const SLIDE_EASING = 'cubic-bezier(0.37, 0, 0.63, 1)'
const SWIPE_THRESHOLD = 50
const DRAG_START_PX = 6
const SLIDE_STEP = `(80% + ${SLIDE_GAP}px)`
const VISIBLE_RANGE = [-2, -1, 0, 1, 2]

const wrap = (i: number) => ((i % banners.length) + banners.length) % banners.length

export function BannerCarousel({ onAction }: { onAction: (msg: string) => void }) {
  // `position` only ever grows during autoplay, so the track keeps travelling right and never rewinds.
  const [position, setPosition] = useState(0)
  const [dragging, setDragging] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const trackRef = useRef<HTMLDivElement>(null)
  const startXRef = useRef(0)
  const baseXRef = useRef(0)
  const dragXRef = useRef(0)
  const movedRef = useRef(false)

  const activeDot = wrap(position)

  // The track is moved directly on the DOM so dragging never re-renders React and the
  // slide animation runs purely on the compositor.
  function moveTrack(pos: number, animate: boolean) {
    const el = trackRef.current
    if (!el) return
    el.style.transition = animate ? `transform ${SLIDE_DURATION_MS}ms ${SLIDE_EASING}` : 'none'
    el.style.transform = `translate3d(calc(${-pos} * ${SLIDE_STEP}), 0, 0)`
  }

  useLayoutEffect(() => {
    moveTrack(position, true)
  }, [position])

  // Decode every banner up front so a slide never pops in while it travels into view.
  useEffect(() => {
    banners.forEach((b) => {
      const img = new Image()
      img.src = b.src
      img.decode?.().catch(() => {})
    })
  }, [])

  useEffect(() => {
    if (dragging) return
    const timer = setTimeout(() => setPosition((p) => p + 1), AUTO_SLIDE_MS)
    return () => clearTimeout(timer)
  }, [position, dragging])

  function handlePointerDown(e: React.PointerEvent) {
    const el = trackRef.current
    startXRef.current = e.clientX
    dragXRef.current = 0
    movedRef.current = false
    if (el) {
      // Freeze the track exactly where it is so grabbing mid-animation does not jump.
      baseXRef.current = new DOMMatrixReadOnly(getComputedStyle(el).transform).m41
      el.style.transition = 'none'
      el.style.transform = `translate3d(${baseXRef.current}px, 0, 0)`
    }
    setDragging(true)
  }

  function handlePointerMove(e: React.PointerEvent) {
    if (!dragging) return
    const dx = e.clientX - startXRef.current
    if (!movedRef.current && Math.abs(dx) > DRAG_START_PX) {
      movedRef.current = true
      containerRef.current?.setPointerCapture(e.pointerId)
    }
    if (movedRef.current && trackRef.current) {
      dragXRef.current = dx
      trackRef.current.style.transform = `translate3d(${baseXRef.current + dx}px, 0, 0)`
    }
  }

  function handlePointerEnd() {
    if (!dragging) return
    const dx = dragXRef.current
    let next = position
    if (dx <= -SWIPE_THRESHOLD) next = position + 1
    else if (dx >= SWIPE_THRESHOLD) next = position - 1
    dragXRef.current = 0
    moveTrack(next, true)
    setDragging(false)
    if (next !== position) setPosition(next)
  }

  function goToDot(i: number) {
    const forwardSteps = (i - activeDot + banners.length) % banners.length
    if (forwardSteps > 0) setPosition((p) => p + forwardSteps)
  }

  return (
    <section aria-label="แบนเนอร์" className="mt-6">
      <div
        ref={containerRef}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        className="relative overflow-x-clip overflow-y-visible [touch-action:pan-y]"
      >
        <div
          ref={trackRef}
          className="relative w-full will-change-transform [backface-visibility:hidden]"
          style={{ aspectRatio: '5 / 1' }}
        >
          {VISIBLE_RANGE.map((offset) => {
            const slot = position + offset
            const b = banners[wrap(slot)]
            const isCurrent = offset === 0
            return (
              <button
                key={slot}
                type="button"
                onClick={() => {
                  if (movedRef.current) return
                  if (b.href) window.open(b.href, '_blank', 'noopener,noreferrer')
                  else onAction(b.title)
                }}
                aria-label={b.title}
                tabIndex={isCurrent ? 0 : -1}
                className="absolute top-0 block w-[80%]"
                style={{ left: `calc(10% + ${slot} * ${SLIDE_STEP})` }}
              >
                {b.bleed ? (
                  <span className="relative block aspect-[4/1] w-full">
                    <img
                      src={b.src}
                      alt=""
                      draggable={false}
                      decoding="async"
                      className="absolute max-w-none select-none"
                      style={{
                        left: `${b.bleed.left}%`,
                        top: `${b.bleed.top}%`,
                        width: `${b.bleed.width}%`,
                        height: `${b.bleed.height}%`,
                      }}
                    />
                  </span>
                ) : (
                  <span className="block aspect-[4/1] w-full overflow-hidden rounded-2xl">
                    <img
                      src={b.src}
                      alt=""
                      draggable={false}
                      decoding="async"
                      className="block size-full select-none object-cover"
                    />
                  </span>
                )}
              </button>
            )
          })}
        </div>
      </div>
      <div className="mt-2 flex justify-center gap-1">
        {banners.map((b, i) => (
          <button
            key={b.src}
            type="button"
            onClick={() => goToDot(i)}
            aria-label={`แบนเนอร์ที่ ${i + 1}`}
            aria-current={i === activeDot}
            className={`h-[7px] rounded-full transition-[width,background-color] ${i === activeDot ? 'w-[27px] bg-brand' : 'w-[7px] bg-neutral-300'}`}
          />
        ))}
      </div>
    </section>
  )
}
