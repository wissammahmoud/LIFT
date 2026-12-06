import { describe, expect, it } from 'vitest'
import { frequentFoods, reachesProtein, recentFoods, usualGrams } from './diary'
import type { Entry, Food } from './food'

const food = (id: string, extra: Partial<Food> = {}): Food => ({ id, name: id, per100: { protein: 10 }, source: 'mine', ...extra })
let n = 0
const entry = (f: Food, grams = 100, date = '2026-01-01'): Entry => ({ id: String(n++), date, meal: 'lunch', grams, food: f })

const oats = food('oats', { serving: 40 })
const egg = food('egg')

describe('habits', () => {
  it('remembers the last portion, then the serving, then 100 g', () => {
    expect(usualGrams([entry(oats, 60), entry(oats, 80)], oats)).toBe(80)
    expect(usualGrams([], oats)).toBe(40)
    expect(usualGrams([], egg)).toBe(100)
  })
  it('lists each food once, latest first, without quick additions', () => {
    const log = [entry(oats), entry(egg), entry(food('q', { quick: true })), entry(oats)]
    expect(recentFoods(log).map((f) => f.id)).toEqual(['oats', 'egg'])
  })
  it('calls a food frequent from the second time', () => {
    const log = [entry(egg), entry(oats), entry(egg), entry(egg), entry(oats), entry(food('once'))]
    expect(frequentFoods(log).map((f) => f.id)).toEqual(['egg', 'oats'])
  })
  it('celebrates reaching the protein target only once', () => {
    const add = [entry(egg, 100)]
    expect(reachesProtein([entry(egg, 400)], add, '2026-01-01', 50)).toBe(true)
    expect(reachesProtein([entry(egg, 500)], add, '2026-01-01', 50)).toBe(false)
    expect(reachesProtein([], add, '2026-01-01')).toBe(false)
  })
})
