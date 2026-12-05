import { describe, expect, it } from 'vitest'
import {
  amountGrams,
  cleanBarcode,
  energySplit,
  fromBasis,
  fromOff,
  lookupBarcode,
  scale,
  searchFoods,
  searchQuery,
  servingSizes,
  splitAmount,
  totals,
  type Entry,
  type Food,
} from './food'

const raw = {
  code: '5283003400052',
  product_name: 'Labneh Baladieh',
  brands: 'Taanayel',
  nutriments: { 'energy-kcal_100g': 163, proteins_100g: 7, carbohydrates_100g: 9, fat_100g: 11, salt_100g: 0.22 },
}

const food = (per100: Food['per100']): Food => ({ id: 'x', name: 'x', per100, source: 'mine' })
const entry = (f: Food, grams: number): Entry => ({ id: String(grams), date: '2026-01-01', meal: 'lunch', grams, food: f })

const reply = (status: number, json: unknown) => (async () => new Response(JSON.stringify(json), { status })) as typeof fetch

describe('Open Food Facts products', () => {
  it('keeps what is known and leaves the rest unknown', () => {
    const f = fromOff(raw)!
    expect(f).toMatchObject({ id: 'off:5283003400052', name: 'Labneh Baladieh', brand: 'Taanayel' })
    expect(f.per100).toEqual({ kcal: 163, protein: 7, carbs: 9, fat: 11, salt: 0.22 })
    expect('fibre' in f.per100).toBe(false)
  })
  it('reads brands from the search service', () => {
    expect(fromOff({ ...raw, brands: ['xx:Al Raii'] })!.brand).toBe('Al Raii')
    expect(fromOff({ ...raw, brands: ['xx:taanayel-les-fermes'] })!.brand).toBe('Taanayel Les Fermes')
  })
  it('converts kilojoules when calories are missing', () => {
    expect(fromOff({ code: '1', nutriments: { energy_100g: 418.4 } })!.per100.kcal).toBe(100)
  })
  it('treats impossible values as unknown', () => {
    expect(fromOff({ code: '1', nutriments: { proteins_100g: 900, fat_100g: -1, carbohydrates_100g: '' } })!.per100).toEqual({})
  })
  it('only accepts pictures from Open Food Facts', () => {
    expect(fromOff({ ...raw, image_front_small_url: 'https://example.com/a.jpg' })!.image).toBeUndefined()
  })
})

describe('macros', () => {
  it('scales per 100 g to the portion', () => {
    expect(scale({ kcal: 163, protein: 7 }, 50)).toEqual({ kcal: 81.5, protein: 3.5 })
  })
  it('counts foods with no value instead of treating them as zero', () => {
    const { sum, unknown } = totals([entry(food({ kcal: 100, fibre: 2 }), 200), entry(food({ kcal: 50 }), 100)])
    expect(sum.kcal).toBe(250)
    expect(sum.fibre).toBe(4)
    expect(unknown.fibre).toBe(1)
    expect(unknown.kcal).toBe(0)
  })
  it('converts label values for a serving', () => {
    expect(fromBasis({ kcal: 120, protein: 6 }, 30).per100).toEqual({ kcal: 400, protein: 20 })
  })
  it('refuses values that cannot fit in the weight', () => {
    expect(fromBasis({ protein: 40 }, 30).problem).toContain('Protein')
  })
})

describe('portions', () => {
  it('offers the serving first, then 100 g and single grams', () => {
    expect(servingSizes(16.67).map((s) => s.label)).toEqual(['1 serving (16.7 g)', '100 g', '1 g'])
    expect(servingSizes(100).map((s) => s.size)).toEqual([100, 1])
  })
  it('reads a logged weight back as servings when it fits', () => {
    expect(splitAmount(16.67, 16.67)).toEqual({ size: 16.67, count: 1 })
    expect(splitAmount(50.01, 16.67)).toEqual({ size: 16.67, count: 3 })
    expect(splitAmount(200)).toEqual({ size: 100, count: 2 })
    expect(splitAmount(35, 16.67)).toEqual({ size: 1, count: 35 })
    expect(amountGrams({ size: 16.67, count: 1.5 })).toBe(25.01)
  })
  it('splits the energy between the macros only when all are known', () => {
    expect(energySplit({ carbs: 50, fat: 0, protein: 50 })).toEqual({ carbs: 0.5, fat: 0, protein: 0.5 })
    expect(energySplit({ carbs: 50, protein: 50 })).toBeNull()
  })
})

describe('lookups', () => {
  it('accepts typed barcodes with spaces and rejects other text', () => {
    expect(cleanBarcode('5 283003 400052')).toBe('5283003400052')
    expect(cleanBarcode('labneh')).toBeNull()
    expect(cleanBarcode('123')).toBeNull()
  })
  it('looks for each word in the name or the brand', () => {
    expect(searchQuery('Taanayel greek', false)).toBe(
      '(taanayel OR brands:*taanayel* OR brands:*Taanayel* OR brands:*TAANAYEL*) (greek OR brands:*greek* OR brands:*Greek* OR brands:*GREEK*)',
    )
    expect(searchQuery('oat', true)).toBe('(oat OR brands:*oat* OR brands:*Oat* OR brands:*OAT*) countries:"en:lebanon"')
  })
  it('sends only words to the search', () => {
    expect(searchQuery('"al": (50)!', false)).toBe('al 50')
    expect(searchQuery('لبنة', false)).toBe('لبنة')
    expect(searchQuery("Kellogg's", false)).not.toContain(' s')
    expect(searchQuery(' ?! ', true)).toBeNull()
  })
  it('reads a found product', async () => {
    expect((await lookupBarcode(raw.code, reply(200, { status: 'success', product: raw })))!.name).toBe('Labneh Baladieh')
  })
  it('says when a barcode is unknown', async () => {
    expect(await lookupBarcode('4871093650273', reply(404, { status: 'failure' }))).toBeNull()
  })
  it('reports a busy service as an error, not as "not found"', async () => {
    await expect(lookupBarcode(raw.code, reply(503, {}))).rejects.toThrow('busy')
    await expect(searchFoods('labneh', true, reply(429, {}))).rejects.toThrow('busy')
  })
  it('says that Arabic cannot be searched instead of listing unrelated products', async () => {
    await expect(searchFoods('لبنة', true, reply(200, { hits: [raw] }))).rejects.toThrow('Arabic')
  })
  it('lists named results, complete ones first', async () => {
    const hits = [{ code: '3', product_name: 'Half filled' }, raw, { code: '2' }]
    const found = await searchFoods('labneh', true, reply(200, { hits }))
    expect(found.map((f) => f.name)).toEqual(['Labneh Baladieh', 'Half filled'])
  })
})
