type Props = { className?: string }

// The first card's front is the standalone page in /public/card-first.html, shown as-is.
export function FirstCardFront({ className = '' }: Props) {
  return (
    <div role="img" aria-label="บัตรประจำตัวประชาชน" className={`absolute inset-0 overflow-hidden ${className}`}>
      <iframe
        src="/card-first.html?embed=1"
        title="บัตรประจำตัวประชาชน"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full border-0 bg-transparent"
      />
    </div>
  )
}
