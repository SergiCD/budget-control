import { motion, useDragControls, useReducedMotion, type PanInfo } from 'framer-motion'
import {
  Bus,
  Circle,
  Delete,
  Heart,
  House,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Ticket,
  X,
  type LucideIcon,
} from 'lucide-react'
import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { addExpense, deleteExpense, updateExpense, type SaveErrors } from '@/db/actions'
import { addDays, MERCHANT_MAX, type Category, type Expense, type ISODate } from '@/domain'
import { CATEGORY_COLORS } from '@/ui/categories'
import { StatefulButton } from '@/ui/StatefulButton'
import { displayAmount, keyFromKeyboard, press, toDraftAmount, typedAmount, type Key } from './keypad'

const GLYPHS: Record<string, LucideIcon> = {
  house: House,
  'shopping-cart': ShoppingCart,
  ticket: Ticket,
  bus: Bus,
  'refresh-cw': RefreshCw,
  'shopping-bag': ShoppingBag,
  heart: Heart,
}

/** The rules answer with codes; this is how the sheet says them. */
const MESSAGES: Record<string, string> = {
  'amount.missing': 'Escribe cuánto has gastado.',
  'amount.invalid': 'Ese importe no se puede leer.',
  'amount.tooLarge': 'Como máximo, 100.000 €.',
  'date.invalid': 'Elige un día válido.',
  'date.future': 'Elige hoy o un día anterior.',
  'category.missing': 'Elige una categoría.',
  'category.unknown': 'Esa categoría ya no existe.',
  'expense.notFound': 'Este gasto ya no existe.',
  'merchant.tooLong': `Como máximo, ${MERCHANT_MAX} caracteres.`,
}

const KEYS: Key[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'back']

type Props = {
  categories: Category[]
  today: ISODate
  /** The expense to edit. Without it, the sheet adds a new one. */
  expense?: Expense
  onClose: () => void
}

/**
 * The sheet to add an expense, or to edit or delete a saved one: a big amount
 * typed on its own keypad, a row of small category bubbles, the day and,
 * optionally, where. Saving goes through the same rules as storage.
 * Mount it inside AnimatePresence so it can slide away.
 */
export function ExpenseSheet({ categories, today, expense, onClose }: Props) {
  const reduce = useReducedMotion()
  const titleId = useId()
  const sheet = useRef<HTMLDialogElement>(null)
  const drag = useDragControls()
  const [amount, setAmount] = useState(expense ? typedAmount(expense.amountCents) : '')
  // A saved amount is replaced by the first digit typed; Backspace corrects it instead.
  const [untouched, setUntouched] = useState(expense !== undefined)
  const [categoryId, setCategoryId] = useState<string | null>(expense?.categoryId ?? null)
  const [date, setDate] = useState(expense?.date ?? today)
  const [merchant, setMerchant] = useState(expense?.merchant ?? '')
  const [errors, setErrors] = useState<SaveErrors>({})

  const type = useCallback(
    (key: Key) => {
      setAmount((a) => press(untouched && key !== 'back' ? '' : a, key))
      setUntouched(false)
      setErrors(({ amount: _, ...rest }) => rest)
    },
    [untouched],
  )

  // Focus the sheet on open and give focus back to whatever opened it.
  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null
    sheet.current?.focus()
    return () => opener?.focus()
  }, [])

  // Escape closes; digits, comma and Backspace type, unless a text field has focus.
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onClose()
      if (e.target instanceof HTMLInputElement && e.target.type !== 'radio') return
      const key = keyFromKeyboard(e.key)
      if (key) {
        e.preventDefault()
        type(key)
      }
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [onClose, type])

  const save = async () => {
    // Editing replaces the whole expense, so the note, which has no field here, goes along.
    const draft = { amount: toDraftAmount(amount), date, categoryId, merchant, note: expense?.note }
    const result = await (expense ? updateExpense(expense.id, draft, today) : addExpense(draft, today))
    if (!result.ok) {
      setErrors(result.errors)
      throw new Error('invalid')
    }
    setTimeout(onClose, 450)
  }

  const onDragEnd = (_: unknown, info: PanInfo) => {
    if (info.offset.y > 120 || info.velocity.y > 600) onClose()
  }

  const yesterday = addDays(today, -1)
  const fieldError = errors.expense ?? errors.amount ?? errors.category ?? errors.date ?? errors.merchant

  return (
    <>
      <motion.div
        aria-hidden="true"
        className="fixed inset-0 z-40 bg-ink/25"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.dialog
        ref={sheet}
        open
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className="fixed inset-x-0 top-auto bottom-0 z-50 mx-auto flex max-h-[94dvh] w-full max-w-[480px] flex-col overflow-y-auto rounded-t-sheet border-0 bg-ground px-[22px] pt-2 pb-[max(20px,env(safe-area-inset-bottom))] text-ink shadow-[0_-20px_50px_-20px_rgb(20_23_26/0.35)] outline-none"
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={reduce ? { duration: 0 } : { type: 'spring', stiffness: 380, damping: 36 }}
        drag={reduce ? false : 'y'}
        dragControls={drag}
        dragListener={false}
        dragConstraints={{ top: 0, bottom: 0 }}
        dragElastic={{ top: 0, bottom: 0.6 }}
        onDragEnd={onDragEnd}
      >
        {/* Only the top strip drags the sheet down, so the keypad and the category row never fight it. */}
        <div onPointerDown={(e) => drag.start(e)} className="-mx-[22px] -mt-2 touch-none px-[22px] pt-2">
          <div aria-hidden="true" className="mx-auto mb-3 h-1 w-10 rounded-full bg-ink/15" />
          <div className="flex items-center justify-between">
            <h2 id={titleId} className="text-label font-medium text-muted">
              {expense ? 'Editar gasto' : 'Nuevo gasto'}
            </h2>
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar"
              className="grid size-9 place-items-center rounded-full text-ink glass transition-transform duration-200 ease-spring active:scale-95"
            >
              <X aria-hidden="true" className="size-[18px]" strokeWidth={2.2} />
            </button>
          </div>
        </div>

        <p className="mt-1 text-[52px] leading-none font-medium tabular tracking-[-0.03em]" aria-live="polite">
          <motion.span
            key={amount}
            className={`inline-block ${amount ? 'text-ink' : 'text-muted/50'}`}
            initial={reduce ? false : { scale: 0.97, y: 2 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: 'spring', stiffness: 700, damping: 26 }}
          >
            {displayAmount(amount)}
          </motion.span>{' '}
          €
        </p>
        <p role="alert" className="mt-1.5 min-h-[1lh] text-[14px] font-medium text-accent">
          {fieldError ? MESSAGES[fieldError] : ''}
        </p>

        <fieldset className="mt-2">
          <legend className="text-label font-medium text-muted">Categoría</legend>
          <div className="-mx-[22px] mt-2 flex gap-1 overflow-x-auto px-[18px] pt-1 pb-1">
            {categories.map((c) => (
              <CategoryChoice
                key={c.id}
                category={c}
                on={c.id === categoryId}
                onPick={() => {
                  setCategoryId(c.id)
                  setErrors(({ category: _, ...rest }) => rest)
                }}
              />
            ))}
          </div>
        </fieldset>

        <div className="mt-3 flex flex-wrap items-center gap-2">
          <DayChip label="Hoy" on={date === today} onPick={() => setDate(today)} />
          <DayChip label="Ayer" on={date === yesterday} onPick={() => setDate(yesterday)} />
          <label className="relative">
            <span className="sr-only">Otro día</span>
            <input
              type="date"
              value={date}
              max={today}
              onChange={(e) => e.target.value && setDate(e.target.value)}
              className={`h-9 rounded-pill px-3.5 text-[14px] font-medium glass ${date !== today && date !== yesterday ? 'text-ink' : 'text-muted'}`}
            />
          </label>
        </div>

        <label className="mt-3 block">
          <span className="sr-only">Dónde (opcional)</span>
          <input
            type="text"
            value={merchant}
            maxLength={MERCHANT_MAX}
            onChange={(e) => setMerchant(e.target.value)}
            placeholder="¿Dónde? (opcional)"
            autoComplete="off"
            className="h-11 w-full rounded-control bg-surface/80 px-4 text-body text-ink placeholder:text-muted focus-visible:outline-2 focus-visible:outline-accent"
          />
        </label>

        <div className="mt-3 grid grid-cols-3 gap-1.5">
          {KEYS.map((k) => (
            <button
              key={k}
              type="button"
              onClick={() => type(k)}
              aria-label={k === 'back' ? 'Borrar' : k === ',' ? 'Coma decimal' : k}
              className="grid h-[52px] place-items-center rounded-control bg-surface/70 text-[22px] font-medium text-ink transition-[transform,background-color] duration-150 ease-spring select-none active:scale-[.94] active:bg-surface"
            >
              {k === 'back' ? <Delete aria-hidden="true" className="size-[22px]" strokeWidth={2} /> : k}
            </button>
          ))}
        </div>

        <div className="mt-3">
          <StatefulButton
            labels={
              expense
                ? { idle: 'Guardar cambios', busy: 'Guardando…', done: 'Guardado' }
                : { idle: 'Añadir gasto', busy: 'Guardando…', done: 'Añadido' }
            }
            onRun={save}
          />
          {expense && <DeleteExpense id={expense.id} onDeleted={onClose} />}
        </div>
      </motion.dialog>
    </>
  )
}

/**
 * Deleting cannot be undone, so it takes two taps: the first asks, the second
 * deletes. The question replaces the button in place and focus lands on the
 * safe answer.
 */
function DeleteExpense({ id, onDeleted }: { id: string; onDeleted: () => void }) {
  const [asking, setAsking] = useState(false)
  // Already deleted in another tab is fine too: it is gone, which is what was asked.
  const remove = async () => {
    await deleteExpense(id)
    onDeleted()
  }

  if (!asking)
    return (
      <button
        type="button"
        onClick={() => setAsking(true)}
        className="mt-1 h-11 w-full rounded-pill text-body font-medium text-accent"
      >
        Borrar gasto
      </button>
    )
  return (
    <fieldset className="mt-1 flex h-11 items-center gap-2">
      <legend className="sr-only">¿Borrar este gasto?</legend>
      <span aria-hidden="true" className="flex-1 pl-2 text-body font-medium">
        ¿Borrar este gasto?
      </span>
      <button
        type="button"
        // oxlint-disable-next-line jsx-a11y/no-autofocus -- it replaces the button that had focus
        autoFocus
        onClick={() => setAsking(false)}
        className="h-9 rounded-pill px-3.5 text-[14px] font-medium glass"
      >
        No
      </button>
      <button
        type="button"
        onClick={remove}
        className="h-9 rounded-pill bg-accent px-3.5 text-[14px] font-medium text-white"
      >
        Sí, borrar
      </button>
    </fieldset>
  )
}

/** A small glass bubble with the category's glyph; the picked one swells and wears a ring. */
function CategoryChoice({ category, on, onPick }: { category: Category; on: boolean; onPick: () => void }) {
  const Glyph = GLYPHS[category.icon] ?? Circle
  const color = CATEGORY_COLORS[category.hue]
  return (
    <label className="flex w-[68px] shrink-0 cursor-pointer flex-col items-center gap-1.5 rounded-control py-1 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-accent">
      <input type="radio" name="category" checked={on} onChange={onPick} className="sr-only" />
      <motion.span
        animate={{ scale: on ? 1.12 : 1 }}
        transition={{ type: 'spring', stiffness: 520, damping: 14 }}
        className="grid size-12 place-items-center rounded-full"
        style={{
          color,
          background: `radial-gradient(circle at 38% 30%, color-mix(in oklab, ${color} 14%, white), color-mix(in oklab, ${color} 30%, white))`,
          boxShadow: on
            ? `0 0 0 2px var(--color-ground), 0 0 0 4px ${color}`
            : 'inset 0 0 0 1px rgb(255 255 255 / 0.7), 0 4px 10px -6px rgb(20 23 26 / 0.35)',
        }}
      >
        <Glyph aria-hidden="true" className="size-[22px]" strokeWidth={2} />
      </motion.span>
      <span className={`max-w-full truncate text-[12px] font-medium ${on ? 'text-ink' : 'text-muted'}`}>
        {category.name}
      </span>
    </label>
  )
}

function DayChip({ label, on, onPick }: { label: string; on: boolean; onPick: () => void }) {
  return (
    <button
      type="button"
      onClick={onPick}
      aria-pressed={on}
      className={`h-9 rounded-pill px-3.5 text-[14px] font-medium transition-colors ${on ? 'bg-ink text-white' : 'text-muted glass hover:text-ink'}`}
    >
      {label}
    </button>
  )
}
