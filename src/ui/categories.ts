import { Bus, Circle, Heart, House, RefreshCw, ShoppingBag, ShoppingCart, Ticket, type IconNode } from 'lucide'
import type { CategoryHue } from '@/domain'

/**
 * Category colours for code that paints outside CSS (canvas, WebGL).
 * Keep in step with the --color-cat-* tokens in styles/tokens.css.
 */
export const CATEGORY_COLORS: Record<CategoryHue, string> = {
  home: '#2e6bff',
  food: '#ff6b1a',
  fun: '#ff2e63',
  move: '#00b894',
  subs: '#00a8e8',
  shop: '#ffb300',
  health: '#7bc71f',
  other: '#8a94a6',
}

/** Icons a category can use, by the Lucide name stored on the category. */
const ICONS: Record<string, IconNode> = {
  house: House,
  'shopping-cart': ShoppingCart,
  ticket: Ticket,
  bus: Bus,
  'refresh-cw': RefreshCw,
  'shopping-bag': ShoppingBag,
  heart: Heart,
}

export function categoryIcon(name: string): IconNode {
  return ICONS[name] ?? Circle
}
