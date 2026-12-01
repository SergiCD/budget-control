import { describe, expect, it } from 'vitest'
import { MAX_EXPENSE_CENTS, validateExpenseDraft, type ExpenseDraft } from './expenseDraft'
import { expenseSchema } from './schemas'

const ctx = { today: '2026-11-29', categories: [{ id: 'food' }, { id: 'home' }] }
const draft = (over: Partial<ExpenseDraft> = {}): ExpenseDraft => ({
  amount: '12,5',
  date: '2026-11-29',
  categoryId: 'food',
  ...over,
})

describe('validateExpenseDraft', () => {
  it('turns a valid draft into an expense the schema accepts', () => {
    const result = validateExpenseDraft(draft({ merchant: '  Mercadona ', note: '' }), ctx)
    expect(result).toEqual({
      ok: true,
      expense: { amountCents: 1250, date: '2026-11-29', categoryId: 'food', merchant: 'Mercadona' },
    })
    if (result.ok) expect(() => expenseSchema.parse({ id: 'e1', ...result.expense })).not.toThrow()
  })

  it.each([
    ['', 'amount.missing'],
    ['   ', 'amount.missing'],
    ['abc', 'amount.invalid'],
    ['0', 'amount.invalid'],
    ['12,345', 'amount.invalid'],
    ['100.000,01', 'amount.tooLarge'],
  ])('flags the amount %j as %s', (amount, code) => {
    expect(validateExpenseDraft(draft({ amount }), ctx)).toMatchObject({ ok: false, errors: { amount: code } })
  })

  it('accepts exactly the maximum amount', () => {
    const result = validateExpenseDraft(draft({ amount: '100.000' }), ctx)
    expect(result.ok && result.expense.amountCents).toBe(MAX_EXPENSE_CENTS)
  })

  it('accepts today and the past, but not the future or an impossible day', () => {
    expect(validateExpenseDraft(draft({ date: '2025-01-31' }), ctx).ok).toBe(true)
    expect(validateExpenseDraft(draft({ date: '2026-11-30' }), ctx)).toMatchObject({ errors: { date: 'date.future' } })
    expect(validateExpenseDraft(draft({ date: '2026-02-30' }), ctx)).toMatchObject({ errors: { date: 'date.invalid' } })
  })

  it('requires a category that still exists', () => {
    expect(validateExpenseDraft(draft({ categoryId: null }), ctx)).toMatchObject({
      errors: { category: 'category.missing' },
    })
    expect(validateExpenseDraft(draft({ categoryId: 'gone' }), ctx)).toMatchObject({
      errors: { category: 'category.unknown' },
    })
  })

  it('limits merchant and note length after trimming', () => {
    expect(validateExpenseDraft(draft({ merchant: 'x'.repeat(61) }), ctx)).toMatchObject({
      errors: { merchant: 'merchant.tooLong' },
    })
    expect(validateExpenseDraft(draft({ merchant: ` ${'x'.repeat(60)} ` }), ctx).ok).toBe(true)
    expect(validateExpenseDraft(draft({ note: 'x'.repeat(201) }), ctx)).toMatchObject({
      errors: { note: 'note.tooLong' },
    })
  })

  it('reports every problem at once, so the sheet can mark all fields', () => {
    const result = validateExpenseDraft({ amount: '', date: '2026-12-01', categoryId: null }, ctx)
    expect(result).toEqual({
      ok: false,
      errors: { amount: 'amount.missing', date: 'date.future', category: 'category.missing' },
    })
  })
})
