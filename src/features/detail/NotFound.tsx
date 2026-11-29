import { Link } from '@tanstack/react-router'

/** For a stale link or a deleted record: say so plainly and offer the way back. */
export function NotFound({ back, what }: { back: 'categorias' | 'suscripciones'; what: string }) {
  return (
    <main className="mx-auto grid h-dvh max-w-[480px] place-content-center gap-4 px-[22px] text-center">
      <p className="text-title font-medium tracking-[-0.03em]">{what} ya no existe</p>
      <Link
        to="/"
        search={{ vista: back }}
        className="mx-auto inline-flex h-11 items-center rounded-pill px-5 font-medium glass"
      >
        Volver al inicio
      </Link>
    </main>
  )
}
