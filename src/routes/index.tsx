import { Link, createFileRoute } from '@tanstack/react-router'
import { useLiveQuery } from 'dexie-react-hooks'
import { db } from '@/db/database'
import { formatEUR, monthOf, todayISO, totalSpent } from '@/domain'

export const Route = createFileRoute('/')({
  component: Home,
})

const monthName = new Intl.DateTimeFormat('es-ES', { month: 'long' })

/** Placeholder home until the bubble scene lands in phase 2: proves the data path end to end. */
function Home() {
  const expenses = useLiveQuery(() => db.expenses.toArray(), [])
  const month = monthOf(todayISO())
  const total = expenses ? totalSpent(expenses, month) : null

  return (
    <main className="mx-auto flex min-h-dvh max-w-[430px] flex-col px-[22px] pt-[max(24px,env(safe-area-inset-top))]">
      <p className="text-label font-medium text-muted">Gastado en {monthName.format(new Date())}</p>
      <p className="tabular mt-1 text-total font-medium leading-tight">{total === null ? '—' : formatEUR(total)}</p>
      <p className="mt-2 max-w-[28ch] text-body text-ink-2">
        La escena de burbujas llega en la fase 2. Mientras tanto, el laboratorio muestra los bloques de interfaz.
      </p>
      <Link
        to="/lab"
        className="glass mt-6 inline-flex h-11 w-fit items-center rounded-pill px-5 font-medium transition-transform duration-200 ease-spring hover:-translate-y-px active:scale-[.97]"
      >
        Abrir el laboratorio
      </Link>
    </main>
  )
}
