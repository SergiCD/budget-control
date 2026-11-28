import { Link, useNavigate } from '@tanstack/react-router'
import { ChevronLeft } from 'lucide-react'
import { useCallback, useEffect, useRef, type ReactNode } from 'react'
import { BubbleArea, type BubbleItem } from '@/features/bubbles'
import { ProgressRing } from '@/ui/ProgressRing'

type Props = {
  /** Which home view to return to. */
  backTo: 'categorias' | 'suscripciones'
  eyebrow: string
  title: string
  sentence: ReactNode
  items: BubbleItem[]
  focusId: string
  ring: { value: number; label: string } | null
  actions: ReactNode
}

/**
 * The shape every detail screen shares: a way back, what this is, the bubble in
 * the middle with its ring, and up to two actions at the thumb's reach.
 * The bubble is not drawn here — the persistent stage brings it forward.
 */
export function DetailLayout({ backTo, eyebrow, title, sentence, items, focusId, ring, actions }: Props) {
  const navigate = useNavigate()
  const heading = useRef<HTMLHeadingElement>(null)
  const goBack = useCallback(() => navigate({ to: '/', search: { vista: backTo } }), [navigate, backTo])

  // Move focus to the new screen's title so screen readers announce it, and let Escape go back.
  useEffect(() => heading.current?.focus(), [])
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && goBack()
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [goBack])

  return (
    <main className="mx-auto flex h-dvh max-w-[480px] flex-col px-[22px] pt-[max(20px,env(safe-area-inset-top))] pb-[max(24px,env(safe-area-inset-bottom))]">
      <header className="relative z-10">
        <Link
          to="/"
          search={{ vista: backTo }}
          aria-label="Volver"
          className="grid size-9 place-items-center rounded-full text-ink glass transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-95"
        >
          <ChevronLeft aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
        </Link>
        <p className="mt-4 text-label font-medium text-muted">{eyebrow}</p>
        <h1 ref={heading} tabIndex={-1} className="mt-0.5 text-title font-medium tracking-[-0.03em] outline-none">
          {title}
        </h1>
        <p className="mt-1 min-h-[2lh] max-w-[34ch] text-[15px] leading-snug text-ink-2" aria-live="polite">
          {sentence}
        </p>
      </header>

      <BubbleArea
        items={items}
        label={title}
        focusId={focusId}
        className="my-2 min-h-0 flex-1"
        // Tapping around the bubble closes the detail, like the back arrow.
        onBackgroundTap={goBack}
        overlay={
          ring ? ({ radius }) => <ProgressRing radius={radius} value={ring.value} label={ring.label} /> : undefined
        }
      />

      <div className="relative z-10 grid gap-2.5">{actions}</div>
    </main>
  )
}
