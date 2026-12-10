'use client'

import { useEffect, useRef, useState } from 'react'
import { ChevronLeft } from 'lucide-react'
import type { CardSeal, NumberOverlay } from '@/lib/app-content'
import { ExpandIcon, FlipIcon, PersonIcon } from './card-action-icons'
import { CardNumberOverlay } from './card-number-overlay'
import { HoloIdCard, type HoloCardData } from './holo-id-card'
import { beginGesture, endGesture } from '@/lib/gesture'

type CardImage = { small: string; large: string; cropScale?: number; cropRotate?: number }

function SealRainbow({ seals }: { seals: readonly CardSeal[] }) {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0">
      {seals.map((s) => (
        <div
          key={`${s.x}-${s.y}`}
          className="seal-rainbow absolute overflow-hidden rounded-full mix-blend-hue"
          style={{ left: `${s.x}%`, top: `${s.y}%`, width: `${s.size}cqw`, height: `${s.size}cqw`, transform: 'translate(-50%, -50%)' }}
        >
          <div className="seal-rainbow-band" style={{ '--seal-angle': `${s.angle}deg` } as React.CSSProperties} />
        </div>
      ))}
    </div>
  )
}

function CardFace({
  face,
  label,
  blurred = false,
  hiRes = false,
  flat = false,
  hidden = false,
  turned = false,
  holoCard,
  portrait,
  seals,
  numberOverlay,
}: {
  face: CardImage
  label: string
  blurred?: boolean
  hiRes?: boolean
  flat?: boolean
  // Flat card: this is the face that is not showing.
  hidden?: boolean
  // Turning card: this face waits turned away (180deg) until the card turns to it.
  turned?: boolean
  holoCard?: HoloCardData
  portrait?: string
  seals?: readonly CardSeal[]
  numberOverlay?: NumberOverlay
}) {
  return (
    <div
      className={`absolute inset-0 isolate overflow-hidden rounded-[3.7cqw] ${flat ? (hidden ? 'hidden' : '') : `[backface-visibility:hidden] ${turned ? '[transform:rotateY(180deg)]' : ''}`} ${blurred ? 'bg-sky-100/40 blur-[5px]' : ''}`}
    >
      {holoCard ? (
        <HoloIdCard card={holoCard} portrait={portrait} className="rounded-[3.7cqw]" />
      ) : (
        <img
          src={face.large}
          srcSet={`${face.small} 640w, ${face.large} 1100w`}
          sizes={hiRes ? '1100px' : '640px'}
          alt={label}
          draggable={false}
          decoding="async"
          className={`size-full select-none rounded-[3.7cqw] ${face.cropRotate ? 'object-contain' : 'object-fill'}`}
          style={face.cropScale || face.cropRotate ? { transform: `rotate(${face.cropRotate ?? 0}deg) scale(${face.cropScale ?? 1})` } : undefined}
        />
      )}
      {numberOverlay && <CardNumberOverlay overlay={numberOverlay} />}
      {seals && !blurred && <SealRainbow seals={seals} />}
    </div>
  )
}

const circleBtn =
  'flex size-8 items-center justify-center rounded-full bg-brand-dark text-white transition hover:bg-brand-dark/80 active:scale-95 disabled:pointer-events-none'

const glassBtn =
  'flex size-11 items-center justify-center rounded-full bg-white/35 text-white transition hover:bg-white/45 active:scale-95'

// While the card is zoomed in, the card page freezes its hologram shimmer (it reads this attribute),
// so panning only moves a finished picture and the text stays sharp.
function setZoomedFlag(zoomed: boolean) {
  const root = document.documentElement
  if (zoomed) root.setAttribute('data-card-zoomed', '')
  else root.removeAttribute('data-card-zoomed')
}

const DOUBLE_TAP_MS = 350
const MAX_CARD_ZOOM = 2.45

const EDGE_OVERSHOOT = 28
const CARD_RATIO = 1.585
// Long side of the expanded card at 1x (keep in step with `long` in clampPan).
const CARD_LONG = 'min(calc(var(--app-h, 100dvh) * 0.78), 140vw, 40rem)'

function getAppViewport() {
  const rotation = document.documentElement.getAttribute('data-forced-portrait')
  const { innerWidth, innerHeight } = window
  return rotation
    ? { width: Math.min(innerHeight, 448), height: innerWidth, rotation }
    : { width: Math.min(innerWidth, 448), height: innerHeight, rotation: null }
}

// The card is rotated 90deg, so its long side runs vertically on screen.
// Vertical pan may reach the screen centre; horizontal pan stops just past the screen edge.
function clampPan(pan: { x: number; y: number }, zoom: number) {
  const viewport = getAppViewport()
  const long = Math.min(viewport.height * 0.78, window.innerWidth * 1.4, 640)
  const short = long / CARD_RATIO
  const ease = Math.min(1, Math.max(0, (zoom - 1) / 0.5))
  const maxY = (long * zoom * ease) / 2
  const maxX = Math.max(0, (short * zoom - viewport.width) / 2 + EDGE_OVERSHOOT) * ease
  return {
    x: Math.max(-maxX, Math.min(maxX, pan.x)),
    y: Math.max(-maxY, Math.min(maxY, pan.y)),
  }
}

function toContentDelta(dx: number, dy: number) {
  const rotation = document.documentElement.getAttribute('data-forced-portrait')
  if (rotation === 'cw') return { x: dy, y: -dx }
  if (rotation === 'ccw') return { x: -dy, y: dx }
  return { x: dx, y: dy }
}

type Props = { card: HoloCardData & { expandLabel: string; infoLabel: string; front: CardImage; back: CardImage; holo?: boolean; portrait?: string; seals: readonly CardSeal[]; numberOverlay?: NumberOverlay; backOverlay?: NumberOverlay }; onOpenInfo: () => void; locked?: boolean; onRequestUnlock?: () => void }

const FLIP_MS = 1100
// The card goes back to flat this long after a flip starts (the easing is already flat by then).
const FLIP_SETTLE_MS = FLIP_MS + 50
// Taps are ignored a little longer than that, so every flip starts from a flat card.
const FLIP_LOCK_MS = FLIP_SETTLE_MS + 100

// The 3D layer (perspective, preserve-3d, backface-visibility) softens text, so it is only used while the card is turning.
// At rest the face that is showing, front or back, is drawn flat.
function useFlat(isFlipped: boolean) {
  const [turning, setTurning] = useState(false)
  const [face, setFace] = useState(isFlipped)
  // A flip switches to the 3D layer in the same render, so the turn starts from the flat card.
  if (face !== isFlipped) {
    setFace(isFlipped)
    setTurning(true)
  }
  useEffect(() => {
    if (!turning) return
    const id = setTimeout(() => setTurning(false), FLIP_SETTLE_MS)
    return () => clearTimeout(id)
  }, [turning, face])
  return !turning
}

export function HeroCard({ card, onOpenInfo, locked = false, onRequestUnlock }: Props) {
  const [flipped, setFlipped] = useState(false)
  // Taps that land while the card is still turning are ignored, so the animation always plays once, uninterrupted.
  const flipLockRef = useRef(0)
  const expandedFlipLockRef = useRef(0)
  const flip = () => {
    const now = performance.now()
    if (now < flipLockRef.current) return
    flipLockRef.current = now + FLIP_LOCK_MS
    setFlipped((f) => !f)
  }
  const [expanded, setExpanded] = useState(false)
  const [expandedFlipped, setExpandedFlipped] = useState(false)
  const touchRef = useRef({ distance: 0, zoom: 1, x: 0, y: 0, panX: 0, panY: 0, pinching: false, moved: false, focalX: 0, focalY: 0 })
  // viewRef is the gesture target; shownRef eases towards it each frame and is written straight to the DOM.
  const viewRef = useRef({ zoom: 1, x: 0, y: 0 })
  const shownRef = useRef({ zoom: 1, x: 0, y: 0 })
  const contentRef = useRef<HTMLDivElement>(null)
  const preloadFront = Boolean(card.holo && card.htmlFront && !locked)
  const [frontReady, setFrontReady] = useState(false)
  useEffect(() => {
    if (!preloadFront) return
    const frame = contentRef.current?.querySelector('iframe')
    if (!frame) return
    let active = true
    const checkFrame = async () => {
      const doc = frame.contentDocument
      if (!doc || doc.URL === 'about:blank' || doc.readyState !== 'complete') return
      await doc.fonts.ready
      if (active && frame.contentDocument === doc) setFrontReady(true)
    }
    frame.addEventListener('load', checkFrame)
    void checkFrame()
    return () => {
      active = false
      frame.removeEventListener('load', checkFrame)
      setFrontReady(false)
    }
  }, [preloadFront])
  const frameRef = useRef(0)
  const lastFrameRef = useRef(0)
  const centerRef = useRef({ x: 0, y: 0 })
  const [expandedTurning, setExpandedTurning] = useState(false)
  const turnTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(() => () => {
    if (turnTimer.current !== null) clearTimeout(turnTimer.current)
  }, [])

  const flipExpanded = () => {
    const now = performance.now()
    if (now < expandedFlipLockRef.current) return
    expandedFlipLockRef.current = now + FLIP_LOCK_MS
    setExpandedTurning(true)
    setExpandedFlipped((f) => !f)
    if (turnTimer.current !== null) clearTimeout(turnTimer.current)
    turnTimer.current = setTimeout(() => setExpandedTurning(false), FLIP_SETTLE_MS)
  }
  const flatMain = useFlat(flipped)
  const flatExpanded = !expandedTurning


  const paintView = (now: number) => {
    const target = viewRef.current
    const shown = shownRef.current
    // Easing is scaled by the real frame time so it feels the same on 60, 90 and 120Hz screens.
    const dt = lastFrameRef.current ? Math.min(50, now - lastFrameRef.current) : 16.7
    lastFrameRef.current = now
    const ease = 1 - Math.pow(0.6, dt / 16.7)
    shown.zoom += (target.zoom - shown.zoom) * ease
    shown.x += (target.x - shown.x) * ease
    shown.y += (target.y - shown.y) * ease
    const settled =
      Math.abs(target.zoom - shown.zoom) < 0.002 && Math.abs(target.x - shown.x) < 0.3 && Math.abs(target.y - shown.y) < 0.3
    if (settled) shownRef.current = { ...target }
    const { zoom, x, y } = shownRef.current
    const el = contentRef.current
    if (el) {
      // A plain 2D transform and no GPU layer (no translate3d, no will-change): the browser draws the SVG again
      // at the shown size every frame, so the card stays sharp while it is being zoomed, not only afterwards.
      el.style.transform = `translate(${x}px, ${y}px) scale(${zoom})`
    }
    if (settled) {
      lastFrameRef.current = 0
      endGesture()
    }
    frameRef.current = settled || !contentRef.current ? 0 : requestAnimationFrame(paintView)
  }

  const applyView = (nextZoom: number, nextPan: { x: number; y: number }) => {
    viewRef.current = { zoom: nextZoom, x: nextPan.x, y: nextPan.y }
    setZoomedFlag(nextZoom > 1.02)
    // Pauses the holographic shimmer and seal animations while the card is being pinched or dragged.
    beginGesture()
    if (!frameRef.current) frameRef.current = requestAnimationFrame(paintView)
  }

  useEffect(
    () => () => {
      cancelAnimationFrame(frameRef.current)
      endGesture(0)
      setZoomedFlag(false)
    },
    [],
  )

  const openExpanded = () => {
    cancelAnimationFrame(frameRef.current)
    frameRef.current = 0
    lastFrameRef.current = 0
    if (contentRef.current) contentRef.current.style.transform = 'translate(0px, 0px) scale(1)'
    viewRef.current = { zoom: 1, x: 0, y: 0 }
    shownRef.current = { zoom: 1, x: 0, y: 0 }
    setZoomedFlag(false)
    if (turnTimer.current !== null) clearTimeout(turnTimer.current)
    setExpandedTurning(false)
    setExpandedFlipped(false)
    expandedFlipLockRef.current = 0
    touchRef.current.moved = false
    setExpanded(true)
  }

  const lastTapRef = useRef(0)
  const flipTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => () => {
    if (flipTimerRef.current) clearTimeout(flipTimerRef.current)
  }, [])

  // A single tap flips after the double-tap window; a second tap cancels it and expands the front face instead.
  function handleCardTap(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest('button, input, [contenteditable]')) return
    const now = Date.now()
    if (flipTimerRef.current && now - lastTapRef.current < DOUBLE_TAP_MS) {
      clearTimeout(flipTimerRef.current)
      flipTimerRef.current = null
      lastTapRef.current = 0
      openExpanded()
      return
    }
    lastTapRef.current = now
    flipTimerRef.current = setTimeout(() => {
      flipTimerRef.current = null
      flip()
    }, DOUBLE_TAP_MS)
  }

  function handleExpandedTap(e: React.MouseEvent) {
    if ((e.target as HTMLElement).closest('button, input, [contenteditable]') || touchRef.current.moved) return
    flipExpanded()
  }

  // Midpoint of two fingers, relative to the dialog centre and expressed in card (content) coordinates.
  function getFocal(e: React.TouchEvent<HTMLDivElement>) {
    const mx = (e.touches[0].clientX + e.touches[1].clientX) / 2 - centerRef.current.x
    const my = (e.touches[0].clientY + e.touches[1].clientY) / 2 - centerRef.current.y
    return toContentDelta(mx, my)
  }

  function handleExpandedTouchStart(e: React.TouchEvent<HTMLDivElement>) {
    // The dialog never moves, so its centre is measured once per gesture instead of on every touch move.
    const rect = e.currentTarget.getBoundingClientRect()
    centerRef.current = { x: rect.left + rect.width / 2, y: rect.top + rect.height / 2 }
    if (e.touches.length === 2) {
      const [first, second] = [e.touches[0], e.touches[1]]
      const focal = getFocal(e)
      touchRef.current = {
        ...touchRef.current,
        distance: Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY),
        zoom: viewRef.current.zoom,
        focalX: focal.x,
        focalY: focal.y,
        pinching: true,
        moved: false,
      }
    } else if (e.touches.length === 1) {
      touchRef.current = { ...touchRef.current, x: e.touches[0].clientX, y: e.touches[0].clientY, panX: viewRef.current.x, panY: viewRef.current.y, pinching: false, moved: false }
    }
  }

  function handleExpandedTouchMove(e: React.TouchEvent<HTMLDivElement>) {
    const view = viewRef.current
    if (e.touches.length === 2) {
      e.preventDefault()
      const [first, second] = [e.touches[0], e.touches[1]]
      const distance = Math.hypot(second.clientX - first.clientX, second.clientY - first.clientY)
      const nextZoom = Math.min(MAX_CARD_ZOOM, Math.max(1, touchRef.current.zoom * (distance / touchRef.current.distance)))
      const focal = getFocal(e)
      touchRef.current.moved = true

      let nextPan: { x: number; y: number }
      if (nextZoom >= view.zoom) {
        // Zooming in keeps the point between the fingers fixed, so any spot on the card can be magnified.
        const scale = nextZoom / view.zoom
        nextPan = {
          x: focal.x - scale * (touchRef.current.focalX - view.x),
          y: focal.y - scale * (touchRef.current.focalY - view.y),
        }
      } else {
        // Zooming out glides back towards the centre and lands exactly there at 1x.
        const shrink = view.zoom > 1 ? (nextZoom - 1) / (view.zoom - 1) : 0
        nextPan = { x: view.x * shrink, y: view.y * shrink }
      }
      touchRef.current.focalX = focal.x
      touchRef.current.focalY = focal.y
      applyView(nextZoom, clampPan(nextPan, nextZoom))
    } else if (e.touches.length === 1 && view.zoom > 1 && !touchRef.current.pinching) {
      e.preventDefault()
      touchRef.current.moved = true
      const delta = toContentDelta(e.touches[0].clientX - touchRef.current.x, e.touches[0].clientY - touchRef.current.y)
      applyView(view.zoom, clampPan({ x: touchRef.current.panX + delta.x, y: touchRef.current.panY + delta.y }, view.zoom))
    }
  }

  function handleExpandedTouchEnd(e: React.TouchEvent<HTMLDivElement>) {
    touchRef.current.distance = 0
    if (e.touches.length === 1) {
      // One finger stays down after a pinch: restart panning from here so the card does not jump.
      touchRef.current = { ...touchRef.current, x: e.touches[0].clientX, y: e.touches[0].clientY, panX: viewRef.current.x, panY: viewRef.current.y, pinching: true }
    } else if (e.touches.length === 0) {
      touchRef.current.pinching = false
    }
  }

  const renderCard = ({
    style,
    onTap,
    hiRes = false,
    isFlipped,
    flat,
  }: {
    style?: React.CSSProperties
    onTap?: (e: React.MouseEvent) => void
    hiRes?: boolean
    isFlipped: boolean
    flat: boolean
  }) => (
    <div
      className={`relative [container-type:inline-size] ${flat ? '' : '[perspective:1200px]'} ${onTap ? 'cursor-pointer' : ''}`}
      style={style}
      onClick={onTap}
    >
      <div
        className={`relative aspect-[1.585/1] w-full shadow-xl ${flat ? '' : 'transition-transform duration-[1100ms] ease-in-out [transform-style:preserve-3d]'}`}
        // Every turn starts from the flat card (no transform): the face being left sits at 0deg and the face being
        // turned to waits at 180deg. Going flat again drops the transition, so that switch is instant and invisible.
        style={{ transform: flat ? 'none' : `rotateY(${isFlipped ? -180 : 180}deg)`, borderRadius: '3.7cqw' }}
      >
        <CardFace face={card.front} label="บัตรด้านหน้า" blurred={locked} hiRes={hiRes} flat={flat} hidden={isFlipped} turned={!isFlipped} holoCard={card.holo ? card : undefined} portrait={card.portrait} seals={card.seals} numberOverlay={card.numberOverlay} />
        <CardFace face={card.back} label="บัตรด้านหลัง" blurred={locked} hiRes={hiRes} flat={flat} hidden={!isFlipped} turned={isFlipped} numberOverlay={card.backOverlay} />
      </div>
      {locked && (
        <button
          type="button"
          onClick={onRequestUnlock}
          className="absolute inset-0 z-10 flex flex-col items-center justify-center gap-2 rounded-[3.7cqw] bg-sky-100/10 text-[#4b4b4b] transition active:scale-[.98]"
          aria-label="คลิกเพื่อแสดงบัตร"
        >
          <svg className="size-12" viewBox="0 0 64 64" fill="none" aria-hidden="true">
            <path d="M20 28V19a12 12 0 0 1 24 0v9" stroke="currentColor" strokeWidth="7" strokeLinecap="round" />
            <path
              fill="currentColor"
              fillRule="evenodd"
              d="M15 25h34a5 5 0 0 1 5 5v21a5 5 0 0 1-5 5H15a5 5 0 0 1-5-5V30a5 5 0 0 1 5-5ZM32 35a5 5 0 1 0 0 10 5 5 0 0 0 0-10Z"
            />
          </svg>
          <span className="text-xl font-semibold">คลิกเพื่อแสดงบัตร</span>
        </button>
      )}
    </div>
  )

  return (
    <div className="px-5">
      {renderCard({ onTap: handleCardTap, isFlipped: flipped, flat: flatMain })}
      <div className="mt-3 flex items-center justify-center gap-4">
        <button type="button" onClick={onOpenInfo} disabled={locked} aria-label={card.infoLabel} data-no-loader className={circleBtn}>
          <PersonIcon className="size-[18px]" />
        </button>
        <button
          type="button"
          onClick={() => openExpanded()}
          disabled={locked}
          data-no-loader
          className="flex h-8 items-center gap-2 rounded-full bg-brand-dark pl-[19px] pr-[13px] text-white transition hover:bg-brand-dark/80 active:scale-95 disabled:pointer-events-none"
        >
          <ExpandIcon className="size-5" strokeWidth={1.4} />
          <span className="text-xs font-medium">{card.expandLabel}</span>
        </button>
        <button type="button" onClick={flip} aria-label="พลิกบัตร" data-no-loader data-card-flip className={circleBtn}>
          <FlipIcon className="size-[18px]" />
        </button>
      </div>

      {(expanded || preloadFront) && (
        <div
          role="dialog"
          aria-modal={expanded || undefined}
          aria-hidden={!expanded}
          style={{ visibility: expanded ? 'visible' : 'hidden' }}
          aria-label={card.expandLabel}
          className="fixed inset-0 z-50 mx-auto flex max-w-md items-center justify-center overflow-hidden bg-neutral-900/65 touch-none [overscroll-behavior:none] [touch-action:none]"
          onTouchStart={handleExpandedTouchStart}
          onTouchMove={handleExpandedTouchMove}
          onTouchEnd={handleExpandedTouchEnd}
          onTouchCancel={handleExpandedTouchEnd}
        >
          <div className="absolute inset-x-5 top-[max(env(safe-area-inset-top),1.25rem)] z-10 flex justify-between">
            <button
              type="button"
              onClick={() => {
                if (turnTimer.current !== null) clearTimeout(turnTimer.current)
                setExpandedTurning(false)
                setExpandedFlipped(false)
                cancelAnimationFrame(frameRef.current)
                frameRef.current = 0
                endGesture(0)
                setZoomedFlag(false)
                setExpanded(false)
              }}
              aria-label="ย้อนกลับ"
              className={glassBtn}
            >
              <ChevronLeft className="size-8" strokeWidth={2.5} />
            </button>
            <button type="button" onClick={flipExpanded} aria-label="พลิกบัตร" data-no-loader data-card-flip className={glassBtn}>
              <FlipIcon className="size-7" />
            </button>
          </div>
          <div
            ref={contentRef}
            className="relative shrink-0 touch-none"
            style={{
              // The box has the card's turned, on-screen shape, so its GPU layer holds just the card.
              width: `calc(${CARD_LONG} / ${CARD_RATIO})`,
              height: CARD_LONG,
              transform: 'translate(0px, 0px) scale(1)',
              opacity: preloadFront && !frontReady && !expandedFlipped ? 0 : 1,
              willChange: 'auto',
              transformOrigin: 'center',
            }}
          >
            {/* The 90deg turn lives inside the box, not on its GPU layer: a layer drawn rotated is resampled and
                looks soft, while one that only moves and scales stays sharp. */}
            <div
              className="absolute left-1/2 top-1/2"
              style={{ width: CARD_LONG, transform: 'translate(-50%, -50%) rotate(90deg)' }}
            >
              {renderCard({
                onTap: handleExpandedTap,
                hiRes: true,
                isFlipped: expandedFlipped,
                flat: flatExpanded,
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
