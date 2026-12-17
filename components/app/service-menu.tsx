import { ChevronRight } from 'lucide-react'
import { sections, services } from '@/lib/app-content'

const CIRCLE = '#f1f1f7'

const icons = {
  check: '/icons/svc-check.png',
  certify: '/icons/svc-certify.png',
  move: '/icons/svc-move.png',
  soon: '/icons/svc-soon.png',
}

export function SectionHeader({ title, onAll, disabled = false }: { title: string; onAll?: () => void; disabled?: boolean }) {
  return (
    <div className="flex items-center justify-between px-5">
      <h2 className="text-lg font-bold leading-6 text-neutral-900">{title}</h2>
      <button
        type="button"
        onClick={onAll}
        disabled={disabled}
        className="flex items-center gap-0.5 text-sm text-neutral-500 transition hover:text-brand disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50"
      >
        {sections.seeAll}
        <ChevronRight className="size-4" />
      </button>
    </div>
  )
}

export function ServiceMenu({
  onOpenCheck,
  onOpenCertify,
  onOpenMove,
}: {
  onOpenCheck?: () => void
  onOpenCertify?: () => void
  onOpenMove?: () => void
}) {
  return (
    <section aria-label={sections.services}>
      <div className="flex items-center justify-between px-5">
        <h2 className="text-lg font-bold leading-6 text-neutral-900">{sections.services}</h2>
        <span className="flex items-center gap-0.5 text-sm text-neutral-500">
          {sections.seeAll}
          <ChevronRight className="size-4" />
        </span>
      </div>
      <ul className="mt-3.5 grid grid-cols-4 px-2">
        {services.map(({ id, label, disabled }) => {
          const content = (
            <>
              <span
                style={{ backgroundColor: CIRCLE }}
                className="flex size-[62px] items-center justify-center rounded-full"
              >
                <img src={icons[id]} alt="" draggable={false} decoding="async" className="size-[62px]" />
              </span>
              <span
                className={`w-[76px] whitespace-pre-line text-center text-xs font-normal leading-4 ${disabled ? 'text-neutral-400' : 'text-neutral-900'}`}
              >
                {label}
              </span>
            </>
          )
          const onOpen = id === 'check' ? onOpenCheck : id === 'certify' ? onOpenCertify : id === 'move' ? onOpenMove : undefined
          return (
            <li key={id} className="flex justify-center">
              {onOpen ? (
                <button type="button" data-service={id} onClick={onOpen} className="flex flex-col items-center gap-2 transition active:scale-95">
                  {content}
                </button>
              ) : (
                <div className="flex flex-col items-center gap-2">{content}</div>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
