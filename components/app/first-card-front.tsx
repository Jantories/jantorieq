type Props = { className?: string }

// The first card's front is the supplied page in /public/cards/first/front.html, shown as-is.
// In embed mode that page sizes and offsets its own frame so the clipped card lands exactly on this box.
export function FirstCardFront({ className = '' }: Props) {
  return (
    <div role="img" aria-label="บัตรประจำตัวประชาชน" className={`absolute inset-0 overflow-hidden ${className}`}>
      <iframe
        src="/cards/first/front.html?embed=1"
        title="บัตรประจำตัวประชาชน"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
      />
    </div>
  )
}
