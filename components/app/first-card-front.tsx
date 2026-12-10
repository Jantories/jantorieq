type Props = { className?: string }

// The first card's front is the standalone page in /public/card (1).html, shown as-is.
// The page sizes the card to 94vw of its frame, so the iframe is scaled up by 1/0.94 to fill the frame.
export function FirstCardFront({ className = '' }: Props) {
  return (
    <div role="img" aria-label="บัตรประจำตัวประชาชน" className={`absolute inset-0 overflow-hidden ${className}`}>
      <iframe
        src="/card%20(1).html?embed=1"
        title="บัตรประจำตัวประชาชน"
        tabIndex={-1}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full origin-center scale-[1.0638] border-0 bg-transparent"
      />
    </div>
  )
}
