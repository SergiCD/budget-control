import {
  budgetProgress,
  categoryFlags,
  formatEUR,
  monthlyEquivalent,
  subscriptionFlags,
  subscriptionsMonthlyTotal,
  type Cents,
} from '@/domain'
import type { BubbleItem } from '@/features/bubbles'
import { brand } from '@/ui/brands'
import { CATEGORY_COLORS, categoryIcon } from '@/ui/categories'
import type { MonthData } from '@/hooks/useMonthData'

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
      visual: {
        id: r.c.id,
        color: r.color,
        mark: { kind: 'glyph', icon: categoryIcon(r.c.icon) },
        dimmed: active ? !active(r) : false,
      },
      amount: r.spentCents,
      label: `${r.c.name}, ${formatEUR(r.spentCents, { whole: true })}`,
    })),
    chips: [
      chip('sobre', 'Sobre presupuesto', rows.filter(matches.sobre!)),
      chip('cerca', 'Cerca del límite', rows.filter(matches.cerca!)),
    ].filter((c) => c.count > 0),
  }
}

/**
 * Live subscriptions, sized by what they cost per month. `keep` holds on to one
 * subscription even once cancelled, greyed out, so a detail screen does not lose
 * its own bubble the moment you cancel it.
 */
export function subscriptionsView(data: MonthData, filter: string | undefined, keep?: string): HomeView {
  const byId = new Map(data.categories.map((c) => [c.id, c]))
  const rows = data.subscriptions
    .filter((s) => s.status !== 'cancelled' || s.id === keep)
    .map((s) => {
      const b = brand(s.brand)
      const cat = byId.get(s.categoryId)
      const color = b?.color ?? (cat ? CATEGORY_COLORS[cat.hue] : CATEGORY_COLORS.subs)
      return {
        s,
        b,
        cat,
        color,
        monthly: monthlyEquivalent(s.amountCents, s.cadence),
        flags: subscriptionFlags(s, data.today),
      }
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
        mark: r.b
          ? { kind: 'brand', path: r.b.path }
          : { kind: 'glyph', icon: categoryIcon(r.cat?.icon ?? 'refresh-cw') },
        dimmed: r.flags.cancelled || (active ? !active(r) : false),
      },
      amount: r.monthly,
      label: `${r.s.name}, ${formatEUR(r.monthly)} al mes`,
    })),
    chips: [
      chip('renuevan', 'Renuevan', rows.filter(matches.renuevan!)),
      chip('pruebas', 'Pruebas', rows.filter(matches.pruebas!)),
      chip('sin-uso', 'Sin uso', rows.filter(matches['sin-uso']!)),
    ].filter((c) => c.count > 0),
  }
}
