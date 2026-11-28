import { Minus, Plus } from 'lucide-react'
import { useState } from 'react'
import { setCategoryBudget } from '@/db/actions'
import { formatEUR } from '@/domain'
import { RollingNumber } from '@/ui/RollingNumber'
import { StatefulButton } from '@/ui/StatefulButton'

const STEP = 1000 // 10 €
const MAX = 1_000_000 // 10.000 €

type Props = { categoryId: string; initial: number; onClose: () => void }

/** Adjust a category's monthly budget in 10 € steps; the total rolls as it changes. */
export function BudgetEditor({ categoryId, initial, onClose }: Props) {
  const [value, setValue] = useState(initial)
  const nudge = (d: number) => setValue((v) => Math.min(MAX, Math.max(0, v + d)))

  return (
    <div className="grid gap-2.5">
      <div className="flex items-center justify-between rounded-sheet p-2 glass">
        <StepButton label="Restar 10 €" onClick={() => nudge(-STEP)} disabled={value === 0}>
          <Minus className="size-5" aria-hidden="true" />
        </StepButton>
        <div className="text-center">
          <p className="text-label font-medium text-muted">Presupuesto mensual</p>
          <p className="text-[28px] leading-tight font-medium">
            {/* Whole euros: the digits the counter rolls must be the digits it shows. */}
            <RollingNumber
              value={Math.round(value / 100)}
              format={(euros) => formatEUR(euros * 100, { whole: true })}
              className="tabular"
            />
          </p>
        </div>
        <StepButton label="Sumar 10 €" onClick={() => nudge(STEP)} disabled={value === MAX}>
          <Plus className="size-5" aria-hidden="true" />
        </StepButton>
      </div>
      <StatefulButton
        labels={{ idle: 'Guardar', busy: 'Guardando…', done: 'Guardado' }}
        onRun={() => setCategoryBudget(categoryId, value)}
        onStateChange={(s) => s === 'done' && setTimeout(onClose, 900)}
      />
      <button
        type="button"
        onClick={onClose}
        className="h-11 rounded-pill text-body font-medium text-muted transition-colors hover:text-ink"
      >
        Cancelar
      </button>
    </div>
  )
}

function StepButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string
  onClick: () => void
  disabled: boolean
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="grid size-12 place-items-center rounded-full bg-surface text-ink shadow-[0_1px_3px_rgb(20_23_26/0.1)] transition-transform duration-200 ease-spring active:scale-90 disabled:opacity-40"
    >
      {children}
    </button>
  )
}
