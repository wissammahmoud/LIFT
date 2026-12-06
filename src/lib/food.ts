/** Food data from Open Food Facts, and the macro arithmetic. */

export const NUTRIENTS = [
  { key: 'kcal', label: 'Calories', unit: 'kcal', off: 'energy-kcal_100g', max: 950 },
  { key: 'protein', label: 'Protein', unit: 'g', off: 'proteins_100g', max: 100 },
  { key: 'carbs', label: 'Carbs', unit: 'g', off: 'carbohydrates_100g', max: 100 },
  { key: 'fat', label: 'Fat', unit: 'g', off: 'fat_100g', max: 100 },
  { key: 'fibre', label: 'Fibre', unit: 'g', off: 'fiber_100g', max: 100 },
  { key: 'sugars', label: 'Sugars', unit: 'g', off: 'sugars_100g', max: 100 },
  { key: 'satFat', label: 'Saturated fat', unit: 'g', off: 'saturated-fat_100g', max: 100 },
  { key: 'salt', label: 'Salt', unit: 'g', off: 'salt_100g', max: 100 },
] as const

export type NutrientKey = (typeof NUTRIENTS)[number]['key']
/** A missing key means "unknown", which is not the same as zero. */
export type Nutrients = Partial<Record<NutrientKey, number>>

export const MACROS = ['kcal', 'protein', 'carbs', 'fat'] as const satisfies readonly NutrientKey[]

export const MEALS = [
  { value: 'breakfast', label: 'Breakfast' },
  { value: 'lunch', label: 'Lunch' },
  { value: 'dinner', label: 'Dinner' },
  { value: 'snack', label: 'Snack' },
] as const

export type Meal = (typeof MEALS)[number]['value']

export const mealAt = (hour: number): Meal =>
  hour < 11 ? 'breakfast' : hour < 16 ? 'lunch' : hour < 18 ? 'snack' : hour < 23 ? 'dinner' : 'snack'

export interface Food {
  id: string
  name: string
  brand?: string
  code?: string
  /** Per 100 g (or 100 ml). */
  per100: Nutrients
  /** Grams (or ml) in one serving. */
  serving?: number
  image?: string
  source: 'off' | 'mine'
  /** Calories typed in directly, not a food that can be added again. */
  quick?: boolean
}

export interface Entry {
  id: string
  /** YYYY-MM-DD, local time. */
  date: string
  meal: Meal
  grams: number
  /** Copy of the food as it was when logged. */
  food: Food
}

const round = (n: number) => Math.round(n * 100) / 100

function amount(value: unknown, max: number): number | undefined {
  if ((typeof value !== 'number' && typeof value !== 'string') || value === '') return undefined
  const n = Number(value)
  // Crowd-sourced entries sometimes hold impossible numbers; those count as unknown.
  return Number.isFinite(n) && n >= 0 && n <= max ? round(n) : undefined
}

const text = (v: unknown) => (typeof v === 'string' ? v.trim() : '')

/** Some brands are stored as web addresses ("taanayel-les-fermes"), so those are written normally. */
const brandName = (brand: string) =>
  /^[a-z0-9]+(-[a-z0-9]+)*$/.test(brand) ? brand.split('-').map((w) => w[0].toUpperCase() + w.slice(1)).join(' ') : brand

/** Turns an Open Food Facts product into our shape. */
export function fromOff(raw: unknown): Food | null {
  if (!raw || typeof raw !== 'object') return null
  const p = raw as Record<string, unknown>
  const code = text(p.code)
  if (!code) return null
  const values = (p.nutriments ?? {}) as Record<string, unknown>

  const per100: Nutrients = {}
  for (const n of NUTRIENTS) {
    const v = amount(values[n.off], n.max)
    if (v !== undefined) per100[n.key] = v
  }
  if (per100.kcal === undefined) {
    const kj = amount(values['energy-kj_100g'] ?? values['energy_100g'], 4000)
    if (kj !== undefined) per100.kcal = round(kj / 4.184)
  }

  // The product service sends brands as "A,B"; the search service as ["xx:A", "xx:B"].
  const brands = Array.isArray(p.brands) ? p.brands : text(p.brands).split(',')
  const brand = brandName(text(brands[0]).replace(/^[a-z]{2}:/, ''))
  const serving = amount(p.serving_quantity, 2000)
  const image = text(p.image_front_small_url)

  return {
    id: 'off:' + code,
    code,
    name: text(p.product_name) || brand || 'Unnamed product',
    brand: brand || undefined,
    per100,
    serving: serving || undefined,
    image: image.startsWith('https://images.openfoodfacts.org/') ? image : undefined,
    source: 'off',
  }
}

export function scale(per100: Nutrients, grams: number): Nutrients {
  const out: Nutrients = {}
  for (const n of NUTRIENTS) {
    const v = per100[n.key]
    if (v !== undefined) out[n.key] = (v * grams) / 100
  }
  return out
}

/** Sums a day. `unknown` counts the entries that have no value, so a total is never passed off as complete. */
export function totals(entries: Entry[]) {
  const sum = Object.fromEntries(NUTRIENTS.map((n) => [n.key, 0])) as Record<NutrientKey, number>
  const unknown = { ...sum }
  for (const e of entries) {
    const eaten = scale(e.food.per100, e.grams)
    for (const n of NUTRIENTS) {
      const v = eaten[n.key]
      if (v === undefined) unknown[n.key]++
      else sum[n.key] += v
    }
  }
  return { sum, unknown }
}

export function show(value: number | undefined, key: NutrientKey): string {
  if (value === undefined) return '—'
  if (key === 'kcal' || value >= 10) return Math.round(value).toLocaleString('en-US')
  return String(Math.round(value * 10) / 10)
}

export const hasMacros = (food: Food) => MACROS.every((k) => food.per100[k] !== undefined)

/** Converts label values given for `basis` grams into per-100 g values. */
export function fromBasis(values: Nutrients, basis: number): { per100: Nutrients; problem?: string } {
  const per100: Nutrients = {}
  for (const n of NUTRIENTS) {
    const v = values[n.key]
    if (v === undefined) continue
    const scaled = round((v * 100) / basis)
    if (scaled > n.max)
      return { per100, problem: `${n.label} is too high for ${basis} g. Check the numbers and the weight they are for.` }
    per100[n.key] = scaled
  }
  return { per100 }
}

const trim = (n: number) => Math.round(n * 10) / 10

/** The portion sizes offered for a food. A count of 1 g steps covers any other amount. */
export function servingSizes(serving?: number): { size: number; label: string }[] {
  const sizes = serving && serving !== 100 && serving !== 1 ? [{ size: serving, label: `1 serving (${trim(serving)} g)` }] : []
  return [...sizes, { size: 100, label: '100 g' }, { size: 1, label: '1 g' }]
}

export interface Amount {
  size: number
  count: number
}

export const amountGrams = (a: Amount) => round(a.size * a.count)

/** Reads a logged weight back as "how many of which size". */
export function splitAmount(grams: number, serving?: number): Amount {
  if (serving && serving !== 1) {
    const quarters = (grams / serving) * 4
    if (quarters >= 1 && Math.abs(quarters - Math.round(quarters)) < 0.02) return { size: serving, count: Math.round(quarters) / 4 }
  }
  return grams >= 100 && grams % 100 === 0 ? { size: 100, count: grams / 100 } : { size: 1, count: grams }
}

/** Share of the energy that comes from each macro; null when any of them is unknown. */
export function energySplit({ carbs, fat, protein }: Nutrients) {
  if (carbs === undefined || fat === undefined || protein === undefined) return null
  const all = carbs * 4 + fat * 9 + protein * 4
  return all ? { carbs: (carbs * 4) / all, fat: (fat * 9) / all, protein: (protein * 4) / all } : null
}

export function cleanBarcode(input: string): string | null {
  const digits = input.replace(/[\s-]/g, '')
  return /^\d{8,14}$/.test(digits) ? digits : null
}

/**
 * The search service matches plain words against product names but not brands, so each word is
 * also tried as part of a brand. Brand matching is case sensitive, hence the three spellings.
 */
function nameOrBrand(word: string): string {
  // Very short words match far too many brands, and Arabic in a brand pattern matches everything.
  if (word.length < 3 || !/^[a-z0-9]*[a-z][a-z0-9]*$/.test(word)) return word
  const spellings = [word, word[0].toUpperCase() + word.slice(1), word.toUpperCase()]
  return `(${[word, ...new Set(spellings.map((s) => `brands:*${s}*`))].join(' OR ')})`
}

export function searchQuery(input: string, lebanonOnly: boolean): string | null {
  // Punctuation has a special meaning to the search service, so only words are sent.
  const words = input
    .toLowerCase()
    .replace(/['’]s\b/g, '')
    .replace(/[^\p{L}\p{M}\p{N}\s]/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 6)
  if (!words.length) return null
  const query = words.map(nameOrBrand).join(' ')
  return lebanonOnly ? `${query} countries:"en:lebanon"` : query
}

export class FoodError extends Error {}

const FIELDS = 'code,product_name,brands,nutriments,serving_quantity,image_front_small_url'
const BUSY = 'The food search is busy. Wait a minute, or enter the food by hand.'
const OFFLINE = 'No connection to the food search. Check your internet, or enter the food by hand.'

const NO_ARABIC = 'Search cannot read Arabic yet. Type the name in English or French, or scan the barcode.'

async function request(url: string, fetcher: typeof fetch): Promise<Response> {
  try {
    return await fetcher(url, { signal: AbortSignal.timeout(15000), referrerPolicy: 'no-referrer' })
  } catch {
    throw new FoodError(OFFLINE)
  }
}

async function body(response: Response): Promise<Record<string, unknown>> {
  if (!response.ok) throw new FoodError(BUSY)
  try {
    return await response.json()
  } catch {
    throw new FoodError(BUSY)
  }
}

/** Returns null when Open Food Facts has no product with this barcode. */
export async function lookupBarcode(code: string, fetcher: typeof fetch = fetch): Promise<Food | null> {
  const response = await request(`https://world.openfoodfacts.org/api/v3/product/${encodeURIComponent(code)}?fields=${FIELDS}`, fetcher)
  if (response.status === 404) return null
  const data = await body(response)
  if (data.status === 'failure' || !data.product) return null
  return fromOff({ ...(data.product as object), code })
}

export async function searchFoods(input: string, lebanonOnly: boolean, fetcher: typeof fetch = fetch): Promise<Food[]> {
  // The service ignores Arabic words, which would list unrelated products as matches.
  if (/\p{Script=Arabic}/u.test(input)) throw new FoodError(NO_ARABIC)
  const query = searchQuery(input, lebanonOnly)
  if (!query) return []
  // Without French, many products sold in Lebanon are missed.
  const params = new URLSearchParams({ q: query, langs: 'en,fr', page_size: '40', fields: FIELDS })
  const data = await body(await request(`https://search.openfoodfacts.org/search?${params}`, fetcher))
  const hits = Array.isArray(data.hits) ? data.hits : []
  const foods = hits.map(fromOff).filter((f): f is Food => !!f && f.name !== 'Unnamed product')
  // Many entries are half filled in, so the ones with all main values come first.
  return foods.sort((a, b) => Number(hasMacros(b)) - Number(hasMacros(a)))
}
