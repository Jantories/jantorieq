import type { NumberOverlay } from '@/lib/app-content'

export function CardNumberOverlay({ overlay }: { overlay: NumberOverlay }) {
  const { artboard } = overlay
  if (artboard) {
    const color = overlay.color ?? '#8c8c8c'
    return (
      <svg
        aria-hidden="true"
        viewBox="0 0 810 500"
        className="pointer-events-none absolute inset-0 size-full"
        preserveAspectRatio="none"
      >
        <text
          x={artboard.x}
          y={artboard.y}
          textAnchor="middle"
          fontFamily="AlphaDillenia, DilleniaUPC, serif"
          fontSize={artboard.size}
          fontWeight={400}
          fill={color}
          stroke={color}
          strokeWidth={artboard.stroke}
          strokeLinejoin="round"
          paintOrder="stroke fill"
          textLength={artboard.textLength}
          lengthAdjust="spacingAndGlyphs"
          xmlSpace="preserve"
        >
          {overlay.text}
        </text>
      </svg>
    )
  }
  return (
    <span
      className="pointer-events-none absolute whitespace-nowrap font-[DilleniaUPC,'Dillenia_UPC',serif] leading-none text-black"
      style={{
        left: `${overlay.x}%`,
        top: `${overlay.y}%`,
        fontSize: `${overlay.size}cqw`,
        color: overlay.color,
        transform: overlay.align === 'center' ? 'translate(-50%, -50%)' : 'translateY(-50%)',
      }}
    >
      {overlay.text}
    </span>
  )
}
