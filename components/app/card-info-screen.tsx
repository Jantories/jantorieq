import Image from 'next/image'
import { UserRound } from 'lucide-react'
import { BackButton } from './page-parts'

type Props = { cardInfo: { photo?: string; title: string; photoTitle: string; photoSub: string; numberLabel: string; number: string; nameTh: string; nameEn: string; addressLabel: string; address: string; birthLabel: string; birth: string; issueLabel: string; issue: string; expiryLabel: string; expiry: string }; onBack: () => void }

function Field({ label, value, align = 'left' }: { label: string; value: string; align?: 'left' | 'right' }) {
  return (
    <div className={align === 'right' ? 'text-right' : undefined}>
      <p className="text-base font-bold text-neutral-900">{label}</p>
      <p className="text-base text-neutral-700">{value}</p>
    </div>
  )
}

export function CardInfoScreen({ cardInfo: c, onBack }: Props) {
  return (
    <main className="flex min-h-dvh flex-1 flex-col bg-brand">
      <header className="grid grid-cols-[3.5rem_1fr_3.5rem] items-center px-5 pb-6 pt-[max(env(safe-area-inset-top),1.5rem)]">
        <BackButton onClick={onBack} variant="dark" />
        <h1 className="text-center text-2xl font-bold text-white">{c.title}</h1>
      </header>

      <div className="flex-1 rounded-t-[2rem] bg-white px-5 pb-28 pt-8">
        <div className="text-center">
          <h2 className="text-xl font-medium text-brand">{c.photoTitle}</h2>
          <p className="text-base text-neutral-800">{c.photoSub}</p>
        </div>

        {c.photo ? (
          <div className="relative mx-auto mt-3 block aspect-[5/6] w-[72%] overflow-hidden bg-neutral-100">
            <Image src={c.photo} alt={c.photoTitle} fill sizes="(max-width: 448px) 72vw, 320px" className={`object-cover ${c.photo === '/images/alpha/portrait-eighth.png' ? 'scale-[1.06]' : c.photo === '/images/alpha/portrait-ninth.png' ? 'scale-[1.08]' : ''}`} priority />
          </div>
        ) : (
          <div
            className="relative mx-auto mt-3 block aspect-[5/6] w-[72%] overflow-hidden bg-neutral-100"
            style={{ backgroundImage: 'repeating-linear-gradient(180deg,#ebebef 0 21%,#4b4b4b 21% 21.6%)' }}
          >
            <UserRound className="mx-auto size-24 text-neutral-400" />
          </div>
        )}

        <div className="mt-6 text-center">
          <p className="text-sm text-neutral-500">{c.numberLabel}</p>
          <p className="text-2xl tracking-wide text-neutral-800">{c.number}</p>
        </div>
        <div className="mx-auto my-5 flex w-2/3 items-center gap-2 text-neutral-300" aria-hidden>
          <span className="h-px flex-1 bg-current" />
          <span className="size-1 rounded-full bg-current" />
          <span className="h-px flex-1 bg-current" />
        </div>

        <div className="flex flex-col gap-5 rounded-3xl bg-page p-6">
          <div className="text-center">
            <p className="text-2xl font-medium text-[#1c2a6b]">{c.nameTh}</p>
            <p className="whitespace-pre text-lg text-neutral-700">{c.nameEn}</p>
          </div>
          <Field label={c.addressLabel} value={c.address} />
          <Field label={c.birthLabel} value={c.birth} />
          <div className="flex justify-between gap-4">
            <Field label={c.issueLabel} value={c.issue} />
            <Field label={c.expiryLabel} value={c.expiry} align="right" />
          </div>
        </div>
      </div>
    </main>
  )
}
