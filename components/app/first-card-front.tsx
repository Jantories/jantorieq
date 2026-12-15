type Props = { src?: string; className?: string }

// The front is a supplied page (e.g. /public/cards/first/front.html), shown as-is.
// In embed mode that page sizes and offsets its own frame so the clipped card lands exactly on this box.
export function FirstCardFront({ src = '/cards/first/front.html?embed=1', className = '' }: Props) {
  return (
    <div role="img" aria-label="บัตรประจำตัวประชาชน" className={`absolute inset-0 overflow-hidden ${className}`}>
      <iframe
        src={src}
        title="บัตรประจำตัวประชาชน"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
      />
    </div>
  )
}
