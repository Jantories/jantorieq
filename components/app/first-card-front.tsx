type Props = { className?: string }

// The first card's front is the standalone page in /public/card (1).html, shown as-is.
// The page draws its card at 94vw inside its own frame and clips it with inset(1% 0.5% 0.6% 0.5%),
// so the iframe is shifted and scaled until the clipped card edges land exactly on this frame's edges.
const FIT = 'scale(1.0747, 1.105) translate(-3.471%, -2.918%)'

export function FirstCardFront({ className = '' }: Props) {
  return (
    <div role="img" aria-label="บัตรประจำตัวประชาชน" className={`absolute inset-0 overflow-hidden ${className}`}>
      <iframe
        src="/card%20(1).html?embed=1"
        title="บัตรประจำตัวประชาชน"
        tabIndex={-1}
        aria-hidden="true"
        style={{ transform: FIT, transformOrigin: '0 0' }}
        className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
      />
    </div>
  )
}
