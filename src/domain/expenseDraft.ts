import { isValidISODate, type ISODate } from './dates'
import { parseEuroInput, type Cents } from './money'
import { MERCHANT_MAX, NOTE_MAX, type Category, type Expense } from './schemas'

/**
 * Rules for an expense someone is typing in. The add sheet keeps the raw text
 * the person entered; these rules turn it into an expense or say what is wrong.
 */

/** Above this a typo is more likely than a real expense (100.000 €). */
export const MAX_EXPENSE_CENTS: Cents = 10_000_000

/** What the add sheet holds while someone is typing. */
export type ExpenseDraft = {
  /** Exactly what was typed: "12", "12,5", "1.234,56". */
  amount: string
  date: ISODate
  categoryId: string | null
  merchant?: string
  note?: string
}

/**
 * Why a draft cannot be saved, one code per field. Screens map codes to their
 * own wording, so the rules never depend on copy.
 */
export type DraftError =
  | 'amount.missing'
  | 'amount.invalid'
  | 'amount.tooLarge'
  | 'date.invalid'
  | 'date.future'
  | 'category.missing'
  | 'category.unknown'
  | 'merchant.tooLong'
  | 'note.tooLong'

type Field = 'amount' | 'date' | 'category' | 'merchant' | 'note'

export type DraftResult =
  { ok: true; expense: Omit<Expense, 'id'> } | { ok: false; errors: Partial<Record<Field, DraftError>> }

type Context = { today: ISODate; categories: readonly Pick<Category, 'id'>[] }

/**
 * Checks a draft field by field and, if everything holds, returns the expense
 * to store (without an id; the database assigns it).
 *
 * - The amount must parse as a positive euro amount up to 100.000 €.
 * - The date must be a real day, today or earlier: expenses record what
 *   happened, and future charges come from subscriptions.
 * - The category must be chosen and must still exist.
 * - Merchant and note are trimmed; empty ones are dropped.
 *
 * @example
 * validateExpenseDraft({ amount: '12,5', date: '2026-11-29', categoryId: 'food' }, ctx)
 * // { ok: true, expense: { amountCents: 1250, date: '2026-11-29', categoryId: 'food' } }
 */
export function validateExpenseDraft(draft: ExpenseDraft, { today, categories }: Context): DraftResult {
  const errors: Partial<Record<Field, DraftError>> = {}

  const amountCents = parseEuroInput(draft.amount)
  if (draft.amount.trim() === '') errors.amount = 'amount.missing'
  else if (amountCents === null) errors.amount = 'amount.invalid'
  else if (amountCents > MAX_EXPENSE_CENTS) errors.amount = 'amount.tooLarge'

  if (!isValidISODate(draft.date)) errors.date = 'date.invalid'
  else if (draft.date > today) errors.date = 'date.future'

  if (!draft.categoryId) errors.category = 'category.missing'
  else if (!categories.some((c) => c.id === draft.categoryId)) errors.category = 'category.unknown'

  const merchant = draft.merchant?.trim() || undefined
  const note = draft.note?.trim() || undefined
  if (merchant && merchant.length > MERCHANT_MAX) errors.merchant = 'merchant.tooLong'
  if (note && note.length > NOTE_MAX) errors.note = 'note.tooLong'

  if (Object.keys(errors).length > 0 || amountCents === null || !draft.categoryId) return { ok: false, errors }
  return {
    ok: true,
    expense: {
      amountCents,
      date: draft.date,
      categoryId: draft.categoryId,
      ...(merchant && { merchant }),
      ...(note && { note }),
    },
  }
}
