import { ArrowUpRight } from 'lucide-react'

const BUILT_WITH = [
  ['Interfaz', 'React 19 y TypeScript'],
  ['Burbujas', 'Física 2D propia y cristal líquido en WebGL'],
  ['Datos', 'IndexedDB con Dexie: nada sale de tu navegador'],
  ['Rutas', 'TanStack Router, con la vista en la URL'],
] as const

/**
 * On a wide screen the app is still a phone-width column, so the empty sides
 * explain what you are looking at: what it is on the left, how it is built on
 * the right. Hidden below 1200 px, where the app fills the screen.
 */
export function DesktopNotes() {
  return (
    <>
      <aside className="fixed top-1/2 right-[calc(50%+280px)] z-10 hidden w-[300px] -translate-y-1/2 min-[1200px]:block">
        <p className="inline-flex h-7 items-center gap-2 rounded-pill px-3 text-[13px] font-medium text-ink-2 glass">
          <span aria-hidden="true" className="size-1.5 rounded-full bg-accent" />
          En desarrollo
        </p>
        <h2 className="mt-5 text-[34px] leading-[1.05] font-medium tracking-[-0.035em]">Budget Control</h2>
        <p className="mt-3 text-body leading-relaxed text-ink-2">
          Gastos y suscripciones como burbujas de cristal: cuanto más gastas en algo, más grande y pesada es su burbuja.
        </p>
        <p className="mt-3 text-[15px] leading-relaxed text-muted">
          Está pensada para el móvil. Aquí puedes tocar las burbujas, arrastrarlas y añadir gastos: se guardan solo en
          este navegador.
        </p>
        <div className="mt-6 flex gap-2">
          <ExternalLink href="https://github.com/SergiCD/budget-control">Ver el código</ExternalLink>
          <ExternalLink href="https://cheli-studio.vercel.app">Portfolio</ExternalLink>
        </div>
      </aside>

      <aside
        aria-label="Cómo está hecha"
        className="fixed top-1/2 left-[calc(50%+280px)] z-10 hidden w-[260px] -translate-y-1/2 min-[1200px]:block"
      >
        <h2 className="text-label font-medium text-muted">Cómo está hecha</h2>
        <dl className="mt-3 divide-y divide-hair border-y border-hair">
          {BUILT_WITH.map(([term, detail]) => (
            <div key={term} className="py-3">
              <dt className="text-[13px] font-medium text-muted">{term}</dt>
              <dd className="mt-0.5 text-[15px] leading-snug text-ink">{detail}</dd>
            </div>
          ))}
        </dl>
      </aside>
    </>
  )
}

function ExternalLink({ href, children }: { href: string; children: string }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="inline-flex h-9 items-center gap-1 rounded-pill pr-3 pl-4 text-[14px] font-medium text-ink glass transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-95"
    >
      {children}
      <ArrowUpRight aria-hidden="true" className="size-4" strokeWidth={2.2} />
    </a>
  )
}
