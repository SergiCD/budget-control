import {
  budgetProgress,
  categoryFlags,
  formatEUR,
  monthlyEquivalent,
  relativeDay,
  subscriptionFlags,
  subscriptionsMonthlyTotal,
  type Cents,
} from '@/domain'
import type { BubbleItem } from '@/features/bubbles'
import { brand } from '@/ui/brands'
import { CATEGORY_COLORS, categoryIcon } from '@/ui/categories'
import type { MonthData } from './useMonthData'

export const VIEWS = [
  { value: 'categorias', label: 'Categorías' },
  { value: 'suscripciones', label: 'Suscripciones' },
] as const
export type ViewId = (typeof VIEWS)[number]['value']

export type Chip = { id: string; label: string; count: number; colors: string[] }

export type HomeView = {
  label: string
  total: Cents
  items: BubbleItem[]
  chips: Chip[]
  /** The sentence for a selected bubble, or null if the id is not in this view. */
  describe: (id: string) => string | null
}

const MAX_DOTS = 3

function chip(id: string, label: string, members: { color: string }[]): Chip {
  return { id, label, count: members.length, colors: members.slice(0, MAX_DOTS).map((m) => m.color) }
}

/** This month's spending, one bubble per category with spend. */
export function categoriesView(data: MonthData, filter: string | undefined, monthName: string): HomeView {
  const rows = data.categories
    .map((c) => {
      const spentCents = data.spent.get(c.id) ?? 0
      const progress = budgetProgress(c, spentCents)
      return { c, spentCents, progress, flags: categoryFlags(progress), color: CATEGORY_COLORS[c.hue] }
    })
    .filter((r) => r.spentCents > 0)

  const matches: Record<string, (r: (typeof rows)[number]) => boolean> = {
    sobre: (r) => r.flags.over,
    cerca: (r) => r.flags.near,
  }
  const active = filter && matches[filter] ? matches[filter] : null

  return {
    label: `Gastado en ${monthName}`,
    total: rows.reduce((s, r) => s + r.spentCents, 0),
    items: rows.map((r) => ({
      visual: { id: r.c.id, color: r.color, mark: { kind: 'glyph', icon: categoryIcon(r.c.icon) }, dimmed: active ? !active(r) : false },
      amount: r.spentCents,
      label: `${r.c.name}, ${formatEUR(r.spentCents, { whole: true })}`,
    })),
    chips: [
      chip('sobre', 'Sobre presupuesto', rows.filter(matches.sobre!)),
      chip('cerca', 'Cerca del límite', rows.filter(matches.cerca!)),
    ].filter((c) => c.count > 0),
    describe: (id) => {
      const r = rows.find((x) => x.c.id === id)
      if (!r) return null
      const { progress: p } = r
      if (p.ratio === null) return `${r.c.name}: ${formatEUR(r.spentCents)} este mes.`
      const tail = p.over ? `te has pasado ${formatEUR(p.spentCents - p.budgetCents, { whole: true })}` : `${Math.round(p.ratio * 100)} %`
      return `${r.c.name}: ${formatEUR(r.spentCents, { whole: true })} de ${formatEUR(p.budgetCents, { whole: true })} · ${tail}`
    },
  }
}

/** Live subscriptions, sized by what they cost per month. */
export function subscriptionsView(data: MonthData, filter: string | undefined): HomeView {
  const byId = new Map(data.categories.map((c) => [c.id, c]))
  const rows = data.subscriptions
    .filter((s) => s.status !== 'cancelled')
    .map((s) => {
      const b = brand(s.brand)
      const cat = byId.get(s.categoryId)
      const color = b?.color ?? (cat ? CATEGORY_COLORS[cat.hue] : CATEGORY_COLORS.subs)
      return { s, b, cat, color, monthly: monthlyEquivalent(s.amountCents, s.cadence), flags: subscriptionFlags(s, data.today) }
    })

  const matches: Record<string, (r: (typeof rows)[number]) => boolean> = {
    renuevan: (r) => r.flags.renewsSoon,
    pruebas: (r) => r.flags.trial,
    'sin-uso': (r) => r.flags.unused,
  }
  const active = filter && matches[filter] ? matches[filter] : null

  return {
    label: 'Suscripciones al mes',
    total: subscriptionsMonthlyTotal(data.subscriptions),
    items: rows.map((r) => ({
      visual: {
        id: r.s.id,
        color: r.color,
        mark: r.b ? { kind: 'brand', path: r.b.path } : { kind: 'glyph', icon: categoryIcon(r.cat?.icon ?? 'refresh-cw') },
        dimmed: active ? !active(r) : false,
      },
      amount: r.monthly,
      label: `${r.s.name}, ${formatEUR(r.monthly)} al mes`,
    })),
    chips: [
      chip('renuevan', 'Renuevan', rows.filter(matches.renuevan!)),
      chip('pruebas', 'Pruebas', rows.filter(matches.pruebas!)),
      chip('sin-uso', 'Sin uso', rows.filter(matches['sin-uso']!)),
    ].filter((c) => c.count > 0),
    describe: (id) => {
      const r = rows.find((x) => x.s.id === id)
      if (!r) return null
      const { s } = r
      if (s.status === 'trial' && s.trialEndsAt) {
        return `${s.name}: gratis hasta ${relativeDay(data.today, s.trialEndsAt)}, luego ${formatEUR(s.amountCents)} al mes.`
      }
      const price = s.cadence === 'monthly' ? `${formatEUR(s.amountCents)} al mes` : s.cadence === 'yearly' ? `${formatEUR(s.amountCents)} al año` : `${formatEUR(s.amountCents)} a la semana`
      return `${s.name}: ${price} · se renueva ${relativeDay(data.today, s.nextChargeAt)}.`
    },
  }
}
