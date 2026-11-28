import { siFigma, siIcloud, siNetflix, siNotion, siSpotify, siYoutube } from 'simple-icons'

export type Brand = { title: string; path: string; color: string }

/**
 * Brand logos from Simple Icons (CC0). Only the ones we use are imported so the
 * rest of the 3,000-icon set never reaches the bundle. Near-black brands use our
 * ink so they sit with the rest of the type.
 */
const BRANDS: Record<string, Brand> = Object.fromEntries(
  [siNetflix, siSpotify, siIcloud, siNotion, siFigma, siYoutube].map((i) => [
    i.slug,
    { title: i.title, path: i.path, color: i.hex === '000000' ? '#14171a' : `#${i.hex}` },
  ]),
)

export function brand(slug: string | undefined): Brand | undefined {
  return slug ? BRANDS[slug] : undefined
}
